-- Community publication emails: per-member opt-out (default on) and a
-- service-only notice log so the same case cannot spam members if it is
-- unpublished and republished within a day. Emails are sent only by
-- scenario-api via Resend; this table never holds message bodies.
alter table public.app_members
  add column notify_community_publish boolean not null default true;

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
grant all on public.community_publish_notices to service_role;
