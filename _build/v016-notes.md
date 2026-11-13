# v016 — public launch: search engines + analytics with consent (11 November 2026)

Live: deployment ffe0c582 at https://aiyo-lk.pages.dev — now OPEN to search engines (no noindex, robots allows all, sitemap listed).

## Google Analytics (GA4)
- Account "aiyo", property "aiyo website", web stream https://aiyo-lk.pages.dev, Measurement ID **G-85WY088T8P**
  (Google account hameedhudha7@gmail.com; Sri Lanka time, LKR; GA Terms accepted with Hameed's OK; data-sharing boxes left off).
- Loaded by site/consent.js ONLY after the visitor taps Accept. Google signals and ad personalisation off.
  "No thanks" = nothing loads. Browsers sending Global Privacy Control = treated as No.
  "Cookie settings" button in every footer to change the choice (switching to No clears GA/Meta cookies).
- Live test (node _build\test_consent.js): nothing before Accept, gtag loads after, page_view reaches google-analytics.com/g/collect.

## Meta Pixel
- Ready but not switched on: needs a Pixel ID from Hameed's Meta Business account (Events Manager → Connect data → Web → Pixel).
  Paste it into META_PIXEL_ID at the top of site\consent.js, then deploy. autoConfig is off (Meta won't scrape buttons or forms).
  In Events Manager keep "Automatic advanced matching" OFF (it would try to read emails/phones from forms).

## Search
- Google Search Console: URL-prefix property https://aiyo-lk.pages.dev/ verified by the meta tag on the home page
  (keep the tag). sitemap.xml submitted (108 pages). First reports appear in 1–3 days.
- Bing / Yandex / others: IndexNow key file c1f8400e0e949d84a5ac46dd1aa50516.txt; all 108 URLs pinged (202 accepted).
  Re-ping after big changes: python _build\launch_check.py
- make_deploy.py now builds the PUBLIC site by default (--preview to hide again).

## Privacy
- Privacy page updated: cookies only if you say yes, what Google/Meta receive, never complaint contents, how to change.
- Security policy (CSP) allows googletagmanager.com, google-analytics.com, connect.facebook.net, facebook.com.

Patch: _build\v016.py (+ consent.js in _build\v016\). Backups: _build\backup-v015\.

## v017 (same day)
Meta Pixel ID 1160409472991011 added to consent.js; deployed f6119883. test_consent.js checks it fires only after Accept (it uses a normal browser identity because Meta ignores automated browsers).
