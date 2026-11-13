# v021 - 12 Nov 2026 - the aiyo! app

Opening aiyo! from a phone's home screen now opens the **app**, not the website.
The website stays as it was, apart from a "Get the app" link in the footer and the phone menu.

## Where it lives
- Address: https://aiyo-lk.pages.dev/app/ . Files: D:\AIYO\site\app\ (index.html, app.css, app.js, i18n.js, sw.js, app icons, guides.json).
- Look: Direction A, Night, from the design canvas. A sun/moon button at the top switches to Paper (light).
  Profile > Look has Night / Paper / Phone. "Phone" follows the phone's own dark or light setting.
- Tabs: Home - Guides - (!) Report - Mine - Near me. The person button opens Profile and settings.

## Installing
- **Android (Chrome, Edge, Samsung Internet):** the /app/ page shows an "Install aiyo!" button.
  Chrome installs it as a real app with its own icon (pfp B), app drawer entry and splash screen. There's no Play Store.
  If the browser has no button, the page shows the menu steps instead.
- **iPhone:** the page shows the 3 steps: Share, Add to Home Screen, Add.
- **Laptop:** says it's made for phones. Chrome and Edge can still install it.
- Opening /app/ in a normal browser tab first shows the install page. "Use it in the browser instead" skips it, and it isn't shown again.
- If someone already added the **website** to their home screen, it now opens the app (home page redirect in standalone mode only).
- The app manifest (/site.webmanifest) has:
  - scope /app/, so links to the website don't get pulled into the app
  - start /app/
  - icons from pfp B (also maskable)
  - long-press shortcuts: Report a problem, My complaints, Guides
- The website's apple-touch-icon is now pfp B. The old one is in _build\backup-v021.

## Screens
- **Home:**
  - "What went wrong near you?" with 6 tiles (Water, Road, Garbage, Power, Office, Other). Each tile starts a report with that type picked.
  - Finish-your-draft card.
  - Your complaints.
  - Guides people use most.
  - "Offline" pill when there's no internet.
- **Report (4 steps):**
  1. What's the problem and how long.
  2. Photos/videos (up to 6), what happened (any language), voice note.
  3. Where, with a district (25, names in all three languages).
  4. Check and send: a summary, phone/email (optional), the "this is true" box and the bot check, then Send.
  - Sends to the same /api/complaint as the website. Type and how long go at the start of the text, e.g. "[Water · for: days] ...", and the place is sent as "..., Kandy District".
  - The draft, including photos and voice note, is saved on the phone as you go (IndexedDB). "Save draft" leaves and keeps it.
  - If there's no internet when sending, it stays as a draft with a clear message.
- **Done:** SENT stamp and the reference number.
- **Mine:** Open/Fixed list of complaints sent from this phone (kept on the phone).
  - Each complaint shows a timeline: Sent, Checked by the aiyo team, Posted publicly, Waiting for the office, Fixed.
  - Only "Sent" is ticked for now. There's no status lookup on the server yet, so it honestly says live updates are coming.
  - You can mark a complaint fixed yourself, copy the reference, or remove it from the phone.
- **Guides:**
  - All 104, with search, topic chips and the "most people come for" cards. Each guide has a full page with steps and sources.
  - Data: app\guides.json, written by build_guides.py together with the website guide pages.
  - Saved on the phone, so guides work offline.
- **Near me:**
  - District map (the same map.js as the website). Tap a district or pick it from the list.
  - Honest empty state: no posted complaints to show yet.
  - Links to Instagram, TikTok and Facebook, and a "Report it" button.
- **Profile:**
  - Your phone/email, saved on the phone and filled in for you when you report.
  - Language: English / සිංහල / தமிழ். The guides themselves stay in English for now.
  - Look, install, how aiyo works, privacy, terms, contact, follow.
  - Clear everything on this phone.
  - Version.
- **Updates:** when a new version is online, the app shows "A new version of aiyo! is ready" with an Update button.

## Offline (service worker /app/sw.js)
- Keeps the app, fonts, district map and guides on the phone. Complaints (/api/) are never cached.
- For each new app version:
  - bump VERSION and the ?v= stamps in sw.js and index.html
  - make sure _headers sends /app/sw.js with max-age=0 (make_deploy.py does this)

## Fonts
make_fonts.py now also writes **gemunu-sinhala-app.woff2** (29 KB) and **anek-tamil-app.woff2** (83 KB) for the app's Sinhala and Tamil wording.
The website keeps its small subsets, so it gets no extra download. Re-run make_fonts.py after changing app wording.

## Needs a person
- **Sinhala and Tamil wording in app\i18n.js is a first draft written by Claude.** Have a native speaker read it before promoting the app in those languages.
- **Status updates in Mine** need a small read-only endpoint plus a status column in Supabase.
  That's a separate job, and only one assistant should work on Supabase at a time.
- **Near me** fills in once posted complaints are published somewhere the app can read.

## Tests (cloud browser, Pixel 7 and iPhone 14 sizes, 19 steps + 3)
All passed:
- install page
- Night/Paper switch
- guides search, topic and detail
- report steps 1-4 with checks (empty text, unticked box)
- Back keeps the draft
- send: the form had text, place, photo and bot token
- done, then My complaints, then detail
- Back after sending goes to the list, not into an empty report
- mark fixed
- Near me map tap
- Sinhala and Tamil
- fonts load
- offline reload: the app opens and a guide's steps show without internet
- iPhone install steps
- installed mode skips the install page and hides "Install the app"

Patch: _build\v021.py. Backups: _build\backup-v021.

## Live fixes the same morning
- The app reloaded itself once when it was first saved to the phone. Now it only reloads when you tap Update.
- Cloudflare redirects /app/index.html to /app/, and phones refuse a redirected page when offline. The offline copy is now saved as /app/ itself (sw.js 'aiyo-app-021c').
- Live check: node D:\AIYO\_build\test_v021_live.js -> ALL PASSED (installable, service worker, opens offline, 104 guides, website link).

