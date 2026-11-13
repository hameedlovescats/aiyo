-- aiyo 002 (2026-11-11, Claude): the live tables were created from the first version of 001 (without voice-only
-- complaints). This brings them in line with 001 as it is now. Safe to run more than once.
alter table public.complaints add column if not exists has_voice boolean not null default false;
alter table public.complaints alter column what drop not null;
alter table public.complaints drop constraint if exists complaints_what_check;
alter table public.complaints add constraint complaints_what_check check (what is null or char_length(what) <= 5000);
alter table public.complaints drop constraint if exists complaint_has_content;
alter table public.complaints add constraint complaint_has_content check (char_length(coalesce(what, '')) >= 10 or has_voice);
alter table public.complaint_media drop constraint if exists complaint_media_kind_check;
alter table public.complaint_media add constraint complaint_media_kind_check check (kind in ('photo', 'video', 'voice', 'audio', 'document'));
notify pgrst, 'reload schema';
