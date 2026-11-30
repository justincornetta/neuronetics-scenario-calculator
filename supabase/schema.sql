-- All exposed tables use RLS. Clients may read their own rows; writes go through
-- scenario-api, which validates membership, ownership, payload and revision.
create table public.app_members (
  user_id uuid primary key references auth.users(id),
  email text unique, -- sign-in email (owner-visible only); username is the public display name
  username text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  role text not null default 'member' check (role in ('owner','member')),
  active boolean not null default true,
  -- Default on: registered members hear about new Community publications.
  notify_community_publish boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.app_members enable row level security;
create policy member_self on public.app_members for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.app_members from anon, authenticated;
grant select on public.app_members to authenticated;

create table public.scenario_workspaces (
  owner_id uuid primary key references public.app_members(user_id),
  document jsonb not null check (jsonb_typeof(document->'cases')='array' and jsonb_array_length(document->'cases') between 1 and 50 and octet_length(document::text)<2000000),
  revision integer not null default 1 check (revision>0),
  updated_at timestamptz not null default now()
);
alter table public.scenario_workspaces enable row level security;
create policy workspace_self on public.scenario_workspaces for select to authenticated
  using (owner_id=(select auth.uid()) and exists(select 1 from public.app_members m where m.user_id=(select auth.uid()) and m.active));
revoke all on public.scenario_workspaces from anon, authenticated;
grant select on public.scenario_workspaces to authenticated;

create table public.scenario_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_members(user_id),
  token_hash text not null unique,
  snapshot jsonb not null check (octet_length(snapshot::text)<200000),
  model_version integer not null default 1,
  created_at timestamptz not null default now(),
  revoked boolean not null default false
);
create index shares_owner on public.scenario_shares(owner_id);
alter table public.scenario_shares enable row level security;
create policy shares_self on public.scenario_shares for select to authenticated
  using (owner_id=(select auth.uid()) and exists(select 1 from public.app_members m where m.user_id=(select auth.uid()) and m.active));
revoke all on public.scenario_shares from anon, authenticated;
-- Share tokens and snapshots are read through authenticated API or bearer-link lookup only.

create table public.app_settings (key text primary key, value jsonb not null);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;

-- Single-use invite codes, stored only as SHA-256 hashes. claim_user_id lets an
-- existing account set its email, username and password without losing its data.
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  created_by uuid references public.app_members(user_id),
  claim_user_id uuid references public.app_members(user_id),
  label text check (char_length(label) <= 60),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.app_members(user_id),
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);
create index invites_created_by on public.invites(created_by);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;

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
  -- Sharing choices, applied by scenario-api before anything is sent.
  hide_name boolean not null default false,
  hide_notes boolean not null default false,
  hide_numbers boolean not null default false,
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

-- Dedupes Community “new model” emails if the same case is republished soon.
create table public.community_publish_notices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_members(user_id),
  case_id text not null check (char_length(case_id) between 1 and 100),
  publication_id uuid not null,
  sent_at timestamptz not null default now()
);
create index community_publish_notices_recent
  on public.community_publish_notices(owner_id, case_id, sent_at desc);
alter table public.community_publish_notices enable row level security;
revoke all on public.community_publish_notices from anon, authenticated;

grant all on public.app_members, public.scenario_workspaces, public.scenario_shares, public.app_settings, public.invites, public.scenario_publications, public.community_publish_notices to service_role;
