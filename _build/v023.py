# v023: website header. Guides goes back to a plain link like the others; "Open the app" is the one highlighted link.
# The phone menu and the footer say "Open the app" too. Run once:  python D:\AIYO\_build\v023.py
import os, re, shutil, sys

B = r'D:\AIYO\_build'
S = r'D:\AIYO\site'
BK = os.path.join(B, 'backup-v023')
os.makedirs(BK, exist_ok=True)

GUIDES = re.compile(r'<a class="nav-page( is-here)?" href="([^"]*guides\.html)"( aria-current="page")?\s*>Guides<svg[^>]*><path[^>]*/></svg></a>')

def fix(path, send_href):
    t = open(path, encoding='utf-8', newline='').read()
    bk = os.path.join(BK, os.path.basename(path))
    if not os.path.exists(bk):
        shutil.copy2(path, bk)
    t, n1 = GUIDES.subn(lambda m: f'<a href="{m.group(2)}"' + (' class="is-current" aria-current="page"' if m.group(1) else '') + '>Guides</a>', t)
    t, n2 = re.subn(r'<a class="nav-page" href="/app/">Open the app', '<a class="nav-app" href="/app/">Open the app', t)
    # phone menu: "Open the app" just above the Send button (index.html already has a plain "Get the app" there)
    if '<a href="/app/">Get the app</a>\n    <a class="btn btn-amber"' in t:
        t, n3 = re.subn(r'    <a href="/app/">Get the app</a>\n', '', t)
    else:
        n3 = 1
    sheet_btn = f'    <a class="btn btn-amber" href="{send_href}">Send a complaint</a>\n  </nav>\n</div>'
    k = t.count(sheet_btn)
    t = t.replace(sheet_btn, f'    <a class="sheet-app" href="/app/">Open the app →</a>\n' + sheet_btn)
    t, n4 = re.subn(r'<a href="/app/">Get the app</a>', '<a href="/app/">Open the app</a>', t)
    t, n5 = re.subn(r'styles\.css\?v=\d+', 'styles.css?v=023', t)
    if (n1, n2, n3, k, n4) != (1, 1, 1, 1, 1) or n5 > 1:
        sys.exit(f'STOP: {path}: guides {n1}, app {n2}, menu {n3}, sheet {k}, footer {n4}, css {n5}')
    open(path, 'w', encoding='utf-8', newline='').write(t)
    print('patched', path)

fix(os.path.join(S, 'index.html'), '#send')
for n in ('guides.html', 'privacy.html', 'terms.html'):
    fix(os.path.join(S, n), 'index.html#send')
fix(os.path.join(B, 'guide_template.html'), '../index.html#send')

css = os.path.join(S, 'styles.css')
t = open(css, encoding='utf-8').read()
if 'v023: "Open the app"' not in t:
    shutil.copy2(css, os.path.join(BK, 'styles.css'))
    t = t.rstrip('\n') + '''

/* v023: "Open the app" is the one highlighted link in the header (Guides is a plain link again) */
.nav a.nav-app { display: inline-flex; align-items: center; gap: 7px; color: var(--amber); padding: 9px 18px; border-radius: 999px;
  background: rgba(255, 174, 43, .1); box-shadow: inset 0 0 0 1.5px var(--amber), 0 0 22px rgba(255, 174, 43, .28); font-weight: 700;
  transition: background .2s, color .2s, box-shadow .2s; }
.nav a.nav-app::after { display: none; }
.nav a.nav-app svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; transition: transform .2s var(--ease); }
.nav a.nav-app:hover, .nav a.nav-app:focus-visible { background: var(--amber); color: #1A1206; box-shadow: 0 0 26px rgba(255, 174, 43, .45); }
.nav a.nav-app:hover svg { transform: translateX(3px); }
.sheet a.sheet-app { color: var(--amber); }
'''
    open(css, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', css)
print('v023 patches done')
