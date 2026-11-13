# v025: website header ("Open the app" replaces the Send button), the floating "Send a complaint" stamp with a quick form,
# the specimen beside Privacy and Terms, and the cookie notice's Privacy link.
# Run once:  python D:\AIYO\_build\v025.py      (originals go to D:\AIYO\_build\backup-v025)
# New files that must already be in place: site\fab.js, site\legal.js, _build\v025-styles.css
import os, re, shutil, sys

ROOT = os.environ.get('AIYO_ROOT', r'D:\AIYO')
B = os.path.join(ROOT, '_build')
S = os.path.join(ROOT, 'site')
BK = os.path.join(B, 'backup-v025')
os.makedirs(os.path.join(BK, 'guides'), exist_ok=True)
VER = '025'

for need in (os.path.join(S, 'fab.js'), os.path.join(S, 'legal.js'), os.path.join(B, 'v025-styles.css')):
    if not os.path.exists(need):
        sys.exit('STOP: missing ' + need)

def load(path, sub=''):
    bk = os.path.join(BK, sub, os.path.basename(path))
    if not os.path.exists(bk):
        shutil.copy2(path, bk)
    return open(path, encoding='utf-8', newline='').read()

def save(path, t):
    open(path, 'w', encoding='utf-8', newline='').write(t)

def once(t, pattern, repl, path, what, flags=0):
    t2, n = re.subn(pattern, repl, t, flags=flags)
    if n != 1:
        sys.exit(f'STOP: {path}: expected 1 match for {what}, found {n}')
    return t2

ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4l4 4-4 4"/></svg>'

def header(path, sub='', template=False):
    t = load(path, sub)
    if 'class="hdr-app"' in t:
        print('already done', path)
        return
    # 1. "Open the app" leaves the middle of the header...
    t = once(t, r'\n    <a class="nav-app" href="/app/">Open the app<svg[^>]*><path[^>]*/></svg></a>', '', path, 'nav link')
    # 2. ...and takes the place of the Send button on the right
    t = once(t, r'<a class="btn btn-amber hdr-cta" href="[^"]*#send">Send a complaint</a>',
             lambda m: '<a class="hdr-app" href="/app/">Open the app' + ARROW + '</a>', path, 'header button')
    # 3. phone menu: one button, "Open the app" (the floating stamp sends complaints)
    t = once(t, r'    <a class="sheet-app" href="/app/">Open the app →</a>\n    <a class="btn btn-amber" href="[^"]*#send">Send a complaint</a>\n',
             '    <a class="btn btn-amber sheet-app" href="/app/">Open the app</a>\n', path, 'phone menu')
    t = t.replace('>Guides →</a>', '>Guides</a>')
    # 4. newest stylesheet and scripts, plus the floating stamp
    v = '{{VER}}' if template else VER
    if not template:
        t = once(t, r'styles\.css\?v=\d+', 'styles.css?v=' + VER, path, 'stylesheet version')
        t = re.sub(r'((?:app|consent|map)\.js)\?v=\d+', r'\1?v=' + VER, t)
    t = once(t, r'(<script src="((?:\.\./)?)consent\.js\?v=[^"]+" defer></script>\n)',
             lambda m: m.group(1) + f'<script src="{m.group(2)}fab.js?v={v}" defer></script>\n', path, 'consent script')
    save(path, t)
    print('patched', path)

for n in ('index.html', 'guides.html', 'privacy.html', 'terms.html'):
    header(os.path.join(S, n))
header(os.path.join(B, 'guide_template.html'), template=True)
gdir = os.path.join(S, 'guides')
pages = sorted(f for f in os.listdir(gdir) if f.endswith('.html'))
for f in pages:
    header(os.path.join(gdir, f), 'guides')
print(len(pages), 'guide pages')

