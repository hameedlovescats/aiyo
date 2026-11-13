# v013 — ready-to-launch basics (11 November 2026)

Live at https://aiyo-lk.pages.dev (deployments ce061abc, then 9577a635 for v013b spacing fix).

## Added
- **Share preview**: og.jpg (1200x630, 77 KB so WhatsApp shows it) + Open Graph / Twitter tags on every page.
  Artwork: _build\art\og.html, redraw with `node _build\make_art.js`.
- **Tab icon**: icon.svg (amber "!" on night), favicon.ico (16/32/48), apple-touch-icon.png, icon-192/512, site.webmanifest.
- **Privacy page** (/privacy) and **Terms page** (/terms). Run by "the aiyo team"; contact buildsbyhameed+aiyo@gmail.com;
  phone/email deleted 12 months after a complaint is closed. Text lives in _build\legal\*.body.html.
  Mentions Sri Lanka's Personal Data Protection Act, No. 9 of 2022. Have a lawyer read both before public launch.
- **Footer links** (Privacy · Terms · Contact us) on every page, and a line above the Send button linking both pages.
- **Location removal**: pages\lib\strip.js, used by functions\api\complaint.js. Photos (JPEG): GPS emptied, XMP/IPTC
  dropped, rotation kept. Videos (MP4/MOV): ©xyz, 3GPP loci and Apple location keys blanked. Reads only headers (cheap).
  Not covered: HEIC/PNG/WebP (rare from browsers) — reviewers should still check before posting.
- **Guides for Google / AI answers**: canonical link + JSON-LD (BreadcrumbList, HowTo steps + what to bring) on every guide;
  Organization/WebSite data on the home page.
- **Sitemap** (sitemap.xml, 108 pages). robots.txt lets chat apps/social sites read previews, keeps search engines out.
- **Visitor counting ready**: security policy allows Cloudflare Web Analytics. Still needs switching on in the dashboard (see below).
- **Full form test**: `node _build\test_form.js` (after make_deploy). Runs the site locally with a stand-in database,
  sends a real complaint through the form in Edge with a GPS photo, checks 20 things. Touches no real data. 20/20 passed.

## How to
- Deploy: `python _build\make_deploy.py` → `cd pages; npx wrangler pages deploy --branch main` → `python _build\check_live.py`
- Launch day (open to Google): `python _build\make_deploy.py --launch`, then deploy.
- New domain: `python _build\make_deploy.py --site https://aiyo.lk` (or edit SITE_URL), add the domain to Pages + the Turnstile widget.
  The form's own-site check already follows whatever domain the site is on.

## Still to do
- Web Analytics: Cloudflare → Observability → Web analytics → Add site → aiyo-lk.pages.dev (the dashboard kept resetting in a
  background tab, so this one click-through is left to Hameed).
- Rate limiting per person: free Cloudflare rule needs the site on its own domain.

Backups of every changed file: _build\backup-v012\
