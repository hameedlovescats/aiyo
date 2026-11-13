# v019 notes (2026-11-11)

Asked: cookie notice at the bottom centre (not the middle); "aiyo" searches should find the site first; check the site's health and speed and improve them.

## Done (live, deployed via wrangler)
- Cookie notice: bottom of the screen, centred, no dimming (phone 16px gap each side; laptop 440px wide, 24px from bottom).
- First headline shows at first paint (CSS rise) instead of waiting for GSAP; app.js now only fades the lines under it.
- Fonts (make_fonts.py; originals kept in _build\fonts-src):
  - anek-latin-trim 101 -> 60 KB, anek-latin-ext-trim 80 -> 49 KB (weights 400-800, widths 100-105%)
  - anek-tamil-sub 193 -> 38 KB, gemunu-sinhala-sub 47 -> 12 KB (only the letters the site uses)
  - RE-RUN `python _build\make_fonts.py` after adding new Sinhala/Tamil wording, then make_deploy.
- All scripts `defer`.
- Turnstile loads only when the form is within ~900px or someone touches the form (was ~1.6 MB on every visit).
- _headers: Cache-Control 30 days for /fonts/* and /vendor/*, 7 days for css/js/images. 404 page uses the stamped stylesheet.
- Accessibility: role="group" on the bot-check box.
- Brand data: Organization + WebSite JSON-LD with alternateName (aiyo, aiyo Sri Lanka, aiyo lk), areaServed Sri Lanka, logo ImageObject; application-name meta.
- IndexNow: all 108 URLs sent (HTTP 200).

## Results (Lighthouse, mobile, live)
| | before | after |
|---|---|---|
| Home performance | 48 | 68 |
| Home LCP | 5.1 s | 2.0 s |
| Home page weight | 2,108 KB | 261 KB |
| Home accessibility | 96 | 100 |
| Best practices / SEO | 100 / 100 | 100 / 100 |
| Guide page (g04) | - | 93 / 100 / 100 / 100 |

## Not done / next
- Remaining home cost: one ~1-2.5 s start-up task (ScrollTrigger pins + story timelines) on slow phones. Splitting makeBoards/scenes didn't help measurably (reverted). A real fix means building the later scenes lazily; needs Hameed's OK as it touches the story animation.
- Search Console: property still "processing data"; URL inspection -> Request indexing for the home page should be done in a day or two.
- Off-site (Hameed): Instagram/Facebook/TikTok profiles named "aiyo!" linking to the site (then add them as sameAs), Bing Webmaster Tools import from Search Console, links from Reddit r/srilanka etc., own domain (aiyo.lk) later.

## Tests
- _build\test_v019.js (local and live): 22 checks, all pass (the only live "error" is Cloudflare's own Turnstile frame console noise).
- test_consent.js: all passed.
- measure_tasks.js: long-task measurement with 4x CPU slowdown.
