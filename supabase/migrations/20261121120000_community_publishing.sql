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
  snapshot jsonb not null check (jsonb_typeof(snapshot)='object' and octet_length(snapshot::text) < 200000),
  published_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, case_id)
);
create index publications_visible on public.scenario_publications(visible, updated_at desc);
alter table public.scenario_publications enable row level security;
revoke all on public.scenario_publications from anon, authenticated;
grant all on public.scenario_publications to service_role;
