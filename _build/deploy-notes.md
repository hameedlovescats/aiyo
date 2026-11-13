
## First deploy: aiyo-lk.pages.dev (2026-11-11)
- Hosting: Cloudflare Pages project **aiyo-lk**, on the free plan, added with Direct Upload. Live at https://aiyo-lk.pages.dev
- Uploaded: D:\AIYO\deploy, built by `python D:\AIYO\_build\make_deploy.py`. It holds only the live site (v011): home, Guides, 104 guide pages, CSS/JS, fonts, vendor. No old versions, build tools, notes or transcripts.
- Added for the online copy:
  - robots.txt, which blocks all search engines.
  - _headers, which sends noindex plus nosniff, no framing, a strict referrer policy and HSTS. Camera, microphone and location are allowed only for this site.
  - A 404 page.
- Checked with `python D:\AIYO\_build\check_live.py`: all 121 served files are byte-identical to D:\AIYO\deploy, X-Robots-Tag is "noindex, nofollow", and a missing page returns 404.
- Anyone with the link can open the site, but it isn't listed on search engines. The complaint form is still preview-only and sends nothing.
- To update:
  1. Run make_deploy.py.
  2. Cloudflare > Workers & Pages > aiyo-lk > Create deployment, and upload D:\AIYO\deploy.zip.
  3. Run check_live.py.
- Other cloud setup, done earlier through ChatGPT:
  - Private GitHub repository: hameedlovescats/aiyo.
  - Cloudflare R2 bucket aiyo-complaints: private and empty.
  - Supabase project aiyo, ID yqkvucfqhmtmrbtoepag, in Mumbai on the free plan, with no tables yet.
