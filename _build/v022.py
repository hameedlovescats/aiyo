# v022: accounts (sign-in optional), the aiyo team's review screens, and the app's desktop layout.
# Run once on the laptop:  python D:\AIYO\_build\v022.py      (originals go to D:\AIYO\_build\backup-v022)
import os, shutil, sys

B = r'D:\AIYO\_build'
S = r'D:\AIYO\site'
PG = r'D:\AIYO\pages'
BK = os.path.join(B, 'backup-v022')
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

ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4"/></svg>'
LINK = f'    <a class="nav-page" href="/app/">Open the app{ARROW}</a>\n  </nav>\n  <div class="hdr-right">'
# 1. website header: "Open the app" next to Guides (desktop and phone menu already have "Get the app" in the footer)
for p in [os.path.join(S, n) for n in ('index.html', 'guides.html', 'privacy.html', 'terms.html')] + [os.path.join(B, 'guide_template.html')]:
    patch(p, [('  </nav>\n  <div class="hdr-right">', LINK)])

# 2. server switches: sign-in stays OFF until migration 003 has run in Supabase
patch(os.path.join(PG, 'wrangler.toml'), [(
    'SUPABASE_URL = "https://yqkvucfqhmtmrbtoepag.supabase.co"',
    'SUPABASE_URL = "https://yqkvucfqhmtmrbtoepag.supabase.co"\n'
    '# v022 sign-in: "1" only after _build\\supabase\\003_accounts.sql has run and email codes are set up in Supabase Auth\n'
    'AUTH_READY = "0"\n'
    '# "1" once Google is switched on in Supabase (Authentication > Providers > Google)\n'
    'AUTH_GOOGLE = "0"')])
# 3. smaller laptops: make room for "Open the app" by hiding the "Why nothing changes" link between 900 and 1080px
css = os.path.join(S, 'styles.css')
t = open(css, encoding='utf-8').read()
if 'v022: room for' not in t:
    shutil.copy2(css, os.path.join(BK, 'styles.css'))
    t = t.rstrip('\n') + '\n\n/* v022: room for "Open the app" in the header on smaller laptops */\n' \
        '@media (min-width: 900px) and (max-width: 1080px) { .nav a[href$="#why"] { display: none; } }\n'
    open(css, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', css)
# 4. pages ask for the new stylesheet (guide pages get it from build_guides.py --ver 022)
import re
for n in ('index.html', 'guides.html', 'privacy.html', 'terms.html'):
    f = os.path.join(S, n)
    t = open(f, encoding='utf-8', newline='').read()
    t2, k = re.subn(r'styles\.css\?v=\d+', 'styles.css?v=022', t)
    if k != 1:
        sys.exit(f'STOP: {k} stylesheet links in {f}')
    open(f, 'w', encoding='utf-8', newline='').write(t2)
print('stylesheet stamped 022')
print('v022 patches done')
