
## v008: all 104 guides from the research (2026-11-10)
- The Guides page now lists every guide from ChatGPT's research (D:\CitizenConnect-SriLanka\docs\03-research\guidance\GUIDE_PATHS_DRAFT.json and SOURCE_REGISTER.json) in 11 plain categories with counts. Search also matches office names and everyday words like NIC, licence and water.
- Each guide has its own page (site\guides\g01.html to g104.html). A page shows:
  - the steps, each linked to the official page it came from
  - what to bring
  - things to watch out for
  - every source
  - previous and next guides in the same category
- Every guide is labelled as a draft: read from the official page on 9 Nov 2026, not tried in person. G06 (tourist visa extension) is on hold because the official pages conflict, so its steps are hidden. G05 is marked as people's experience, not an official rule.
- The research team's own notes ("not tested", "review required", "do not publish…") are left out. Mixed notes keep the useful part, e.g. "The official page says Rs600 per copy, three working days, and 9:00-14:30 acceptance". 215 of 300 notes are shown.
- The old example "rule vs reality" cards were removed from the Guides page. The home page teaser still has them, with example numbers.
- To rebuild after the research changes, run `python D:\AIYO\_build\build_guides.py --ver 008` (or `report` to preview first), then `python D:\AIYO\_build\check_guides.py`. The build only reads the research folder.
- Still to do: rewrite the steps in plain language (many still read like research notes), starting with the most-used services.
