# v026: home page footer links fixed, the floating button's animation runs all the time, and a trial of the logo idea (?logo=1).
# Run once:  python D:\AIYO\_build\v026.py      (originals go to D:\AIYO\_build\backup-v026)
# New files that must already be in place: site\fab.js (v026), _build\v026-styles.css
import os, re, shutil, sys

ROOT = os.environ.get('AIYO_ROOT', r'D:\AIYO')
B = os.path.join(ROOT, '_build')
S = os.path.join(ROOT, 'site')
BK = os.path.join(B, 'backup-v026')
os.makedirs(os.path.join(BK, 'guides'), exist_ok=True)

if 'v026' not in open(os.path.join(S, 'fab.js'), encoding='utf-8').read():
    sys.exit('STOP: site/fab.js is not the v026 file')

def keep(path, sub=''):
    bk = os.path.join(BK, sub, os.path.basename(path))
    if not os.path.exists(bk):
        shutil.copy2(path, bk)

# styles
p = os.path.join(S, 'styles.css')
t = open(p, encoding='utf-8').read()
if 'v026' not in t:
    keep(p)
    t = t.rstrip('\n') + '\n' + open(os.path.join(B, 'v026-styles.css'), encoding='utf-8').read().strip('\n') + '\n'
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', p)

# every page asks for the new stylesheet and button script
def bump(path, sub=''):
    t = open(path, encoding='utf-8', newline='').read()
    t2 = t.replace('styles.css?v=025', 'styles.css?v=026').replace('fab.js?v=025', 'fab.js?v=026')
    if t2 == t:
        if 'styles.css?v=026' not in t:
            sys.exit('STOP: ' + path + ' has no v025 stylesheet link')
        return 0
    if t2.count('styles.css?v=026') != 1 or t2.count('fab.js?v=026') != 1:
        sys.exit('STOP: ' + path + ': expected one stylesheet link and one button script')
    keep(path, sub)
    open(path, 'w', encoding='utf-8', newline='').write(t2)
    return 1

n = sum(bump(os.path.join(S, f)) for f in ('index.html', 'guides.html', 'privacy.html', 'terms.html'))
gdir = os.path.join(S, 'guides')
n += sum(bump(os.path.join(gdir, f), 'guides') for f in sorted(os.listdir(gdir)) if f.endswith('.html'))
print(n, 'pages now ask for v026')
print('v026 patches done')
