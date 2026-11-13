# v024: security hardening (browser protections, no inline scripts except known ones) and the privacy page for accounts.
# Run once:  python D:\AIYO\_build\v024.py      (originals go to D:\AIYO\_build\backup-v024)
import os, shutil, sys

B = r'D:\AIYO\_build'
S = r'D:\AIYO\site'
BK = os.path.join(B, 'backup-v024')
os.makedirs(BK, exist_ok=True)

def patch(path, pairs):
    txt = open(path, encoding='utf-8', newline='').read()
    bk = os.path.join(BK, os.path.basename(path))
    if not os.path.exists(bk):
        shutil.copy2(path, bk)
    for old, new in pairs:
        n = txt.count(old)
        if n != 1:
            sys.exit(f'STOP: expected 1 match in {path}, found {n}:\n{old[:140]}')
        txt = txt.replace(old, new)
    open(path, 'w', encoding='utf-8', newline='').write(txt)
    print('patched', path)

# 1. deploy builder: stricter browser protections
patch(os.path.join(B, 'make_deploy.py'), [
    ("  Strict-Transport-Security: max-age=31536000\n",
     "  Strict-Transport-Security: max-age=31536000; includeSubDomains\n"
     "  Cross-Origin-Opener-Policy: same-origin\n"
     "  Cross-Origin-Resource-Policy: same-site\n"
     "  X-Permitted-Cross-Domain-Policies: none\n"),
    ("script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
     "script-src 'self' %SCRIPT_HASHES% https://challenges.cloudflare.com"),
    ("frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'\n",
     "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; manifest-src 'self'; worker-src 'self'; upgrade-insecure-requests\n"),
    ("if os.path.exists(ZIP):\n    os.remove(ZIP)\n",
     '''# v024: only the inline scripts we wrote may run (no 'unsafe-inline'): each one is allowed by its fingerprint.
# If someone ever manages to inject a <script> into a page, the browser refuses to run it.
import base64, hashlib
_hashes = set()
for _r, _, _fs in os.walk(OUT):
    for _f in _fs:
        if _f.endswith('.html'):
            _t = open(os.path.join(_r, _f), encoding='utf-8').read()
            for _m in re.finditer(r'<script(?![^>]*\\bsrc=)(?![^>]*application/ld\\+json)[^>]*>(.*?)</script>', _t, re.S):
                _hashes.add("'sha256-" + base64.b64encode(hashlib.sha256(_m.group(1).encode('utf-8')).digest()).decode() + "'")
_hp = os.path.join(OUT, '_headers')
open(_hp, 'w', encoding='utf-8', newline='\\n').write(open(_hp, encoding='utf-8').read().replace('%SCRIPT_HASHES%', ' '.join(sorted(_hashes))))
print(f'inline scripts allowed by fingerprint: {len(_hashes)}')

if os.path.exists(ZIP):
    os.remove(ZIP)
'''),
])

# 2. privacy page: accounts, sign-in cookies, the private tracking code, deleting an account
patch(os.path.join(S, 'privacy.html'), [
    ('<p class="g-office">Last updated 11 November 2026</p>', '<p class="g-office">Last updated 12 November 2026</p>'),
    ("        <li>Google Analytics and Meta only load if you tap Accept, and never see what you write or upload.</li>\n",
     "        <li>Google Analytics and Meta only load if you tap Accept, and never see what you write or upload.</li>\n"
     "        <li>An account is optional. If you sign in, we keep your email so you can sign in and see your complaints, and you can delete the account any time in the app.</li>\n"),
    ("        <li><b>A quick bot check.</b>",
     "        <li><b>An account, only if you sign in.</b> Your email address (and your name, if you sign in with Google), so you can sign in and see your complaints and their progress on any device. Two cookies keep you signed in; they’re needed for signing in and aren’t used for tracking or ads.</li>\n"
     "        <li><b>A private code on your phone.</b> When you send a complaint from the app without signing in, the app keeps a private code on your phone so it can show you that complaint’s progress. We keep only a scrambled copy of it, which can’t be turned back into the code.</li>\n"
     "        <li><b>A quick bot check.</b>"),
    ("We use two companies to run the site: Cloudflare (website, bot check and file storage) and Supabase (the database, on servers in India).",
     "We use three companies to run the site: Cloudflare (website, bot check and file storage), Supabase (the database and sign-in, on servers in India) and Brevo (sends sign-in emails)."),
    ("        <li><b>Posted complaints</b>",
     "        <li><b>Your account:</b> until you delete it (in the app: Profile, then Delete my account) or ask us to. Deleting it removes your sign-in and email; complaints you sent stay but are no longer linked to you.</li>\n"
     "        <li><b>Posted complaints</b>"),
    ("<p>Complaints and files are kept in private storage that the public website can’t read. Everything you send travels over an encrypted connection.</p>",
     "<p>Complaints and files are kept in private storage that the public website can’t read. Only named members of the aiyo team, signed in to their own accounts, can open them, and every change they make is logged. Everything you send travels over an encrypted connection.</p>"),
])
print('v024 patches done')
