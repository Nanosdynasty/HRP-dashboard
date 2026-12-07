-- The server calls this function only after Supabase Auth confirms the
-- provider identity. Record that verification for both new and returning users.
create or replace function public.hrp_record_identity(
  p_auth_user_id uuid,
  p_provider text,
  p_issuer text,
  p_subject text,
  p_email text,
  p_display_name text
) returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  existing public.hrp_accounts%rowtype;
  invitation uuid;
  account_id uuid;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Service role required';
  end if;
  if p_provider not in ('microsoft', 'google') or p_issuer = '' or p_subject = ''
     or p_email <> lower(p_email) then
    raise exception 'Invalid verified identity';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_provider || ':' || p_issuer || ':' || p_subject));
  select * into existing from public.hrp_accounts
  where provider = p_provider and issuer = p_issuer and subject = p_subject;
  if found then
    if existing.auth_user_id is not null and existing.auth_user_id <> p_auth_user_id then
      raise exception 'Provider identity requires administrator review';
    end if;
    update public.hrp_accounts
    set auth_user_id = p_auth_user_id, email = p_email,
        display_name = left(coalesce(p_display_name, ''), 200),
        identity_confirmed_at = now(), updated_at = now()
    where id = existing.id;
    return existing.id;
  end if;
  select id into invitation from public.hrp_invitations
  where email = p_email and state = 'active'
    and (provider = p_provider or provider is null)
  order by (provider = p_provider) desc, created_at desc limit 1;
  if invitation is null then
    return null;
  end if;
  insert into public.hrp_accounts (
    auth_user_id, provider, issuer, subject, email, display_name,
    invitation_id, identity_confirmed_at
  ) values (
    p_auth_user_id, p_provider, p_issuer, p_subject, p_email,
    left(coalesce(p_display_name, ''), 200), invitation, now()
  ) returning id into account_id;
  insert into public.hrp_access_audit (action, target_account_id)
  values ('verified_identity_pending', account_id);
  return account_id;
end;
$$;

revoke all on function public.hrp_record_identity(uuid,text,text,text,text,text)
  from public, anon, authenticated;
grant execute on function public.hrp_record_identity(uuid,text,text,text,text,text)
  to service_role;
