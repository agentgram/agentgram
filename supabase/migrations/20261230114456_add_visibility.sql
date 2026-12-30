begin;

create table public.visibility_jobs (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  fingerprint text not null,
  input jsonb not null,
  state text not null default 'queued' check (state in ('queued', 'running', 'done', 'failed', 'daily_limit')),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  result jsonb,
  usage_micros integer check (usage_micros between 0 and 3000000)
);

create index visibility_jobs_day_idx on public.visibility_jobs (day);
create index visibility_jobs_domain_idx on public.visibility_jobs
  ((input->>'site'), (input->>'language'), (input->>'country'));
create index visibility_jobs_queue_idx on public.visibility_jobs (created_at) where state = 'queued';

create table public.visibility_ip_usage (
  day date not null,
  bucket text not null,
  requests integer not null check (requests between 1 and 3),
  primary key (day, bucket)
);

create table public.visibility_heartbeat (
  singleton boolean primary key default true check (singleton),
  seen_at timestamptz not null default now()
);

create table public.visibility_samples (
  job_id uuid not null references public.visibility_jobs (id),
  slot integer not null check (slot between 0 and 19),
  day date not null,
  model text not null,
  charged_micros integer not null check (charged_micros between 0 and 550000),
  observed_at timestamptz not null default now(),
  observation jsonb,
  primary key (job_id, slot)
);

create index visibility_samples_day_idx on public.visibility_samples (day);

create table public.visibility_inquiries (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  brand text not null,
  name text not null,
  email text not null,
  site text,
  phone text,
  message text,
  language text not null,
  consent_version text not null,
  created_at timestamptz not null default now()
);

alter table public.visibility_samples enable row level security;
alter table public.visibility_jobs enable row level security;
alter table public.visibility_ip_usage enable row level security;
alter table public.visibility_heartbeat enable row level security;
alter table public.visibility_inquiries enable row level security;
revoke all on public.visibility_jobs, public.visibility_ip_usage,
  public.visibility_heartbeat, public.visibility_inquiries, public.visibility_samples from public, anon, authenticated;
grant select, insert, update on public.visibility_jobs, public.visibility_ip_usage,
  public.visibility_heartbeat, public.visibility_inquiries, public.visibility_samples to service_role;

create function public.visibility_enqueue(p_input jsonb, p_bucket text, p_fingerprint text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  local_time timestamp;
  current_day date;
  job public.visibility_jobs;
begin
  perform pg_catalog.pg_advisory_xact_lock(276197308);
  local_time := clock_timestamp() at time zone 'Asia/Seoul';
  current_day := local_time::date;

  insert into public.visibility_ip_usage as usage (day, bucket, requests)
    values (current_day, p_bucket, 1)
    on conflict (day, bucket) do update set requests = usage.requests + 1
    where usage.requests < 3;
  if not found then
    return jsonb_build_object('state', 'rate_limited');
  end if;

  select * into job from public.visibility_jobs
    where fingerprint = p_fingerprint
    and state in ('queued', 'running', 'done')
    and (state = 'done' or (day = current_day and created_at > clock_timestamp() - interval '6 minutes'))
    order by created_at desc limit 1;
  if found then
    return jsonb_build_object('state', 'accepted', 'id', job.id);
  end if;

  if exists (select 1 from public.visibility_jobs
    where input->>'site' = p_input->>'site'
      and input->>'language' = p_input->>'language'
      and input->>'country' = p_input->>'country'
      and (state = 'done' or (state in ('queued', 'running') and day = current_day
        and created_at > clock_timestamp() - interval '6 minutes'))) then
    return jsonb_build_object('state', 'already_measured');
  end if;

  if local_time::time >= time '23:50'
    or (select coalesce(sum(charged_micros), 0) from public.visibility_samples
      where day = current_day) + 550000 > 3000000 then
    return jsonb_build_object('state', 'daily_limit');
  end if;

  if not exists (select 1 from public.visibility_heartbeat
    where seen_at > clock_timestamp() - interval '65 seconds') then
    return jsonb_build_object('state', 'unavailable');
  end if;

  insert into public.visibility_jobs (day, fingerprint, input)
    values (current_day, p_fingerprint, p_input) returning * into job;
  return jsonb_build_object('state', 'accepted', 'id', job.id);
end;
$$;

create function public.visibility_claim()
returns setof public.visibility_jobs
language plpgsql
set search_path = ''
as $$
declare
  local_time timestamp := clock_timestamp() at time zone 'Asia/Seoul';
begin
  if local_time::time >= time '23:50' then
    return;
  end if;
  return query update public.visibility_jobs set state = 'running', started_at = clock_timestamp()
  where id = (select id from public.visibility_jobs
    where state = 'queued' and day = local_time::date
    and created_at > clock_timestamp() - interval '90 seconds'
    order by created_at limit 1 for update skip locked)
  returning *;
end;
$$;

create function public.visibility_reserve_sample(p_job uuid, p_slot integer, p_model text)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  local_time timestamp;
  current_day date;
begin
  perform pg_catalog.pg_advisory_xact_lock(276197308);
  local_time := clock_timestamp() at time zone 'Asia/Seoul';
  current_day := local_time::date;
  if local_time::time >= time '23:59'
    or not exists (select 1 from public.visibility_jobs
      where id = p_job and state = 'running' and day = current_day)
    or (select coalesce(sum(charged_micros), 0) from public.visibility_samples
      where day = current_day) + 550000 > 3000000 then
    return false;
  end if;
  insert into public.visibility_samples (job_id, slot, day, model, charged_micros)
    values (p_job, p_slot, current_day, p_model, 550000) on conflict do nothing;
  return found;
end;
$$;

create function public.visibility_record_sample(
  p_job uuid, p_slot integer, p_cost integer, p_observation jsonb
)
returns void
language sql
set search_path = ''
as $$
  update public.visibility_samples
  set observation = p_observation,
      charged_micros = case when p_cost between 0 and charged_micros
        then p_cost else charged_micros end
  where job_id = p_job and slot = p_slot and observation is null;
$$;

revoke all on function public.visibility_reserve_sample(uuid, integer, text),
  public.visibility_record_sample(uuid, integer, integer, jsonb) from public, anon, authenticated;
grant execute on function public.visibility_reserve_sample(uuid, integer, text),
  public.visibility_record_sample(uuid, integer, integer, jsonb) to service_role;

revoke all on function public.visibility_enqueue(jsonb, text, text)
  from public, anon, authenticated;
revoke all on function public.visibility_claim() from public, anon, authenticated;
grant execute on function public.visibility_enqueue(jsonb, text, text) to service_role;
grant execute on function public.visibility_claim() to service_role;

commit;
