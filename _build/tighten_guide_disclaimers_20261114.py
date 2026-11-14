from pathlib import Path
import re,json,hashlib,shutil,datetime
BASE=Path(r'D:\AIYO')
SITE=BASE/'site';GUIDES=SITE/'guides';BUILDER=BASE/'_build'/'build_guides.py'
OUT=BASE/'_build'/'aeo-audit-2026-11-14';BKP=OUT/'backup-before-guide-disclaimer-change'
OLD='Draft. Written from the official page, read on 9 November 2026. Not tried in person yet, so check the source before you go.'
NEW='Research draft. Sources were collected on 9 November 2026; not every page was read in full. Current rules and the full application process are unverified. Follow the linked official source before acting.'
OLD_HEAD='What to bring and what to do, step by step, for <!--N-->104<!--/N--> government services. Every step links to the official page it came from.'
NEW_HEAD='Explore <!--N-->104<!--/N--> research-draft guides to Sri Lankan public services. Each guide links to its cited sources; individual steps and current rules may need further verification.'
OLD_NOTE='These are drafts. We read each official page on 9 November 2026, but haven’t tried every service in person yet. Fees and times change, so open the source before you go. If it went differently for you, tell us.'
NEW_NOTE='These research drafts were assembled from official pages and, where identified, community accounts captured by 9 November 2026. Some sources were discovered but not read in full, and processes were not tested end to end. Check current official instructions, fees, eligibility and required documents before acting. Disputed procedures remain on hold.'
changes={}
for p in sorted(GUIDES.glob('g*.html')):
 s=p.read_text(encoding='utf-8')
 if OLD in s:
  if s.count(OLD)!=1:raise RuntimeError('unexpected count '+str(p))
  changes[p]=s.replace(OLD,NEW)
h=SITE/'guides.html';s=h.read_text(encoding='utf-8')
if s.count(OLD_HEAD)!=1 or s.count(OLD_NOTE)!=1:raise RuntimeError('guide index precondition')
changes[h]=s.replace(OLD_HEAD,NEW_HEAD).replace(OLD_NOTE,NEW_NOTE)
community=GUIDES/'g05.html';s=changes.get(community,community.read_text(encoding='utf-8'))
old_desc='Online urgent passport biometrics visit: community field notes: what to bring and the steps, from the official Department of Immigration and Emigration page.'
new_desc='Community field notes about urgent-passport biometrics in Sri Lanka; not an official procedure. Check current Department of Immigration instructions before acting.'
if s.count(old_desc)!=3:raise RuntimeError('community description unexpected')
s=s.replace(old_desc,new_desc)
pat=r'(<script type="application/ld[+]json">)(.*?)(</script>)'
m=re.search(pat,s)
if not m:raise RuntimeError('community JSON-LD missing')
j=json.loads(m.group(2));oldn=len(j.get('@graph',[]));j['@graph']=[node for node in j['@graph'] if node.get('@type')!='HowTo']
if len(j['@graph'])!=oldn-1:raise RuntimeError('community HowTo schema unexpected')
s=s[:m.start()]+m.group(1)+json.dumps(j,ensure_ascii=False)+m.group(3)+s[m.end():]
changes[community]=s
bs=BUILDER.read_text(encoding='utf-8')
adjusts=[
("if x['state'] != 'recheck' and x['steps']:","if x['state'] not in ('recheck', 'people') and x['steps']:"),
("Draft. Written from the official page, read on {CHECKED}. Not tried in person yet, so check the source before you go.","Research draft. Sources were collected on {CHECKED}; not every page was read in full. Current rules and the full application process are unverified. Follow the linked official source before acting."),
("desc = f'{x[\"name\"]}: what to bring and the steps, from the official {x[\"office\"]} page.'","desc = (f'Community field notes about urgent-passport biometrics in Sri Lanka; not an official procedure. Check current Department of Immigration instructions before acting.' if x['state'] == 'people' else f'{x[\"name\"]}: what to bring and the steps, from the official {x[\"office\"]} page.')")
]
for a,b in adjusts:
 if bs.count(a)!=1:raise RuntimeError('builder precondition '+a)
 bs=bs.replace(a,b)
changes[BUILDER]=bs
print('PREVIEW files',len(changes),'generic guide notices',sum(OLD in p.read_text(encoding='utf-8') for p in GUIDES.glob('g*.html')))
if len(changes)!=105:raise RuntimeError('expected 102 generic+community+index+builder')
# Preserve originals before modification; don't touch source research data.
for p,new in changes.items():
 rel=p.relative_to(BASE)
 bp=BKP/rel;bp.parent.mkdir(parents=True,exist_ok=True);bp.write_bytes(p.read_bytes())
 p.write_text(new,encoding='utf-8',newline=chr(10))
manifest={'changed_files':len(changes),'generic_notices':102,'about_change':'none','paths':[str(p.relative_to(BASE)).replace('\\','/') for p in changes],'pre_change_backups':str(BKP)}
(OUT/'guide-copy-change-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print('PATCHED',len(changes),'files; backups saved',BKP)
