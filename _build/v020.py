# v020: link the official social profiles.
#  - footer on every page: Instagram, TikTok, Facebook (rel="me": these are aiyo's own accounts)
#  - Organization "sameAs" in the home page's details for Google, so search engines treat the site and profiles as one brand
# Exact, exactly-once replacements; nothing is written unless every one matches.
import os, sys, shutil

ROOT = r'D:\AIYO'
SITE = os.path.join(ROOT, 'site')
BUILD = os.path.join(ROOT, '_build')
BAK = os.path.join(BUILD, 'backup-v019')
IG = 'https://www.instagram.com/aiyoo.lk/'
TT = 'https://www.tiktok.com/@aiyoo.lk'
FB = 'https://www.facebook.com/profile.php?id=61596390873628'

def rd(p):
    return open(p, encoding='utf-8', newline='').read()

out = {}
def patch(path, pairs):
    s = out.get(path) or rd(path)
    for old, new in pairs:
        n = s.count(old)
        if n != 1:
            sys.exit(f'STOP: expected 1 match in {os.path.basename(path)}, found {n}: {old[:90]!r}')
        s = s.replace(old, new)
    out[path] = s

if 'instagram.com/aiyoo.lk' in rd(os.path.join(SITE, 'index.html')):
    sys.exit('STOP: v020 already applied')

MAIL = '<a href="mailto:buildsbyhameed+aiyo@gmail.com">Contact us</a></nav>'
SOCIAL = ('<a href="mailto:buildsbyhameed+aiyo@gmail.com">Contact us</a>'
          f'<a href="{IG}" rel="me noopener" target="_blank">Instagram</a>'
          f'<a href="{TT}" rel="me noopener" target="_blank">TikTok</a>'
          f'<a href="{FB}" rel="me noopener" target="_blank">Facebook</a></nav>')
for p in [os.path.join(SITE, n) for n in ('index.html', 'guides.html', 'privacy.html', 'terms.html')] + [os.path.join(BUILD, 'guide_template.html')]:
    pairs = [(MAIL, SOCIAL)]
    if p.endswith('index.html'):
        pairs.append(('"areaServed":{"@type":"Country","name":"Sri Lanka"}}',
                      '"areaServed":{"@type":"Country","name":"Sri Lanka"},'
                      f'"sameAs":["{IG}","{TT}","{FB}"]}}'))
    patch(p, pairs)

os.makedirs(BAK, exist_ok=True)
for p, t in out.items():
    b = os.path.join(BAK, os.path.relpath(p, ROOT))
    os.makedirs(os.path.dirname(b), exist_ok=True)
    if not os.path.exists(b):
        shutil.copy2(p, b)
    open(p, 'w', encoding='utf-8', newline='').write(t)
    print('wrote', os.path.relpath(p, ROOT))
print('v020 applied')
