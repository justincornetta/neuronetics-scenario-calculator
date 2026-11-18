-- Phase 2: username + password accounts with one-time recovery codes and
-- owner-created invite codes. No email is collected from members.
alter table public.app_members alter column email drop not null;
alter table public.app_members add column username text unique
  check (username ~ '^[a-z0-9_]{3,24}$');

-- Recovery codes and lockout counters are service-only: never readable by clients.
create table public.account_recovery (
  user_id uuid primary key references public.app_members(user_id),
  code_hash text not null,
  created_at timestamptz not null default now(),
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz
);
alter table public.account_recovery enable row level security;
revoke all on public.account_recovery from anon, authenticated;

-- Single-use invite codes, stored only as SHA-256 hashes. claim_user_id lets an
-- existing (email-based) account choose a username without losing its data.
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

-- Phase 2 replaces read-only share links; Phase 3 publishing will supersede them.
update public.scenario_shares set revoked = true where not revoked;

grant all on public.account_recovery, public.invites to service_role;
