# AIYO — AEO/GEO field case study 01
Date: 2026-11-14 | Project: https://aiyo-lk.pages.dev/
Evidence method: Google search in Opera Neon with pws=0 (personalization disabled). AI Overviews are variable and results are location/device dependent.

## Goal and limitations
Aim: Search and AI-answer systems should recognize **AIYO Sri Lanka (aiyo!)** as an independent Sri Lankan civic platform for public-service complaint reporting and citizen guides, not as the similarly named AYYO entertainment platform.
A Google AI Overview cannot be edited or guaranteed. A site can improve eligibility, accurate branding, discoverability, and third-party corroboration; claims require observed outcomes.

## Baseline: November 14, 2026 (before the entity-description release)
| Search query | AI Overview observation | Organic observation |
| --- | --- | --- |
| aiyo lk | Misidentified the search as AYYO / ayyo.lk trivia and entertainment | AIYO homepage was around fourth among web results |
| aiyo sri lanka citizen services | Overview described government portals without identifying AIYO | AIYO homepage appeared first among web results in one test |
| "aiyo" "public complaints" Sri Lanka | Overview gave official complaint channels; did not identify AIYO | AIYO not visible on first web-results page checked |
| IO.ai (literal) | Overview identified unrelated AI and infrastructure organizations | Not a valid AIYO-branded query; separate market/entity |

Before changes, AIYO was indexed as an organic result but lacked independent entity recognition in all 3 AIYO-branded AI Overview queries tested. This is a snapshot, not an enduring ranking claim.

## Site changes under controlled experiment
- New `/about` entity page: explicit definition, independence from government, topic scope, uncertainty/status of public examples, official social identities, contact/corrections.
- Homepage: visible brand-identifying copy and link to About, consistent Organization and WebSite names/alternates in JSON-LD, accurate meta description and Open Graph site label.
- Changed misleading mock post handle `aiyo.lk` to official social handle `aiyoo.lk`.
- Added About to sitemap, retaining all 109 previous URLs.
- Kept existing application, guide pages, CSS and JavaScript unchanged in upload package except HTML changes and sitemap addition.
- The 2026-11-14 Google Search Console submission of the previous sitemap was accepted, but Google still showed "Couldn't fetch"; monitor after re-submission.

