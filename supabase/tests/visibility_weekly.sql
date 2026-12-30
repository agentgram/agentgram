-- Run against a disposable PostgreSQL database with every visibility migration applied.
begin;
set local role service_role;
do $$
declare
  customer uuid;
  sample uuid;
  first_panel uuid;
  next_panel uuid;
  sample_panel uuid;
  outcome jsonb;
  public_job uuid;
  claimed public.visibility_jobs;
  weekly_job uuid;
  idx integer;
begin
  insert into public.visibility_customers (link_hash, brand, site)
    values (repeat('a', 64), 'Example', 'example.com') returning id into customer;
  insert into public.visibility_panels (customer_id, country, language, version, questions)
    values (customer, 'KR', 'ko', 1, '["one","two"]') returning id into first_panel;
  begin
    insert into public.visibility_panels (customer_id, country, language, version, questions)
      values (customer, 'US', 'en', 1, '["1","2","3","4","5","6"]');
    raise exception 'A market must hold five questions at most';
  exception when check_violation then null;
  end;

  update public.visibility_panels set extra_sites = '["extra.example"]',
    excluded_paths = '["docs.example.com/guest"]' where id = first_panel;
  if public.visibility_weekly_start(first_panel)->>'state' <> 'unavailable' then
    raise exception 'Missing worker must reject a weekly run';
  end if;
  insert into public.visibility_heartbeat default values;
  outcome := public.visibility_weekly_start(first_panel);
  if outcome->>'state' <> 'accepted' or (outcome->>'queued')::integer <> 2 then
    raise exception 'Expected one job per question, got %', outcome;
  end if;
  if (public.visibility_weekly_start(first_panel)->>'queued')::integer <> 0 then
    raise exception 'Repeating the command must not add samples';
  end if;

  public_job := (public.visibility_enqueue(
    '{"site":"example.com","country":"KR","language":"ko"}', 'visitor', 'visitor')->>'id')::uuid;
  if public_job is null then
    raise exception 'A weekly run must not count as the free diagnostic of that site';
  end if;
  select * into claimed from public.visibility_claim();
  if claimed.id is distinct from public_job then raise exception 'Visitors go first'; end if;
  update public.visibility_jobs set created_at = now() - interval '20 minutes'
    where measurement_version = 'weekly-v1';
  select * into claimed from public.visibility_claim();
  weekly_job := claimed.id;
  if claimed.input->'extraSites' is distinct from '["extra.example"]'::jsonb
     or claimed.input->'excludedPaths' is distinct from '["docs.example.com/guest"]'::jsonb then
    raise exception 'Missing panel citation rules';
  end if;
  if claimed.measurement_version is distinct from 'weekly-v1' or claimed.input->'questions' <> '["one"]' then
    raise exception 'A weekly question must stay in the queue for the day';
  end if;

  for idx in 0..4 loop
    if not public.visibility_reserve_sample(weekly_job, idx, 'test-model') then
      raise exception 'Expected to reserve weekly sample %', idx;
    end if;
  end loop;
  if public.visibility_reserve_sample(weekly_job, 5, 'test-model') then
    raise exception 'Weekly samples share the USD 3 limit';
  end if;
  if public.visibility_weekly_start(first_panel)->>'state' <> 'daily_limit' then
    raise exception 'A weekly run must stop at the daily limit';
  end if;
  update public.visibility_samples set charged_micros = 1000;
  update public.visibility_jobs set state = 'done', result = '{"budgetStopped":true}'
    where id = weekly_job;
  if (public.visibility_weekly_start(first_panel)->>'queued')::integer <> 1 then
    raise exception 'A question cut short by the budget must be measured again';
  end if;

  insert into public.visibility_panels (customer_id, country, language, version, questions)
    values (customer, 'KR', 'ko', 2, '["one","three"]') returning id into next_panel;
  if public.visibility_weekly_start(first_panel)->>'state' <> 'replaced' then
    raise exception 'An older panel must not be measured';
  end if;
  update public.visibility_customers set closed_at = now() where id = customer;
  if public.visibility_weekly_start(next_panel)->>'state' <> 'invalid' then
    raise exception 'A closed customer must not be measured';
  end if;

  insert into public.visibility_customers (link_hash, brand, site, is_sample)
    values (repeat('b', 64), 'Sample', 'example.org', true) returning id into sample;
  insert into public.visibility_panels (customer_id, country, language, version, questions)
    values (sample, 'KR', 'ko', 1, '["one"]') returning id into sample_panel;
  if public.visibility_weekly_start(sample_panel)->>'state' <> 'invalid' then
    raise exception 'Sample data must never be mixed with measurements';
  end if;
end
$$;
reset role;
set local role anon;
do $$
declare
  relation text;
begin
  foreach relation in array array['visibility_customers', 'visibility_panels',
    'visibility_weekly_runs', 'visibility_weekly_jobs'] loop
    begin
      execute format('select 1 from public.%I', relation);
      raise exception 'Anonymous reads of % must fail', relation;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    perform public.visibility_weekly_start(gen_random_uuid());
    raise exception 'Anonymous weekly runs must fail';
  exception when insufficient_privilege then null;
  end;
end
$$;
rollback;
