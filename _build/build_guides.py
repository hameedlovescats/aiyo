# Builds the aiyoo guide pages from the ChatGPT guide research.
# Reads the research folder (never changes it) and writes:
#   <site>\guides.html        (the list, between the <!--CARDS--> markers)
#   <site>\guides\g01.html …  (one page per guide)
# Usage:  python D:\AIYO\_build\build_guides.py [report] [--ver 008]
import json, re, sys, os, html, collections
from urllib.parse import urlparse

SRC = os.environ.get('AIYO_SRC', r'D:\CitizenConnect-SriLanka\docs\03-research\guidance')
SITE = os.environ.get('AIYO_SITE', r'D:\AIYO\site')
HERE = os.path.dirname(os.path.abspath(__file__))
VER = sys.argv[sys.argv.index('--ver') + 1] if '--ver' in sys.argv else '008'
CHECKED = '9 November 2026'

d = json.load(open(os.path.join(SRC, 'GUIDE_PATHS_DRAFT.json'), encoding='utf-8'))
reg = {s['id']: s for s in json.load(open(os.path.join(SRC, 'SOURCE_REGISTER.json'), encoding='utf-8'))['sources']}

# 33 research groups -> 11 categories people recognise
CAT = {
    'identity': 'docs', 'certificates': 'docs', 'civil-registration': 'docs', 'citizenship': 'docs',
    'passports': 'travel', 'immigration': 'travel', 'consular': 'travel',
    'vehicles': 'vehicles', 'licences': 'vehicles', 'transport': 'vehicles', 'transport-complaint': 'vehicles',
    'land': 'land', 'urban-development': 'land',
    'police': 'police', 'cybersecurity': 'police', 'child-protection': 'police', 'human-rights': 'police',
    'employment': 'work', 'foreign-employment': 'work', 'professional-licences': 'work', 'education-employment': 'work',
    'tax': 'money', 'financial-services': 'money', 'financial-complaints': 'money', 'consumer-protection': 'money',
    'utilities': 'utilities',
    'healthcare': 'health', 'healthcare-professional': 'health', 'welfare': 'health',
    'education': 'education', 'education-safety': 'education',
    'grievances': 'complaints', 'right-to-information': 'complaints',
}
CATS = [
    ('docs', 'Certificates and ID'), ('travel', 'Passports and travel'), ('vehicles', 'Vehicles and driving'),
    ('land', 'Land and property'), ('police', 'Police and safety'), ('work', 'Jobs and work abroad'),
    ('money', 'Banks, tax and money'), ('utilities', 'Water, power and phone'), ('health', 'Health and welfare'),
    ('education', 'Schools and exams'), ('complaints', 'Complaints and RTI'),
]
CATNAME = dict(CATS)
CATORDER = {c: i for i, (c, _) in enumerate(CATS)}
# extra search words, so "NIC" or "licence" finds the right guides
KEYS = {'docs': 'nic id identity card birth death marriage certificate', 'travel': 'passport visa abroad embassy',
        'vehicles': 'licence license driving car bike vehicle dmt', 'land': 'land deed property house',
        'police': 'police report complaint', 'work': 'job work abroad epf etf slbfe',
        'money': 'bank tax tin card loan', 'utilities': 'water electricity power ceb leco phone',
        'health': 'hospital doctor welfare', 'education': 'school exam results university', 'complaints': 'complaint rti appeal'}

