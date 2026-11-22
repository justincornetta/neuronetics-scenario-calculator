-- Phase 3: members can publish cases from their workspace for other members
-- to view read-only. Service-only, like invites: the scenario-api function
-- reads and writes it after checking membership.
create table public.scenario_publications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_members(user_id),
  case_id text not null check (char_length(case_id) between 1 and 100),
  visible boolean not null default true,
  alias text check (alias is null or char_length(alias) between 2 and 40),
  tag text check (tag is null or tag in ('base','bull','bear')),
  notes text check (notes is null or char_length(notes) <= 1000),
  -- The case itself is read from the owner's workspace, so a deleted case can
  -- never stay visible. content_hash tracks when it last changed, and
  -- workspace_revision keeps an older save from overwriting a newer one.
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  workspace_revision integer not null default 0 check (workspace_revision >= 0),
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, case_id)
);
create index publications_visible on public.scenario_publications(visible, updated_at desc);
alter table public.scenario_publications enable row level security;
revoke all on public.scenario_publications from anon, authenticated;
grant all on public.scenario_publications to service_role;
