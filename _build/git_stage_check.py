# Before uploading to GitHub: looks for anything key-like in the files git is about to commit.
# Prints only file names and which kind of pattern matched, never the matching text.
# Run from D:\AIYO after "git add":  python _build\git_stage_check.py
import os, re, subprocess
PATTERNS = {
    'supabase server key': 'sb_' + 'sec' + 'ret_[A-Za-z0-9_-]{10,}',
    'service-role / JWT': 'eyJ' + 'hbGciOi[A-Za-z0-9_-]{10,}',
    'private key block': '-----BEGIN ' + '(RSA |EC |OPENSSH )?PRIV' + 'ATE KEY-----',
    'stripe/openai style key': '(sk_live|sk-proj|sk-ant)[A-Za-z0-9_-]{10,}',
    'brevo smtp key': 'xsmtp' + 'sib-[A-Za-z0-9-]{20,}',
    'github key': 'gh[pousr]_[A-Za-z0-9]{30,}',
    'cloudflare api key': 'CLOUDFLARE_API_' + 'TOK' + 'EN\\s*[=:]\\s*\\S{20,}',
    'hard-coded credential': '(SEC' + 'RET|PASS' + 'WORD|API_KEY)\\s*[=:]\\s*["\'][^"\']{8,}',
}
ROOT = r'D:\AIYO'
names = subprocess.run(['git', '-C', ROOT, 'diff', '--cached', '--name-only', '-z'], capture_output=True).stdout.decode('utf-8', 'ignore').split('\0')
names = [n for n in names if n]
found, big, total = 0, [], 0
for n in names:
    p = os.path.join(ROOT, n)
    if not os.path.isfile(p):
        continue
    size = os.path.getsize(p)
    total += size
    if size > 5 * 1048576:
        big.append((size, n))
    if size > 3 * 1048576:
        continue
    try:
        t = open(p, encoding='utf-8', errors='ignore').read()
    except OSError:
        continue
    for name, rx in PATTERNS.items():
        if re.search(rx, t):
            print(f'FOUND {name}: {n}')
            found += 1
print(f'{len(names)} files staged, {total / 1048576:.1f} MB')
for size, n in sorted(big, reverse=True):
    print(f'large file {size / 1048576:.1f} MB: {n}')
print('stage check:', 'nothing found' if not found else f'{found} finding(s)')
