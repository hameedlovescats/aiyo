# Checks the live site against the local deploy folder: every page answers, content matches, headers are set.
# Run:  python D:\AIYO\_build\check_live.py [https://aiyo-lk.pages.dev]
import os, sys, hashlib, urllib.request, urllib.error, concurrent.futures as cf
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://aiyo-lk.pages.dev').rstrip('/')
DEP = r'D:\AIYO\deploy'
files = [os.path.relpath(os.path.join(r, f), DEP).replace('\\', '/') for r, _, fs in os.walk(DEP) for f in fs]
files = [f for f in files if f != '_headers']

def get(path):
    req = urllib.request.Request(BASE + '/' + path, headers={'User-Agent': 'aiyo-check'})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read(), dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, e.read(), dict(e.headers)
    except Exception as e:
        return 0, str(e).encode(), {}

def check(f):
    # Pages serves /x.html at /x too; ask for the real file name
    st, body, _ = get(f)
    local = open(os.path.join(DEP, f), 'rb').read()
    same = hashlib.md5(body).hexdigest() == hashlib.md5(local).hexdigest()
    return f, st, same

bad = []
with cf.ThreadPoolExecutor(8) as ex:
    for f, st, same in ex.map(check, files):
        if st != 200 or not same:
            bad.append((f, st, 'same' if same else 'DIFFERENT'))
st, body, h = get('')
nf, _, _ = get('this-page-does-not-exist')
print('checked', len(files), 'files | problems:', bad or 'none')
print('home', st, '| X-Robots-Tag:', h.get('X-Robots-Tag') or h.get('x-robots-tag'), '| missing page ->', nf)
