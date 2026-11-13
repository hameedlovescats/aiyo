# Looks for anything key-like in the folder that goes online (D:\AIYO\deploy) and in the server code.
# Prints only file names and which kind of pattern matched, never the matching text. Run: python D:\AIYO\_build\leak_check.py
import os, re
PATTERNS = {
    'supabase server key': 'sb_' + 'sec' + 'ret_[A-Za-z0-9_-]{10,}',
    'service-role / JWT': 'eyJ' + 'hbGciOi[A-Za-z0-9_-]{10,}',
    'private key block': '-----BEGIN ' + '(RSA |EC )?PRIV' + 'ATE KEY-----',
    'stripe/openai style key': '(sk_live|sk-proj|sk-ant)[A-Za-z0-9_-]{10,}',
    'brevo smtp key': 'xsmtp' + 'sib-[A-Za-z0-9-]{20,}',
    'hard-coded credential': '(SEC' + 'RET|PASS' + 'WORD|API_KEY)\\s*[=:]\\s*["\'][^"\']{8,}',
}
found = 0
for top in (r'D:\AIYO\deploy', r'D:\AIYO\pages'):
    for root, dirs, files in os.walk(top):
        dirs[:] = [d for d in dirs if d not in ('.wrangler', 'node_modules')]
        for f in files:
            p = os.path.join(root, f)
            try:
                t = open(p, encoding='utf-8', errors='ignore').read()
            except OSError:
                continue
            for name, rx in PATTERNS.items():
                if re.search(rx, t):
                    print(f'FOUND {name}: {p}')
                    found += 1
print('leak check:', 'nothing found' if not found else f'{found} finding(s)')
