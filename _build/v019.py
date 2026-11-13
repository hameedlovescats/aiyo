# v019: speed, health and brand search.
#  - cookie notice: bottom of the screen, centred (no dimming)
#  - the first headline shows straight away instead of waiting for the animation scripts (faster first view)
#  - smaller fonts (made by make_fonts.py; the originals move to _build\fonts-src)
#  - scripts load without holding up the page (defer)
#  - the bot check (Cloudflare Turnstile, ~1.5 MB) loads only when the form comes near the screen
#  - browsers keep fonts, scripts and images instead of re-downloading them every visit
#  - accessibility: the bot-check box gets a proper role
#  - richer brand details for Google (alternate names "aiyo", "aiyo Sri Lanka", country served)
# Exact, exactly-once replacements; nothing is written unless every one matches.
import os, re, sys, shutil

ROOT = r'D:\AIYO'
SITE = os.path.join(ROOT, 'site')
BUILD = os.path.join(ROOT, '_build')
BAK = os.path.join(BUILD, 'backup-v018')

def rd(p):
    return open(p, encoding='utf-8', newline='').read()

out = {}
def patch(path, pairs):
    s = out.get(path) or rd(path)
    for old, new in pairs:
        n = s.count(old)
        if n != 1:
            sys.exit(f'STOP: expected 1 match in {os.path.basename(path)}, found {n}: {old[:90]!r}')
        s = s.replace(old, new)
    out[path] = s

css = os.path.join(SITE, 'styles.css')
if 'v019:' in rd(css):
    sys.exit('STOP: v019 already applied')

# ---------- styles.css ----------
patch(css, [
    # fonts: the trimmed files, with the weight/width ranges they now cover
    ('url(fonts/gemunu-libre-sinhala-wght-normal.woff2)', 'url(fonts/gemunu-sinhala-sub.woff2)'),
    ('src: url(fonts/anek-latin-latin-standard-normal.woff2) format("woff2"); font-weight: 100 800; font-stretch: 75% 125%;',
     'src: url(fonts/anek-latin-trim.woff2) format("woff2"); font-weight: 400 800; font-stretch: 100% 105%;'),
    ('src: url(fonts/anek-latin-latin-ext-standard-normal.woff2) format("woff2"); font-weight: 100 800; font-stretch: 75% 125%;',
     'src: url(fonts/anek-latin-ext-trim.woff2) format("woff2"); font-weight: 400 800; font-stretch: 100% 105%;'),
    ('src: url(fonts/anek-tamil-tamil-standard-normal.woff2) format("woff2"); font-weight: 100 800; font-stretch: 75% 125%;',
     'src: url(fonts/anek-tamil-sub.woff2) format("woff2"); font-weight: 400 800; font-stretch: 80% 100%;'),
    # first headline: visible from the first paint; it rises in with CSS instead of waiting for the scripts
    ('.loading .st-0 > *, .loading .story-map { opacity: 0; }',
     '.loading .st-0 > :not(h1), .loading .story-map { opacity: 0; }\n'
     '.anim .st-0 h1 { animation: h1-rise .9s cubic-bezier(.2, .7, .2, 1) both; }\n'
     '@keyframes h1-rise { from { transform: translateY(22px); } }'),
    # cookie notice: bottom centre (replaces the v018 centred version)
    ('/* ---------- v018: cookie notice centred on the screen, page dimmed behind it ---------- */\n'
     '.cc { left: 50%; top: 50%; right: auto; bottom: auto; width: min(440px, calc(100vw - 32px)); max-width: none; transform: translate(-50%, -50%);\n'
     '  box-shadow: 0 0 0 100vmax rgba(10, 8, 9, .62), 0 24px 70px -10px rgba(0, 0, 0, .8), inset 0 0 0 1px rgba(255, 255, 255, .1); }\n',
     '/* ---------- v019: cookie notice at the bottom of the screen, centred ---------- */\n'
     '.cc { left: 50%; right: auto; top: auto; bottom: max(16px, env(safe-area-inset-bottom)); width: min(440px, calc(100vw - 32px)); max-width: none; transform: translateX(-50%);\n'
     '  box-shadow: 0 20px 60px -10px rgba(0, 0, 0, .75), inset 0 0 0 1px rgba(255, 255, 255, .09); }\n'
     '@media (min-width: 900px) { .cc { bottom: 24px; } }\n'),
])

