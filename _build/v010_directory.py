# v010: Guides list redesign. Same content, new look:
#   - the six most common jobs become paper queue tokens with the office's short name stamped on them
#   - every guide becomes a row on an office directory board, grouped by topic (no more grid of identical boxes)
# Each edit must match exactly once, otherwise nothing is written.
import re
B = r'D:\AIYO\_build'
S = r'D:\AIYO\site'
edits = {}
load = lambda p: open(p, encoding='utf-8', newline='').read()

def swap(text, old, new, label):
    assert text.count(old) == 1, 'not found once: ' + label
    return text.replace(old, new)

# ---------- 1. build script ----------
p = B + r'\build_guides.py'
t = load(p)
a = t.index('def card(x):')
b = t.index('counts = collections.Counter(x[\'cat\'] for x in guides)')
t = t[:a] + '''# short names people actually use for each office
SHORT = {
    'Department for Registration of Persons': 'DRP', 'Registrar General’s Department': 'RGD', 'Department of Motor Traffic': 'DMT',
    'Department of Immigration and Emigration': 'Immigration', 'Sri Lanka Police': 'Police', 'Foreign Employment Bureau (SLBFE)': 'SLBFE',
    'Right to Information Commission': 'RTI', 'National Water Supply and Drainage Board': 'Water Board', 'Public Utilities Commission': 'PUCSL',
    'University Grants Commission': 'UGC', 'Credit Information Bureau (CRIB)': 'CRIB', 'Inland Revenue Department': 'IRD',
    'Department of Labour': 'Labour Dept', 'Ministry of Education': 'Education', 'Central Bank of Sri Lanka': 'CBSL',
    'Provincial revenue licence office': 'eRL', 'Parliamentary Ombudsman': 'Ombudsman', 'Human Rights Commission': 'HRCSL',
    'Sri Lanka CERT': 'CERT', 'Urban Development Authority': 'UDA', 'Employees’ Trust Fund Board': 'ETF', 'Ministry of Foreign Affairs': 'MFA',
    'Department of Examinations': 'Exams Dept', 'Telecommunications Regulatory Commission': 'TRCSL', 'Sri Lanka Railways': 'Railways',
    'Ceylon Electricity Board': 'CEB', 'Consumer Affairs Authority': 'CAA', 'National Child Protection Authority': 'NCPA',
    'National Transport Commission': 'NTC', 'Government of Sri Lanka': 'gov.lk', 'LECO': 'LECO', 'Ministry of Health': 'Health',
    'Sri Lanka Medical Council': 'SLMC',
}
short = lambda office: SHORT.get(office, office)
# the jobs most people come for, in plain words (shown as queue tokens at the top)
POPULAR = [('G07', 'Get, replace or fix your NIC'), ('G04', 'Get or renew a passport'), ('G09', 'Renew your driving licence'),
           ('G08', 'Copy of a birth, marriage or death certificate'), ('G03', 'Police clearance for a job or visa'), ('G79', 'New water connection')]

def card(x):
    badge = {'recheck': ' <span class="gl-badge">Being rechecked</span>',
             'people': ' <span class="gl-badge">From people’s experience</span>'}.get(x['state'], '')
    k = ' '.join([x['office'], short(x['office']), CATNAME[x['cat']], KEYS[x['cat']]]).lower()
    return (f'<a class="gcard gx-row" href="guides/{x["slug"]}.html" data-cat="{x["cat"]}" data-k="{e(k)}">'
            f'<span class="gx-code">{e(short(x["office"]))}</span><span class="gx-name">{e(x["name"])}{badge}</span>'
            f'<span class="gx-off">{e(x["office"])}</span></a>')

''' + t[b:]
t = swap(t, "cards = '\\n    '.join(card(x) for x in guides)\n", '''sections = []
for c, n in CATS:
    rows = [card(x) for x in guides if x['cat'] == c]
    if rows:
        sections.append(f'<section class="gx-sec" aria-labelledby="gx-{c}"><header class="gx-head"><h2 id="gx-{c}">{e(n)}</h2>'
                        f'<p>{len(rows)} {"guide" if len(rows) == 1 else "guides"}</p></header>'
                        f'<div class="gx-rows">' + ''.join(rows) + '</div></section>')
cards = '\\n    '.join(sections)
byid = {x['id']: x for x in guides}
popular = ''.join(f'<a class="ticket" href="guides/{byid[i]["slug"]}.html"><span class="tk-stamp">{e(short(byid[i]["office"]))}</span>'
                  f'<b>{e(task)}</b><small>{e(byid[i]["office"])}</small></a>' for i, task in POPULAR if i in byid)
''', 'build cards line')
t = swap(t, "page = between(page, 'CARDS', '\\n    ' + cards + '\\n    ')\n",
         "page = between(page, 'CARDS', '\\n    ' + cards + '\\n    ')\npage = between(page, 'POPULAR', popular)\n", 'build popular')
edits[p] = t

# ---------- 2. guides.html ----------
p = S + r'\guides.html'
t = load(p)
t = swap(t, '  <div class="g-tools">\n', '''  <section class="pop" data-gpop aria-labelledby="pop-h">
    <h2 id="pop-h">What most people come for</h2>
    <div class="tickets"><!--POPULAR--><!--/POPULAR--></div>
  </section>

  <div class="g-tools">
''', 'html tools')
m = re.search(r'  <div class="gl-grid" data-guides>\n    <!--CARDS-->.*?<!--/CARDS-->\n  </div>\n', t, re.S)
assert m, 'html grid'
t = t[:m.start()] + '  <div class="gx" data-guides>\n    <!--CARDS--><!--/CARDS-->\n  </div>\n' + t[m.end():]
edits[p] = t

