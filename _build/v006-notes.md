
## v006 - 2026-11-10  "The wall of posts, fixed"
Hameed's screen recording (2560x1440, 120Hz) showed stutter in "Unless everyone sees it": 24-50 screen updates a second, with freezes up to 0.2s.
Measured on this laptop's own graphics chip (RTX 4060, hidden Edge window, 2560x1440) with D:\AIYO\_build\perf.js, frames per second:
- the file: 15 -> 499
- why nothing changes: 9 -> 506
- the wall of posts: 22 -> 168
- opening map: 332 -> 433
Cause: the wall of posts was about 190 separate boxes (on a big screen). Even while they were still hidden, they slowed the browser in the sections just before them. Now the wall is one canvas: each post is drawn once as a picture, then only moved and faded. It looks the same.
Also: on narrow phone boxes, the share count shows just the number ("2,604") instead of being cut off.
Test tools kept on this laptop: D:\AIYO\_build\perf.js and perfcss.js (playwright-core + Edge, nothing leaves the computer).
