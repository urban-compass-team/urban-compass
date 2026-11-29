-- Authority layers: one layer per authority, its document references, and
-- hand-drawn regions. See docs/decisions/2026-11-29-authority-layers.md.
--
-- The database repeats the rules the application enforces, as a backstop:
--   * hand-drawn regions are always 'approximate' and never 'verified';
--   * editor-entered documents are never 'verified';
--   * region geometry is a valid single polygon with no holes (WGS84);
--   * a region can only link documents of its own authority.
-- Tables live in the `layers` schema (not exposed by Supabase's REST API) with
-- row level security on and no policies: only the server's database role,
-- connecting directly, can read or write them.

create extension if not exists postgis;

create schema if not exists layers;

create table layers.authorities (
  seq         bigint generated always as identity unique,
  id          uuid primary key default gen_random_uuid(),
  name_ar     text not null check (char_length(name_ar) between 1 and 120),
  name_key    text not null unique,
  color       text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_by  text not null check (char_length(created_by) between 1 and 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table layers.documents (
  seq             bigint generated always as identity unique,
  id              uuid primary key default gen_random_uuid(),
  authority_id    uuid not null references layers.authorities (id) on delete cascade,
  title_ar        text not null check (char_length(title_ar) between 1 and 200),
  url             text not null default '' check (url = '' or url ~* '^https?://'),
  edition         text not null default '' check (char_length(edition) <= 80),
  effective_from  date,
  status          text not null check (status in ('partial', 'unknown', 'demo')),
  note            text not null default '' check (char_length(note) <= 500),
  register_id     text check (register_id ~ '^[A-Z]{2,5}-[0-9]{2,4}$'),
  created_by      text not null check (char_length(created_by) between 1 and 80),
  created_at      timestamptz not null default now(),
  unique (authority_id, id)
);

create table layers.regions (
  seq                 bigint generated always as identity unique,
  id                  uuid primary key default gen_random_uuid(),
  authority_id        uuid not null references layers.authorities (id) on delete restrict,
  name_ar             text not null check (char_length(name_ar) between 1 and 120),
  -- What the editor saved, returned unchanged; `geom` is the same shape for PostGIS queries.
  geometry_json       jsonb not null,
  geom                geometry(Polygon, 4326) not null
                      check (ST_IsValid(geom) and ST_NumInteriorRings(geom) = 0),
  method              text not null check (method in ('traced-from-image', 'drawn-on-basemap', 'imported')),
  status              text not null check (status in ('partial', 'unknown', 'demo')),
  geometry_precision  text not null default 'approximate' check (geometry_precision = 'approximate'),
  source_title        text not null default '' check (char_length(source_title) <= 200),
  source_url          text not null default '' check (source_url = '' or source_url ~* '^https?://'),
  accuracy_note       text not null default '' check (char_length(accuracy_note) <= 500),
  version             integer not null default 1 check (version >= 1),
  created_by          text not null check (char_length(created_by) between 1 and 80),
  created_at          timestamptz not null default now(),
  updated_by          text not null check (char_length(updated_by) between 1 and 80),
  updated_at          timestamptz not null default now(),
  unique (authority_id, id)
);

create index regions_geom_gix on layers.regions using gist (geom);
create index regions_authority_idx on layers.regions (authority_id);

create table layers.region_documents (
  authority_id  uuid not null,
  region_id     uuid not null,
  document_id   uuid not null,
  position      smallint not null,
  primary key (region_id, document_id),
  foreign key (authority_id, region_id) references layers.regions (authority_id, id) on delete cascade,
  foreign key (authority_id, document_id) references layers.documents (authority_id, id) on delete cascade
);

alter table layers.authorities enable row level security;
alter table layers.documents enable row level security;
alter table layers.regions enable row level security;
alter table layers.region_documents enable row level security;

-- Supabase's API roles get nothing in this schema.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on schema layers from anon, authenticated;
    revoke all on all tables in schema layers from anon, authenticated;
  end if;
end
$$;
