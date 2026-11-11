# Checks the built guide pages: every page has steps and sources, links between guides work, no template leftovers.
# Run:  python D:\AIYO\_build\check_guides.py
import glob, re, os
SITE = r'D:\AIYO\site'
pages = sorted(glob.glob(os.path.join(SITE, 'guides', '*.html')))
names = {os.path.basename(p) for p in pages}
problems, hold = [], []
for p in pages:
    s = open(p, encoding='utf-8').read()
    n = os.path.basename(p)
    steps = s.count('<li><p>')
    srcs = s.split('class="gd-box gd-from"')[1].count('<li>') if 'gd-from' in s else 0
    if 'is-hold' in s:
        hold.append(n)
    elif steps == 0:
        problems.append((n, 'no steps'))
    if srcs == 0:
        problems.append((n, 'no sources'))
    for h in re.findall(r'href="(g\d+\.html)"', s):
        if h not in names:
            problems.append((n, 'broken link', h))
    if 'AIYO' in s or '{{' in s:
        problems.append((n, 'leftover text'))
lst = open(os.path.join(SITE, 'guides.html'), encoding='utf-8').read()
for h in re.findall(r'href="guides/(g\d+\.html)"', lst):
    if h not in names:
        problems.append(('guides.html', 'broken link', h))
print('pages', len(pages), '| on hold', hold, '| problems', problems or 'none')