OFFICE = {
    'police.lk': 'Sri Lanka Police', 'drp.gov.lk': 'Department for Registration of Persons',
    'rgd.gov.lk': 'Registrar General’s Department', 'dmt.gov.lk': 'Department of Motor Traffic',
    'immigration.gov.lk': 'Department of Immigration and Emigration', 'erl2.gov.lk': 'Provincial revenue licence office',
    'hrcsl.lk': 'Human Rights Commission', 'rti.gov.lk': 'Right to Information Commission',
    'rticommission.lk': 'Right to Information Commission', 'cert.gov.lk': 'Sri Lanka CERT',
    'slbfe.lk': 'Foreign Employment Bureau (SLBFE)', 'labourdept.gov.lk': 'Department of Labour',
    'etfb.lk': 'Employees’ Trust Fund Board', 'mfa.gov.lk': 'Ministry of Foreign Affairs',
    'doenets.lk': 'Department of Examinations', 'trc.gov.lk': 'Telecommunications Regulatory Commission',
    'railway.gov.lk': 'Sri Lanka Railways', 'ceb.lk': 'Ceylon Electricity Board', 'leco.lk': 'LECO',
    'pucsl.gov.lk': 'Public Utilities Commission', 'waterboard.lk': 'National Water Supply and Drainage Board',
    'cbsl.gov.lk': 'Central Bank of Sri Lanka', 'crib.lk': 'Credit Information Bureau (CRIB)',
    'ird.gov.lk': 'Inland Revenue Department', 'caa.gov.lk': 'Consumer Affairs Authority',
    'uda.gov.lk': 'Urban Development Authority', 'childprotection.gov.lk': 'National Child Protection Authority',
    'npa.gov.lk': 'National Child Protection Authority', 'ombudsman.gov.lk': 'Parliamentary Ombudsman',
    'health.gov.lk': 'Ministry of Health', 'srilankamedicalcouncil.org': 'Sri Lanka Medical Council',
    'ugc.ac.lk': 'University Grants Commission', 'moe.gov.lk': 'Ministry of Education',
    'ntc.gov.lk': 'National Transport Commission', 'gov.lk': 'Government of Sri Lanka',
}

TESTED = re.compile(r'\b(tested|untested|not exercised|not independently|no (?:real |actual |live )?(?:transaction|submission|claim|'
                    r'supplier|court|filing|appeal|call|record|registration|regulator|portal|passport|airline|application|issuer|insurance))\b|'
                    r'\bexecuted\b|\bperformed\b|not legal advice|placeholder|not public-ready', re.I)
FACT = re.compile(r'\bRs\.? ?\d|\bLKR\b|\d+ ?(working )?days?\b|\b(one|two|three|four|five|six|seven)[ -](working[ -])?days?\b|\d{1,2}[:.]\d{2}', re.I)
GENERIC_WHO = re.compile(r'eligible|as applicable|official route|described', re.I)

def domain(url):
    h = (urlparse(url).hostname or '').lower()
    return h[4:] if h.startswith('www.') else h

def office_for(g):
    for sid in g['links'] + [s.get('source_id') for s in g['steps']]:
        s = reg.get(sid)
        if not s or not s['type'].startswith('official'):
            continue
        h = domain(s['url'])
        while h:
            if h in OFFICE:
                return OFFICE[h]
            h = h.split('.', 1)[1] if '.' in h else ''
    return 'Government office'

def tidy(t):
    t = re.sub(r'\bAIYO\b', 'aiyoo', t)
    t = re.sub(r'\s+', ' ', t).strip().rstrip('.')
    return (t[0].upper() + t[1:]) if t else t

# research-team notes: instructions to reviewers, not advice for visitors
INTERNAL = re.compile(r'\bAIYO\b|review(ed)? required|requires? (a )?(current|independent|specialist|project-specific|direct|legal)|'
                      r'need(s|ed)? (latest|direct|current|its own|specialist|independent|regulatory)|cross-check|reconcile|'
                      r'must be (checked|current-checked|verified)|not (been )?independently|not content-reviewed|\b(was|were) not\b|'
                      r'\bno (agency|payment|counter|certificate|actual|real|live)\b|do not (cache|include|publish|infer|promise|present)|'
                      r'without (maintenance|confirming)|ai-organi[sz]ed|service-status|not proof|not a promise|text-observed|ruled out|'
                      r'consumer-facing|\bguide\b|adjudicat|\bobserved\b|presented as|publication|human language|tested|untested|'
                      r'not exercised|executed|performed|placeholder|public-ready|not legal advice|official reconciliation', re.I)
CUT = re.compile(r';\s*|,? but |, needs |: (?=reconcile|confirm|check)', re.I)
TODO = re.compile(r'^(check|confirm|verify|reconcile|needs?)\b|not verified|amendment|page url|agency statement', re.I)

