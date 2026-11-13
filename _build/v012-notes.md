
## v012: the complaint form really sends (2026-11-11)
- **Live:** https://aiyo-lk.pages.dev. The complaint form now saves complaints, and it was tested end to end.
- **How a complaint flows:**
  1. A browser form, with a Cloudflare Turnstile bot check ("aiyo complaints", Managed mode, aiyo-lk.pages.dev only), posts to /api/complaint.
  2. The Pages Function (D:\AIYO\pages\functions\api\complaint.js) handles it:
     - It checks the bot test, the fields (at least a sentence, or a voice note; the "true" tick box; up to 6 files; 50 MB per file; 90 MB in total) and that the request came from this site.
     - It saves the complaint in Supabase. The contact goes in a separate table.
     - It saves the files in R2 (aiyo-complaints) at complaints/YYYY/MM/<id>/n-kind.ext.
     - It replies with an 8-character reference.
- **Supabase (project aiyo):**
  - Tables from _build\supabase\001_complaints.sql: cases, complaints, complaint_contacts, complaint_media.
  - Row level security is on with no public rules; anon has no access.
  - 002_voice_only.sql updated the live tables: has_voice was added, and complaints can be voice-only.
- **Secrets** (SUPABASE_SECRET_KEY, TURNSTILE_SECRET_KEY) were set by Hameed in Cloudflare and are never in files. SUPABASE_URL and the R2 binding are in D:\AIYO\pages\wrangler.toml.
- **Security headers:** the other assistant's stricter set, with the Turnstile script and frame allowed. camera=() and geolocation=() are off; the microphone is allowed for voice notes. A CSP is now on.
- **Deploying now uses Wrangler** (signed in on this laptop):
  1. `python D:\AIYO\_build\make_deploy.py`
  2. `cd D:\AIYO\pages`, then `npx wrangler pages deploy --branch main`
  3. `python D:\AIYO\_build\check_live.py`, then `python D:\AIYO\_build\check_api.py`
- **Tests:**
  - GET is refused (405), a request without the bot check is refused (400), and a request from another site is refused (403).
  - A real form send from Opera returned reference 1F5B099C. The row and photo row were in Supabase, and the 74-byte photo was in R2. The test was then deleted from both, and R2 is empty.
  - The temporary /api/selftest was used for this and then removed (kept at _build\selftest.js.disabled).
- **Found during setup:** another assistant had created the Supabase tables from an earlier version of 001 while I was working, so "create if not exists" skipped them. 002 fixed this. Only one assistant should work on Supabase or Cloudflare at a time.
- **Not done yet:** a review screen for the team, notifications when a complaint arrives, privacy policy/terms, and the health-check fixes (favicon, https immigration links, lighter home page on phones).
