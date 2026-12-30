begin;

-- Leave the initially published result and original inputs intact.
alter table public.visibility_jobs add column recount jsonb check (jsonb_typeof(recount) = 'object');

-- Freeze source attribution rules with each market's question set.
alter table public.visibility_panels
  add column extra_sites jsonb not null default '[]' check (jsonb_typeof(extra_sites) = 'array'),
  add column excluded_paths jsonb not null default '[]' check (jsonb_typeof(excluded_paths) = 'array');

create or replace function public.visibility_weekly_start(p_panel uuid)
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
        'extraSites', panel.extra_sites, 'excludedPaths', panel.excluded_paths,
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

commit;
