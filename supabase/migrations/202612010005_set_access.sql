-- Atomic owner approval/revocation and section-grant update.

alter table public.hrp_section_grants
  drop constraint if exists hrp_section_grants_section_check;
alter table public.hrp_section_grants
  add constraint hrp_section_grants_section_check check (section in (
    'voyage_analysis','energy','ports','india_coal','commodities','news',
    'weather','rivers','voyage_distance','berthing_status'
  ));

create or replace function public.hrp_set_access(
  p_actor uuid,
  p_target uuid,
  p_state text,
  p_grants jsonb
) returns void
language plpgsql security definer set search_path = public
as $$
declare
  item record;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Service role required';
  end if;
  if not exists (select 1 from public.hrp_accounts
                 where id = p_actor and is_owner and state = 'approved') then
    raise exception 'Approved owner required';
  end if;
  if not exists (select 1 from public.hrp_accounts
                 where id = p_target and not is_owner) then
    raise exception 'Target account cannot be modified';
  end if;
  if p_state not in ('pending', 'approved', 'rejected', 'revoked')
     or jsonb_typeof(p_grants) <> 'object' then
    raise exception 'Invalid access update';
  end if;
  for item in select key, value from jsonb_each_text(p_grants) loop
    if item.key not in (
      'voyage_analysis','energy','ports','india_coal',
      'commodities','news','weather','rivers','voyage_distance','berthing_status'
    ) or item.value not in ('view','edit') then
      raise exception 'Invalid section grant';
    end if;
  end loop;
  update public.hrp_accounts
  set state = p_state,
      identity_confirmed_at = case when p_state = 'approved' then coalesce(identity_confirmed_at, now())
                                   else identity_confirmed_at end,
      updated_at = now()
  where id = p_target;
  delete from public.hrp_section_grants where account_id = p_target;
  if p_state = 'approved' then
    insert into public.hrp_section_grants (account_id, section, access_level)
    select p_target, key, value from jsonb_each_text(p_grants);
  end if;
  update public.hrp_sessions set revoked_at = now()
  where account_id = p_target and revoked_at is null;
  insert into public.hrp_access_audit
    (actor_account_id, action, target_account_id, detail)
  values (p_actor, 'access_' || p_state, p_target,
          jsonb_build_object('sections', case when p_state = 'approved' then p_grants else '{}'::jsonb end));
end;
$$;

revoke all on function public.hrp_set_access(uuid,uuid,text,jsonb)
  from public, anon, authenticated;
grant execute on function public.hrp_set_access(uuid,uuid,text,jsonb)
  to service_role;
