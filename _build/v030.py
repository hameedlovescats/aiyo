# v030: voice notes (microphone button) on the home form, corrections page and links, privacy and terms wording
# (photo location kept for the team, data protection law, examples, corrections), and the deploy list.
# Run once:  python D:\AIYO\_build\v030.py      (originals go to D:\AIYO\_build\backup-v030)
# New files that must already be in place: site\correction.html, site\correction.js, site\fab.js (v030),
#   site\app\* (v030), _build\v030-styles.css
import os, re, shutil, sys

ROOT = os.environ.get('AIYO_ROOT', r'D:\AIYO')
B = os.path.join(ROOT, '_build')
S = os.path.join(ROOT, 'site')
BK = os.path.join(B, 'backup-v030')
os.makedirs(os.path.join(BK, 'guides'), exist_ok=True)
for need in ('correction.html', 'correction.js'):
    if not os.path.exists(os.path.join(S, need)):
        sys.exit('STOP: missing site\\' + need)
if 'v030' not in open(os.path.join(S, 'fab.js'), encoding='utf-8').read():
    sys.exit('STOP: site/fab.js is not the v030 file')

def keep(path, sub=''):
    bk = os.path.join(BK, sub, os.path.basename(path))
    if not os.path.exists(bk):
        shutil.copy2(path, bk)

def edit(path, pairs, sub=''):
    t = open(path, encoding='utf-8', newline='').read()
    t0 = t
    for old, new in pairs:
        n = t.count(old)
        if n == 0 and new in t:
            continue   # already done (running twice is safe)
        if n != 1:
            sys.exit(f'STOP: {path}: expected 1 match, found {n}:\n{old[:160]}')
        t = t.replace(old, new)
    if t != t0:
        keep(path, sub)
        open(path, 'w', encoding='utf-8', newline='').write(t)
        print('patched', path)

# ---------- 1. home form: the voice note is a microphone button ----------
edit(os.path.join(S, 'index.html'), [(
    '''          <button class="voice-btn" type="button" data-rec aria-pressed="false">
            <span class="voice-dot" aria-hidden="true"></span><span data-rec-label>Record a voice note instead</span>
          </button>''',
    '''          <button class="voice-btn voice-mic" type="button" data-rec aria-pressed="false" title="Record a voice note">
            <svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg><span class="voice-stop" aria-hidden="true"></span><span class="sr-only" data-rec-label>Record a voice note instead</span>
          </button>''')])

# ---------- 2. privacy page ----------
edit(os.path.join(S, 'privacy.html'), [
    ('<p class="g-office">Last updated 12 November 2026</p>', '<p class="g-office">Last updated 13 November 2026</p>'),
    ('<li>We take the location data out of your photos and videos the moment they arrive.</li>',
     '<li>If a photo or video has its location saved in it, only our team sees that location (to check where the problem is). We take it out of the file and never post it.</li>'),
    ('<p>Phones often record the exact spot where a photo or video was taken. We remove that location data from photos and videos as soon as they arrive, before they’re stored.</p>',
     '<p><b>Where a photo was taken.</b> Phones often save the exact spot where a photo or video was taken. When one arrives, we read that spot and keep it privately, for the aiyo team only, so we can check where the problem is. Then we take it out of the file before it’s stored, so the file itself no longer shows it. We never post the exact spot; a post names the place in words, such as the road and town.</p>'),
    ('<li><b>Complaints we don’t post</b>, and the files sent with them: deleted 12 months after we decide not to post.</li>',
     '<li><b>Complaints we don’t post</b>, and the files sent with them: deleted 12 months after we decide not to post.</li>\n        <li><b>Where a photo was taken:</b> deleted together with the photo.</li>'),
    ('<p>Sri Lanka’s Personal Data Protection Act, No. 9 of 2022 protects these rights. If you’re unhappy with how we handle your data, you can also contact the Data Protection Authority of Sri Lanka.</p>',
     '<p>We offer these choices ourselves, today. Sri Lanka’s Personal Data Protection Act, No. 9 of 2022, is coming into force in stages: most of what it asks of organisations like us starts on 1 January 2027, and the part that gives you these rights in law (Part II) starts on a date the government hasn’t announced yet. We follow the Act now. If you’re unhappy with how we handle your data, you can contact the Data Protection Authority of Sri Lanka. To ask for a correction or a takedown, use the <a href="correction.html">corrections page</a>.</p>'),
    ('<dd>IMG_2041.jpg <span class="strike">GPS 6.9357, 79.9841</span><small>Location removed on arrival</small></dd>',
     '<dd>IMG_2041.jpg <span class="strike">GPS 6.9357, 79.9841</span><small>Kept for the team, taken out of the file</small></dd>'),
    ('<li>The moment it arrives, the photo’s location is removed.</li>',
     '<li>The photo’s location goes to our team only, and is taken out of the file.</li>'),
])

