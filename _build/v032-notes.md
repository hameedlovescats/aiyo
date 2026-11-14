# v032 - 2026-11-14  Evidence, the aiyo camera, the public feed, "Still not fixed", the 3D map

Two assistants worked on v032. The other assistant (handoff: _build\v032-handoff-2026-11-14.md) added the reasons for missing
evidence (website form, logo pop-up, app), the human review gate (review_assessment = corroborated + a written source note
before anything is approved or posted), careful "received for review" wording, and privacy/terms/guide wording.
Claude kept all of that and added the rest on top, using the same reason names and database fields.

## Added by Claude (merged on top)
- Files: date taken, camera, editing software, height, direction, the satellite clock; a SHA-256 fingerprint of each original
  and a similarity hash of each photo. Team only. Evidence level A/B/C (pages/lib/evidence.js) for sorting and labels: it is
  not verification, the review gate still applies.
- The aiyo camera (site/evidence.js): the website form, the logo pop-up and the app can take a photo inside aiyo; it records
  the time, place and accuracy the phone reports. Permissions-Policy now allows camera and geolocation for aiyo itself.
- Duplicate check (/api/similar): after step 3 the app asks "Is this the same problem?"; yes = the photo is added to that post.
- "Still not fixed": a dated photo added to a posted complaint (complaints.follow_of), reviewed like any other.
- Public feed (/api/feed, /api/post/REF, /api/photo/ID): only posted complaints, only the team's public wording and the photos
  the team chose; public photo copies have camera, dates and serial numbers blanked (lib/strip.js publicCopy).
- Team screen: file details, duplicates (same file / very similar photo), the post an update belongs to, and the posting form
  (public wording, place, office, office reply, photos to show, map dot: district or photo spot rounded to ~100 m, checklist).
  Posting is refused without the checklist, or with accusing words (bribe, corrupt, fraud, negligent...).
- App: 12 problem types; home feed; post page with timeline and Still not fixed; Near me 3D map (MapLibre GL JS 6.16.0, BSD-3,
  self-hosted in site\vendor\maplibre; tiles from OpenFreeMap; hills from public elevation tiles; falls back to the district
  map); Do's and don'ts page (#/rules, from Me, step 2 and the welcome); a welcome slide on how you'll know we got it;
  the RECEIVED receipt animation (the ! drops and stamps it) and what happens next. Sinhala and Tamil for all new lines,
  including the other assistant's (first draft: needs a native speaker).
- Privacy: what files say about themselves, the aiyo camera, the map dot, public photo copies. Terms: repeated reports and
  Still not fixed.

## Database
Run in order: _build\supabase\006_evidence_review.sql (other assistant), then 007_feed_provenance.sql (Claude).

## Tests (container, fake Supabase/R2/Turnstile)
- api032.js: 51 checks (evidence rules, metadata, team gate, feed privacy, photos, duplicates, Still not fixed).
- v032-isolated-integration.mjs (other assistant): 14/14.
- sec030.js: all attack tests pass. e2e.js: all pass (team posting step updated for the new rules).
- ui032.js: 17 browser checks with a fake camera and location (camera, update, duplicate check, feed, post, rules,
  map fallback, website camera + stamp, logo pop-up, Sinhala).
