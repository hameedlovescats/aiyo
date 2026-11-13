// v021 live check: the app at https://aiyo-lk.pages.dev/app/ (Edge, phone size). Reads only; sends nothing.
// Run: node D:\AIYO\_build\test_v021_live.js
const { chromium, devices } = require('playwright-core');
const SITE = 'https://aiyo-lk.pages.dev';
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const ctx = await b.newContext({ ...devices['Pixel 7'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const res = [];
  const ok = (name, cond, extra) => { res.push(cond); console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };

  const r = await p.goto(SITE + '/app/');
  ok('app page 200', r.status() === 200);
  await p.waitForSelector('.inst', { timeout: 10000 });
  ok('install page shows', true);
  const sw = await p.evaluate(async () => { const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 8000))]); return reg ? reg.active.scriptURL : null; });
  ok('service worker active', !!sw, sw || '');
  const cdp = await ctx.newCDPSession(p);
  const inst = await cdp.send('Page.getInstallabilityErrors');
  ok('installable (no installability errors)', inst.installabilityErrors.every((x) => x.errorId === 'in-incognito'), '(test browser is private mode, which is allowed to show in-incognito) ' + JSON.stringify(inst.installabilityErrors));
  const man = await cdp.send('Page.getAppManifest');
  ok('manifest read without errors', !man.errors.length, JSON.stringify(man.errors));
  const hdr = await p.evaluate(async () => { const r = await fetch('/app/sw.js', { cache: 'no-store' }); return r.headers.get('cache-control'); });
  ok('sw.js not cached long', /max-age=0/.test(hdr || ''), hdr);
  const g = await p.evaluate(async () => { const r = await fetch('/app/guides.json?v=021'); const j = await r.json(); return j.guides.length; });
  ok('guides.json has 104 guides', g === 104, String(g));
  await p.click('[data-act="use-browser"]');
  await p.waitForSelector('.hero');
  await p.click('.tab[href="#/guides"]');
  await p.waitForSelector('.gcards');
  ok('guides tab', true);
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForSelector('.gcards', { timeout: 8000 }).then(() => ok('opens offline', true)).catch(() => ok('opens offline', false));
  await ctx.setOffline(false);
  const p2 = await ctx.newPage();
  await p2.goto(SITE + '/');
  ok('website footer links the app', !!(await p2.$('.foot-links a[href="/app/"]')));
  ok('no page errors', !errs.filter((e) => !/turnstile|challenges|INTERNET_DISCONNECTED/i.test(e)).length, errs.join(' | ').slice(0, 300));
  console.log(res.every(Boolean) ? 'ALL PASSED' : 'SOME FAILED');
  await b.close();
})();
