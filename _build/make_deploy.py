# Builds the clean folder that goes online: D:\AIYO\deploy  (+ D:\AIYO\deploy.zip)
# Only the live site goes in. No old versions, build tools, notes or chat transcripts.
#
# Run:  python D:\AIYO\_build\make_deploy.py                  public: open to Google and Bing, sitemap listed (live since 11 Nov 2026)
#       python D:\AIYO\_build\make_deploy.py --preview        keep search engines out again (only if you ever need to)
#       python D:\AIYO\_build\make_deploy.py --site https://aiyoo.lk    after moving to your own domain
import os, re, sys, shutil, zipfile, datetime

SITE = r'D:\AIYO\site'
OUT = r'D:\AIYO\deploy'
ZIP = r'D:\AIYO\deploy.zip'

# The site's address, used in share previews, the sitemap and canonical links.
# When you move to your own domain, change it here once (or pass --site).
SITE_URL = 'https://aiyoo-lk.pages.dev'
if '--site' in sys.argv:
    SITE_URL = sys.argv[sys.argv.index('--site') + 1].rstrip('/')
LAUNCH = '--preview' not in sys.argv   # public by default since launch
INDEXNOW = 'c1f8400e0e949d84a5ac46dd1aa50516'

KEEP_FILES = ['index.html', 'guides.html', 'privacy.html', 'terms.html', 'styles.css', 'app.js', 'map.js', 'photo.svg',
              'og.jpg', 'icon.svg', 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'site.webmanifest', 'consent.js', 'fab.js', 'legal.js', 'correction.html', 'correction.js', 'about.html', 'evidence.js', 'download.html']
KEEP_DIRS = ['guides', 'fonts', 'vendor', 'app']

if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT)
for f in KEEP_FILES:
    shutil.copy2(os.path.join(SITE, f), OUT)
for d in KEEP_DIRS:
    # v033: the MapLibre 3D map was replaced by our own island map; its files stay out of the site
    shutil.copytree(os.path.join(SITE, d), os.path.join(OUT, d), ignore=shutil.ignore_patterns('maplibre'))

def write(name, text):
    open(os.path.join(OUT, name), 'w', encoding='utf-8', newline='\n').write(text)

# fill in the site address (pages use %SITE% so the domain lives in one place)
filled = 0
for root, _, files in os.walk(OUT):
    for f in files:
        if f.endswith(('.html', '.webmanifest')):
            p = os.path.join(root, f)
            s = open(p, encoding='utf-8', newline='').read()
            if '%SITE%' in s:
                open(p, 'w', encoding='utf-8', newline='').write(s.replace('%SITE%', SITE_URL))
                filled += 1

# sitemap: every page, with the date it last changed
def lastmod(p):
    return datetime.date.fromtimestamp(os.path.getmtime(p)).isoformat()
urls = [('/', 'index.html'), ('/about', 'about.html'), ('/guides', 'guides.html'), ('/privacy', 'privacy.html'), ('/terms', 'terms.html'), ('/correction', 'correction.html'), ('/download', 'download.html')]
gdir = os.path.join(OUT, 'guides')
urls += [('/guides/' + f[:-5], os.path.join('guides', f)) for f in sorted(os.listdir(gdir), key=lambda n: int(''.join(c for c in n if c.isdigit()) or 0)) if f.endswith('.html')]
write(INDEXNOW + '.txt', INDEXNOW)   # IndexNow key file (Bing and others)
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + ''.join(f'  <url><loc>{SITE_URL}{u}</loc><lastmod>{lastmod(os.path.join(OUT, f))}</lastmod></url>\n' for u, f in urls)
      + '</urlset>\n')

# robots.txt. Preview: keep search engines out, but let chat apps and social sites read the share preview.
SOCIAL = ['facebookexternalhit', 'Facebot', 'Twitterbot', 'LinkedInBot', 'WhatsApp', 'TelegramBot', 'Slackbot', 'Discordbot']
if LAUNCH:
    write('robots.txt', f'User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n')
else:
    write('robots.txt', ''.join(f'User-agent: {b}\n' for b in SOCIAL) + 'Allow: /\n\nUser-agent: *\nDisallow: /\n')

