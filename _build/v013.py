# v013: share preview + tab icon, privacy and terms pages, contact, guide markup for Google / AI answers,
# location removal for photos and videos. Every change is an exact, exactly-once replacement; if anything
# doesn't match, nothing is written.
# Run from anywhere:  python D:\AIYO\_build\v013.py
import os, re, shutil, sys

ROOT = r'D:\AIYO'
SITE = os.path.join(ROOT, 'site')
BUILD = os.path.join(ROOT, '_build')
PAGES = os.path.join(ROOT, 'pages')
EMAIL = 'buildsbyhameed+aiyo@gmail.com'

def rd(p):
    return open(p, encoding='utf-8', newline='').read()

out = {}  # path -> new text (written only if every patch applies)

def patch(path, pairs):
    s = out.get(path) or rd(path)
    for old, new in pairs:
        n = s.count(old)
        if n != 1:
            sys.exit(f'STOP: expected 1 match in {os.path.basename(path)}, found {n}: {old[:70]!r}')
        s = s.replace(old, new)
    out[path] = s

def head(prefix, url, title, desc, kind='website'):
    return (f'<link rel="canonical" href="%SITE%{url}">\n'
            f'<link rel="icon" href="{prefix}favicon.ico" sizes="32x32">\n'
            f'<link rel="icon" href="{prefix}icon.svg" type="image/svg+xml">\n'
            f'<link rel="apple-touch-icon" href="{prefix}apple-touch-icon.png">\n'
            f'<link rel="manifest" href="{prefix}site.webmanifest">\n'
            f'<meta property="og:type" content="{kind}">\n'
            f'<meta property="og:site_name" content="aiyo!">\n'
            f'<meta property="og:title" content="{title}">\n'
            f'<meta property="og:description" content="{desc}">\n'
            f'<meta property="og:url" content="%SITE%{url}">\n'
            f'<meta property="og:image" content="%SITE%/og.jpg">\n'
            f'<meta property="og:image:width" content="1200">\n'
            f'<meta property="og:image:height" content="630">\n'
            f'<meta property="og:image:alt" content="aiyo! Public problems, made public.">\n'
            f'<meta name="twitter:card" content="summary_large_image">\n')

def links(prefix):
    return (f'<nav class="foot-links" aria-label="About aiyo"><a href="{prefix}privacy.html">Privacy</a>'
            f'<a href="{prefix}terms.html">Terms</a><a href="mailto:{EMAIL}">Contact us</a></nav>')

THEME = '<meta name="theme-color" content="#141012">\n'
HOME_DESC = 'Broken roads, no water, garbage, slow offices. In Sri Lanka most complaints disappear. aiyo posts them where everyone can see, and keeps posting until they’re fixed.'
GUIDES_DESC = 'Before you go to a government office in Sri Lanka: what to bring and the steps, from the official pages.'
HOME_LD = ('<script type="application/ld+json">{"@context":"https://schema.org","@graph":['
           '{"@type":"Organization","@id":"%SITE%/#org","name":"aiyo!","url":"%SITE%/","logo":"%SITE%/icon-512.png","email":"' + EMAIL + '"},'
           '{"@type":"WebSite","name":"aiyo!","url":"%SITE%/","publisher":{"@id":"%SITE%/#org"}}]}</script>\n')
FOOT_HOME = '<p class="foot-small">Sinhala and Tamil versions of this site are coming. District map: geoBoundaries (CC BY 4.0). © 2026 aiyo.</p>'
FOOT_SLIM = '<p class="foot-small">Sinhala and Tamil versions of this site are coming. © 2026 aiyo.</p>'
div = lambda p, prefix: '<div class="foot-small">' + p.replace(' class="foot-small"', '') + links(prefix) + '</div>'

