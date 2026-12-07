-- Private, versioned operational snapshots. Upload objects only after parsing
-- and validation; then insert/activate the matching manifest row in one DB
-- transaction. A failed refresh must leave the previous active row intact.

insert into storage.buckets (id, name, public, file_size_limit)
values ('hrp-private', 'hrp-private', false, 52428800)
on conflict (id) do nothing;

create table if not exists public.hrp_snapshot_versions (
  id uuid primary key default gen_random_uuid(),
  dataset text not null,
  object_key text not null unique,
  source_url text,
  source_observed_at timestamptz,
  fetched_at timestamptz not null,
  published_at timestamptz not null default now(),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  byte_count bigint not null check (byte_count >= 0),
  content_type text not null,
  validation jsonb not null default '{}'::jsonb,
  is_active boolean not null default false,
  check (dataset ~ '^[a-z0-9][a-z0-9_/-]*$'),
  check (object_key !~ '(^/|\.\.)')
);

create unique index if not exists hrp_one_active_snapshot_per_dataset
  on public.hrp_snapshot_versions (dataset) where is_active;
create index if not exists hrp_snapshot_history
  on public.hrp_snapshot_versions (dataset, published_at desc);

alter table public.hrp_snapshot_versions enable row level security;
revoke all on public.hrp_snapshot_versions from anon, authenticated;
