# v016: go live to search engines + consent-based Google Analytics / Meta Pixel.
#  - consent.js on every page (Google/Meta load only after "Accept"; "Cookie settings" in the footer)
#  - Search Console verification tag on the home page
#  - IndexNow key file (tells Bing and others when pages change)
#  - privacy page explains the cookies; security policy allows Google/Meta
#  - make_deploy.py ships the new files
# Exact, exactly-once replacements; nothing is written unless every one matches.
import os, re, sys, shutil

ROOT = r'D:\AIYO'
SITE = os.path.join(ROOT, 'site')
BUILD = os.path.join(ROOT, '_build')
BAK = os.path.join(BUILD, 'backup-v015')
GSC = '<meta name="google-site-verification" content="oOv6yHi0KRW8txo-Y4yJoxotPRFDqHCOAXRbwoWpiSQ">\n'
INDEXNOW = 'c1f8400e0e949d84a5ac46dd1aa50516'

def rd(p):
    return open(p, encoding='utf-8', newline='').read()

out = {}
def patch(path, pairs):
    s = out.get(path) or rd(path)
    for old, new in pairs:
        n = s.count(old)
        if n != 1:
            sys.exit(f'STOP: expected 1 match in {os.path.basename(path)}, found {n}: {old[:80]!r}')
        s = s.replace(old, new)
    out[path] = s

CONSENT = '<script src="consent.js?v=016" defer></script>\n</body>'
for name in ['index.html', 'guides.html', 'privacy.html', 'terms.html']:
    p = os.path.join(SITE, name)
    pairs = [('</body>', CONSENT)]
    if name == 'index.html':
        pairs.append(('<link rel="canonical" href="%SITE%/">\n', GSC + '<link rel="canonical" href="%SITE%/">\n'))
    patch(p, pairs)
    s2 = re.sub(r'((?:href="styles\.css|src="app\.js|src="map\.js))\?v=015"', r'\1?v=016"', out[p])
    if s2 == out[p]:
        sys.exit('STOP: no v=015 stamps in ' + name)
    out[p] = s2

patch(os.path.join(BUILD, 'guide_template.html'), [('</body>', '<script src="../consent.js?v={{VER}}" defer></script>\n</body>')])

# privacy page: the same three edits in the source text and in the built page
PRIV = [
    ('        <li>We delete your phone number or email 12 months after your complaint is closed.</li>\n',
     '        <li>We delete your phone number or email 12 months after your complaint is closed.</li>\n'
     '        <li>Google Analytics and Meta only load if you tap Accept, and never see what you write or upload.</li>\n'),
    ('        <li><b>Basic records.</b> Our host, Cloudflare, keeps standard security records such as the time and your internet address. '
     'We count visits with Cloudflare Web Analytics, which doesn’t use cookies or follow you to other sites.</li>\n',
     '        <li><b>Basic records.</b> Our host, Cloudflare, keeps standard security records such as the time and your internet address.</li>\n'
     '        <li><b>Cookies, only if you say yes.</b> If you tap Accept on the cookie notice, we use Google Analytics and the Meta Pixel '
     'to count visits and see which pages help people. They set cookies, and Google and Meta receive details such as the pages you open, '
     'your device and your rough location. They never receive what you write or upload in a complaint. If you tap No thanks, they don’t load at all. '
     'You can change your choice any time with “Cookie settings” at the bottom of every page.</li>\n'),
    ('They store the data for us and can’t use it for anything else. This means your data is kept outside Sri Lanka.</p>',
     'They store the data for us and can’t use it for anything else. This means your data is kept outside Sri Lanka. '
     'If you accept cookies, Google and Meta also receive the visit details described above, under their own privacy policies.</p>'),
]
patch(os.path.join(BUILD, 'legal', 'privacy.body.html'), PRIV)
patch(os.path.join(SITE, 'privacy.html'), PRIV)

# styles: the cookie notice and the footer button
css = os.path.join(SITE, 'styles.css')
s = rd(css)
if 'v016: cookie notice' in s:
    sys.exit('STOP: v016 css already there')
out[css] = s + '''
/* ---------- v016: cookie notice ---------- */
.cc { position: fixed; z-index: 300; left: 16px; right: 16px; bottom: 16px; max-width: 440px; display: grid; gap: 14px; padding: 18px 18px 16px;
  border-radius: 18px; background: var(--night-2); color: var(--paper-2); font-size: .98rem; line-height: 1.45;
  box-shadow: 0 20px 60px -10px rgba(0, 0, 0, .75), inset 0 0 0 1px rgba(255, 255, 255, .09); }
.cc[hidden] { display: none; }
.cc b { color: var(--paper); }
.cc a { color: var(--amber); text-underline-offset: 3px; }
.cc-btns { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
.cc .btn { min-height: 44px; padding: 0 18px; font-size: 1rem; }
@media (min-width: 900px) { .cc { left: auto; right: 24px; bottom: 24px; } }
.foot-cc { margin-left: 20px; padding: 10px 0; border: 0; background: none; font: inherit; color: var(--paper-2); text-decoration: underline; text-underline-offset: 4px; cursor: pointer; }
.foot-cc:hover { color: var(--amber); }
'''

# deploy script: ship the new files, allow Google/Meta in the security policy
patch(os.path.join(BUILD, 'make_deploy.py'), [
    ("'site.webmanifest']", "'site.webmanifest', 'consent.js']"),
    ("https://challenges.cloudflare.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:;",
     "https://challenges.cloudflare.com https://static.cloudflareinsights.com https://www.googletagmanager.com https://connect.facebook.net; "
     "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.google-analytics.com https://www.googletagmanager.com https://www.facebook.com;"),
    ("connect-src 'self' https://cloudflareinsights.com;",
     "connect-src 'self' https://cloudflareinsights.com https://*.google-analytics.com https://*.analytics.google.com "
     "https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net;"),
    ("write('sitemap.xml',", "write(INDEXNOW + '.txt', INDEXNOW)   # IndexNow key file (Bing and others)\nwrite('sitemap.xml',"),
    ("LAUNCH = '--launch' in sys.argv\n", "LAUNCH = '--launch' in sys.argv\nINDEXNOW = '" + INDEXNOW + "'\n"),
])

os.makedirs(BAK, exist_ok=True)
src_consent = os.path.join(BUILD, 'v016', 'consent.js')
for p, t in out.items():
    if os.path.exists(p):
        b = os.path.join(BAK, os.path.relpath(p, ROOT))
        os.makedirs(os.path.dirname(b), exist_ok=True)
        if not os.path.exists(b):
            shutil.copy2(p, b)
    open(p, 'w', encoding='utf-8', newline='').write(t)
    print('wrote', os.path.relpath(p, ROOT))
shutil.copy2(src_consent, os.path.join(SITE, 'consent.js'))
print('wrote site\\consent.js')
print('v016 applied')