# ---- home page
patch(os.path.join(SITE, 'index.html'), [
    (THEME, THEME + head('', '/', 'aiyo! — Public problems, made public', HOME_DESC) + HOME_LD),
    (FOOT_HOME, div(FOOT_HOME, '')),
    ('      <p class="f-error" data-f-error role="alert" hidden></p>',
     '      <p class="f-legal">By sending, you agree to our <a href="terms.html">terms</a>. Our <a href="privacy.html">privacy page</a> explains what we keep and for how long.</p>\n'
     '      <p class="f-error" data-f-error role="alert" hidden></p>'),
])
# ---- guides list
patch(os.path.join(SITE, 'guides.html'), [
    (THEME, THEME + head('', '/guides', 'Guides — aiyo!', GUIDES_DESC)),
    (FOOT_SLIM, div(FOOT_SLIM, '')),
])
# ---- guide page template
patch(os.path.join(BUILD, 'guide_template.html'), [
    (THEME, THEME + head('../', '/guides/{{SLUG}}', '{{TITLE}} — aiyo! guides', '{{DESC}}', 'article') + '{{JSONLD}}\n'),
    (FOOT_SLIM, div(FOOT_SLIM, '../')),
])
# ---- guide builder: page address + structured data (HowTo steps, breadcrumb) for Google and AI answers
patch(os.path.join(BUILD, 'build_guides.py'), [
    ("def guide_page(x, prev, nxt):\n",
     '''def jsonld(x, desc):
    """Structured data: lets Google and AI assistants read the guide as steps, with what to bring."""
    url = '%SITE%/guides/' + x['slug']
    graph = [{'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Guides', 'item': '%SITE%/guides'},
        {'@type': 'ListItem', 'position': 2, 'name': CATNAME[x['cat']], 'item': '%SITE%/guides#gx-' + x['cat']},
        {'@type': 'ListItem', 'position': 3, 'name': x['name'], 'item': url}]}]
    if x['state'] != 'recheck' and x['steps']:
        graph.append({'@type': 'HowTo', 'name': x['name'], 'description': desc, 'url': url,
                      'supply': [{'@type': 'HowToSupply', 'name': b} for b in x['bring']],
                      'step': [{'@type': 'HowToStep', 'position': i + 1, 'text': t} for i, (t, _) in enumerate(x['steps'])]})
    data = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False).replace('</', '<\\\\/')
    return '<script type="application/ld+json">' + data + '</script>'

def guide_page(x, prev, nxt):
'''),
    ("""    rep = {
        'TITLE': e(x['name']), 'DESC': e(f'{x["name"]}: what to bring and the steps, from the official {x["office"]} page.'),""",
     """    desc = f'{x["name"]}: what to bring and the steps, from the official {x["office"]} page.'
    rep = {
        'TITLE': e(x['name']), 'DESC': e(desc), 'SLUG': x['slug'], 'JSONLD': jsonld(x, desc),"""),
])
# ---- version stamps on the two hand-written pages
for name in ['index.html', 'guides.html']:
    p = os.path.join(SITE, name)
    s = out[p]
    s2 = re.sub(r'((?:href="styles\.css|src="app\.js|src="map\.js))\?v=012"', r'\1?v=013"', s)
    if s2 == s:
        sys.exit(f'STOP: no v=012 stamps in {name}')
    out[p] = s2

# ---- server code: take location out of photos and videos before storing
patch(os.path.join(PAGES, 'functions', 'api', 'complaint.js'), [
    ("\nconst MAX_FILES = 6;", "\nimport { stripLocation } from '../../lib/strip.js';\n\nconst MAX_FILES = 6;"),
    ("""      await env.COMPLAINTS.put(key, f, { httpMetadata: { contentType: f.type || 'application/octet-stream' } });
      const m = await sb('complaint_media', { complaint_id: id, kind, r2_key: key, mime_type: f.type || null, size_bytes: f.size, uploaded: true });""",
     """      // photos and videos: take out the GPS location before storing (lib/strip.js)
      const body = kind === 'photo' || kind === 'video' ? (await stripLocation(f)).blob : f;
      await env.COMPLAINTS.put(key, body, { httpMetadata: { contentType: f.type || 'application/octet-stream' } });
      const m = await sb('complaint_media', { complaint_id: id, kind, r2_key: key, mime_type: f.type || null, size_bytes: body.size, uploaded: true });"""),
])

# ---- styles
css = os.path.join(SITE, 'styles.css')
CSS = '''
/* ---------- v013: footer links, form note, privacy + terms pages ---------- */
.foot-links { margin-top: 12px; }
.foot-links a { display: inline-block; margin-left: 20px; padding: 6px 0; color: var(--paper-2); text-underline-offset: 4px; }
.foot-links a:first-child { margin-left: 0; }
.foot-links a:hover { color: var(--amber); }
.f-legal { color: var(--muted); font-size: .9rem; line-height: 1.45; }
.f-legal a { color: var(--paper-2); text-underline-offset: 3px; }
.f-legal a:hover { color: var(--amber); }
.legal .gd-head { max-width: 48rem; }
.legal-lead { max-width: 46ch; color: var(--paper-2); font-size: clamp(1.15rem, 1rem + .5vw, 1.4rem); line-height: 1.45; }
.legal-body { display: grid; gap: clamp(28px, 4vh, 40px); max-width: 46rem; margin-top: clamp(32px, 6vh, 56px); }
.legal-body > section > h2 { font-size: clamp(1.7rem, 1.3rem + 1.2vw, 2.3rem); margin-bottom: 12px; }
.legal-body p, .legal-body li { color: var(--paper-2); line-height: 1.55; }
.legal-body p + p { margin-top: 12px; }
.legal-body > section > ul { list-style: disc; margin: 12px 0 0; padding-left: 1.2em; display: grid; gap: 8px; }
.legal-body b { color: var(--paper); }
.legal-body a { color: var(--amber); text-underline-offset: 3px; overflow-wrap: anywhere; }
.legal-sum h2 { margin-bottom: 14px; }
'''
s = rd(css)
if 'v013: footer links' in s:
    sys.exit('STOP: styles.css already has the v013 block')
