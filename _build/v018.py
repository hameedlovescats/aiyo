# v018: page titles use a short dash ("aiyo! - Public problems, made public"), cookie notice in the centre of the screen.
import os, re, sys, shutil
ROOT = r'D:\AIYO'
SITE = os.path.join(ROOT, 'site')
BUILD = os.path.join(ROOT, '_build')
BAK = os.path.join(BUILD, 'backup-v017')

def rd(p):
    return open(p, encoding='utf-8', newline='').read()
out = {}
def rep(path, old, new, count):
    s = out.get(path) or rd(path)
    n = s.count(old)
    if n != count:
        sys.exit(f'STOP: {os.path.basename(path)}: expected {count} x {old!r}, found {n}')
    out[path] = s.replace(old, new)

rep(os.path.join(SITE, 'index.html'), 'aiyo! — Public problems, made public', 'aiyo! - Public problems, made public', 2)   # <title> + og:title
rep(os.path.join(SITE, 'guides.html'), 'Guides — aiyo!', 'Guides - aiyo!', 2)
rep(os.path.join(SITE, 'privacy.html'), 'Privacy — aiyo!', 'Privacy - aiyo!', 2)
rep(os.path.join(SITE, 'terms.html'), 'Terms — aiyo!', 'Terms - aiyo!', 2)
rep(os.path.join(BUILD, 'guide_template.html'), '{{TITLE}} — aiyo! guides', '{{TITLE}} - aiyo! guides', 2)
rep(os.path.join(BUILD, 'make_deploy.py'), '<title>Page not found — aiyo!</title>', '<title>Page not found - aiyo!</title>', 1)
# the v013 page builder (if privacy/terms are ever rebuilt)
rep(os.path.join(BUILD, 'v013.py'), "<title>{TITLE} — aiyo!</title>", "<title>{TITLE} - aiyo!</title>", 1)
rep(os.path.join(BUILD, 'v013.py'), "title + ' — aiyo!'", "title + ' - aiyo!'", 1)

for name in ['index.html', 'guides.html', 'privacy.html', 'terms.html']:
    p = os.path.join(SITE, name)
    s = re.sub(r'(href="styles\.css)\?v=\d+"', r'\1?v=018"', out[p])
    s = re.sub(r'(src="consent\.js)\?v=\d+"', r'\1?v=018"', s)
    out[p] = s

css = os.path.join(SITE, 'styles.css')
s = rd(css)
if 'v018: cookie notice centred' in s:
    sys.exit('STOP: already applied')
out[css] = s + '''
/* ---------- v018: cookie notice centred on the screen, page dimmed behind it ---------- */
.cc { left: 50%; top: 50%; right: auto; bottom: auto; width: min(440px, calc(100vw - 32px)); max-width: none; transform: translate(-50%, -50%);
  box-shadow: 0 0 0 100vmax rgba(10, 8, 9, .62), 0 24px 70px -10px rgba(0, 0, 0, .8), inset 0 0 0 1px rgba(255, 255, 255, .1); }
.cc p { font-size: 1.02rem; }
.cc-btns { justify-content: stretch; }
.cc-btns .btn { flex: 1 1 0; }
'''

os.makedirs(BAK, exist_ok=True)
for p, t in out.items():
    b = os.path.join(BAK, os.path.relpath(p, ROOT))
    os.makedirs(os.path.dirname(b), exist_ok=True)
    if not os.path.exists(b):
        shutil.copy2(p, b)
    open(p, 'w', encoding='utf-8', newline='').write(t)
    print('wrote', os.path.relpath(p, ROOT))
print('v018 applied')
