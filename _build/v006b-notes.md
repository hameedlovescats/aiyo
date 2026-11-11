
### v006 update (same day) and a correction
- The wall's post boxes are now drawn once, when the page loads, into a single sheet. Each frame only copies pieces of it, so nothing new gets created while you scroll.
- Correction to the numbers above: the old version was always measured first in a fresh hidden browser, and the first page pays the graphics chip's start-up costs. So "15 -> 499 fps" overstates the gain. Later fair (warmed-up, alternating) runs in the hidden Edge window froze for both the old and new versions, so automated testing on this laptop isn't reliable. The judge is Hameed scrolling both versions in Opera:
  - old: http://127.0.0.1:5180/versions/v005/
  - new: http://127.0.0.1:5180/
- What is solid: in the cloud test browser, the new wall shows no freezes at 2560x1440 (466 frames, none over 250ms, CPU slowed 4x), and it looks the same.
