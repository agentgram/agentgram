-- Run against a disposable PostgreSQL database with the visibility migration applied.
begin;
set local role service_role;
do $$
declare
  input jsonb := '{"site":"example.com"}';
  first_result jsonb;
  first_job uuid;
  test_job uuid;
  idx integer;
begin
  if public.visibility_enqueue(input, 'offline', 'unused')->>'state' <> 'unavailable' then
    raise exception 'Missing worker must reject diagnostics';
  end if;
  insert into public.visibility_heartbeat default values;
  first_result := public.visibility_enqueue(input, 'one-ip', 'site-and-market');
  first_job := (first_result->>'id')::uuid;
  if first_job is null then raise exception 'Expected a queued job'; end if;
  if public.visibility_enqueue(input, 'one-ip', 'site-and-market')->>'id' <> first_job::text then
    raise exception 'Identical diagnostics must reuse a job';
  end if;
  perform public.visibility_enqueue(input, 'one-ip', 'another-website');
  if public.visibility_enqueue(input, 'one-ip', 'another-website')->>'state' <> 'rate_limited' then
    raise exception 'Fourth request must be rejected';
  end if;
  select id into test_job from public.visibility_claim();
  if test_job is distinct from first_job then raise exception 'First queued job not claimed'; end if;
  for idx in 0..4 loop
    if not public.visibility_reserve_sample(first_job, idx, 'test-model') then
      raise exception 'Expected to reserve sample %', idx;
    end if;
  end loop;
  if public.visibility_reserve_sample(first_job, 0, 'test-model') then
    raise exception 'Duplicate slot must never authorize a call';
  end if;
  if public.visibility_reserve_sample(first_job, 5, 'test-model') then
    raise exception 'A new reservation would exceed USD 3';
  end if;
  if public.visibility_enqueue(input, 'other-ip', 'other-site')->>'state' <> 'daily_limit' then
    raise exception 'Spend limit must be global';
  end if;
  perform public.visibility_record_sample(first_job, 0, 1000, '{"state":"ok"}');
  perform public.visibility_record_sample(first_job, 0, 0, '{"state":"duplicate"}');
  if not public.visibility_reserve_sample(first_job, 5, 'test-model') then
    raise exception 'Settlement should release unused capacity';
  end if;
  if (select charged_micros from public.visibility_samples where job_id = first_job and slot = 0) <> 1000 then
    raise exception 'A duplicate settlement must not alter billed usage';
  end if;
end
$$;
reset role;
set local role anon;
do $$
begin
  begin
    perform id from public.visibility_inquiries;
    raise exception 'Anonymous inquiry reads must fail';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.visibility_claim();
    raise exception 'Anonymous queue access must fail';
  exception when insufficient_privilege then
    null;
  end;
end
$$;
rollback;

-- Run after the channel version migration to verify controlled remeasurement.
begin;
set local role service_role;
do $$
declare
  original jsonb := '{"site":"example.org","country":"KR","language":"ko"}';
  updated jsonb := original || '{"measurementVersion":"buyer-v2"}';
  prior uuid;
  knowledge uuid;
  search uuid;
begin
  insert into public.visibility_heartbeat default values;
  prior := (public.visibility_enqueue(original, 'version-fixture', 'version-1')->>'id')::uuid;
  update public.visibility_jobs set state = 'done' where id = prior;
  knowledge := (public.visibility_enqueue(updated, 'version-fixture', 'version-2')->>'id')::uuid;
  if knowledge is null or knowledge = prior then
    raise exception 'A new measurement version must not overwrite the prior report';
  end if;
  update public.visibility_jobs set state = 'done' where id = knowledge;
  if public.visibility_enqueue(updated, 'version-fixture', 'version-2-other-prompt')->>'state' <> 'already_measured' then
    raise exception 'Profile must retain the domain limit';
  end if;
  update public.visibility_heartbeat set search_enabled = true where singleton;
  search := (public.visibility_enqueue(updated, 'search-fixture', 'version-2')->>'id')::uuid;
  if search is null or search = knowledge or
      (select measurement_version from public.visibility_jobs where id = search) <> 'buyer-v2:web' then
    raise exception 'A search-enabled profile requires its own run';
  end if;
end
$$;
rollback;
