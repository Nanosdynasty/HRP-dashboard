-- Private, server-managed access records for the HRP Vercel migration.
-- Browser clients have no table policies. Only the server's service role may
-- read or write these records; provider identity must be verified separately.

create table if not exists public.hrp_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  provider text check (provider in ('microsoft', 'google')),
  state text not null default 'active' check (state in ('active', 'withdrawn')),
  created_at timestamptz not null default now(),
  created_by uuid,
  unique (email, provider),
  check (email = lower(email) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
);

create table if not exists public.hrp_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  provider text not null check (provider in ('microsoft', 'google')),
  issuer text not null,
  subject text not null,
  email text not null,
  display_name text not null default '',
  state text not null default 'pending' check (state in ('pending', 'approved', 'rejected', 'revoked')),
  is_owner boolean not null default false,
  invitation_id uuid references public.hrp_invitations(id),
  identity_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, issuer, subject),
  check (email = lower(email)),
  check (state <> 'approved' or identity_confirmed_at is not null)
);

create unique index if not exists hrp_one_owner
  on public.hrp_accounts (is_owner) where is_owner;

create table if not exists public.hrp_section_grants (
  account_id uuid not null references public.hrp_accounts(id) on delete cascade,
  section text not null check (section in (
    'voyage_analysis', 'port_activity', 'energy', 'ports', 'india_coal',
    'commodities', 'news', 'weather', 'rivers', 'voyage_distance',
    'berthing_status'
  )),
  access_level text not null check (access_level in ('view', 'edit')),
  updated_at timestamptz not null default now(),
  primary key (account_id, section)
);

create table if not exists public.hrp_sessions (
  token_hash text primary key,
  account_id uuid not null references public.hrp_accounts(id) on delete cascade,
  csrf_hash text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check (length(token_hash) = 64 and length(csrf_hash) = 64)
);

create index if not exists hrp_sessions_account_idx on public.hrp_sessions(account_id);

create table if not exists public.hrp_access_audit (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_account_id uuid references public.hrp_accounts(id),
  action text not null,
  target_account_id uuid references public.hrp_accounts(id),
  detail jsonb not null default '{}'::jsonb
);

alter table public.hrp_invitations enable row level security;
alter table public.hrp_accounts enable row level security;
alter table public.hrp_section_grants enable row level security;
alter table public.hrp_sessions enable row level security;
alter table public.hrp_access_audit enable row level security;

revoke all on public.hrp_invitations, public.hrp_accounts,
  public.hrp_section_grants, public.hrp_sessions, public.hrp_access_audit
  from anon, authenticated;
revoke all on sequence public.hrp_access_audit_id_seq from anon, authenticated;
