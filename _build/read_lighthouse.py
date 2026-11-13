# Summarises the Lighthouse reports in D:\AIYO\_build\health: key timings and every audit that did not pass.
import json, glob
for f in sorted(glob.glob(r'D:\AIYO\_build\health\**\*.json', recursive=True)):
    d = json.load(open(f, encoding='utf-8'))
    a = d['audits']
    print('==', d['finalUrl'], '| device:', d['configSettings'].get('formFactor'), '| throttling:', d['configSettings'].get('throttlingMethod'))
    for k in ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'speed-index', 'interactive']:
        if k in a: print(f'   {a[k]["title"]}: {a[k].get("displayValue", "")}')
    print('   total download:', a.get('total-byte-weight', {}).get('displayValue', ''))
    for cat in d['categories'].values():
        fails = []
        for ref in cat['auditRefs']:
            au = a.get(ref['id'])
            if not au or au.get('scoreDisplayMode') in ('notApplicable', 'informative', 'manual') or au.get('score') is None:
                continue
            if au['score'] < 0.9:
                fails.append(f'{au["title"]} ({au.get("displayValue", "")})'.replace(' ()', ''))
        if fails:
            print(f'   [{cat["title"]} {round(cat["score"] * 100)}] ' + ' | '.join(fails[:8]))
    lcp = a.get('largest-contentful-paint-element', {}).get('details', {})
    try:
        print('   LCP element:', lcp['items'][0]['items'][0]['node']['snippet'][:120])
    except Exception:
        pass