# Cloudflare Pages headers: standard browser protections (+ no indexing while in preview).
# Microphone is allowed only for this site itself (voice notes in the complaint form).
# Cloudflare Web Analytics (cookie-free visitor counts) needs its script and reporting address allowed.
write('_headers', '/*\n'
      + ('' if LAUNCH else '  X-Robots-Tag: noindex, nofollow\n') +
      '''  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: microphone=(self), camera=(self), geolocation=(self), payment=(), usb=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-site
  X-Permitted-Cross-Domain-Policies: none
  Content-Security-Policy: default-src 'self'; script-src 'self' %SCRIPT_HASHES% https://challenges.cloudflare.com https://static.cloudflareinsights.com https://www.googletagmanager.com https://connect.facebook.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.google-analytics.com https://www.googletagmanager.com https://www.facebook.com; media-src 'self' blob:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests
'''
      # browsers keep these instead of downloading them again on every visit
      # (pages always ask for the newest stylesheet/scripts through their ?v= number)
      + ''.join(f'{p}\n  Cache-Control: public, max-age={a}\n' for p, a in [
          ('/fonts/*', 2592000), ('/vendor/*', 2592000), ('/styles.css', 604800), ('/app.js', 604800), ('/map.js', 604800),
          ('/consent.js', 604800), ('/fab.js', 604800), ('/legal.js', 604800), ('/correction.js', 604800), ('/evidence.js', 604800), ('/og.jpg', 604800), ('/icon.svg', 604800), ('/favicon.ico', 604800),
          ('/apple-touch-icon.png', 604800), ('/icon-192.png', 604800), ('/icon-512.png', 604800), ('/photo.svg', 604800),
          ('/app/sw.js', 0), ('/app/app.css', 604800), ('/app/app.js', 604800), ('/app/i18n.js', 604800),
          ('/app/guides.json', 3600), ('/site.webmanifest', 86400)]))

write('404.html', '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found - aiyoo!</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/styles.css?v=%VER%">
<style>
  .nf { min-height: 100vh; display: grid; place-content: center; gap: 18px; padding: 24px; text-align: center; }
  .nf h1 { font-size: clamp(2.6rem, 1rem + 6vw, 5rem); line-height: .95; }
  .nf p { color: var(--paper-2); max-width: 36ch; margin: 0 auto; }
  .nf nav { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
</style>
</head>
<body>
<main class="nf">
  <h1>This page isn’t here.</h1>
  <p>The link may be old or mistyped. Start again from the home page or the guides.</p>
  <nav><a class="btn btn-amber" href="/">Home page</a> <a class="btn btn-line" href="/guides.html">All guides</a></nav>
</main>
</body>
</html>
''')

# the 404 page asks for the same stylesheet version as the home page
_v = re.search(r'styles\.css\?v=(\d+)', open(os.path.join(OUT, 'index.html'), encoding='utf-8').read()).group(1)
_p = os.path.join(OUT, '404.html')
open(_p, 'w', encoding='utf-8', newline='\n').write(open(_p, encoding='utf-8').read().replace('%VER%', _v))

# v024: only the inline scripts we wrote may run (no 'unsafe-inline'): each one is allowed by its fingerprint.
# If someone ever manages to inject a <script> into a page, the browser refuses to run it.
import base64, hashlib
_hashes = set()
for _r, _, _fs in os.walk(OUT):
    for _f in _fs:
        if _f.endswith('.html'):
            _t = open(os.path.join(_r, _f), encoding='utf-8').read()
            for _m in re.finditer(r'<script(?![^>]*\bsrc=)(?![^>]*application/ld\+json)[^>]*>(.*?)</script>', _t, re.S):
                _hashes.add("'sha256-" + base64.b64encode(hashlib.sha256(_m.group(1).encode('utf-8')).digest()).decode() + "'")
_hp = os.path.join(OUT, '_headers')
_ht = open(_hp, encoding='utf-8').read().replace('%SCRIPT_HASHES%', ' '.join(sorted(_hashes)))
open(_hp, 'w', encoding='utf-8', newline='\n').write(_ht)
print(f'inline scripts allowed by fingerprint: {len(_hashes)}')

if os.path.exists(ZIP):
    os.remove(ZIP)
n = 0
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(OUT):
        for f in files:
            p = os.path.join(root, f)
            z.write(p, os.path.relpath(p, OUT))
            n += 1
size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(OUT) for f in fs)
print(f'mode: {"LAUNCH (open to search engines)" if LAUNCH else "preview (search engines kept out)"} | address: {SITE_URL} | {filled} pages filled in | sitemap: {len(urls)} pages')
print(f'deploy folder: {n} files, {size / 1e6:.1f} MB -> {OUT}')
print(f'zip: {os.path.getsize(ZIP) / 1e6:.1f} MB -> {ZIP}')
