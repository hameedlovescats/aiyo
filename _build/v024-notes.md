# v024 notes (12 Nov 2026): security hardening and UI/UX audit fixes

Full audit report: `_build\audit-2026-11-12.md`

## What changed
- **Database:** `supabase\004_hardening.sql` (ran, verified).
  - The sign-up trigger function can't be called through the API.
  - The anon and authenticated roles get nothing in `public`, now or for tables added later.
  - New `rate_hits` table.
- **Server (`pages\lib\auth.js`, `functions\api\*`):**
  - Rate limits: sign-in emails (5 per IP, 3 per address per 10 min), code checks (6 per address, 20 per IP per 15 min), complaints (15 per IP per hour).
  - The bot check must be solved on aiyo's own hostname.
  - SVG, HTML and XML uploads are refused.
  - Team file viewer sends files sandboxed; anything that isn't a picture, video or audio is a download.
  - `POST /api/my/delete` deletes the signed-in account (admins can't delete themselves).
  - Emails are masked in logs.
- **Browser (`make_deploy.py` → `_headers`):**
  - No `'unsafe-inline'` for scripts: each inline script is allowed by its sha256 fingerprint, computed at build time.
  - Added COOP same-origin, CORP same-site, X-Permitted-Cross-Domain-Policies none, HSTS includeSubDomains, upgrade-insecure-requests, manifest-src/worker-src 'self'.
- **App:**
  - `<main>` landmark, tap targets at least 44px.
  - Welcome now goes straight to Home, with a small install card there instead of a second full screen.
  - Profile → Delete my account.
  - Cache `aiyo-app-024`.
- **Website:** privacy page covers accounts, sign-in cookies, the private claim code, Brevo and account deletion.

## Bug caught before going live
`_headers` came out empty: the build opened it for writing before reading it. Fixed by `v024_fix_headers.py`; rebuilt and re-checked.

## Tests
- e2e 29/29 against the fake server.
- Security tests 9/9: code guessing stops, email cap, other-site POSTs refused, SVG refused, forged cookies refused, deletion works.
- `leak_check.py` clean.
- `test_v024_live.js` ALL PASSED on https://aiyo-lk.pages.dev.

## Still open (needs Hameed)
- **Brevo:** reply with the SMTP login. Claude then fills Supabase SMTP; Hameed pastes the SMTP key himself. After that, switch the email templates to the 6-digit code.
- **Accounts:**
  - Accept the Supabase Owner invite for buildsbyhameed+aiyo@gmail.com.
  - Sign in to the app once, then run the admin SQL.
- **2FA** on Supabase, Cloudflare, GitHub, Google, Meta, TikTok and Brevo.
- **Later:**
  - own domain (unlocks Cloudflare WAF rate rules)
  - backups
  - native-speaker check of Sinhala/Tamil
  - Google sign-in
