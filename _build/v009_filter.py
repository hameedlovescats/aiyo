# v009: the row of topic buttons on the Guides page becomes one "filter" dropdown.
# Each edit must match exactly once, or the script stops without writing anything.
import re
B = r'D:\AIYO\_build'
S = r'D:\AIYO\site'
edits = {}

def load(p):
    return open(p, encoding='utf-8', newline='').read()

def swap(text, old, new, label):
    assert text.count(old) == 1, 'not found once: ' + label
    return text.replace(old, new)

# 1. build script: write <option>s instead of buttons
p = B + r'\build_guides.py'
t = load(p)
t = swap(t, """chips = '\\n      '.join(['<button type="button" data-gf="all" aria-pressed="true">All</button>'] +
                        [f'<button type="button" data-gf="{c}" aria-pressed="false">{e(n)}<small>{counts[c]}</small></button>'
                         for c, n in CATS if counts[c]])""",
"""chips = '\\n        '.join([f'<option value="all">All topics ({N})</option>'] +
                          [f'<option value="{c}">{e(n)} ({counts[c]})</option>' for c, n in CATS if counts[c]])""", 'build chips')
edits[p] = t

# 2. guides.html: buttons row -> dropdown, placed next to the search
p = S + r'\guides.html'
t = load(p)
m = re.search(r'    <p class="g-count" data-gcount aria-live="polite"></p>\n    <div class="g-chips" role="group" aria-label="Filter guides">\n      <!--CHIPS-->.*?<!--/CHIPS-->\n    </div>\n', t, re.S)
assert m, 'guides.html tools block'
t = t[:m.start()] + '''    <label class="g-filter">
      <span class="sr-only">Show guides about</span>
      <select data-gfilter>
        <!--CHIPS--><!--/CHIPS-->
      </select>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
    </label>
    <p class="g-count" data-gcount aria-live="polite"></p>
''' + t[m.end():]
edits[p] = t

# 3. app.js: read the dropdown instead of the buttons
p = S + r'\app.js'
t = load(p)
t = swap(t, """    const chips = $$('[data-gf]');
    const empty = $('[data-gempty]');
    const count = $('[data-gcount]');
    const ids = chips.map((b) => b.dataset.gf);""",
"""    const sel = $('[data-gfilter]');
    const empty = $('[data-gempty]');
    const count = $('[data-gcount]');
    const ids = sel ? [...sel.options].map((o) => o.value) : ['all'];""", 'app vars')
t = swap(t, """      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.gf === cat)));
""", """      if (sel) sel.value = cat;
""", 'app pressed')
t = swap(t, """    chips.forEach((b) => b.addEventListener('click', () => {
      cat = b.dataset.gf;
      try { history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat); } catch (e) { /* file:// */ }
      apply();
    }));
    apply();
    // coming back from a guide: on phones the chosen category can sit off-screen in the chip row
    const on = chips.find((c) => c.dataset.gf === cat);
    if (on && cat !== 'all') { const row = on.parentElement; row.scrollLeft = on.offsetLeft - row.offsetLeft - 16; }
""", """    if (sel) sel.addEventListener('change', () => {
      cat = sel.value;
      try { history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + cat); } catch (e) { /* file:// */ }
      apply();
    });
    apply();
""", 'app listeners')
edits[p] = t

# 4. styles for the dropdown
p = S + r'\styles.css'
t = load(p)
assert '.g-filter' not in t, 'styles already patched'
t += '''
/* v009 — topic filter dropdown */
.g-filter { position: relative; display: inline-flex; align-items: center; }
.g-filter select { appearance: none; -webkit-appearance: none; min-height: 52px; padding: 0 48px 0 20px; border: 0; border-radius: 999px; font: inherit; font-weight: 600;
  color: var(--paper); background: var(--night-2); box-shadow: inset 0 0 0 1.5px rgba(243, 235, 216, .16); cursor: pointer; transition: box-shadow .2s; }
.g-filter select:hover { box-shadow: inset 0 0 0 1.5px rgba(243, 235, 216, .45); }
.g-filter select:focus-visible { outline: none; box-shadow: inset 0 0 0 1.5px var(--amber), 0 0 0 4px rgba(255, 174, 43, .15); }
.g-filter select option { background: #1E1719; color: var(--paper); }
.g-filter svg { position: absolute; right: 20px; width: 16px; height: 16px; pointer-events: none; fill: none; stroke: var(--amber); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
@media (max-width: 899px) { .g-filter { flex: 1 1 100%; } .g-filter select { width: 100%; } }
'''
edits[p] = t

for p, t in edits.items():
    open(p, 'w', encoding='utf-8', newline='').write(t)
    print('updated', p)
