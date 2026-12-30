begin;

create table public.visibility_customers (
  id uuid primary key default gen_random_uuid(),
  -- SHA-256 of the link token. The token itself is shown to the operator once.
  link_hash text not null unique check (link_hash ~ '^[0-9a-f]{64}$'),
  brand text not null,
  site text not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

-- Every row is one immutable measurement setup. An edit adds a version, which starts a new baseline.
create table public.visibility_panels (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.visibility_customers (id),
  country text not null,
  language text not null,
  version integer not null check (version > 0),
  questions jsonb not null check (
    jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) between 1 and 5
  ),
  aliases jsonb not null default '[]' check (jsonb_typeof(aliases) = 'array'),
  competitors jsonb not null default '[]' check (jsonb_typeof(competitors) = 'array'),
  created_at timestamptz not null default now(),
  unique (customer_id, country, language, version)
);

create table public.visibility_weekly_runs (
  id uuid primary key default gen_random_uuid(),
  panel_id uuid not null references public.visibility_panels (id),
  week date not null check (extract(isodow from week) = 1),
  work_done jsonb,
  next_action jsonb,
  created_at timestamptz not null default now(),
  unique (panel_id, week)
);

create table public.visibility_weekly_jobs (
  run_id uuid not null references public.visibility_weekly_runs (id),
  question integer not null check (question between 0 and 4),
  job_id uuid not null unique references public.visibility_jobs (id),
  primary key (run_id, question)
);

alter table public.visibility_customers enable row level security;
alter table public.visibility_panels enable row level security;
alter table public.visibility_weekly_runs enable row level security;
alter table public.visibility_weekly_jobs enable row level security;
revoke all on public.visibility_customers, public.visibility_panels,
  public.visibility_weekly_runs, public.visibility_weekly_jobs from public, anon, authenticated;
grant select, insert, update on public.visibility_customers, public.visibility_panels,
  public.visibility_weekly_runs, public.visibility_weekly_jobs to service_role;

-- The worker sends one notice per inquiry. Inquiries received before this migration need none.
alter table public.visibility_inquiries add column notified_at timestamptz;
update public.visibility_inquiries set notified_at = now();
create index visibility_inquiries_notice_idx on public.visibility_inquiries (created_at)
  where notified_at is null;

-- Queue this week's questions for one panel. Calling it again only fills in what is missing.
create function public.visibility_weekly_start(p_panel uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  local_time timestamp;
  current_day date;
  current_week date;
  version text := 'weekly-v1';
  panel public.visibility_panels;
  customer public.visibility_customers;
  run uuid;
  job uuid;
  idx integer;
  queued integer := 0;
begin
  perform pg_catalog.pg_advisory_xact_lock(276197308);
  local_time := clock_timestamp() at time zone 'Asia/Seoul';
  current_day := local_time::date;
  current_week := date_trunc('week', local_time)::date;

  select * into panel from public.visibility_panels where id = p_panel;
  select * into customer from public.visibility_customers where id = panel.customer_id;
  if customer.id is null or customer.closed_at is not null or customer.is_sample then
    return jsonb_build_object('state', 'invalid');
  end if;
  if exists (select 1 from public.visibility_panels as newer
    where newer.customer_id = panel.customer_id and newer.country = panel.country
      and newer.language = panel.language and newer.version > panel.version) then
    return jsonb_build_object('state', 'replaced');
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
  if exists (select 1 from public.visibility_heartbeat where search_enabled) then
    version := version || ':web';
  end if;

  insert into public.visibility_weekly_runs (panel_id, week)
    values (panel.id, current_week) on conflict (panel_id, week) do nothing;
  select id into run from public.visibility_weekly_runs
    where panel_id = panel.id and week = current_week;

  for idx in 0..jsonb_array_length(panel.questions) - 1 loop
    if exists (select 1 from public.visibility_weekly_jobs as link
      join public.visibility_jobs as existing on existing.id = link.job_id
      where link.run_id = run and link.question = idx and (
        (existing.state = 'done' and not coalesce((existing.result->>'budgetStopped')::boolean, false))
        or (existing.state = 'queued' and existing.day = current_day)
        or (existing.state = 'running' and existing.started_at > clock_timestamp() - interval '10 minutes')
      )) then
      continue;
    end if;
    insert into public.visibility_jobs (day, fingerprint, input, measurement_version)
      values (current_day, 'weekly:' || run || ':' || idx, jsonb_build_object(
        'brand', customer.brand, 'site', customer.site,
        'country', panel.country, 'language', panel.language,
        'aliases', panel.aliases, 'competitors', panel.competitors,
        'questions', jsonb_build_array(panel.questions->idx)
      ), version) returning id into job;
    insert into public.visibility_weekly_jobs (run_id, question, job_id) values (run, idx, job)
      on conflict (run_id, question) do update set job_id = excluded.job_id;
    queued := queued + 1;
  end loop;
  return jsonb_build_object('state', 'accepted', 'week', current_week, 'queued', queued);
end;
$$;

revoke all on function public.visibility_weekly_start(uuid) from public, anon, authenticated;
grant execute on function public.visibility_weekly_start(uuid) to service_role;

-- Visitors waiting on a free diagnostic go first. Weekly questions can wait for the rest of the day.
create or replace function public.visibility_claim()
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
    and (measurement_version like 'weekly-%'
      or created_at > clock_timestamp() - interval '90 seconds')
    order by measurement_version like 'weekly-%', created_at limit 1 for update skip locked)
  returning *;
end;
$$;

commit;
