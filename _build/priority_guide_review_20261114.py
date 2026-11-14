import json,pathlib
src=pathlib.Path(r'D:\CitizenConnect-SriLanka\docs\03-research\guidance')
guides={g['id']:g for g in json.loads((src/'GUIDE_PATHS_DRAFT.json').read_text(encoding='utf8'))['guides']}
sources={s['id']:s for s in json.loads((src/'SOURCE_REGISTER.json').read_text(encoding='utf8'))['sources']}
out=[]
for key in ['G01','G03','G04','G07','G08','G09']:
 g=guides[key];ids=list(dict.fromkeys(g.get('links',[])+[t.get('source_id') for t in g.get('steps',[])]))
 obj={'id':key,'name':g['name'],'pub':g['publication'],'prerequisites':g.get('prerequisites'),'steps':[s['description'] for s in g.get('steps',[])],'sources':[{'id':i,'url':sources[i]['url'],'state':sources[i].get('access_state')} for i in ids if i in sources]}
 out.append(obj)
path=pathlib.Path(r'D:\AIYO\_build\aeo-audit-2026-11-14\priority-guide-review.json');path.write_text(json.dumps(out,indent=2,ensure_ascii=False),encoding='utf8')
for g in out:
 print('\\n',g['id'],g['name'],'STEPS',len(g['steps']))
 print('PRIMARY',[(s['id'],s['url'],s['state']) for s in g['sources'] if s['id'].startswith('OFF-')][:6])
 print('STEPS',g['steps'])
