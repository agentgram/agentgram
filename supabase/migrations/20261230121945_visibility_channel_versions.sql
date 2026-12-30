begin;

alter table public.visibility_jobs
  add column measurement_version text not null default 'buyer-v1';
alter table public.visibility_heartbeat
  add column search_enabled boolean not null default false;
create index visibility_jobs_profile_idx on public.visibility_jobs
  (measurement_version, (input->>'site'), (input->>'language'), (input->>'country'));

create or replace function public.visibility_enqueue(p_input jsonb, p_bucket text, p_fingerprint text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  local_time timestamp;
  current_day date;
  version text;
  job public.visibility_jobs;
begin
  perform pg_catalog.pg_advisory_xact_lock(276197308);
  local_time := clock_timestamp() at time zone 'Asia/Seoul';
  current_day := local_time::date;
  version := case when p_input->>'measurementVersion' = 'buyer-v2' then 'buyer-v2' else 'buyer-v1' end;
  if version = 'buyer-v2' and exists (
    select 1 from public.visibility_heartbeat where search_enabled
      and seen_at > clock_timestamp() - interval '65 seconds'
  ) then
    version := version || ':web';
  end if;

  insert into public.visibility_ip_usage as usage (day, bucket, requests)
    values (current_day, p_bucket, 1)
    on conflict (day, bucket) do update set requests = usage.requests + 1
    where usage.requests < 3;
  if not found then
    return jsonb_build_object('state', 'rate_limited');
  end if;

  select * into job from public.visibility_jobs
    where fingerprint = p_fingerprint and measurement_version = version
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
      and measurement_version = version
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

  insert into public.visibility_jobs (day, fingerprint, input, measurement_version)
    values (current_day, p_fingerprint, p_input, version) returning * into job;
  return jsonb_build_object('state', 'accepted', 'id', job.id);
end;
$$;

commit;