# ---------- pages ----------
DEFER = [
    ('<script src="vendor/gsap.min.js"></script>', '<script src="vendor/gsap.min.js" defer></script>'),
    ('<script src="vendor/ScrollTrigger.min.js"></script>', '<script src="vendor/ScrollTrigger.min.js" defer></script>'),
    ('<script src="vendor/lenis.min.js"></script>', '<script src="vendor/lenis.min.js" defer></script>'),
    ('<script src="app.js?v=016"></script>', '<script src="app.js?v=019" defer></script>'),
    ('<link rel="stylesheet" href="styles.css?v=018">', '<link rel="stylesheet" href="styles.css?v=019">'),
    ('<script src="consent.js?v=018" defer></script>', '<script src="consent.js?v=019" defer></script>'),
    ('href="fonts/anek-latin-latin-standard-normal.woff2"', 'href="fonts/anek-latin-trim.woff2"'),
]
OLD_LD = ('<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"%SITE%/#org","name":"aiyo!",'
          '"url":"%SITE%/","logo":"%SITE%/icon-512.png","email":"buildsbyhameed+aiyo@gmail.com"},{"@type":"WebSite","name":"aiyo!","url":"%SITE%/",'
          '"publisher":{"@id":"%SITE%/#org"}}]}</script>')
NEW_LD = ('<script type="application/ld+json">{"@context":"https://schema.org","@graph":['
          '{"@type":"Organization","@id":"%SITE%/#org","name":"aiyo!","alternateName":["aiyo","aiyo Sri Lanka"],"url":"%SITE%/",'
          '"logo":{"@type":"ImageObject","url":"%SITE%/icon-512.png","width":512,"height":512},"email":"buildsbyhameed+aiyo@gmail.com",'
          '"description":"aiyo! posts public complaints from Sri Lanka where everyone can see them, and keeps posting until they are fixed.",'
          '"areaServed":{"@type":"Country","name":"Sri Lanka"}},'
          '{"@type":"WebSite","@id":"%SITE%/#website","name":"aiyo!","alternateName":["aiyo","aiyo Sri Lanka","aiyo lk"],"url":"%SITE%/",'
          '"inLanguage":"en","publisher":{"@id":"%SITE%/#org"}}]}</script>\n'
          '<meta name="application-name" content="aiyo!">\n<meta name="apple-mobile-web-app-title" content="aiyo!">')
for name in ['index.html', 'guides.html', 'privacy.html', 'terms.html']:
    p = os.path.join(SITE, name)
    pairs = list(DEFER)
    if name == 'index.html':
        pairs += [
            ('<script src="map.js?v=016"></script>', '<script src="map.js?v=019" defer></script>'),
            ('href="fonts/gemunu-libre-sinhala-wght-normal.woff2"', 'href="fonts/gemunu-sinhala-sub.woff2"'),
            ('<div class="f-bot" data-turnstile aria-label=', '<div class="f-bot" data-turnstile role="group" aria-label='),
            (OLD_LD, NEW_LD),
        ]
    patch(p, pairs)

patch(os.path.join(BUILD, 'guide_template.html'), [
    ('<script src="../vendor/gsap.min.js"></script>', '<script src="../vendor/gsap.min.js" defer></script>'),
    ('<script src="../vendor/ScrollTrigger.min.js"></script>', '<script src="../vendor/ScrollTrigger.min.js" defer></script>'),
    ('<script src="../vendor/lenis.min.js"></script>', '<script src="../vendor/lenis.min.js" defer></script>'),
    ('<script src="../app.js?v={{VER}}"></script>', '<script src="../app.js?v={{VER}}" defer></script>'),
    ('href="../fonts/anek-latin-latin-standard-normal.woff2"', 'href="../fonts/anek-latin-trim.woff2"'),
])