def watch_note(p):
    """Keep warnings a visitor needs. Drop the research team's own notes, keep the useful part of mixed ones."""
    keep = []
    for part in CUT.split(p):
        part = part.strip()
        if not part or INTERNAL.search(part) or TODO.search(part):
            break
        keep.append(part)
    if not keep:
        return None
    p = '; '.join(keep)
    def page(m):
        w = m.group(1)
        who = 'official' if not w or w.lower() in ('current', 'the', 'this', 'official') else w
        return 'The ' + who + ' page ' + {'states': 'says'}.get(m.group(2).lower(), m.group(2).lower())
    p = re.sub(r'^(?:(?!page\b)(\w+) )?(?:web)?page (states|lists|advertises|cites|describes)', page, p, flags=re.I)
    p = re.sub(r'^Source quotes', 'The official page quotes', p, flags=re.I)
    p = re.sub(r'^Agency advertises', 'The office advertises', p, flags=re.I)
    p = re.sub(r'^Writer paid', 'One person paid', p, flags=re.I)
    return tidy(p)

e = lambda s: html.escape(s, quote=True)
ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4"/></svg>'
EXT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3H3v10h10v-3M9 3h4v4M13 3 7 9"/></svg>'

guides = []
for g in d['guides']:
    used = list(dict.fromkeys([s['source_id'] for s in g['steps'] if s.get('source_id')] + g['links']))
    guides.append({
        'id': g['id'], 'slug': g['id'].lower(), 'name': tidy(g['name']), 'cat': CAT.get(g['group'], 'complaints'),
        'office': office_for(g), 'who': None if GENERIC_WHO.search(g['who']) else tidy(g['who']),
        'bring': [tidy(x) for x in g['prerequisites']],
        'steps': [(tidy(s['description']), s.get('source_id')) for s in sorted(g['steps'], key=lambda s: s['number'])],
        'watch': [w for w in (watch_note(x) for x in g['pitfalls']) if w],
        'src': [sid for sid in used if sid in reg],
        'state': {'BLOCK_FROM_PUBLICATION_UNTIL_RECHECK': 'recheck', 'COMMUNITY_NOT_POLICY': 'people'}.get(g['publication'], 'draft'),
    })
guides.sort(key=lambda x: (CATORDER[x['cat']], int(re.sub(r'\D', '', x['id']) or 0)))
N = len(guides)

if 'report' in sys.argv:
    print('guides', N, '| per category', dict(collections.Counter(x['cat'] for x in guides)))
    print('generic office', [x['id'] for x in guides if x['office'] == 'Government office'])
    print('who shown', sum(1 for x in guides if x['who']), '| watch kept', sum(len(x['watch']) for x in guides),
          'of', sum(len(g['pitfalls']) for g in d['guides']))
    for x in guides:
        for w in x['watch']:
            if FACT.search(w): print('  fact kept:', x['id'], w[:120])
    print('steps mentioning aiyoo:', [x['id'] for x in guides if any('aiyoo' in s for s, _ in x['steps'])])
    sys.exit()

# ---------- the list on guides.html ----------
# short names people actually use for each office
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

counts = collections.Counter(x['cat'] for x in guides)
chips = '\n        '.join([f'<option value="all">All topics ({N})</option>'] +
                          [f'<option value="{c}">{e(n)} ({counts[c]})</option>' for c, n in CATS if counts[c]])
sections = []
for c, n in CATS:
    rows = [card(x) for x in guides if x['cat'] == c]
    if rows:
        sections.append(f'<section class="gx-sec" aria-labelledby="gx-{c}"><header class="gx-head"><h2 id="gx-{c}">{e(n)}</h2>'
                        f'<p>{len(rows)} {"guide" if len(rows) == 1 else "guides"}</p></header>'
                        f'<div class="gx-rows">' + ''.join(rows) + '</div></section>')
cards = '\n    '.join(sections)
byid = {x['id']: x for x in guides}
popular = ''.join(f'<a class="ticket" href="guides/{byid[i]["slug"]}.html"><span class="tk-stamp">{e(short(byid[i]["office"]))}</span>'
                  f'<b>{e(task)}</b><small>{e(byid[i]["office"])}</small></a>' for i, task in POPULAR if i in byid)

