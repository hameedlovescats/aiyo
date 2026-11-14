-- aiyo 007 (2026-11-14, Claude): file details, evidence level, the public feed and "Still not fixed" updates (v032).
-- Run AFTER 006_evidence_review.sql (reasons for missing evidence and the human review assessment live there).
-- Safe to run more than once. Everything stays private to the public API roles: only the server (secret key) reads
-- and writes, and the public feed only ever shows the fields the team writes for the public.

-- 1. complaints: evidence level, the public wording the team writes, the office's reply, where the dot goes on the map
alter table public.complaints add column if not exists evidence_level text;
alter table public.complaints drop constraint if exists complaints_evidence_level_check;
alter table public.complaints add constraint complaints_evidence_level_check check (evidence_level is null or evidence_level in ('A', 'B', 'C'));
alter table public.complaints add column if not exists follow_of uuid references public.complaints (id) on delete cascade;
alter table public.complaints add column if not exists public_text text check (public_text is null or char_length(public_text) <= 600);
alter table public.complaints add column if not exists public_place text check (public_place is null or char_length(public_place) <= 200);
alter table public.complaints add column if not exists office_reply text check (office_reply is null or char_length(office_reply) <= 600);
alter table public.complaints add column if not exists posted_at timestamptz;
alter table public.complaints add column if not exists map_lat double precision;
alter table public.complaints add column if not exists map_lng double precision;
alter table public.complaints drop constraint if exists complaints_map_check;
alter table public.complaints add constraint complaints_map_check
  check ((map_lat is null and map_lng is null) or (map_lat between 5 and 10.5 and map_lng between 79 and 82.5));
create index if not exists complaints_feed_idx on public.complaints (status, posted_at desc) where follow_of is null;
create index if not exists complaints_follow_idx on public.complaints (follow_of);

-- 2. files: when and where it was taken, the camera, editing software, the aiyo camera's record, fingerprints,
--    and whether the team chose to show it with the post
alter table public.complaint_media add column if not exists taken_at timestamptz;
alter table public.complaint_media add column if not exists camera text check (camera is null or char_length(camera) <= 80);
alter table public.complaint_media add column if not exists software text check (software is null or char_length(software) <= 80);
alter table public.complaint_media add column if not exists in_app boolean not null default false;
alter table public.complaint_media add column if not exists sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$');
alter table public.complaint_media add column if not exists dhash text check (dhash is null or dhash ~ '^[0-9a-f]{16}$');
alter table public.complaint_media add column if not exists evidence_level text check (evidence_level is null or evidence_level in ('A', 'B', 'C'));
alter table public.complaint_media add column if not exists meta jsonb;
alter table public.complaint_media add column if not exists public boolean not null default false;
create index if not exists complaint_media_sha_idx on public.complaint_media (sha256) where sha256 is not null;
create index if not exists complaint_media_dhash_idx on public.complaint_media (dhash) where dhash is not null;

-- 3. still closed to the public API roles
revoke all on public.complaints, public.complaint_media from anon, authenticated;
notify pgrst, 'reload schema';
