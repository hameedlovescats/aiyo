# v024 fix: read _headers before writing it back (the first version emptied the file). Run once.
p = r'D:\AIYO\_build\make_deploy.py'
s = open(p, encoding='utf-8').read()
a = "open(_hp, 'w', encoding='utf-8', newline='\\n').write(open(_hp, encoding='utf-8').read().replace('%SCRIPT_HASHES%', ' '.join(sorted(_hashes))))"
b = ("_ht = open(_hp, encoding='utf-8').read().replace('%SCRIPT_HASHES%', ' '.join(sorted(_hashes)))\n"
     "open(_hp, 'w', encoding='utf-8', newline='\\n').write(_ht)")
assert s.count(a) == 1, 'line not found'
open(p, 'w', encoding='utf-8', newline='').write(s.replace(a, b))
print('make_deploy.py fixed')