def between(text, tag, new):
    pat = re.compile(r'(<!--' + tag + r'-->).*?(<!--/' + tag + r'-->)', re.S)
    assert pat.search(text), 'missing marker ' + tag
    return pat.sub(lambda m: m.group(1) + new + m.group(2), text)

lp = os.path.join(SITE, 'guides.html')
page = open(lp, encoding='utf-8').read()
page = between(page, 'N', str(N))
page = between(page, 'CHIPS', '\n      ' + chips + '\n      ')
page = between(page, 'CARDS', '\n    ' + cards + '\n    ')
page = between(page, 'POPULAR', popular)
open(lp, 'w', encoding='utf-8', newline='\n').write(page)

# ---------- one page per guide ----------
TPL = open(os.path.join(HERE, 'guide_template.html'), encoding='utf-8').read()

def src_label(s):
    return 'People’s post' if s['type'] in ('reddit', 'quora', 'youtube') else ('Official PDF' if s['type'] == 'official_pdf' else 'Official page')

def jsonld(x, desc):
    """Structured data: lets Google and AI assistants read the guide as steps, with what to bring."""
    url = '%SITE%/guides/' + x['slug']
    graph = [{'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Guides', 'item': '%SITE%/guides'},
        {'@type': 'ListItem', 'position': 2, 'name': CATNAME[x['cat']], 'item': '%SITE%/guides#gx-' + x['cat']},
        {'@type': 'ListItem', 'position': 3, 'name': x['name'], 'item': url}]}]
    if x['state'] not in ('recheck', 'people') and x['steps']:
        graph.append({'@type': 'HowTo', 'name': x['name'], 'description': desc, 'url': url,
                      'supply': [{'@type': 'HowToSupply', 'name': b} for b in x['bring']],
                      'step': [{'@type': 'HowToStep', 'position': i + 1, 'text': t} for i, (t, _) in enumerate(x['steps'])]})
    data = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False).replace('</', '<\\/')
    return '<script type="application/ld+json">' + data + '</script>'

