# Health check: every link on the live site.
#  - internal links and assets (href/src) on every page -> must answer 200
#  - external links (mostly official government sources in the guides) -> reported by status
# Run:  python D:\AIYO\_build\check_links.py [https://aiyo-lk.pages.dev]
import re, sys, os, json, urllib.request, urllib.error, ssl, concurrent.futures as cf
from urllib.parse import urljoin, urlparse
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://aiyo-lk.pages.dev').rstrip('/') + '/'
DEP = r'D:\AIYO\deploy'
pages = [os.path.relpath(os.path.join(r, f), DEP).replace('\\', '/') for r, _, fs in os.walk(DEP) for f in fs if f.endswith('.html')]
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36 aiyo-linkcheck'}

def fetch(url, method='GET', verify=True):
    ctx = None if verify else ssl._create_unverified_context()
    req = urllib.request.Request(url, headers=UA, method=method)
    try:
        with urllib.request.urlopen(req, timeout=25, context=ctx) as r:
            return r.status, r.geturl(), (r.read() if method == 'GET' else b'')
    except urllib.error.HTTPError as e:
        return e.code, url, b''
    except Exception as e:
        return 'ERR ' + type(e).__name__ + ': ' + str(e)[:80], url, b''

internal, external = {}, {}
for p in pages:
    st, _, body = fetch(urljoin(BASE, p))
    html = body.decode('utf-8', 'replace')
    for attr, link in re.findall(r'(href|src)="([^"]+)"', html):
        if link.startswith(('mailto:', 'tel:', 'data:', 'javascript:')):
            continue
        absu = urljoin(urljoin(BASE, p), link).split('#')[0]
        if not absu:
            continue
        (internal if absu.startswith(BASE) else external).setdefault(absu, set()).add(p)

def chk_int(u):
    st, _, _ = fetch(u)
    return u, st

broken_int = []
with cf.ThreadPoolExecutor(10) as ex:
    for u, st in ex.map(chk_int, internal):
        if st != 200:
            broken_int.append((u.replace(BASE, '/'), st, sorted(internal[u])[:3]))

def chk_ext(u):
    st, final, _ = fetch(u)
    note = ''
    if isinstance(st, str) and 'SSL' in st.upper() or (isinstance(st, str) and 'CERTIFICATE' in st.upper()):
        st2, final, _ = fetch(u, verify=False)
        note = 'certificate problem on their site' + ('' if isinstance(st2, int) and st2 < 400 else '; still fails')
        st = st2
    return u, st, final, note

ext_res = []
with cf.ThreadPoolExecutor(12) as ex:
    ext_res = list(ex.map(chk_ext, external))

ok = [r for r in ext_res if isinstance(r[1], int) and r[1] < 400 and not r[3]]
bad = [r for r in ext_res if r not in ok]
print(f'pages scanned: {len(pages)} | internal links/assets: {len(internal)} | broken internal: {len(broken_int)}')
for b in broken_int: print('  INTERNAL', b)
print(f'external links: {len(external)} | OK: {len(ok)} | problems: {len(bad)}')
by = {}
for u, st, final, note in bad:
    by.setdefault(str(st) + (' | ' + note if note else ''), []).append((u, len(external[u])))
for k, v in sorted(by.items(), key=lambda kv: -len(kv[1])):
    print(f'  [{k}] x{len(v)}')
    for u, n in v[:6]:
        print(f'     {u}  (on {n} page{"s" if n > 1 else ""})')
json.dump({'broken_internal': broken_int, 'external_problems': [(u, str(st), note, sorted(external[u])) for u, st, final, note in bad]},
          open(r'D:\AIYO\_build\health-links.json', 'w', encoding='utf-8'), indent=1, default=list)