# ---------- app.js ----------
patch(os.path.join(SITE, 'app.js'), [
    # the headline is no longer hidden and faded in by the script (CSS does it), only the lines under it
    ("gsap.set('.st-0 > *', { opacity: 0, y: 26 });", "gsap.set('.st-0 > :not(h1)', { opacity: 0, y: 26 });"),
    (".to('.st-0 > *', { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .14 }, .5);",
     ".to('.st-0 > :not(h1)', { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .14 }, .5);"),
    # bot check loads only when it's about to be needed
    ("    window.aiyoTurnstileReady = tsRender;\n"
     "    if (tsBox && !document.querySelector('script[data-ts]')) {\n"
     "      const s = document.createElement('script');\n"
     "      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=aiyoTurnstileReady';\n"
     "      s.async = true; s.defer = true; s.dataset.ts = '1';\n"
     "      document.head.appendChild(s);\n"
     "    }\n",
     "    window.aiyoTurnstileReady = tsRender;\n"
     "    // The bot check is heavy (about 1.5 MB), so it loads only when the form comes near the screen\n"
     "    // or someone starts filling it in, not with the rest of the page.\n"
     "    const tsLoad = () => {\n"
     "      if (!tsBox || document.querySelector('script[data-ts]')) return;\n"
     "      const s = document.createElement('script');\n"
     "      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=aiyoTurnstileReady';\n"
     "      s.async = true; s.defer = true; s.dataset.ts = '1';\n"
     "      document.head.appendChild(s);\n"
     "    };\n"
     "    if (tsBox) {\n"
     "      if ('IntersectionObserver' in window) {\n"
     "        const tsIO = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { tsIO.disconnect(); tsLoad(); } }, { rootMargin: '900px 0px' });\n"
     "        tsIO.observe(form);\n"
     "      } else tsLoad();\n"
     "      form.addEventListener('focusin', tsLoad, { once: true });\n"
     "      form.addEventListener('pointerdown', tsLoad, { once: true });\n"
     "    }\n"),
])

# ---------- make_deploy.py: browser caching, versioned stylesheet on the 404 page ----------
patch(os.path.join(BUILD, 'make_deploy.py'), [
    ('import os, sys, shutil, zipfile, datetime\n', 'import os, re, sys, shutil, zipfile, datetime\n'),
    ("form-action 'self'; object-src 'none'\n''')",
     "form-action 'self'; object-src 'none'\n'''\n"
     "      # browsers keep these instead of downloading them again on every visit\n"
     "      # (pages always ask for the newest stylesheet/scripts through their ?v= number)\n"
     "      + ''.join(f'{p}\\n  Cache-Control: public, max-age={a}\\n' for p, a in [\n"
     "          ('/fonts/*', 2592000), ('/vendor/*', 2592000), ('/styles.css', 604800), ('/app.js', 604800), ('/map.js', 604800),\n"
     "          ('/consent.js', 604800), ('/og.jpg', 604800), ('/icon.svg', 604800), ('/favicon.ico', 604800),\n"
     "          ('/apple-touch-icon.png', 604800), ('/icon-192.png', 604800), ('/icon-512.png', 604800), ('/photo.svg', 604800)]))"),
    ('<link rel="stylesheet" href="/styles.css">', '<link rel="stylesheet" href="/styles.css?v=%VER%">'),
    ("if os.path.exists(ZIP):\n",
     "# the 404 page asks for the same stylesheet version as the home page\n"
     "_v = re.search(r'styles\\.css\\?v=(\\d+)', open(os.path.join(OUT, 'index.html'), encoding='utf-8').read()).group(1)\n"
     "_p = os.path.join(OUT, '404.html')\n"
     "open(_p, 'w', encoding='utf-8', newline='\\n').write(open(_p, encoding='utf-8').read().replace('%VER%', _v))\n\n"
     "if os.path.exists(ZIP):\n"),
])

# ---------- write (with backups) ----------
os.makedirs(BAK, exist_ok=True)
for p, t in out.items():
    b = os.path.join(BAK, os.path.relpath(p, ROOT))
    os.makedirs(os.path.dirname(b), exist_ok=True)
    if not os.path.exists(b):
        shutil.copy2(p, b)
    open(p, 'w', encoding='utf-8', newline='').write(t)
    print('wrote', os.path.relpath(p, ROOT))
print('v019 applied')
