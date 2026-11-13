-- aiyo 005 (2026-11-13, Claude): where a photo or video was taken (v030). Safe to run more than once.
-- The server reads the location saved inside a photo or video when it arrives, keeps it here for the aiyo team
-- (to check where the problem is), and removes it from the stored file. It is never posted.
alter table public.complaint_media add column if not exists gps_lat double precision;
alter table public.complaint_media add column if not exists gps_lng double precision;
alter table public.complaint_media drop constraint if exists complaint_media_gps_check;
alter table public.complaint_media add constraint complaint_media_gps_check
  check ((gps_lat is null and gps_lng is null) or (gps_lat between -90 and 90 and gps_lng between -180 and 180));
-- still closed to the public API roles (as in 004)
revoke all on public.complaint_media from anon, authenticated;
notify pgrst, 'reload schema';
