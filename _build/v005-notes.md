
## v005 - 2026-11-10  "Smooth on slower machines"
Same story and the same animations, rebuilt to run on ordinary laptops and phones.
Measured on a simulated weak laptop (CPU slowed 4x, 1366x768), frames per second while scrolling:
- story 21 -> 43
- file 21 -> 55
- why 16 -> 60
- snap 17 -> 48
- green map 19 -> 53
- how 16 -> 36
- guides 11 -> 37
- send 14 -> 52
Janky frames (over 50ms) dropped from 27-90% to 0-6%. On a normal laptop it holds 60fps everywhere.
What changed:
- Both maps are drawn on one canvas instead of ~500 animated SVG pieces. Those twinkling dots were the biggest cost, slowing the whole page even when the map was off screen. The island is cached as one picture and only redrawn when it zooms. Each dot is a single image. The map only draws while it's on screen, at 30fps when idle.
- LED boards only redraw when the picture actually changes. Text is drawn once and reused, the scrolling message is one long strip, and the wet-road reflection is drawn at half size and at most 15 times a second.
- The film-grain layer is about 4x smaller.
- The stamps, the FIXED stamp, the post and the file get their own layers, so their ink filters aren't recalculated while they animate.
- Lite mode switches on automatically on weak devices: 2 or fewer CPU cores, 2GB or less memory, or data saver. It also switches on if the page stays under about 40fps for two seconds. Lite turns off the film grain, the glass blur under the header and the stamp ink texture, and draws the maps at normal sharpness. All the animations stay. Add ?lite to the address to test it.
- Reduced-motion fix: the map now sits next to the opening line and stays pinned while you read.
