# IO / aiyo!

Sri Lankan citizen-service guidance and public complaints website, currently in local preview.

## Current version

The live frontend is `site/` (latest saved snapshot **v011**, dated 2026-11-11). `site/versions/CHANGELOG.md` records the changes, and `site/versions/` preserves previous snapshots. The Guides directory contains **104 draft guides**. These guides still need review before a public service launch; consult official agencies for current requirements.

## Repository layout

- `site/index.html`, `site/guides.html`, `site/guides/`: static pages and 104 individual guides.
- `site/app.js`, `site/map.js`, `site/styles.css`, `site/fonts/`, `site/vendor/`: runtime code and bundled assets.
- `site/versions/`: local snapshots and changelog.
- `_build/`: generation scripts, local server, map data, and testing tools. `_build/node_modules/` is deliberately excluded; install via `npm ci` inside `_build/` if needed.

The private `_chat/` transcripts and machine-local secrets are intentionally excluded.

## Run locally

From `site/` start a basic static server with `python -m http.server 5180 --bind 127.0.0.1`, then visit `http://127.0.0.1:5180/`. On the original Windows development machine, `_build/serve.py` is a no-cache preview alternative (its path is hardcoded to `D:\AIYO\site`).

## Current limits

The complaint submission UI is a **local preview**, not a connected production submission service. The backend, authentication, persistent complaint records, private media storage, upload authorization, database security policies, and moderation workflows are not yet configured or verified. Do not use this preview to accept actual sensitive complaints.

Cloudflare R2 and Supabase are proposed services, not yet integrated into this committed version. Keep service credentials in server-side secret settings, never in the repository or frontend JavaScript.

## Data notes

Map data comes from geoBoundaries LKA ADM2 (CC BY 4.0, as recorded in the version changelog). Third-party fonts and vendor JavaScript retain their own respective licenses.
