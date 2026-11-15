# v036 - 2026-11-15: aiyo! becomes aiyoo!, new address, new contact, no personal name

Hameed: "make aiyo! into aiyoo! change literally everything that's needed; change the emails from builds by hameed to
builds by wess + aiyoo; all social medias, the contact, everything; my name shouldn't be put anywhere; completely anonymous
to the public." Answers: buildsbywess@gmail.com already exists; move the address to aiyoo-lk.pages.dev.

## Name
- Every visible "aiyo" became "aiyoo" (aiyo! -> aiyoo!, AIYO -> AIYOO, Aiyo -> Aiyoo): website (all pages, 104 guides,
  legal pages, menus, footer, structured data, page titles, social cards), the app in English/Sinhala/Tamil, the logo pop-up,
  the camera ("aiyoo camera"), server messages, install name (site.webmanifest, app titles), guide template and builder.
  1,276 words in 140 files (_build/rename_v036.py).
- Kept on purpose (code names people never see; changing them would sign everyone out or lose drafts): localStorage
  "aiyo.*", IndexedDB "aiyo", cookies aiyo_at/aiyo_rt/aiyo_pkce, cache names, consent key, R2 bucket aiyo-complaints,
  window.AIYO_*, the D:\AIYO folder. The Sinhala and Tamil exclamations (අයියෝ!, ஐயோ!) are the word itself and stay.
- Structured data alternateName adds "aiyoo Sri Lanka" and the old "aiyo!" so searches for the old name still find it.
- og.jpg (the share picture) redrawn with "aiyoo!" in the same font, size and place (Gemunu Libre 800, fitted to the old one).
- Existing team records keep "aiyo camera" in old file details; new ones say "aiyoo camera".

## Contact and anonymity
- buildsbyhameed+aiyo@gmail.com -> buildsbywess+aiyoo@gmail.com everywhere (131 places: every page footer, guides,
  structured data, the app's Me screen, legal pages). No "Hameed" anywhere in the site, app or server code (checked).
- Sign-in emails (Supabase SMTP via Brevo): sender name "aiyoo!"; both templates (sign-in code, first sign-in) say aiyoo!
  and link to aiyoo-lk.pages.dev. New Brevo sender "aiyoo <buildsbywess+aiyoo@gmail.com>" added and verified by Hameed;
  Supabase now sends from buildsbywess+aiyoo@gmail.com.
- Google sign-in is off (AUTH_GOOGLE=0), so no Google consent screen shows anyone's email.
- Social profiles (only Hameed can change these): TikTok name "aiyo!" and bio link; Instagram website link (phone app only);
  Facebook Page name "Aiyo" and its link.

## Address
- New Cloudflare Pages project aiyoo-lk -> https://aiyoo-lk.pages.dev (wrangler pages project create). wrangler.toml
  name = aiyoo-lk; make_deploy SITE_URL; QR code on /download remade (decodes to https://aiyoo-lk.pages.dev/app/#/install).
- Hameed pasted the two server keys into the new project (SUPABASE_SECRET_KEY, TURNSTILE_SECRET_KEY); redeployed.
  Checked live: /api/map reads the database; a real bot-check token from the new address passes (POST with an empty
  complaint returned the "tell us what happened" message, so nothing was saved).
- Turnstile widget renamed "aiyoo complaints", hostname aiyoo-lk.pages.dev added (old one kept for now).
- Supabase Auth: Site URL = https://aiyoo-lk.pages.dev; redirect https://aiyoo-lk.pages.dev/api/auth/callback added.
- Old project aiyo-lk now serves only _build/redirect-old: every path 301 to the same path on aiyoo-lk.pages.dev
  (checked: /, /app/, /guides/g01, /download?x=1). No server code there any more. See _build/redirect-old.md.
- Live check of 13 addresses on the new site: no "hameed", contact is buildsbywess, no old address; the only one-o "aiyo"
  left is the deliberate "formerly aiyo!" in structured data and the IndexedDB code name.

## Also in this release (from 14 Nov audit)
- Download page: cards the same height, the app address never splits, no empty band on phones, QR hidden on phones.
- App install screen: on a computer, "Show a code to scan with your phone" -> /download; on phones, "Step-by-step instructions".

## Tests
- ui036.js (new): 9 pages + app screens in 3 languages have no "aiyo" left, no personal name, new contact address, logo
  reads aiyoo! on website and app (phone and desktop), no overlap or sideways scroll, install name aiyoo!.
- api032 51, api033 49, ui032 (camera label updated), ui033 35, ui034 28, e2e, sec030, v032 isolated 14: all passed.
