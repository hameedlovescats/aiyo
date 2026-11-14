import json, csv, re, html, pathlib, collections, urllib.parse, datetime, os
ROOT=pathlib.Path(r'D:\CitizenConnect-SriLanka\docs\03-research\guidance')
SITE=pathlib.Path(r'D:\AIYO\site')
OUT=pathlib.Path(r'D:\AIYO\_build\aeo-audit-2026-11-14')
OUT.mkdir(exist_ok=True)
research=json.loads((ROOT/'GUIDE_PATHS_DRAFT.json').read_text(encoding='utf-8'))
sources={s['id']:s for s in json.loads((ROOT/'SOURCE_REGISTER.json').read_text(encoding='utf-8'))['sources']}
rows=[]; errs=[]; source_links=collections.defaultdict(set)
for g in research['guides']:
 gid=g['id']; num=int(re.search(r'\d+',gid).group()); path=SITE/'guides'/f'g{num:02d}.html'
 rendered=path.read_text(encoding='utf-8') if path.exists() else ''
 deps=set(g.get('links',[]))|{x.get('source_id') for x in g.get('steps',[]) if x.get('source_id')}
 deps.discard(None)
 referenced=[sources.get(k) for k in deps if k in sources]
 for src in deps:source_links[src].add(gid)
 official=[x for x in referenced if str(x.get('type','')).startswith('official')]
 unknown=[k for k in deps if k not in sources]
 states=collections.Counter(x.get('access_state','unspecified') for x in referenced)
 step_sources=[x.get('source_id') for x in g.get('steps',[]) if isinstance(x,dict)]
 score=sum([bool(g.get('steps')),bool(g.get('prerequisites')),bool(official),bool(g.get('reviewed_on')),bool(g.get('pitfalls')),bool(rendered)])
 issues=[]
 if unknown:issues.append('UNREGISTERED_SOURCE')
 if not rendered:issues.append('MISSING_PUBLIC_PAGE')
 if not official:issues.append('NO_OFFICIAL_SOURCE')
 if not g.get('steps'):issues.append('NO_STEPS')
 if not g.get('prerequisites'):issues.append('NO_PREREQUISITES')
 if not g.get('reviewed_on'):issues.append('NO_REVIEW_DATE')
 if any(not x in sources for x in step_sources):issues.append('STEP_PROVENANCE_MISSING')
 if rendered and not re.search(r'Draft|draft',rendered):issues.append('DRAFT_WARNING_MISSING')
 if any(x.get('access_state') in ('search_discovered','browser_access_uncertain') for x in referenced):issues.append('SOURCE_ACCESS_UNCERTAIN')
 if any(x.get('type','').lower().startswith('community') for x in referenced):issues.append('COMMUNITY_SOURCE_PRESENT')
 row={'id':gid,'name':g['name'],'category':g.get('group'),'publication':g.get('publication'),'reviewed':g.get('reviewed_on'),'confidence':g.get('confidence'),'steps':len(g.get('steps',[])),'prerequisites':len(g.get('prerequisites',[])),'sources':len(deps),'official_sources':len(official),'sources_read_live':states['read_live'],'sources_pdf_read':states['pdf_read'],'sources_search_only':states['search_discovered'],'sources_uncertain':states['browser_access_uncertain'],'public_page':path.exists(),'issues':';'.join(issues),'source_ids':';'.join(sorted(deps))}
 rows.append(row)
 if issues:errs.append((gid,issues))
fields=list(rows[0])
with (OUT/'all-104-guide-audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(rows)
summary={'total':len(rows),'publication':dict(collections.Counter(r['publication'] for r in rows)),'confidence':dict(collections.Counter(r['confidence'] for r in rows)),'categories':dict(collections.Counter(r['category'] for r in rows)),'total_steps':sum(r['steps'] for r in rows),'total_unique_registered_sources':len(sources),'sources_used':len(source_links),'source_access':dict(collections.Counter(s.get('access_state') for s in sources.values())),'guide_issues':dict(collections.Counter(flag for _,ls in errs for flag in ls)),'missing_public_pages':[r['id'] for r in rows if not r['public_page']],'nonhold':[r['id'] for r in rows if r['publication']!='HOLD']}
(OUT/'guide-summary.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False),encoding='utf-8')
(OUT/'source-inventory.json').write_text(json.dumps([{**s,'used_by':sorted(source_links.get(s['id'],[]))} for s in sources.values()],indent=2,ensure_ascii=False),encoding='utf-8')
print(json.dumps(summary,indent=2))
