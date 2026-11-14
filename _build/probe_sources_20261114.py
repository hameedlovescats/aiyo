import pathlib,json,csv,collections,urllib.request,urllib.error,urllib.parse,ssl,socket,time,concurrent.futures
ROOT=pathlib.Path(r'D:\AIYO\_build\aeo-audit-2026-11-14')
items=json.loads((ROOT/'source-inventory.json').read_text(encoding='utf-8'))
items=[i for i in items if i['used_by'] and i.get('url','').startswith(('http://','https://'))]
def check(s):
 u=s['url'];st=time.monotonic();last=None
 for meth in ('HEAD','GET'):
  try:
   req=urllib.request.Request(u,method=meth,headers={'User-Agent':'Mozilla/5.0 (compatible; AIYO SourceAudit/1.0; link status audit)'})
   with urllib.request.urlopen(req,timeout=8) as r:
    code=r.status;final=r.geturl();ctype=r.headers.get('Content-Type','')
    if meth=='GET':r.read(700)
    if code<400: return {'id':s['id'],'url':u,'status':code,'method':meth,'final':final,'content_type':ctype,'elapsed_s':round(time.monotonic()-st,2),'classification':'RESPONDED; CONTENT NOT VALIDATED','used_by':';'.join(s['used_by'])}
  except urllib.error.HTTPError as e:
   code=e.code;last=f'HTTP {code}'
   if code in (404,410,500,501,502,503,504) and meth=='HEAD': continue
   if code in (401,403,405,406,429) and meth=='HEAD':continue
   return {'id':s['id'],'url':u,'status':code,'method':meth,'final':u,'content_type':'','elapsed_s':round(time.monotonic()-st,2),'classification':('POSSIBLY_MISSING; BROWSER_CONFIRM' if code in (404,410) else 'ACCESS_OR_HTTP_UNCERTAIN'),'used_by':';'.join(s['used_by'])}
  except Exception as e:
   last=f'{type(e).__name__}: {str(e)[:80]}'
   if meth=='HEAD':continue
 return {'id':s['id'],'url':u,'status':'ERR','method':'GET','final':u,'content_type':'','elapsed_s':round(time.monotonic()-st,2),'classification':'NETWORK_OR_TOOL_UNCERTAIN','detail':last,'used_by':';'.join(s['used_by'])}
rows=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
 fs={ex.submit(check,s):s for s in items}
 for f in concurrent.futures.as_completed(fs):
  try:rows.append(f.result())
  except Exception as e:rows.append({'id':fs[f]['id'],'url':fs[f]['url'],'status':'ERR','classification':'AUDIT_EXCEPTION','detail':str(e)})
  if len(rows)%25==0:print('checked',len(rows),'of',len(items),flush=True)
rows.sort(key=lambda x:x['id'])
(ROOT/'source-http-probe.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
with (ROOT/'source-http-probe.csv').open('w',encoding='utf-8-sig',newline='') as f:
 fields=['id','url','status','method','final','content_type','elapsed_s','classification','detail','used_by'];w=csv.DictWriter(f,fieldnames=fields,extrasaction='ignore');w.writeheader();w.writerows(rows)
print('SUMMARY',json.dumps({'checked':len(rows),'http':dict(collections.Counter(str(x.get('status')) for x in rows)),'class':dict(collections.Counter(x.get('classification') for x in rows))},indent=2))
print('FOLLOWUP',json.dumps([{'id':x['id'],'status':x['status'],'url':x['url'],'used_by':x.get('used_by')} for x in rows if x['classification']!='RESPONDED; CONTENT NOT VALIDATED'][:80],indent=2))
