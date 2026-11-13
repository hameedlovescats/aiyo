# Launch check + IndexNow ping.
#  1. fetches robots.txt, sitemap.xml and a few pages the way Googlebot does, and checks nothing tells search engines to stay away
#  2. sends every sitemap URL to IndexNow (Bing, Yandex, Seznam, Naver share it)
# Run:  python D:\AIYO\_build\launch_check.py [--no-ping]
import sys, json, re, urllib.request, urllib.error
BASE = 'https://aiyo-lk.pages.dev'
KEY = 'c1f8400e0e949d84a5ac46dd1aa50516'
UA = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

def get(path):
    req = urllib.request.Request(BASE + path, headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, r.read().decode('utf-8', 'replace'), dict(r.headers)
    except urllib.error.HTTPError as e:
        return e.code, '', dict(e.headers)

st, robots, _ = get('/robots.txt')
print('robots.txt', st, '|', ' / '.join(l for l in robots.splitlines() if l.strip()))
st, sm, h = get('/sitemap.xml')
urls = re.findall(r'<loc>(.*?)</loc>', sm)
print('sitemap.xml', st, h.get('Content-Type'), '|', len(urls), 'urls')
for p in ['/', '/guides', '/guides/g07', '/privacy']:
    st, body, h = get(p)
    noindex = 'noindex' in (h.get('X-Robots-Tag', '') + h.get('x-robots-tag', '')).lower() or re.search(r'<meta[^>]+robots[^>]+noindex', body, re.I)
    canon = re.search(r'rel="canonical" href="([^"]+)"', body)
    print(f'{p:14} {st} noindex={bool(noindex)} canonical={canon.group(1) if canon else None} title={re.search(r"<title>(.*?)</title>", body).group(1)[:50]!r}')
st, k, _ = get('/' + KEY + '.txt')
print('indexnow key file', st, 'ok' if k.strip() == KEY else 'MISMATCH')

if '--no-ping' not in sys.argv:
    data = json.dumps({'host': 'aiyo-lk.pages.dev', 'key': KEY, 'keyLocation': f'{BASE}/{KEY}.txt', 'urlList': urls}).encode()
    req = urllib.request.Request('https://api.indexnow.org/indexnow', data=data, headers={'Content-Type': 'application/json; charset=utf-8'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print('IndexNow ping:', r.status, '(200/202 = accepted)', len(urls), 'urls')
    except urllib.error.HTTPError as e:
        print('IndexNow ping failed:', e.code, e.read()[:200])
