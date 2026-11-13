# v015 — responsiveness clean-up (11 November 2026)

Live: deployment 4b78ee3f. Form test 20/20, check_live 131 files match.

## How it was checked
- `node _build\check_responsive.js [url]`: every page type at 9 sizes (320x640 small phone … 1920x1080 desktop, plus 844x390
  phone held sideways), animated and reduced-motion, scrolling through the whole home story. Reports text past the screen edge,
  sideways scrolling, tap targets under 32px, text under 12px; saves screenshots to _build\health\responsive\.
- `node _build\frames.js <url> <w> <h> <outdir>`: frame-by-frame captures of the scrolling story for visual review.
- Result: 132 findings before → only expected leftovers after (checkbox counted alone though its 44px label is the tap area;
  "25 districts" briefly past the edge while it slides in).

## Fixed
- **Phones held sideways / short screens** (landscape, height ≤ 540px): the stacked phone layout cut off the headline, buttons,
  Kandy/Jaffna lines, "And then?", the map text and the desk file. Now words sit beside the map, sized to the screen height;
  desk scene side by side; post card no longer covers "Unless everyone sees it."; menu sheet scrolls.
- **Story steps centred**: the animation reset the CSS centring, so every step after the first sat in the lower half
  (that's why "Kandy" sat low on desktop). Steps now centre in their column on desktop and sideways phones; upright phones unchanged.
- **Tap targets**: "This is true" row 44px, guide search box full height, source links and footer links taller.
- **Text size**: "Example" tag and the post's numbers at 12px.
- **Guide/privacy pages on phones**: less empty space above the heading.

Patch: _build\v015.py (+ v015b 12px tweak). Backups: _build\backup-v014\.
