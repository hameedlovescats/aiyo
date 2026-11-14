# Research 14 Nov 2026 - evidence, feed, duplicates, 3D map (discussion only, nothing confirmed)

## Hameed's ideas captured
- Always push for evidence: Attach -> Photo / Video / Document / "I can't add evidence" -> pick a reason (list + Other, describe).
- Be open that contact details may be used to answer a legal claim about a post (worded gently, but stated honestly in privacy + form).
- Camera inside the aiyo app; "Still not fixed" button; read ALL metadata from evidence.
- LATER: a baseline and rules for anyone (Hameed or an agent) posting to social media.
- App home: keep "Your complaints", "Guides people use most", "What went wrong" (more options so it reaches down to the "Renew your driving licence" row), then a scrolling feed of complaint posts (like Instagram/TikTok).
- Before sending: duplicate check -> "Is this the same as this post?".
- 3D map of Sri Lanka in the app (maybe under Team) with the same dots as the home map; tap a dot -> post; zoom in.

## Skip option wording
Button: "I can't add evidence". Reasons:
- It happened before I could take a photo
- It wasn't safe or allowed to take a photo (e.g. inside an office)
- It was a phone call or something someone said
- The problem can't be photographed (a delay, no reply, a cut at night)
- I lost the receipt or document
- I'm worried about being identified
- Other (tell us)

## Honest wording for "we may use your details to defend ourselves"
"Your contact details stay private. We never post them or give them to the office you complain about. We use them to contact you about your complaint, and we may use or share them only if the law requires it or if we need to answer a legal claim about something you sent."
(Must also be listed as a purpose in the privacy page - PDPA. Lawyer to check.)

## Metadata we can read from evidence
Photos (EXIF/XMP): date and time taken + time zone offset, GPS lat/lng/altitude/accuracy/direction, camera make and model, editing software, size. Videos: creation time, location (moov/udta). Some newer phones add Content Credentials (C2PA) that show if a photo was edited or AI-made.
In-app camera: aiyo's own clock and the server time, browser location + accuracy, compass heading, SHA-256 hash at capture -> "Taken in aiyo" badge.
Keep exact GPS for the team only (v030 rule); public map uses the typed place, rounded.

## Open-source projects to learn from (ideas, not code, for AGPL ones)
- FixMyStreet (mySociety, AGPL): before sending, shows nearby reports in the same category within a radius (was 250 m, now adjustable) and lets the person follow that one instead.
- Ushahidi (AGPL): crowd reports on a map, verified/unverified labels, filters by category and time.
- Meedan Check (open source): fact-checking workflow - statuses, checklists, notes per item, WhatsApp tipline.
- Tella + Uwazi (Horizontal, open source): document evidence with metadata and hashes; evidence database.
- ProofMode (Guardian Project) + C2PA (contentauth c2pa-js): signed capture, read Content Credentials.
- Open311 GeoReport v2: standard format for sending reports to councils - useful if councils ever connect.
- Decidim / CONSUL Democracy (AGPL): participation platforms - support counts, moderation queues.
AGPL code can't be copied into aiyo's private code without opening aiyo's code too. Borrow the ideas.

## Libraries aiyo could use (permissive licences - check each before use)
- exifr / ExifReader: read EXIF, GPS, date in the browser (JPEG, HEIC, PNG, WebP).
- c2pa-js: read Content Credentials.
- Perceptual image hash (pHash/dHash, e.g. sharp-phash, imghash): same photo sent twice, even resized.
- Supabase pg_trgm (built in, free): similar text; PostGIS (built in): "within 250 m".
- MapLibre GL JS: globe view, 3D terrain, built-in clustering; free tiles from OpenFreeMap (no key) or Protomaps PMTiles on R2.
- deck.gl HexagonLayer / H3HexagonLayer: 3D columns showing how many complaints per area.
- globe.gl / three-globe: lighter, stylised 3D globe.
- deface (ORB-HD) / MediaPipe face detection: blur faces; plates need a separate model.
- Feed: plain CSS scroll-snap, no library.

## Cautions
- Home page speed is already 68 because of the map; a 3D map should load only when opened.
- Map dots: never exact GPS of the reporter.
- In-app capture proves a lot, not everything (location can be faked) - good evidence, not proof.
