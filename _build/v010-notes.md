
## v010: Guides list redesign (2026-11-11)
- Same content, new look. The grid of 104 identical boxes is gone.
- Top: "What most people come for" shows six paper queue tickets, each stamped with the office's short name (DRP, Immigration, DMT, RGD, Police, Water Board) and the job in plain words.
- Below: an office directory board. Each topic has a heading that stays on screen while you scroll its rows, and each guide is one row with the office code and the service. Topics with no matches hide during a search or filter, and so do the tickets.
- Short office names are searchable too (e.g. "dmt").
- Patch: D:\AIYO\_build\v010_directory.py, plus CSS tweaks: the repeated office-name column is hidden, and stamps stay on one line on phones. Rebuilt, stamped 010; check_guides.py found no problems.
