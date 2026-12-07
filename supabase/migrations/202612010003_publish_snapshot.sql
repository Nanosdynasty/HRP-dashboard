-- Called only after a private Storage object has been uploaded and validated.
-- The old active snapshot remains active if this transaction fails.

create or replace function public.hrp_publish_snapshot(
  p_dataset text,
  p_object_key text,
  p_source_url text,
  p_source_observed_at timestamptz,
  p_fetched_at timestamptz,
  p_sha256 text,
  p_byte_count bigint,
  p_content_type text,
  p_validation jsonb default '{}'::jsonb
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  prior_observed_at timestamptz;
  published_id uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Service role required';
  end if;
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'hrp-private' and name = p_object_key
  ) then
    raise exception 'Snapshot object is missing';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_dataset));
  select source_observed_at into prior_observed_at
  from public.hrp_snapshot_versions
  where dataset = p_dataset and is_active;
  if prior_observed_at is not null and p_source_observed_at is not null
     and p_source_observed_at < prior_observed_at then
    raise exception 'Older source observation cannot replace active snapshot';
  end if;

  update public.hrp_snapshot_versions set is_active = false
  where dataset = p_dataset and is_active;
  insert into public.hrp_snapshot_versions (
    dataset, object_key, source_url, source_observed_at, fetched_at,
    sha256, byte_count, content_type, validation, is_active
  ) values (
    p_dataset, p_object_key, p_source_url, p_source_observed_at, p_fetched_at,
    p_sha256, p_byte_count, p_content_type, p_validation, true
  ) returning id into published_id;
  return published_id;
end;
$$;

revoke all on function public.hrp_publish_snapshot(
  text, text, text, timestamptz, timestamptz, text, bigint, text, jsonb
) from public, anon, authenticated;
grant execute on function public.hrp_publish_snapshot(
  text, text, text, timestamptz, timestamptz, text, bigint, text, jsonb
) to service_role;
