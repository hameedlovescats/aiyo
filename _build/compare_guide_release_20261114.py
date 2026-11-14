import zipfile,hashlib,json,pathlib,collections
base=pathlib.Path(r'D:\AIYO')
old=base/'_build'/'aeo-audit-2026-11-14'/'pre-guide-copy-live-deploy.zip'
new=base/'deploy.zip'
with zipfile.ZipFile(old) as a,zipfile.ZipFile(new) as b:
 oa={x.filename:hashlib.sha256(a.read(x.filename)).hexdigest() for x in a.infolist() if not x.is_dir()}
 ob={x.filename:hashlib.sha256(b.read(x.filename)).hexdigest() for x in b.infolist() if not x.is_dir()}
 changed=[x for x in oa if x in ob and oa[x]!=ob[x]]
 added=[x for x in ob if x not in oa]
 missing=[x for x in oa if x not in ob]
 unexpected=[x for x in changed if x not in ('guides.html','sitemap.xml') and not x.startswith('guides/g')]
 stats={'before':len(oa),'after':len(ob),'changed':len(changed),'changed_guide_pages':len([x for x in changed if x.startswith('guides/g')]),'added':added,'missing':missing,'unexpected':unexpected,'other_changed':[x for x in changed if not x.startswith('guides/g')]}
 print(json.dumps(stats,indent=2))
 assert not unexpected and not added and not missing and len([x for x in changed if x.startswith('guides/g')])==103
 pathlib.Path(r'D:\AIYO\_build\aeo-audit-2026-11-14\archive-change-diff.json').write_text(json.dumps({'stats':stats,'all_changed':changed},indent=2),encoding='utf8')
