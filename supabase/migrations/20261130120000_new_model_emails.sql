-- "New model shared" emails. Each member can turn them off (on by default).
-- model_announcements records which cases have already been announced, so
-- making a case private and sharing it again never emails everyone twice.
-- Service-only, like scenario_publications.
alter table public.app_members
  add column notify_new_models boolean not null default true;

create table public.model_announcements (
  owner_id uuid not null references public.app_members(user_id),
  case_id text not null check (char_length(case_id) between 1 and 100),
  sent_at timestamptz not null default now(),
  recipients integer not null default 0 check (recipients >= 0),
  primary key (owner_id, case_id)
);
create index model_announcements_recent on public.model_announcements(owner_id, sent_at desc);
alter table public.model_announcements enable row level security;
revoke all on public.model_announcements from anon, authenticated;
grant all on public.model_announcements to service_role;

-- Cases shared before this change count as announced, so changing their
-- sharing settings later does not email everyone about an old model.
insert into public.model_announcements (owner_id, case_id, sent_at)
select owner_id, case_id, published_at from public.scenario_publications
on conflict do nothing;
