# Adds a version stamp to the CSS/JS links so browsers fetch fresh copies.
# Run from D:\AIYO\site:  python D:\AIYO\_build\stamp.py 007
import re, sys
v = sys.argv[1]
for p in ['index.html', 'guides.html']:
    s = open(p, encoding='utf-8', newline='').read()
    s = re.sub(r'(href="styles\.css|src="app\.js|src="map\.js)(\?v=\w+)?"', lambda m: m.group(1) + '?v=' + v + '"', s)
    open(p, 'w', encoding='utf-8', newline='').write(s)
print('stamped', v)
