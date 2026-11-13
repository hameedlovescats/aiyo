# v029 notes (13 Nov 2026): no outline round the logo

Hameed didn't want the v028 outline. The pill, its amber outline and the line running round it are switched off with CSS (`_build\v029-styles.css`); the logo looks as it did in v027. The "!" still shouts every 2.6 seconds and still opens the quick complaint slip in the middle of the screen (kept from v028).

- `site\fab.js` is unchanged (v028); it still draws the outline, which the styles hide. Remove it there if the outline is never coming back.
- Patched (originals in `_build\backup-v029`): `styles.css` and the stylesheet version in 108 pages.
- `test_v029.js` (replaces `test_v028.js`): passed locally and live.
