-- aiyo: complaints database, version 1 (2026-11-11)
-- 10:55 edit (Claude): voice-only complaints allowed (has_voice), and audio files as their own kind.
-- Everything here is private. Row-level security is on and there are no public rules, so the
-- website and app cannot read or write these tables directly. A server-side function (next step)
-- checks each submission, writes it here, and hands out one-time upload links for Cloudflare R2.
-- Photos, voice notes and documents live in R2 (bucket aiyo-complaints); this database only keeps
-- their addresses. Contact details sit in their own table so the team can work on complaints
-- without seeing who sent them.

-- A case groups many complaints about the same problem (e.g. 300 reports of one broken light).
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null check (char_length(title) <= 200),
  category text,
  district text,
  office text,
  status text not null default 'open'
    check (status in ('open', 'posted', 'office_replied', 'fixed', 'closed')),
  complaint_count integer not null default 0,
  fixed_at timestamptz
);

-- One row per complaint, as sent from the website, the app or WhatsApp.
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  channel text not null default 'web' check (channel in ('web', 'app', 'whatsapp')),
  what text check (what is null or char_length(what) <= 5000),          -- "What happened?" (may be empty if a voice note was sent)
  has_voice boolean not null default false,                             -- a voice note is attached
  place text check (char_length(place) <= 300),                         -- "Where?"
  language text check (language in ('si', 'ta', 'en')),
  confirmed_true boolean not null default false,                        -- the "this is true" tick box
  status text not null default 'new'
    check (status in ('new', 'reviewing', 'approved', 'posted', 'rejected', 'duplicate')),
  category text,
  district text,
  office text,
  guide_id text,                                                        -- e.g. 'g07' if sent from a guide page
  case_id uuid references public.cases (id) on delete set null,
  review_note text,
  constraint complaint_has_content check (char_length(coalesce(what, '')) >= 10 or has_voice)
);

-- Optional phone number or email, kept apart from the complaint itself.
create table if not exists public.complaint_contacts (
  complaint_id uuid primary key references public.complaints (id) on delete cascade,
  contact text not null check (char_length(contact) <= 120),
  created_at timestamptz not null default now()
);

-- Photos, videos, voice notes and documents. The file itself is in R2 under r2_key.
create table if not exists public.complaint_media (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints (id) on delete cascade,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('photo', 'video', 'voice', 'audio', 'document')),
  r2_key text not null unique,
  mime_type text,
  size_bytes bigint check (size_bytes between 0 and 52428800),         -- 50 MB per file
  uploaded boolean not null default false
);

create index if not exists complaints_status_created_idx on public.complaints (status, created_at desc);
create index if not exists complaints_case_idx on public.complaints (case_id);
create index if not exists complaint_media_complaint_idx on public.complaint_media (complaint_id);

-- Lock everything down.
alter table public.cases enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_contacts enable row level security;
alter table public.complaint_media enable row level security;
revoke all on public.cases, public.complaints, public.complaint_contacts, public.complaint_media from anon, authenticated;
