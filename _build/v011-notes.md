
## v011: coming back from Guides (2026-11-11)
- Bug: arriving on the home page from the Guides menu (e.g. "Why nothing changes" opens index.html#why) made the browser jump before the scroll scenes existed. The page ended at the top while the story animation sat half-played (zoomed into a town, opening text faded out), which left an empty dark hero. The section link also didn't take you to the section.
- Fix (D:\AIYO\_build\v011_return.py, app.js):
  - A page opened with a #section link now lands on that section once the scenes are ready, with every scene set to match.
  - When the Back button restores the page from memory, any stuck fade is lifted, the opening animation is finished, and every scene is re-synced.
- Tested in the cloud test browser: from Guides, The story, Why nothing changes, How it works and Send a complaint each land on their section, and scrolling back to the top shows the full hero. Stamped 011, snapshot versions\v011.
