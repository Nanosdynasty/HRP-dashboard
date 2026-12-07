-- Private, source-labelled daily line-up snapshots migrated from the older
-- Indian Port Berth Status project. These are report snapshots, not AIS tracks.
create table if not exists public.hrp_berthing_archive (
  feed_name text not null,
  archive_date date not null,
  payload jsonb not null,
  sha256 text not null,
  report_date date,
  vessel_count integer not null default 0 check (vessel_count >= 0),
  recorded_at timestamptz not null,
  primary key (feed_name, archive_date),
  constraint hrp_berthing_archive_sha_check check (sha256 ~ '^[a-f0-9]{64}$'),
  constraint hrp_berthing_archive_feed_check check (feed_name ~ '^[a-z0-9-]+\.json$')
);

create index if not exists hrp_berthing_archive_date_idx
  on public.hrp_berthing_archive (archive_date desc);

alter table public.hrp_berthing_archive enable row level security;
revoke all on public.hrp_berthing_archive from public, anon, authenticated;
grant select, insert, update on public.hrp_berthing_archive to service_role;
