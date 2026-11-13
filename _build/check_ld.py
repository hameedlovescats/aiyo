import re, json
s = open(r'D:\AIYO\deploy\index.html', encoding='utf-8').read()
m = re.search(r'<script type="application/ld\+json">(.*?)</script>', s)
d = json.loads(m.group(1))
print('valid JSON-LD; sameAs =', d['@graph'][0]['sameAs'])
print('footer links on home:', s.count('rel="me noopener"'))
