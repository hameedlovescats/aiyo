# v028: the outline and running line round the logo, and the quick complaint slip in the middle of the screen.
# Run once:  python D:\AIYO\_build\v028.py      (originals go to D:\AIYO\_build\backup-v028)
# New files that must already be in place: site\fab.js (v028), _build\v028-styles.css
import os, shutil, sys

ROOT = os.environ.get('AIYO_ROOT', r'D:\AIYO')
B = os.path.join(ROOT, '_build')
S = os.path.join(ROOT, 'site')
BK = os.path.join(B, 'backup-v028')
os.makedirs(os.path.join(BK, 'guides'), exist_ok=True)

if 'v028' not in open(os.path.join(S, 'fab.js'), encoding='utf-8').read():
    sys.exit('STOP: site/fab.js is not the v028 file')

def keep(path, sub=''):
    bk = os.path.join(BK, sub, os.path.basename(path))
    if not os.path.exists(bk):
        shutil.copy2(path, bk)

p = os.path.join(S, 'styles.css')
t = open(p, encoding='utf-8').read()
if 'v028' not in t:
    keep(p)
    t = t.rstrip('\n') + '\n' + open(os.path.join(B, 'v028-styles.css'), encoding='utf-8').read().strip('\n') + '\n'
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', p)

def bump(path, sub=''):
    t = open(path, encoding='utf-8', newline='').read()
    t2 = t.replace('styles.css?v=027', 'styles.css?v=028').replace('fab.js?v=027', 'fab.js?v=028')
    if t2 == t:
        if 'styles.css?v=028' not in t:
            sys.exit('STOP: ' + path + ' has no v027 stylesheet link')
        return 0
    if t2.count('styles.css?v=028') != 1 or t2.count('fab.js?v=028') != 1:
        sys.exit('STOP: ' + path + ': expected one stylesheet link and one button script')
    keep(path, sub)
    open(path, 'w', encoding='utf-8', newline='').write(t2)
    return 1

n = sum(bump(os.path.join(S, f)) for f in ('index.html', 'guides.html', 'privacy.html', 'terms.html'))
gdir = os.path.join(S, 'guides')
n += sum(bump(os.path.join(gdir, f), 'guides') for f in sorted(os.listdir(gdir)) if f.endswith('.html'))
print(n, 'pages now ask for v028')
print('v028 patches done')
