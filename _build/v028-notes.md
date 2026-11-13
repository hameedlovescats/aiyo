# v028 notes (13 Nov 2026): outline round the logo, slip in the middle of the screen

## What changed
- **Logo outline:**
  - The header logo now sits in a dark pill with a thin amber outline, the look Hameed picked from the v027 screenshot.
  - A short bright line runs round the outline continuously (one lap every 2.6 seconds).
  - The "!" shouts as the line passes it.
  - "aiyo" still goes home; the "!" still opens the slip.
- **Complaint slip:**
  - Opens in the middle of the screen, over a dimmed and slightly blurred page.
  - Closes by clicking or tapping anywhere outside it, the new × in its top corner, or Escape.
  - While open, Tab stays inside it.
- **Reduced motion:** the line and the "!" stay still; the outline stays.

## Files
- New: `_build\v028.py`, `_build\v028-styles.css`, `_build\test_v028.js` (replaces `test_v027.js`)
- Replaced: `site\fab.js`
- Patched (originals in `_build\backup-v028`): `styles.css`, and the version number in 108 pages

## Tests
- `test_v028.js`: 33 checks locally and 31 on the live site. All passed.
- `leak_check.py` clean.
