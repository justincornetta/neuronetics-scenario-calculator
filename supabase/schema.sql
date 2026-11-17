-- All exposed tables use RLS. Clients may read their own rows; writes go through
-- scenario-api, which validates membership, ownership, payload and revision.
create table public.app_members (
  user_id uuid primary key references auth.users(id),
  email text not null unique,
  role text not null default 'member' check (role in ('owner','member')),
  active boolean not null default true,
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

grant all on public.app_members, public.scenario_workspaces, public.scenario_shares, public.app_settings to service_role;
