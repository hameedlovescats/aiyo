import re, os, sys, glob
ROOT = os.environ.get('AIYO_ROOT', r'D:\AIYO')
files = []
for base in ['site', 'pages/functions', 'pages/lib']:
    for dp, dn, fn in os.walk(os.path.join(ROOT, base)):
        if '/versions' in dp or 'node_modules' in dp: continue
        for f in fn:
            if f.endswith(('.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.txt', '.xml', '.svg', '.md')): files.append(os.path.join(dp, f))
files += [os.path.join(ROOT, p) for p in ['pages/wrangler.toml', '_build/make_deploy.py', '_build/build_guides.py', '_build/guide_template.html']]
PROTECT = ["indexedDB.open('aiyo'"]
WORD = re.compile(r"(?<![A-Za-z0-9_\\/])(aiyo|Aiyo|AIYO)(?![A-Za-z0-9_]|-[a-z0-9$`{]|\.[A-Za-z'\"])")
total = 0; changed = []
for f in files:
    s = open(f, encoding='utf-8').read(); o = s
    s = s.replace('buildsbyhameed+aiyo@gmail.com', 'buildsbywess+aiyoo@gmail.com')
    s = s.replace('aiyo-lk', 'aiyoo-lk')
    for i, p in enumerate(PROTECT): s = s.replace(p, f'\x00P{i}\x00')
    s, n = WORD.subn(lambda m: m.group(1) + ('O' if m.group(1) == 'AIYO' else 'o'), s)
    for i, p in enumerate(PROTECT): s = s.replace(f'\x00P{i}\x00', p)
    if s != o:
        open(f, 'w', encoding='utf-8').write(s); changed.append(f); total += n
print(len(files), 'files scanned,', len(changed), 'changed,', total, 'words')