# ---------- 3. terms page ----------
edit(os.path.join(S, 'terms.html'), [
    ('<p class="g-office">Last updated 11 November 2026</p>', '<p class="g-office">Last updated 13 November 2026</p>'),
    ('<p>We check every complaint before anything is posted. We may shorten it, translate it, fix the wording, or remove personal details. We name the office responsible, never an individual officer. We may decide not to post a complaint, for example if we can’t check it, it’s outside what aiyo covers, or it could put someone at risk.</p>',
     '<p>A person on our team checks every complaint before anything is posted; nothing is posted automatically. We may shorten it, translate it, fix the wording, or remove personal details. Before posting we cover faces, number plates and anything else that could identify someone. We name the office responsible, never an individual officer, and we don’t post accusations of crimes against anyone. We keep a record of every decision. We may decide not to post a complaint, for example if we can’t check it, it’s outside what aiyo covers, or it could put someone at risk.</p>'),
    ('<p>If you think something we posted is wrong or unfair, or you’re mentioned in it, email <a href="mailto:buildsbyhameed+aiyo@gmail.com">buildsbyhameed+aiyo@gmail.com</a>. We’ll look at it quickly and correct or remove it if we got it wrong.</p>',
     '<p>If you think something we posted is wrong or unfair, you’re affected by it, or you speak for the office named in it, tell us on the <a href="correction.html">corrections page</a> or email <a href="mailto:buildsbyhameed+aiyo@gmail.com">buildsbyhameed+aiyo@gmail.com</a>. A person reads every request. If it puts someone at risk or shows private details, we aim to take it down within 24 hours while we look into it; otherwise we aim to reply within 3 working days. If we got it wrong, we correct the post and say so. An office named in a post can ask us to add its reply.</p>\n    </section>\n    <section aria-labelledby="t-examples">\n      <h2 id="t-examples">Examples on this site</h2>\n      <p>Until real complaints come in, the map, the posts and the figures on the home page and in the guides are examples that show how aiyo works. They aren’t real reports. We’ll replace them with real ones as complaints are checked and posted.</p>'),
])

# ---------- 4. every page: a Corrections link in the footer; guides: a link under the guide's status ----------
FOOT = re.compile(r'(<a href="((?:\.\./)?)terms\.html">Terms</a>)')
def foot(path, sub='', guide=None):
    t = open(path, encoding='utf-8', newline='').read()
    if 'correction.html">Corrections</a>' in t and (guide is None or 'gd-fix' in t):
        return 0
    t2, n = FOOT.subn(lambda m: m.group(1) + f'<a href="{m.group(2)}correction.html">Corrections</a>', t)
    if n != 1:
        sys.exit(f'STOP: {path}: footer Terms link found {n} times')
    if guide:
        t2, k = re.subn(r'(\n    <p class="gd-state[^"]*"><i></i>[^\n]*</p>)', lambda m: m.group(1) + f'\n    <p class="gd-fix"><a href="../correction.html?guide={guide}">Something wrong in this guide? Tell us</a></p>', t2)
        if k != 1:
            sys.exit(f'STOP: {path}: guide status line found {k} times')
    keep(path, sub)
    open(path, 'w', encoding='utf-8', newline='').write(t2)
    return 1

n = sum(foot(os.path.join(S, f)) for f in ('index.html', 'guides.html', 'privacy.html', 'terms.html', 'correction.html'))
gdir = os.path.join(S, 'guides')
for f in sorted(os.listdir(gdir)):
    if f.endswith('.html'):
        n += foot(os.path.join(gdir, f), 'guides', f[:-5])
tpl = os.path.join(B, 'guide_template.html')
t = open(tpl, encoding='utf-8', newline='').read()
if 'gd-fix' not in t:
    keep(tpl)
    t, a = FOOT.subn(lambda m: m.group(1) + f'<a href="{m.group(2)}correction.html">Corrections</a>', t)
    t, b = re.subn(r'(\n    \{\{STATE\}\})', r'\1\n    <p class="gd-fix"><a href="../correction.html?guide={{SLUG}}">Something wrong in this guide? Tell us</a></p>', t)
    if (a, b) != (1, 1):
        sys.exit(f'STOP: guide_template.html: footer {a}, state {b}')
    open(tpl, 'w', encoding='utf-8', newline='').write(t)
    print('patched', tpl)
print(n, 'pages got the Corrections link')

# ---------- 5. styles, and every page asks for the newest stylesheet and button script ----------
p = os.path.join(S, 'styles.css')
t = open(p, encoding='utf-8').read()
if 'v030' not in t:
    keep(p)
    t = t.rstrip('\n') + '\n' + open(os.path.join(B, 'v030-styles.css'), encoding='utf-8').read().strip('\n') + '\n'
    open(p, 'w', encoding='utf-8', newline='\n').write(t)
    print('patched', p)
def bump(path, sub=''):
    t = open(path, encoding='utf-8', newline='').read()
    t2 = re.sub(r'styles\.css\?v=0\d\d', 'styles.css?v=030', t)
    t2 = re.sub(r'fab\.js\?v=0\d\d', 'fab.js?v=030', t2)
    if t2 != t:
        keep(path, sub)
        open(path, 'w', encoding='utf-8', newline='').write(t2)
        return 1
    return 0
n = sum(bump(os.path.join(S, f)) for f in ('index.html', 'guides.html', 'privacy.html', 'terms.html', 'correction.html'))
n += sum(bump(os.path.join(gdir, f), 'guides') for f in sorted(os.listdir(gdir)) if f.endswith('.html'))
print(n, 'pages now ask for v030')

# ---------- 6. the deploy builder: the corrections page goes online ----------
p = os.path.join(B, 'make_deploy.py')
t = open(p, encoding='utf-8').read()
if "'correction.html'" not in t:
    edit(p, [
        ("'fab.js', 'legal.js']", "'fab.js', 'legal.js', 'correction.html', 'correction.js']"),
        ("('/legal.js', 604800), ", "('/legal.js', 604800), ('/correction.js', 604800), "),
        ("('/terms', 'terms.html')]", "('/terms', 'terms.html'), ('/correction', 'correction.html')]"),
    ])
print('v030 patches done')
