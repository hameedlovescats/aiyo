# v021: the aiyo! app (opens from the home screen, separate from the website).
# Patches the build scripts and the website pages so they know about /app/. Each change must match exactly once;
# originals go to D:\AIYO\_build\backup-v021 first. Run once:  python D:\AIYO\_build\v021.py
import os, shutil, sys

B = r'D:\AIYO\_build'
S = r'D:\AIYO\site'
BK = os.path.join(B, 'backup-v021')
os.makedirs(BK, exist_ok=True)

def patch(path, pairs):
    txt = open(path, encoding='utf-8', newline='').read()
    bk = os.path.join(BK, os.path.basename(path))
    if not os.path.exists(bk):
        shutil.copy2(path, bk)
    for old, new in pairs:
        n = txt.count(old)
        if n != 1:
            sys.exit(f'STOP: expected 1 match in {path}, found {n}:\n{old[:120]}')
        txt = txt.replace(old, new)
    open(path, 'w', encoding='utf-8', newline='').write(txt)
    print('patched', path)

# 1. guides builder also writes the app's offline copy of every guide
patch(os.path.join(B, 'build_guides.py'), [(
"print('wrote guides.html list and', N, 'guide pages to', gdir)",
"""# ---------- the app's copy of every guide (v021): the app keeps it on the phone, so guides work offline ----------
def app_guide(x):
    steps = [] if x['state'] == 'recheck' else [
        [t, domain(reg[s]['url']) if s in reg else None, reg[s]['url'] if s in reg else None] for t, s in x['steps']]
    return {'id': x['slug'], 'name': x['name'], 'cat': x['cat'], 'office': x['office'], 'short': short(x['office']),
            'who': x['who'], 'state': x['state'], 'bring': x['bring'], 'steps': steps, 'watch': x['watch'],
            'src': [[tidy(reg[s]['title']), reg[s]['url'], src_label(reg[s])] for s in x['src']]}
adir = os.path.join(SITE, 'app')
os.makedirs(adir, exist_ok=True)
with open(os.path.join(adir, 'guides.json'), 'w', encoding='utf-8', newline='\\n') as fh:
    json.dump({'checked': CHECKED, 'cats': [[c, n, counts[c]] for c, n in CATS if counts[c]], 'keys': KEYS,
               'popular': [[byid[i]['slug'], task] for i, task in POPULAR if i in byid],
               'guides': [app_guide(x) for x in guides]}, fh, ensure_ascii=False, separators=(',', ':'))
print('wrote guides.html list and', N, 'guide pages to', gdir, '+ app/guides.json')""")])

# 2. fonts: the app has its own Sinhala and Tamil wording, so it gets its own copies of the two subsets.
#    The website keeps its small ones (no extra download for website visitors).
mf = os.path.join(B, 'make_fonts.py')
txt = open(mf, encoding='utf-8').read()
if 'anek-tamil-app.woff2' not in txt:
    shutil.copy2(mf, os.path.join(BK, 'make_fonts.py'))
    txt = txt.rstrip('\n') + """

# v021: the app (site/app) gets its own subsets that also cover its Sinhala and Tamil wording
app_text = text + ''.join(io.open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(SITE, 'app', '*.js')) + glob.glob(os.path.join(SITE, 'app', '*.html')))
for src, out, lo, hi, extra, limits in [
        ('anek-tamil-tamil-standard-normal.woff2', 'anek-tamil-app.woff2', '\\u0b80', '\\u0bff', '\\u20b9', {'wght': (400, 800), 'wdth': (80, 100)}),
        ('gemunu-libre-sinhala-wght-normal.woff2', 'gemunu-sinhala-app.woff2', '\\u0d80', '\\u0dff', '\\u1cf2', None)]:
    letters = ''.join(sorted(set(c for c in app_text if lo <= c <= hi))) + JOIN + extra
    t = TTFont(os.path.join(SRC, src))
    o = subset.Options()
    o.layout_features = ['*']
    o.notdef_outline = True
    s = subset.Subsetter(o)
    s.populate(text=letters)
    s.subset(t)
    if limits:
        t = instancer.instantiateVariableFont(t, limits)
    t.flavor = 'woff2'
    t.save(os.path.join(OUT, out))
    print(f'{out}: {os.path.getsize(os.path.join(OUT, out)) // 1024} KB ({len(letters) - len(JOIN) - 1} letters, for the app)')
"""
    open(mf, 'w', encoding='utf-8', newline='\n').write(txt)
    print('patched', mf)

# 3. deploy folder includes the app; the service worker is always re-checked
patch(os.path.join(B, 'make_deploy.py'), [
("KEEP_DIRS = ['guides', 'fonts', 'vendor']", "KEEP_DIRS = ['guides', 'fonts', 'vendor', 'app']"),
("('/apple-touch-icon.png', 604800), ('/icon-192.png', 604800), ('/icon-512.png', 604800), ('/photo.svg', 604800)]))",
 "('/apple-touch-icon.png', 604800), ('/icon-192.png', 604800), ('/icon-512.png', 604800), ('/photo.svg', 604800),\n"
 "          ('/app/sw.js', 0), ('/app/app.css', 604800), ('/app/app.js', 604800), ('/app/i18n.js', 604800),\n"
 "          ('/app/guides.json', 3600), ('/site.webmanifest', 86400)]))"),
])

# 4. website: a "Get the app" link, and the old home-screen icon opens the app instead of the website
APP_LINK = '<a href="/app/">Get the app</a>'
patch(os.path.join(S, 'index.html'), [
('<meta name="viewport" content="width=device-width, initial-scale=1">\n',
 '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
 '<script>if (matchMedia(\'(display-mode: standalone)\').matches || navigator.standalone) location.replace(\'/app/\');</script>\n'),
('    <a href="guides.html">Guides →</a>\n', '    <a href="guides.html">Guides →</a>\n    <a href="/app/">Get the app</a>\n'),
('aria-label="About aiyo">', 'aria-label="About aiyo">' + APP_LINK),
])
for p in [os.path.join(S, 'guides.html'), os.path.join(S, 'privacy.html'), os.path.join(S, 'terms.html'), os.path.join(B, 'guide_template.html')]:
    patch(p, [('aria-label="About aiyo">', 'aria-label="About aiyo">' + APP_LINK)])
print('v021 patches done')
