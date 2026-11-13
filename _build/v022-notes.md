# v022 - 12 Nov 2026 - Sign-in, the aiyo team's screens, and the desktop app

## What's new
- **Sign-in is optional.** Anyone can still report without an account.
  - Signing in shows your complaints, with live status, on every phone and computer you use.
  - Complaints this device sent before signing in are linked to the account automatically.
- **Roles** (public.profiles.role):
  - public: everyone, the default
  - team: reviews complaints and changes their status
  - admin: everything team can do, plus managing who is on the team
- **Live status for everyone.** When a complaint is sent without an account, the phone gets a secret "claim". The database keeps only its hash.
  The phone uses the claim to follow its own complaints (/api/track), and nobody else can look them up.
- **Team screens** (/app/#/team, team and admins only):
  - queue by status (New, Checking, Approved, Posted, Fixed, Rejected, Duplicate) with counts and search
  - each complaint shows its text, place, contact, photos/videos/voice notes (streamed from private R2, team only) and history
  - moving a status writes a history entry
  - "Note for the sender" shows in their app; "Internal note" stays with the team
- **Members** (/app/#/members, admins only): give someone the team or admin role. They must sign in once first.
- **Desktop:** the same app at /app/ gets a left sidebar on screens 900px and wider:
  - Report button on top, then Home, Guides, Mine, Near me, Team, Profile
  - two-column Home, a list-plus-detail split for Mine and Team, 4-column guide cards
  - desktop skips the phone install page
- **Website:** "Open the app" pill in the header on every page. Between 900 and 1080px, "Why nothing changes" hides to make room. Stylesheet stamped 022.

## How sign-in works
- Sign-in runs entirely on the server (Pages Functions). The browser never sees a Supabase key.
- The session lives in two HttpOnly cookies, aiyo_at and aiyo_rt, that page scripts can't read.
- **Email:** /api/auth/email (with the bot check) asks Supabase to email a sign-in link (PKCE).
  - The link only works in the browser that asked for it.
  - /api/auth/verify also accepts a 6-digit code, for when the email template includes one (needs custom SMTP).
- **Google:** /api/auth/google, then /api/auth/callback (PKCE). Hidden until AUTH_GOOGLE = "1".
- **Switches** in pages\wrangler.toml:
  - AUTH_READY = "1" (on since 12 Nov)
  - AUTH_GOOGLE = "0"
  - With AUTH_READY "0" the app shows nothing about accounts.

## Supabase (done by Claude in Hameed's dashboard, with his OK)
- Ran _build\supabase\003_accounts.sql:
  - profiles table plus a trigger that creates a profile for each new user
  - complaints gets user_id, claim_hash, public_note, updated_at and a generated ref column
  - status list extended with fixed
  - complaint_events table
  - RLS on, no public access
- Auth > URL Configuration:
  - Site URL is now https://aiyo-lk.pages.dev (was http://localhost:3000)
  - Redirect URL https://aiyo-lk.pages.dev/api/auth/callback added
- Not changed: email provider (already on), sign-ups allowed, "Confirm email" on.

## Still needed (Hameed)
1. **Who can get the email.** Supabase's built-in email only sends to members of the Supabase organisation.
   Right now that is hameedhudha7@gmail.com only, so buildsbyhameed+aiyo@gmail.com won't get one.
   Either sign in with hameedhudha7@gmail.com, or invite the other address to the Supabase organisation.
2. **First admin.** After signing in once, run in the Supabase SQL editor (or ask Claude):
   `update public.profiles set role = 'admin' where email = 'YOUR SIGN-IN EMAIL';`
3. **Public email sign-in** needs custom SMTP (a free Resend or Brevo account) in Supabase > Authentication > Emails > SMTP Settings.
   Then edit the "Magic link or OTP" and "Confirm sign up" templates to include {{ .Token }}, so people can type the code.
   That also matters for iPhone: an installed app on iPhone doesn't share cookies with Safari, so links opened from Mail sign in Safari, not the app.
4. **Google sign-in (later):**
   - Google Cloud > OAuth client (web). Authorised redirect URI: https://yqkvucfqhmtmrbtoepag.supabase.co/auth/v1/callback
   - Paste the ID and secret in Supabase > Authentication > Providers > Google.
   - Set AUTH_GOOGLE = "1" and deploy.

## Tests
- _build\test022\server.mjs runs the real Pages Functions against a fake Supabase, Turnstile and R2.
- _build\test022\e2e.js: 29 steps, all passed. Covered:
  - desktop opens straight to the app
  - anonymous report saves category, district, channel and claim hash
  - email code sign-in; a wrong code is refused
  - HttpOnly cookies
  - the earlier complaint gets linked to the account
  - team API refuses non-team users
  - team queue, detail with media, Posted with a note
  - media refused to strangers
  - the person sees the status and the note
  - members page
  - sign out
  - phone tracks an anonymous complaint; a wrong claim gets nothing
  - with sign-in off, nothing about accounts shows
- Live: _build\test_v022_live.js and _build\test022\live_auth_check.js passed:
  - sign-in on
  - the real-database tracking query works
  - email without a bot check is refused
  - strangers get 401 from team and account routes
- Backups: _build\backup-v022 (complaint.js, the v021 app, pages patched by v022.py).
