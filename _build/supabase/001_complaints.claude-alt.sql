-- aiyo: complaint storage, version 1 (2026-11-11)
-- Three private tables. The public website never reads or writes them directly:
-- only the aiyo server code (Cloudflare Pages Function, using the secret key) can.
-- Row level security is on with no policies, so the public/anon key gets nothing.

create table if not exists public.complaints (
  id            uuid primary key default gen_random_uuid(),
  ref           text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  created_at    timestamptz not null default now(),
  source        text not null default 'web' check (source in ('web', 'app', 'whatsapp', 'other')),
  what          text check (what is null or char_length(what) <= 5000),
  where_text    text check (where_text is null or char_length(where_text) <= 300),
  has_voice     boolean not null default false,
  says_true     boolean not null default false,
  status        text not null default 'new'
                check (status in ('new', 'reviewing', 'approved', 'posted', 'rejected', 'duplicate', 'fixed')),
  district      text,
  office        text,
  category      text,
  language      text,
  case_id       uuid,
  constraint complaint_has_content check (char_length(coalesce(what, '')) >= 10 or has_voice)
);

-- contact details kept apart from the complaint, so the complaint can be shared without them
create table if not exists public.complaint_contacts (
  complaint_id  uuid primary key references public.complaints(id) on delete cascade,
  contact       text not null check (char_length(contact) <= 200),
  created_at    timestamptz not null default now()
);

-- one row per photo / video / voice note / document; the file itself lives in Cloudflare R2 (bucket aiyo-complaints)
create table if not exists public.complaint_files (
  id            uuid primary key default gen_random_uuid(),
  complaint_id  uuid not null references public.complaints(id) on delete cascade,
  r2_key        text not null unique,
  kind          text not null check (kind in ('photo', 'video', 'voice', 'audio', 'document')),
  mime          text,
  bytes         bigint check (bytes >= 0 and bytes <= 52428800),
  created_at    timestamptz not null default now()
);

create index if not exists complaints_created_idx on public.complaints (created_at desc);
create index if not exists complaints_status_idx  on public.complaints (status);
create index if not exists complaint_files_c_idx  on public.complaint_files (complaint_id);

alter table public.complaints         enable row level security;
alter table public.complaint_contacts enable row level security;
alter table public.complaint_files    enable row level security;

revoke all on public.complaints, public.complaint_contacts, public.complaint_files from anon, authenticated;
