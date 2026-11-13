# Checks the live complaint endpoint refuses what it should (no real complaint is created).
import urllib.request, urllib.error
BASE = 'https://aiyo-lk.pages.dev'
def go(path, method='GET', data=None, headers=None):
    r = urllib.request.Request(BASE + path, method=method, data=data, headers={'User-Agent': 'aiyo-check', **(headers or {})})
    try:
        with urllib.request.urlopen(r, timeout=20) as x:
            return x.status, dict(x.headers), x.read()[:300].decode('utf-8', 'replace')
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()[:300].decode('utf-8', 'replace')
s, h, _ = go('/')
print('home', s, '| CSP allows bot check:', 'challenges.cloudflare.com' in (h.get('Content-Security-Policy') or ''), '| permissions:', h.get('Permissions-Policy'))
s, _, b = go('/api/complaint'); print('GET  /api/complaint ->', s, b)
form = {'content-type': 'application/x-www-form-urlencoded'}
s, _, b = go('/api/complaint', 'POST', b'what=hello+this+is+only+a+check', {**form, 'origin': BASE}); print('POST without bot check ->', s, b)
s, _, b = go('/api/complaint', 'POST', b'what=x', {**form, 'origin': 'https://evil.example'}); print('POST from another site ->', s, b)
