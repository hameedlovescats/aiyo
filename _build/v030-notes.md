# v030 notes (13 Nov 2026): security audit and fixes, photo location for the team, voice notes, corrections, legal wording

## Security audit
Every endpoint was read line by line and attacked: 55 automated attacks in `_build\test022\sec030.js`, plus 19 safe probes on the live site in `_build\test_v030_live.js`. All pass.

### Fixed
- **Uploads were trusted by what the browser said they were.** An HTML page named photo.jpg with type image/jpeg was accepted.
  - Now every file is identified from its first bytes (`pages\lib\files.js`).
  - Anything unrecognised is refused, and the stored type and file name come from the real content.
  - Voice notes were not checked at all; now they must really be audio.
- **Crashes on odd input:**
  - a broken cookie (`%E0%A4%A`) or an `Origin: null` header made some endpoints throw an error.
  - Any database failure showed Cloudflare's error page.
  - New `functions\api\_middleware.js` turns any error into a plain JSON message, refuses bodies over 64 KB (except the complaint form), and marks every API reply nosniff / no-store / same-origin / noindex.
- **Bot check:** a pass that Cloudflare reported as made on "example.com" (its test keys) was accepted on the live site. Now only on this computer.
- **Complaint form without an Origin header** was accepted (scripts don't send one). Now refused, like the other forms.

### Already sound (confirmed by the attacks)
- Team and admin data refused to strangers (401) and ordinary accounts (403).
- An ordinary account can't make itself admin or change a complaint.
- Guessed tracking or claim codes reveal nothing; made-up session cookies are refused.
- Search text can't break the database query.
- File-path tricks get 404.
- Forms from other websites are refused.
- Code guessing is blocked after 6 tries, sign-in emails after 3, complaints after 15 an hour.
- Code hidden in a complaint shows as text on the team screen and never runs.
- Files are served sandboxed.

## Photo location (Hameed: "we know where the photo was taken")
- `pages\lib\strip.js` now reads the GPS position from JPEG, PNG, WebP, HEIC/HEIF/AVIF (iPhone) photos and MP4/MOV/3GP videos.
- It saves the position in `complaint_media.gps_lat/gps_lng` (SQL `005_photo_location.sql`, run in Supabase on 13 Nov), then removes it from the stored file.
- The team screen shows "Where the photo was taken" with an OpenStreetMap link.
- Never posted. The privacy page says so.

## Voice notes
- Home form: the "Record a voice note instead" button is now a microphone icon. The text stays for screen readers.
- The logo pop-up (complaint slip) has a microphone too. A voice note alone is enough to send. Recording stops when the slip closes, and is capped at 10 minutes.

## Legal changes
- **Privacy page:**
  - New photo-location wording.
  - Data protection law wording corrected: most duties start 1 Jan 2027; the rights part (Part II) has no start date yet; aiyo offers the rights now.
  - The location is deleted together with the photo.
- **Terms:**
  - Human review before posting; faces and number plates covered; no accusations of crimes; every decision recorded.
  - New "Examples on this site" section (the home page examples are illustrations).
  - Corrections: aim for 24 hours for urgent, 3 working days otherwise; offices can add a reply.
- **New corrections page** (`/correction`, `site\correction.html` + `correction.js` + `/api/correction`):
  - Choose "Correct a mistake", "Add a reply" or "Take it down"; there's an "Urgent" box.
  - Requests land in the team queue as "Correction request" (or "— URGENT").
  - "Corrections" link in every footer; "Something wrong in this guide? Tell us" on every guide.

## Trademark check (13 Nov)
- **Sri Lanka's own register** (NIPO, nipo.lk.wipo.net, 276,575 trademark records up to 30 Oct 2026): "aiyo" → no results.
- **WIPO Global Brand Database:** 35 "AIYO" marks elsewhere; none filed in Sri Lanka, none international. Examples:
  - Indonesia (finance/software, pending)
  - France (software/services, registered 2018)
  - Germany, Japan, UK, India, Brazil and others in unrelated goods
- Not a legal clearance; a lawyer should confirm before registering the name.

## Load and capacity
`_build\load_test.js`, from the laptop to the live site, no errors:

| What | Requests | At once | Median | 95% under |
|---|---|---|---|---|
| Home page | 1,500 | 150 | 74 ms | 1.4 s |
| A guide | 1,000 | 150 | 109 ms | 263 ms |
| Scripts and styles | 1,500 | 200 | 310 ms | 1.7 s |
| /api/me | 400 | 80 | 45 ms | 78 ms |

The slow tails come from the laptop's own connection. Pages and files come from Cloudflare's network, which is free and unlimited for static files.

**The real limits for 10,000–100,000 people:**
- **Cloudflare Workers free plan:** 100,000 server requests a day, shared by all /api calls. Every app open makes one; every complaint makes one. Workers Paid (US$5 a month) gives 10 million a month.
- **Supabase free plan:**
  - 500 MB database, 5 GB a month of data out, 50,000 monthly active sign-ins.
  - It pauses after a week with no activity.
  - Pro is US$25 a month.
- **Cloudflare R2 free plan:** 10 GB of files.

## Home page speed
Lighthouse 68 (phone, slowed CPU). FCP 1.2 s, LCP 3.0 s, CLS 0; total blocking 1.5 s. The cost is the animated island map drawing at start-up and the scroll animations. Not changed in v030 (risk of breaking the story); a separate pass is suggested.

## Files
- **New:**
  - `pages\lib\files.js`
  - `pages\functions\api\_middleware.js`, `pages\functions\api\correction.js`
  - `site\correction.html`, `site\correction.js`
  - `_build\v030.py`, `_build\v030-styles.css`, `_build\supabase\005_photo_location.sql`
  - `_build\test022\sec030.js`, `_build\test022\v030ui.js`, `_build\test_v030_live.js`, `_build\load_test.js`
- **Replaced** (old copies in `_build\backup-v030\direct`):
  - `pages\lib\auth.js`, `pages\lib\strip.js`
  - `pages\functions\api\complaint.js`, `pages\functions\api\team\complaint\[ref].js`
  - `site\fab.js`, `site\app\app.js`, `site\app\i18n.js`, `site\app\sw.js`, `site\app\index.html`
  - `_build\test022\server.mjs`, `_build\test022\e2e.js`
- **Patched** (originals in `_build\backup-v030`):
  - `index.html`, `privacy.html`, `terms.html`, `guides.html`
  - 104 guides, `guide_template.html`, `styles.css`, `make_deploy.py`
