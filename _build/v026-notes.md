# v026 notes (13 Nov 2026): footer links, button animation, logo trial

## What changed
- **Home page footer links fixed.** The big footer word (aiyo! / අයියෝ! / ஐயோ!) keeps two hidden copies that sit 30% lower than the visible one. On wide screens they lay on top of the footer links and swallowed every click. `.foot-word` now ignores clicks. This is the "privacy links don't work" problem; it was there before v025.
- **Floating button animation.** A spark now circles the ring all the time (one lap every 3.2 seconds) and the "!" beats once a lap with a faint ring echo. Before, it ran once every 7 seconds.
- **Logo trial, off by default.** With `?logo=1` at the end of an address (for example `/guides?logo=1`), the "!" flies out of the logo, crosses the page and lands as the button. The logo's own "!" then beats in time with the button. The logo still links to the home page. Visitors without `?logo=1` see no change.

## Files
- New: `_build\v026.py`, `_build\v026-styles.css`, `_build\test_v026.js`
- Replaced: `site\fab.js`
- Patched (originals in `_build\backup-v026`): `styles.css`, and the version number in 108 pages

## Tests
- `test_v026.js`: 9 checks, passed locally and live.
- `test_v025.js`: passed again locally and live.
- `leak_check.py` clean.

## Open
- Hameed to decide on the logo trial: keep it, change it, or drop it.
- Brevo is still paused.
