# v027: the logo is the button: its "!" opens the quick complaint slip (replaces the round corner button and the v026 logo trial).
# Run once:  python D:\AIYO\_build\v027.py      (originals go to D:\AIYO\_build\backup-v027)
# New files that must already be in place: site\fab.js (v027), _build\v027-styles.css
import os, shutil, sys

ROOT = os.environ.get('AIYO_ROOT', r'D:\AIYO')
B = os.path.join(ROOT, '_build')
S = os.path.join(ROOT, 'site')
BK = os.path.join(B, 'backup-v027')
os.makedirs(os.path.join(BK, 'guides'), exist_ok=True)

if 'v027' not in open(os.path.join(S, 'fab.js'), encoding='utf-8').read():
    sys.exit('STOP: site/fab.js is not the v027 file')

def keep(path, sub=''):
    bk = os.path.join(BK, sub, os.path.basename(path))
    if not os.path.exists(bk):
        shutil.copy2(path, bk)

p = os.path.join(S, 'styles.css')
t = open(p, encoding='utf-8').read()
if 'v027' not in t:
    keep(p)
    t = t.rstrip('\n') + '\n' + open(os.path.join(B, 'v027-styles.css'), encoding='utf-8').read().strip('\n') + '\n'
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', p)

def bump(path, sub=''):
    t = open(path, encoding='utf-8', newline='').read()
    t2 = t.replace('styles.css?v=026', 'styles.css?v=027').replace('fab.js?v=026', 'fab.js?v=027')
    if t2 == t:
        if 'styles.css?v=027' not in t:
            sys.exit('STOP: ' + path + ' has no v026 stylesheet link')
        return 0
    if t2.count('styles.css?v=027') != 1 or t2.count('fab.js?v=027') != 1:
        sys.exit('STOP: ' + path + ': expected one stylesheet link and one button script')
    keep(path, sub)
    open(path, 'w', encoding='utf-8', newline='').write(t2)
    return 1

n = sum(bump(os.path.join(S, f)) for f in ('index.html', 'guides.html', 'privacy.html', 'terms.html'))
gdir = os.path.join(S, 'guides')
n += sum(bump(os.path.join(gdir, f), 'guides') for f in sorted(os.listdir(gdir)) if f.endswith('.html'))
print(n, 'pages now ask for v027')
print('v027 patches done')
