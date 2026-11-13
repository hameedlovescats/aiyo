# Makes the web fonts smaller (v019).
#  - Anek (English body text): keeps only the weights (400-800) and widths (100-105%) the site uses.
#  - Anek Tamil and Gemunu Sinhala: keeps only the Tamil / Sinhala letters that appear on the site
#    (with every joined form they need), so ~200 KB becomes ~50 KB.
# Run it again whenever new Sinhala or Tamil wording is added to a page:
#     python D:\AIYO\_build\make_fonts.py
# Text people type into the form isn't affected: any letter not in these files shows in the phone's own font.
# Needs (once):  pip install fonttools brotli
import glob, io, os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

SRC = r'D:\AIYO\_build\fonts-src'     # the full original fonts (never changed)
OUT = r'D:\AIYO\site\fonts'
SITE = r'D:\AIYO\site'

files = glob.glob(os.path.join(SITE, '*.html')) + glob.glob(os.path.join(SITE, 'guides', '*.html')) \
    + [os.path.join(SITE, n) for n in ('app.js', 'map.js', 'consent.js')]
text = ''.join(io.open(f, encoding='utf-8').read() for f in files if os.path.exists(f))
JOIN = '\u0964\u0965\u200c\u200d\u25cc'
tamil = ''.join(sorted(set(c for c in text if '\u0b80' <= c <= '\u0bff'))) + JOIN + '\u20b9'
sinhala = ''.join(sorted(set(c for c in text if '\u0d80' <= c <= '\u0dff'))) + JOIN + '\u1cf2'

JOBS = [
    # source file,                               output file,                letters,  axis limits
    ('anek-latin-latin-standard-normal.woff2',     'anek-latin-trim.woff2',     None,     {'wght': (400, 800), 'wdth': (100, 105)}),
    ('anek-latin-latin-ext-standard-normal.woff2', 'anek-latin-ext-trim.woff2', None,     {'wght': (400, 800), 'wdth': (100, 105)}),
    ('anek-tamil-tamil-standard-normal.woff2',     'anek-tamil-sub.woff2',      tamil,    {'wght': (400, 800), 'wdth': (80, 100)}),
    ('gemunu-libre-sinhala-wght-normal.woff2',     'gemunu-sinhala-sub.woff2',  sinhala,  None),
]
for src, out, letters, limits in JOBS:
    t = TTFont(os.path.join(SRC, src))
    if letters:
        o = subset.Options()
        o.layout_features = ['*']          # keep every joining rule, so conjuncts still form
        o.notdef_outline = True
        s = subset.Subsetter(o)
        s.populate(text=letters)
        s.subset(t)
    if limits:
        t = instancer.instantiateVariableFont(t, limits)
    t.flavor = 'woff2'
    p = os.path.join(OUT, out)
    t.save(p)
    print(f'{out}: {os.path.getsize(os.path.join(SRC, src)) // 1024} KB -> {os.path.getsize(p) // 1024} KB'
          + (f' ({len(letters) - len(JOIN) - 1} letters)' if letters else ''))

# v021: the app (site/app) gets its own subsets that also cover its Sinhala and Tamil wording
app_text = text + ''.join(io.open(f, encoding='utf-8').read() for f in glob.glob(os.path.join(SITE, 'app', '*.js')) + glob.glob(os.path.join(SITE, 'app', '*.html')))
for src, out, lo, hi, extra, limits in [
        ('anek-tamil-tamil-standard-normal.woff2', 'anek-tamil-app.woff2', '\u0b80', '\u0bff', '\u20b9', {'wght': (400, 800), 'wdth': (80, 100)}),
        ('gemunu-libre-sinhala-wght-normal.woff2', 'gemunu-sinhala-app.woff2', '\u0d80', '\u0dff', '\u1cf2', None)]:
    letters = ''.join(sorted(set(c for c in app_text if lo <= c <= hi))) + JOIN + extra
    t = TTFont(os.path.join(SRC, src))
    o = subset.Options()
    o.layout_features = ['*']
    o.notdef_outline = True
    s = subset.Subsetter(o)
    s.populate(text=letters)
    s.subset(t)
    if limits:
        t = instancer.instantiateVariableFont(t, limits)
    t.flavor = 'woff2'
    t.save(os.path.join(OUT, out))
    print(f'{out}: {os.path.getsize(os.path.join(OUT, out)) // 1024} KB ({len(letters) - len(JOIN) - 1} letters, for the app)')