# ---------- 3. app.js: hide empty topics, and the tokens while searching ----------
p = S + r'\app.js'
t = load(p)
t = swap(t, "      if (sel) sel.value = cat;\n", """      $$('.gx-sec', gList).forEach((s) => { s.hidden = !s.querySelector('.gcard:not([hidden])'); });
      const pop = $('[data-gpop]');
      if (pop) pop.hidden = words.length > 0 || cat !== 'all';
      if (sel) sel.value = cat;
""", 'app sections')
edits[p] = t

# ---------- 4. styles ----------
p = S + r'\styles.css'
t = load(p)
assert '.ticket' not in t, 'styles already patched'
t += '''
/* v010 — guides list: queue tokens + office directory board */
.pop { margin-top: clamp(40px, 7vh, 72px); }
.pop h2 { font-size: clamp(1.7rem, 1.2rem + 1.4vw, 2.4rem); margin-bottom: 22px; }
.tickets { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 18px; }
.ticket { position: relative; display: grid; align-content: start; gap: 10px; padding: 30px 18px 20px; border-radius: 4px 4px 10px 10px; text-decoration: none;
  color: #231A12; background: var(--paper); transform: rotate(var(--tilt, -1.4deg)); transition: transform .3s var(--ease), box-shadow .3s; box-shadow: 0 10px 24px rgba(0, 0, 0, .35); }
.ticket:nth-child(even) { --tilt: 1.1deg; }
.ticket:nth-child(3n) { --tilt: -.6deg; }
/* torn-off perforation along the top */
.ticket::before { content: ""; position: absolute; left: 6px; right: 6px; top: -5px; height: 10px; background: radial-gradient(circle, var(--night) 4px, transparent 4.5px) 0 0 / 14px 10px repeat-x; }
.ticket:hover, .ticket:focus-visible { transform: rotate(0) translateY(-6px); box-shadow: 0 18px 34px rgba(0, 0, 0, .45); }
.ticket:focus-visible { outline: 3px solid var(--amber); outline-offset: 4px; }
.tk-stamp { justify-self: start; font-family: var(--display); font-weight: 800; font-size: 2.1rem; line-height: 1; color: #C2261E; padding: 4px 10px 2px;
  box-shadow: inset 0 0 0 2.5px #C2261E; border-radius: 6px; transform: rotate(-3deg); filter: url(#ink-light); }
.ticket b { font-family: var(--display); font-size: 1.45rem; font-weight: 700; line-height: 1.02; }
.ticket small { font-size: .82rem; color: #6E5E48; line-height: 1.3; }

.gx { display: grid; }
.gx-sec { display: grid; grid-template-columns: minmax(200px, 28%) minmax(0, 1fr); gap: 12px clamp(20px, 4vw, 56px); padding: 34px 0 30px; border-top: 1px solid rgba(243, 235, 216, .14); }
.gx-head { align-self: start; position: sticky; top: calc(var(--hdr) + 18px); }
.gx-head h2 { font-size: clamp(1.6rem, 1.1rem + 1.3vw, 2.3rem); line-height: 1; }
.gx-head p { margin-top: 6px; color: var(--muted); font-size: .95rem; }
.gx-rows { display: grid; }
.gx-row { display: grid; grid-template-columns: 7.2rem minmax(0, 1fr) minmax(0, 15rem); gap: 18px; align-items: baseline; padding: 13px 14px; margin: 0 -14px;
  border-radius: 10px; text-decoration: none; color: var(--paper); transition: background-color .15s; }
.gx-row + .gx-row { box-shadow: 0 -1px 0 rgba(243, 235, 216, .07); }
.gx-row:hover, .gx-row:focus-visible { background: rgba(255, 174, 43, .08); }
.gx-row:focus-visible { outline: 2px solid var(--amber); outline-offset: 0; }
.gx-code { font-family: var(--display); font-weight: 700; font-size: 1.05rem; color: var(--amber); }
.gx-name { font-size: 1.12rem; font-weight: 500; line-height: 1.35; transition: color .15s; }
.gx-row:hover .gx-name { color: var(--amber); }
.gx-name .gl-badge { margin-left: 8px; vertical-align: 2px; white-space: nowrap; }
.gx-off { font-size: .88rem; color: var(--muted); text-align: right; line-height: 1.3; }
@media (max-width: 1199px) { .tickets { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px 18px; } }
@media (max-width: 899px) {
  .gx-sec { grid-template-columns: 1fr; padding-top: 26px; }
  .gx-head { position: static; }
  .gx-row { grid-template-columns: 5.6rem minmax(0, 1fr); }
  .gx-off { display: none; }
}
@media (max-width: 599px) {
  .tickets { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 14px; }
  .ticket { padding: 26px 14px 16px; }
  .tk-stamp { font-size: 1.6rem; }
  .ticket b { font-size: 1.2rem; }
}
@media (prefers-reduced-motion: reduce) { .ticket, .ticket:hover { transition: none; } }
'''
edits[p] = t

for p, t in edits.items():
    open(p, 'w', encoding='utf-8', newline='').write(t)
    print('updated', p)
