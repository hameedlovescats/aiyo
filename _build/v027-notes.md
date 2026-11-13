# v027 notes (13 Nov 2026): the logo is the button

## What changed
- **No separate floating button any more.** The logo stays where it always is, top left in the header, which stays on screen as you scroll.
- **"aiyo" still goes home** (back to the top on the home page), exactly as before.
- **The logo's "!" is now the "Send a complaint" button.**
  - Every 2.6 seconds it gives a small shout: three short amber strokes flick out from it and the "!" jolts.
  - Tapping it drops the quick complaint slip down from the header, just under the logo. While open, the "!" shows "×"; tap it again or press Escape to close.
  - Once per visit a small "Send a complaint" note appears under it for a few seconds (laptops only).
- **Phones:** the slip drops down full width under the header. Opening the menu closes the slip, and the reverse.
- **Reduced motion:** the "!" stays still.
- The v026 corner button, its spark animation and the `?logo=1` trial are gone. Their CSS is still in `styles.css` but no longer matches anything.

## How it's built
`fab.js` wraps the header logo in `.logo-wrap` and moves its "!" out of the home link into a `<button class="logo-fab">` right beside it, so the two look like one word. Without JavaScript the logo is unchanged.

## Files
- New: `_build\v027.py`, `_build\v027-styles.css`, `_build\test_v027.js` (replaces `test_v025.js` and `test_v026.js`)
- Replaced: `site\fab.js`
- Patched (originals in `_build\backup-v027`): `styles.css`, and the version number in 108 pages

## Tests
- `test_v027.js`: 30 checks locally, 28 on the live site. All passed.
- `leak_check.py` clean.

## Open
- Brevo is still paused.
