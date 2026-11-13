-- aiyo 003 (2026-11-12, Claude): accounts, roles and complaint tracking (v022). Safe to run more than once.
-- Everything stays private: row level security on, no public rules. Only the server (Pages Functions, secret key) reads and writes.

-- 1. one profile per signed-in person, with a role
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text,
  role text not null default 'public' check (role in ('public', 'team', 'admin')),
  created_at timestamptz not null default now()
);
create index if not exists profiles_email_idx on public.profiles (email);
create index if not exists profiles_role_idx on public.profiles (role);

-- new sign-ins get a profile automatically (role 'public')
create or replace function public.aiyo_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, lower(new.email), coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists aiyo_on_auth_user_created on auth.users;
create trigger aiyo_on_auth_user_created after insert on auth.users for each row execute function public.aiyo_new_user();
-- people who already signed in before this ran
insert into public.profiles (id, email, name)
select id, lower(email), coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name') from auth.users
on conflict (id) do nothing;

-- 2. complaints: who sent it (if signed in), a hashed claim secret (if not), the short reference, a note for the sender
alter table public.complaints add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.complaints add column if not exists claim_hash text;
alter table public.complaints add column if not exists public_note text check (public_note is null or char_length(public_note) <= 500);
alter table public.complaints add column if not exists updated_at timestamptz not null default now();
alter table public.complaints add column if not exists ref text generated always as (upper(left(replace(id::text, '-', ''), 8))) stored;
create index if not exists complaints_ref_idx on public.complaints (ref);
create index if not exists complaints_user_idx on public.complaints (user_id);
-- statuses: new -> reviewing -> approved -> posted -> fixed (or rejected / duplicate)
alter table public.complaints drop constraint if exists complaints_status_check;
alter table public.complaints add constraint complaints_status_check
  check (status in ('new', 'reviewing', 'approved', 'posted', 'fixed', 'rejected', 'duplicate'));

-- 3. history: every status change by the team
create table if not exists public.complaint_events (
  id bigint generated always as identity primary key,
  complaint_id uuid not null references public.complaints (id) on delete cascade,
  status text not null,
  note text check (note is null or char_length(note) <= 2000),
  by_user uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists complaint_events_complaint_idx on public.complaint_events (complaint_id, created_at);

-- 4. lock down
alter table public.profiles enable row level security;
alter table public.complaint_events enable row level security;
revoke all on public.profiles, public.complaint_events from anon, authenticated;
notify pgrst, 'reload schema';

-- 5. AFTER you have signed in to aiyo! once, make yourself the first admin (put your sign-in email in):
-- update public.profiles set role = 'admin' where email = 'you@example.com';
