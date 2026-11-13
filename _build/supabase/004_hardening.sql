-- aiyo 004 (2026-11-12, Claude): security hardening after the Supabase Security Advisor. Safe to run more than once.
-- Only the server (Pages Functions, secret key) talks to the database. The public API roles get nothing.

-- 1. the sign-up trigger function can't be called through the API (Advisor: "Public/Signed-in users can execute SECURITY DEFINER function")
revoke execute on function public.aiyo_new_user() from public, anon, authenticated;

-- 2. nothing in the public schema is reachable with the public (anon) or signed-in (authenticated) API roles,
--    now or for tables added later. Row level security already blocked them; this also hides the table list.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- 3. attempt counter for rate limits (sign-in emails, codes, complaints)
create table if not exists public.rate_hits (
  id bigint generated always as identity primary key,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_key_at_idx on public.rate_hits (key, at);
alter table public.rate_hits enable row level security;
revoke all on public.rate_hits from anon, authenticated;

notify pgrst, 'reload schema';
