-- Sharing choices: hide the member's name, their row notes, or every number
-- except the target price. Additive with false defaults, so existing shared
-- cases keep showing exactly what they show today. scenario-api applies these
-- before anything is sent to other members.
alter table public.scenario_publications
  add column hide_name boolean not null default false,
  add column hide_notes boolean not null default false,
  add column hide_numbers boolean not null default false;