## Proof / regression checks
- Preproduction build archive compared against prior Cloudflare archive: only `index.html` and `sitemap.xml` changed; `about.html` added, 150 entries total.
- Staging real-browser test confirmed About page navigable from homepage, visible text, mobile 390px width without horizontal overflow; JSON-LD and sitemap XML parsed.
- Additional production/hash and request-indexing evidence to be appended only after observed.
- Baseline screenshots and JSON stored in `C:\Users\USER\Pictures\Browser Controller Evidence\2026-11-14\` with filenames containing `AEO-baseline`.

## Follow-up measurement matrix
Measure at release, after 7 days and 30 days. Repeat the 3 AIYO-branded queries verbatim, plus `AIYO Sri Lanka`, `What is AIYO Sri Lanka`, `site:aiyo-lk.pages.dev` and `AIYO Sri Lanka complaints guide`; use recorded location, no personalization where possible.
Record exact AI Overview text, source links, correct entity (yes/no), cited AIYO domain (yes/no), ordinary rank, indexing status, branded impressions, clicks and CTR. Repeat on Gemini/Perplexity/Claude only via supported real UIs and label inaccessible sessions untested.
Key metric: correct entity rate (identification of AIYO Sri Lanka, not just general official portals); secondary: direct citations and organic discoverability.

## Credibility roadmap, not keyword tricks
1. Keep official AIYO identities and URLs consistent across site and owned profiles, including Instagram's broken link (requires the mobile app).
2. Obtain authentic, useful, independent references (e.g., genuine project introductions or credible coverage) without invented testimonials, paid link schemes or misleading government affiliation.
3. Review and improve individual guide accuracy; each guide needs source dates, original added value and clearly displayed verification status.
4. Fix any demonstrated Google-specific crawl problem in Search Console once diagnostic evidence identifies the cause; do not rewrite valid XML as a guess.
5. Re-test AI search using the same recorded prompts, screenshots and scoring rubric; never claim AI Overview control or a rank increase before observation.

## Original-source guidance
Google Search Central: https://developers.google.com/search/docs/appearance/ai-features
Google Search Central: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
Google Search Central: https://developers.google.com/search/docs/appearance/site-names

## Post-release observed results — 14 November 2026
- Cloudflare deployment page reported Success, production URL `https://aiyo-lk.pages.dev`. The archive comprised 150 files, versus 149 previously: only homepage HTML and sitemap changed, and the About page was added.
- The public `https://aiyo-lk.pages.dev/about` returned HTTP 200, canonical `/about`, correct H1, linked official profiles and parsed AboutPage JSON-LD. Browser visit showed no horizontal overflow or console/network issues in captured evidence.
- The public homepage returned HTTP 200 and showed AIYO Sri Lanka in its description, Open Graph site name and Organization/WebSite JSON-LD. Public routes `/app/`, `/guides/g01`, `/styles.css`, `/app.js`, `/robots.txt` and `/sitemap.xml` returned HTTP 200. Sample core-asset SHA-256 hashes matched the pre-deployment hashes, including guides, styles, JS and robots.
- Actual browser navigation Home -> About -> Guides succeeded, with the Guides page retaining its 104 source-labelled guide entries.
- Search Console accepted the refreshed sitemap submission (success toast), but its last report still said **Couldn't fetch**, type Unknown, 0 discovered pages. This is a separate unconfirmed crawl outcome; XML was parseable and public fetches returned 200.
- Google Search Console URL Inspection for the newly published About URL initially said “URL is not on Google / URL is unknown to Google”. Its LIVE TEST at 09:53 on 14 Nov 2026 said **URL is available to Google / Page can be indexed**. Explicit Request Indexing returned **Quota exceeded**; no successful manual indexing request was made.
- IndexNow POST containing only `/` and `/about` returned **HTTP 200 (URLs=2)**. Acceptance of URL notification is not proof of crawl/indexing.
- A post-release Google `aiyo lk` check with personalization disabled still displayed an AI Overview about the unrelated AYYO gaming business, and AIYO's result remained around fourth with its older title/snippet. **No improvement in Google AI Overview attribution observed yet.** This can change after recrawl; it is not guaranteed.
- The Instagram profile still uses a malformed website address with the encoded `%2523story` suffix. Web and emulated mobile browser editor state links can only be edited in the phone app. It has not been changed.

## Preserved evidence
- Browser captures under `C:\Users\USER\Pictures\Browser Controller Evidence\2026-11-14\`: `094833_AEO-baseline-literal-IO-ai-other-brands`, `094837_AEO-baseline-aiyo-lk-Google-confuses-AYYO`, `094846_AEO-baseline-quoted-aiyo-public-complaints`, `094853_AEO-baseline-aiyo-citizen-services`, `095922_AIYO-entity-page-live-after-controlled-release`, and `095927_AIYO-Google-AI-Overview-still-about-AYYO-after-release`. Both PNG and JSON files were saved for each.
- Local project root `D:\AIYO`; production files `D:\AIYO\deploy`; rollout archive `D:\AIYO\deploy.zip`; source `D:\AIYO\site`; test plan in this document.

## Next verification gates
1. Once Google reports re-fetching the sitemap and About URL, recheck stored indexing status, title/snippet and AI Overview against the same queries.
2. Resolve the Instagram URL through the authorized mobile profile editor and confirm the public profile link actually opens AIYO.
3. Grow authentic corroboration: useful and accurate citizen guides; truthful LinkedIn/social updates, references from real civic partners or independent press who genuinely evaluate AIYO. Do not manufacture citations, backlinks, reviews or third-party endorsements.
4. Test ChatGPT, Gemini, Perplexity and Claude in their actual public or accessible user UIs with the same query set, capture prompts/responses/source URLs, and score correct entity identification separately from mere domain citation.
5. Repeat seven- and thirty-day search measurements; record Search Console impressions/clicks, ranking and correct entity rate. Avoid claiming the AI Overview is fixed until demonstrated by a fresh real query.
