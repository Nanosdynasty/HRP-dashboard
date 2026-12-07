-- Supabase may link two social providers to one auth.users row by email.
-- HRP approvals remain separate for each validated provider identity.
alter table public.hrp_accounts drop constraint if exists hrp_accounts_auth_user_id_key;
create index if not exists hrp_accounts_auth_user_id_idx
  on public.hrp_accounts(auth_user_id);
