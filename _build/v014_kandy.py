# v014: give the Kandy story scene a big line, like Matara, Jaffna and Batticaloa.
import re, os, shutil
SITE = r'D:\AIYO\site'
p = os.path.join(SITE, 'index.html')
s = open(p, encoding='utf-8', newline='').read()
old = '''        <p class="m-place">Kandy</p>
        <p class="m-line">No water for five days. No notice. No answer on the phone.</p>'''
new = '''        <p class="m-place">Kandy</p>
        <p class="m-big">No water for five days.</p>
        <p class="m-line">No notice. No answer on the phone.</p>'''
assert s.count(old) == 1, 'Kandy block not found exactly once'
s = s.replace(old, new)
s2 = re.sub(r'((?:href="styles\.css|src="app\.js|src="map\.js))\?v=013"', r'\1?v=014"', s)
assert s2 != s, 'no v=013 stamps'
bak = os.path.join(r'D:\AIYO\_build\backup-v013', 'index.html')
os.makedirs(os.path.dirname(bak), exist_ok=True)
shutil.copy2(p, bak)
open(p, 'w', encoding='utf-8', newline='').write(s2)
# report how the CSS/JS treat .m-big, so we know the scene animates like Jaffna's
for f in ['styles.css', 'app.js']:
    t = open(os.path.join(SITE, f), encoding='utf-8').read()
    print(f, 'mentions m-big:', t.count('m-big'), '| mentions .moment:', t.count('moment'))
print('v014 applied')