# ---------- the specimen beside Privacy and Terms ----------
LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
PRIVACY = '''
  <aside class="spec s1 s2 s3 s4 s5 s6 s7" data-spec data-pre="s" data-steps="p-what,p-use,p-public,p-share,p-keep,p-rights,p-safe" aria-hidden="true">
    <div class="spec-stick">
      <p class="spec-cap"><b>One made-up complaint.</b> Scroll the page and watch what we do with it.</p>
      <div class="spec-file" data-tab="COMPLAINT">
        <div class="spec-top"><span>Ref.</span><b>7C41F0A2</b></div>
        <dl class="spec-rows">
          <div class="sr"><dt>What</dt><dd>Street light outside the school, off for a month.</dd><span class="sr-tag pub">Public</span></div>
          <div class="sr"><dt>Where</dt><dd>School Lane, Kaduwela</dd><span class="sr-tag pub">Public</span></div>
          <div class="sr"><dt>Office</dt><dd>Kaduwela Municipal Council</dd><span class="sr-tag pub">Public</span></div>
          <div class="sr"><dt>Photo</dt><dd>IMG_2041.jpg <span class="strike">GPS 6.9357, 79.9841</span><small>Location removed on arrival</small></dd><span></span></div>
          <div class="sr" data-r="phone"><dt>Phone</dt><dd><span class="redact-live">077 555 0142</span></dd><span class="sr-tag priv">Private</span></div>
          <div class="sr"><dt>Name</dt><dd>Not asked</dd><span></span></div>
        </dl>
        <div class="spec-foot"><p><b>Stored by:</b> Cloudflare and Supabase</p><p><b>Sold, or given to the office:</b> never</p></div>
        <div class="spec-chips"><span>See it</span><span>Fix it</span><span>Delete it</span></div>
        <div class="spec-stamp checked" style="left:92px;top:10px;--r:-5deg"><span>CHECKED</span><small>BY A PERSON</small></div>
        <div class="spec-stamp red gone" style="right:18px;top:250px;--r:-6deg"><span>DELETED</span><small>12 MONTHS AFTER CLOSING</small></div>
        <div class="spec-seal">''' + LOCK + '''</div>
      </div>
      <ol class="spec-caps">
        <li class="on">This is how a complaint arrives.</li>
        <li>The moment it arrives, the photo’s location is removed.</li>
        <li>A person on the team checks it before anything is posted.</li>
        <li>The problem, the place and the office go public. The phone number never does.</li>
        <li>Two companies store it for us. Nobody else gets it.</li>
        <li>Twelve months after it’s closed, the phone number is deleted.</li>
        <li>Ask, and we’ll show you what we hold, correct it or delete it.</li>
        <li>It’s kept in private storage and sent over an encrypted connection.</li>
      </ol>
      <div class="spec-dots"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    </div>
  </aside>
'''
TERMS = '''
  <aside class="spec t1 t2 t3 t4 t5 t6" data-spec data-pre="t" data-steps="t-you,t-we,t-rights,t-misuse,t-wrong,t-law" aria-hidden="true">
    <div class="spec-stick">
      <p class="spec-cap"><b>The whole deal on one sheet.</b> Each line is ticked as you read it.</p>
      <div class="spec-file has-stamp" data-tab="THE DEAL">
        <div class="spec-top"><span>Between</span><b>You &amp; aiyo</b></div>
        <div class="deal">
          <h3>You</h3><h3>aiyo</h3>
          <ul>
            <li class="on" data-t="1">It’s true, as far as you know</li>
            <li class="on" data-t="1">The photos are yours to share</li>
            <li class="on" data-t="1">No threats, no named people</li>
            <li class="on" data-t="1">No one else’s private details</li>
            <li class="on" data-t="4">No spam, no bots</li>
          </ul>
          <ul>
            <li class="on" data-t="2">Checks it before posting</li>
            <li class="on" data-t="2">Names the office, never a person</li>
            <li class="on" data-t="2">May edit it, or not post it</li>
            <li class="on" data-t="3">Takes it down if you ask</li>
            <li class="on" data-t="5">Corrects it if we got it wrong</li>
          </ul>
        </div>
        <p class="spec-note">Nothing here applies until you press Send.</p>
        <div class="spec-stamp send" style="right:24px;bottom:20px;--r:-5deg"><span>NO SMALL PRINT</span><small>THIS PAGE IS ALL OF IT</small></div>
      </div>
      <ol class="spec-caps">
        <li class="on">Two columns: what you promise, and what we promise.</li>
        <li>Your side: tell the truth, and send only what’s yours to share.</li>
        <li>Our side: we check it first, and we name the office, never a person.</li>
        <li>It stays yours. Ask, and we take it down.</li>
        <li>No spam, no bots.</li>
        <li>If we get a post wrong, we fix it.</li>
        <li>That’s all of it. There’s no small print.</li>
      </ol>
      <div class="spec-dots"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    </div>
  </aside>
'''
for name, block in (('privacy.html', PRIVACY), ('terms.html', TERMS)):
    p = os.path.join(S, name)
    t = load(p)
    if 'data-spec' in t:
        print('already done', p)
        continue
    if t.count('  </div>\n</main>') != 1:
        sys.exit('STOP: ' + p + ': end of page body not found once')
    t = t.replace('  </div>\n</main>', '  </div>\n' + block + '</main>')
    t = once(t, r'(<script src="fab\.js\?v=\d+" defer></script>\n)', lambda m: m.group(1) + f'<script src="legal.js?v={VER}" defer></script>\n', p, 'fab script')
    if name == 'privacy.html':
        t = once(t, r'<li><b>Cookies, only if you say yes\.</b>', '<li id="cookies"><b>Cookies, only if you say yes.</b>', p, 'cookies paragraph')
    save(p, t)
    print('specimen added to', p)

# ---------- cookie notice: its Privacy link goes to the cookies paragraph (on the Privacy page it used to reload the same page) ----------
p = os.path.join(S, 'consent.js')
t = load(p)
if 'privacy.html#cookies' not in t:
    t = once(t, re.escape("""<a href="/privacy.html">Privacy</a></p>'"""),
             lambda m: """<a href="' + (/\\/privacy(\\.html)?$/.test(location.pathname) ? '#cookies' : '/privacy.html#cookies') + '">Privacy</a></p>'""", p, 'privacy link')
    save(p, t)
    print('patched', p)

# ---------- styles ----------
p = os.path.join(S, 'styles.css')
t = load(p)
if 'v025' not in t:
    t = t.rstrip('\n') + '\n' + open(os.path.join(B, 'v025-styles.css'), encoding='utf-8').read().strip('\n') + '\n'
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', p)

# ---------- the deploy builder: two new files go online ----------
p = os.path.join(B, 'make_deploy.py')
t = load(p)
if "'fab.js'" not in t:
    t = once(t, re.escape("'site.webmanifest', 'consent.js']"), lambda m: "'site.webmanifest', 'consent.js', 'fab.js', 'legal.js']", p, 'file list')
    t = once(t, re.escape("('/consent.js', 604800), "), lambda m: "('/consent.js', 604800), ('/fab.js', 604800), ('/legal.js', 604800), ", p, 'cache list')
    save(p, t)
    print('patched', p)
print('v025 patches done')