def guide_page(x, prev, nxt):
    if x['state'] == 'recheck':
        state = '<p class="gd-state is-hold"><i></i>On hold. The official pages give different answers for this one, so we’re checking before we show the steps.</p>'
    elif x['state'] == 'people':
        state = f'<p class="gd-state is-people"><i></i>From people’s experience, not an official rule. Read on {CHECKED}.</p>'
    else:
        state = f'<p class="gd-state"><i></i>Research draft. Sources were collected on {CHECKED}; not every page was read in full. Current rules and the full application process are unverified. Follow the linked official source before acting.</p>'
    who = f'<p class="gd-who"><b>For</b> {e(x["who"])}</p>' if x['who'] else ''
    if x['state'] == 'recheck':
        steps = '<p class="gd-hold">We’ll add the steps once the office confirms which rule applies. Until then, use the official sources on this page.</p>'
    else:
        lis, last = [], None
        for t, sid in x['steps']:
            s = reg.get(sid)
            link = ''
            if s and sid != last:
                link = (f'<a class="gd-src" href="{e(s["url"])}" target="_blank" rel="noopener">{e(domain(s["url"]))}{EXT}'
                        f'<span class="sr-only"> (opens in a new tab)</span></a>')
            last = sid
            lis.append(f'<li><p>{e(t)}</p>{link}</li>')
        steps = '<ol class="gd-list">' + ''.join(lis) + '</ol>'
    bring = ''.join(f'<li>{e(b)}</li>' for b in x['bring']) or '<li>Nothing listed on the official page</li>'
    watch = ('<section class="gd-box gd-warn" aria-labelledby="wa-h"><h2 id="wa-h">Watch out</h2><ul>'
             + ''.join(f'<li>{e(w)}</li>' for w in x['watch']) + '</ul></section>') if x['watch'] else ''
    srcs = ''.join(f'<li><a href="{e(reg[s]["url"])}" target="_blank" rel="noopener">{e(tidy(reg[s]["title"]))}'
                   f'<span class="sr-only"> (opens in a new tab)</span></a>'
                   f'<small>{src_label(reg[s])} · {e(domain(reg[s]["url"]))}</small></li>' for s in x['src'])

    # 14 November 2026 browser-checked Department of Immigration notice; retain on regeneration.
    if x['id'] == 'G04':
        latest_warning = "<li><b>Official update effective 29 October 2026:</b> Online passport applications are available only to people who previously obtained a passport. First-time applicants must apply in person. Appointments are required at the Kandy, Jaffna, Kurunegala, Vavuniya and Matara regional offices; the Battaramulla head office says no prior appointment is needed. <a href=\"https://www.immigration.gov.lk/pages_e.php?id=65\" target=\"_blank\" rel=\"noopener\">Read the Immigration Department notice (checked 14 November 2026)</a>.</li>"
        latest_source = "<li><a href=\"https://www.immigration.gov.lk/pages_e.php?id=65\" target=\"_blank\" rel=\"noopener\">Official passport application and appointments notice (effective 29 October 2026)<span class=\"sr-only\"> (opens in a new tab)</span></a><small>Official page · immigration.gov.lk · checked 14 November 2026</small></li>"
        watch = watch.replace('<ul>', '<ul>' + latest_warning, 1)
        srcs = latest_source + srcs

    def pn(y, rel):
        if not y:
            return '<span></span>'
        return (f'<a class="gd-pn gd-{rel}" href="{y["slug"]}.html"><small>{"Previous" if rel == "prev" else "Next"} in '
                f'{e(CATNAME[y["cat"]])}</small><b>{e(y["name"])}</b></a>')
    desc = (f'Community field notes about urgent-passport biometrics in Sri Lanka; not an official procedure. Check current Department of Immigration instructions before acting.' if x['state'] == 'people' else f'{x["name"]}: what to bring and the steps, from the official {x["office"]} page.')
    rep = {
        'TITLE': e(x['name']), 'DESC': e(desc), 'SLUG': x['slug'], 'JSONLD': jsonld(x, desc),
        'VER': VER, 'CAT': x['cat'], 'CATNAME': e(CATNAME[x['cat']]), 'OFFICE': e(x['office']), 'NAME': e(x['name']),
        'WHO': who, 'STATE': state, 'STEPS': steps, 'BRING': bring, 'WATCH': watch, 'SOURCES': srcs,
        'PREV': pn(prev, 'prev'), 'NEXT': pn(nxt, 'next'),
    }
    out = TPL
    for k, v in rep.items():
        out = out.replace('{{' + k + '}}', v)
    assert '{{' not in out, 'unfilled template field'
    return out

gdir = os.path.join(SITE, 'guides')
os.makedirs(gdir, exist_ok=True)
for x in guides:
    same = [y for y in guides if y['cat'] == x['cat']]
    j = same.index(x)
    prev = same[j - 1] if j > 0 else None
    nxt = same[j + 1] if j + 1 < len(same) else None
    open(os.path.join(gdir, x['slug'] + '.html'), 'w', encoding='utf-8', newline='\n').write(guide_page(x, prev, nxt))
# ---------- the app's copy of every guide (v021): the app keeps it on the phone, so guides work offline ----------
def app_guide(x):
    steps = [] if x['state'] == 'recheck' else [
        [t, domain(reg[s]['url']) if s in reg else None, reg[s]['url'] if s in reg else None] for t, s in x['steps']]
    return {'id': x['slug'], 'name': x['name'], 'cat': x['cat'], 'office': x['office'], 'short': short(x['office']),
            'who': x['who'], 'state': x['state'], 'bring': x['bring'], 'steps': steps, 'watch': x['watch'],
            'src': [[tidy(reg[s]['title']), reg[s]['url'], src_label(reg[s])] for s in x['src']]}
adir = os.path.join(SITE, 'app')
os.makedirs(adir, exist_ok=True)
with open(os.path.join(adir, 'guides.json'), 'w', encoding='utf-8', newline='\n') as fh:
    json.dump({'checked': CHECKED, 'cats': [[c, n, counts[c]] for c, n in CATS if counts[c]], 'keys': KEYS,
               'popular': [[byid[i]['slug'], task] for i, task in POPULAR if i in byid],
               'guides': [app_guide(x) for x in guides]}, fh, ensure_ascii=False, separators=(',', ':'))
print('wrote guides.html list and', N, 'guide pages to', gdir, '+ app/guides.json')
