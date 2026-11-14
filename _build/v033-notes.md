# v033 - 2026-11-14: admin dashboard, activity log, island map, equal home columns

## Who added the voice note and video on A050EA98
Hameed's own admin account (hameedhudha7@gmail.com), from the app, 14 Nov 2026 08:58 UTC (2:28 pm Sri Lanka), signed in:
video/mp4 3.1 MB + voice note audio/webm 0.4 MB. BAA8A6C9 ("Teat", Matale, 12 Nov) was sent without signing in, one photo 1.5 MB.

## Admin dashboard (replaces "Team")
- App route `#/admin/<section>/<id>`; short address `/admin` (Pages Function, 302 to `/app/#/admin`).
- Sections: Overview (counts, last 14 days, latest activity), Complaints (the old team queue and review form, unchanged rules),
  Users (every account: name, email, role, sign-in method, joined, last sign-in, complaints sent; one account: details, role change,
  complaints, what they did, changes to the account), Activity log (filters, search by ref or email, older pages), Team and roles.
- Team members see Overview and Complaints only; admins see everything. Old `#/team` and `#/members` addresses redirect.
- New APIs: `/api/admin/overview` (team), `/api/admin/users`, `/api/admin/user/ID` (GET, POST role), `/api/admin/activity` (admins).
  Sign-in details come from Supabase Auth's admin list (server key, server only).

## Activity log (migration 008, run on production 14 Nov)
- Table `public.activity_log`, RLS on, no public access. `pages/lib/activity.js` writes it (waitUntil on Cloudflare).
- Logged: complaint.sent, correction.sent, auth.code_sent / code_failed / signed_in / signin_failed / signed_out, account.linked,
  account.deleted, team.complaint_opened, team.file_opened, team.complaint_saved, admin.role_changed, admin.users_opened,
  admin.user_opened, admin.activity_opened.
- Kept: time, account id + role (or "anonymous"), target ref, short details chosen by the code, HMAC of the IP (keyed with the
  server key, 8 bytes), Cloudflare country, "browser · system".
- Not kept: passwords, codes, links, cookies, complaint words, contact details, exact places, email addresses (domain only for
  sign-in emails), public page views. Rows older than 12 months are deleted as the server goes; account deletion unlinks rows.
- Not logged on purpose: automatic status syncs (/api/track, /api/me, /api/my/complaints), public reads (feed, post, photo, map).
- privacy.html: new "An activity log" item, retention line, and the safety paragraph now says opens are logged.

## Island map (replaces the MapLibre 3D map)
- Drawn from `/map.js` (geoBoundaries, same projection as build_map.py), styled like the website hero: districts, coastline,
  glowing dots (amber posted, green fixed). One dot per posted complaint, from the new `/api/map` (public fields only, cached 60 s).
- Starts tilted (CSS 3D). Tap a dot: lays flat, zooms in, floating card (photo, status, level, type, place, text, office,
  dates, "Open the post"). Phones: the card docks at the bottom of the map. Wheel / pinch / drag zoom and pan, +/- and reset.
  Keyboard: dots focusable, Enter opens, Escape closes. Reduced motion: no tilt animation or twinkle.
- Complaints still being checked are only counted per district in the legend, never shown.
- MapLibre, OpenFreeMap and the elevation tiles are gone: vendor/maplibre removed, CSP connect-src tightened.

## Home
- Desktop: the "What went wrong" box and the right column now end on the same line (tiles stretch, or the guide rows do).

## Audit fixes
- Search boxes keep focus and caret while the list under them redraws.
- "Loading guides…" no longer shows on the feed, posts, map or admin screens (new `loading` text).
- Activity wording ("by someone not signed in"), plural fixes, neutral pill for the Public role, chip counts readable when selected,
  phone header of the dashboard fits one line.

## Tests
- `_build/test022/api033.js` 50 checks (log contents, privacy of the log, access rules, roles, search, paging, deletion, map).
- `_build/test022/ui033.js` 35 browser checks (map desktop and phone, card placement, 44 px buttons, no sideways scroll,
  equal home columns with 0 and 4 complaints, dashboard desktop and phone, team-only view). Screenshots in shots033/.
- api032 51, v032 isolated 14, sec030, e2e (updated for Admin), ui032 (map step updated): all passed.
- Live: /api/map 200, /api/admin/* 401 without sign-in, /admin 302, old MapLibre file 404, admin pages render with real data.

## Still for Hameed
- Native speaker check of the new Sinhala and Tamil map lines. Admin screens are English for now.
- Lawyer review of the activity-log paragraph in privacy.html.
