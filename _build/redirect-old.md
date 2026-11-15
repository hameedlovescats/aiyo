# Old address redirect (v036, 15 Nov 2026)
The site moved from aiyo-lk.pages.dev to aiyoo-lk.pages.dev when the name changed to aiyoo!.
Cloudflare can't rename a pages.dev address, so the old Pages project (aiyo-lk) only serves this folder:
every address is sent to the same path on the new site (301). Deploy from THIS folder (it has no wrangler.toml):
  cd D:\AIYO\_build\redirect-old
  npx wrangler@4.160.0 pages deploy . --project-name aiyo-lk --branch main --commit-dirty=true
