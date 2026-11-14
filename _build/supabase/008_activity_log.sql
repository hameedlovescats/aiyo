-- aiyo 008 (2026-11-14, Claude): the activity log for the admin dashboard (v033). Safe to run more than once.
-- One row per action on aiyo! (a complaint sent, a sign-in, a team member opening a complaint or a file, a role change …).
-- Kept: the time, the account (or "anonymous"), the action, what it was about (a complaint ref or an account id),
-- a keyed hash of the IP address (it can't be turned back into the address), the country and "browser · system".
-- Not kept: passwords, codes, links, cookies, complaint text, contact details, exact locations, or public page views.
-- Rows are deleted after 12 months (the server does this as it goes). Private: row level security on, no public rules.

create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references auth.users (id) on delete set null,
  actor_role text check (actor_role is null or char_length(actor_role) <= 40),
  action text not null check (char_length(action) <= 60),
  target_type text check (target_type is null or char_length(target_type) <= 20),
  target_ref text check (target_ref is null or char_length(target_ref) <= 64),
  detail jsonb not null default '{}'::jsonb check (pg_column_size(detail) <= 4000),
  ip_hash text check (ip_hash is null or char_length(ip_hash) <= 32),
  country text check (country is null or char_length(country) <= 8),
  agent text check (agent is null or char_length(agent) <= 60)
);
create index if not exists activity_log_at_idx on public.activity_log (at desc);
create index if not exists activity_log_actor_idx on public.activity_log (actor_id, id desc);
create index if not exists activity_log_target_idx on public.activity_log (target_ref, id desc);
create index if not exists activity_log_action_idx on public.activity_log (action, id desc);

alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon, authenticated;
notify pgrst, 'reload schema';