out[css] = s + CSS

# ---- privacy + terms pages (shell = same header and footer as the guides)
SHELL = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{TITLE} - aiyo!</title>
<meta name="description" content="{DESC}">
<meta name="theme-color" content="#141012">
{HEAD}<link rel="preload" href="fonts/gemunu-libre-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/anek-latin-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.css?v=013">
<script>
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('anim', 'loading');
</script>
</head>
<body>

<a class="skip" href="#main">Skip to content</a>

<header class="hdr is-solid" data-hdr>
  <a class="logo" href="index.html" aria-label="aiyo! — home"><span class="logo-word">aiyo<span class="logo-bang">!</span></span></a>
  <nav class="nav" aria-label="Sections">
    <a href="index.html#story">The story</a>
    <a href="index.html#why">Why nothing changes</a>
    <a href="index.html#how">How it works</a>
    <a class="nav-page" href="guides.html">Guides<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4"/></svg></a>
  </nav>
  <div class="hdr-right">
    <a class="btn btn-amber hdr-cta" href="index.html#send">Send a complaint</a>
    <button class="menu" type="button" aria-expanded="false" aria-controls="sheet" aria-label="Open menu"><span></span><span></span></button>
  </div>
</header>

<div class="sheet" id="sheet" hidden>
  <nav aria-label="Sections">
    <a href="index.html#story">The story</a>
    <a href="index.html#why">Why nothing changes</a>
    <a href="index.html#how">How it works</a>
    <a href="guides.html">Guides</a>
    <a class="btn btn-amber" href="index.html#send">Send a complaint</a>
  </nav>
</div>

<main id="main" class="gpage legal">
{BODY}
</main>

<footer class="foot foot-slim">
  <div class="foot-row">
    <p>aiyo is independent. It isn’t a government service and doesn’t replace an official complaint. We check what we post, name offices rather than people, and never post who complained.</p>
    {FOOT}
  </div>
</footer>

<script src="vendor/gsap.min.js"></script>
<script src="vendor/ScrollTrigger.min.js"></script>
<script src="vendor/lenis.min.js"></script>
<script src="app.js?v=013"></script>
</body>
</html>
'''
LEGAL = {
    'privacy': ('Privacy', 'What aiyo keeps when you send a complaint, who can see it, and when we delete it.'),
    'terms': ('Terms', 'The rules for sending complaints to aiyo and how we post them.'),
}
for slug, (title, desc) in LEGAL.items():
    body = rd(os.path.join(BUILD, 'legal', slug + '.body.html')).rstrip('\n')
    page = (SHELL.replace('{TITLE}', title).replace('{DESC}', desc).replace('{HEAD}', head('', '/' + slug, title + ' - aiyo!', desc))
            .replace('{BODY}', body).replace('{FOOT}', div(FOOT_SLIM, '')))
    out[os.path.join(SITE, slug + '.html')] = page

out[os.path.join(SITE, 'site.webmanifest')] = ('{\n  "name": "aiyo!",\n  "short_name": "aiyo!",\n  "start_url": "/",\n  "display": "browser",\n'
    '  "background_color": "#141012",\n  "theme_color": "#141012",\n  "icons": [\n'
    '    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },\n'
    '    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }\n  ]\n}\n')

# ---- write everything (keeping a copy of each file as it was, in _build\backup-v012)
BAK = os.path.join(BUILD, 'backup-v012')
for p, s in out.items():
    if os.path.exists(p):
        bak = os.path.join(BAK, os.path.relpath(p, ROOT))
        if not os.path.exists(bak):
            os.makedirs(os.path.dirname(bak), exist_ok=True)
            shutil.copy2(p, bak)
    open(p, 'w', encoding='utf-8', newline='').write(s)
    print('wrote', os.path.relpath(p, ROOT))
print('v013 patch applied')
