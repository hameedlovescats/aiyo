# v031 - 2026-11-14

Changes made by the AEO/GEO audit (guide disclaimers in 104 guides and guides.html, About page, index title and description, sitemap with /about) plus the passport update in g04 (build_guides.py carries it).

Verified: passport rule against https://www.immigration.gov.lk/pages_e.php?id=65. Built with make_deploy.py, leak check clean, 110 sitemap URLs. Deployed 8d0653df from D:\AIYO\pages (with Functions).

Incident: deployments b32c964f and 9672da92 were uploaded without the Functions bundle, so /api/* returned 404 (complaints, sign-in, app) for about 40 minutes until 8d0653df. Always deploy from D:\AIYO\pages with wrangler, never by uploading the deploy zip in the dashboard.

Audit files: _build\aeo-audit-2026-11-14, _build\aeo-geo-case-study-2026-11-14.md. Zips and backup copies there are not in git.
