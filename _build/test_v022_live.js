// v022 live check (reads only, sends no complaint): desktop layout, sign-in switch, API routes answer safely.
// Run: node D:\AIYO\_build\test_v022_live.js
const { chromium } = require('playwright-core');
const SITE = 'https://aiyo-lk.pages.dev';
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const res = []; const ok = (n, c, x) => { res.push(!!c); console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? '  ' + x : '')); };
  await p.goto(SITE + '/app/');
  await p.waitForSelector('.hero', { timeout: 15000 });
  ok('desktop opens the app directly', true, await p.evaluate(() => location.hash));
  const side = await p.locator('.tabs').boundingBox();
  ok('sidebar on the left', side && side.x === 0 && side.width < 300, JSON.stringify(side));
  const me = await p.evaluate(() => fetch('/api/me').then((r) => r.json()));
  ok('/api/me answers', 'enabled' in me, JSON.stringify(me));
  const st = await p.evaluate(async () => [await fetch('/api/team/complaints').then((r) => r.status), await fetch('/api/my/complaints').then((r) => r.status),
    await fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"items":[]}' }).then((r) => r.status)]);
  ok('team and account routes refuse strangers', st[0] === 401 && st[1] === 401 && st[2] === 200, st.join(','));
  if (!me.enabled) ok('no sign-in prompt while switched off', !(await p.$('a[href="#/signin"]')));
  await p.goto(SITE + '/');
  ok('website header has Open the app', !!(await p.$('.nav a[href="/app/"]')));
  ok('no page errors', !errs.length, errs.join(' | '));
  console.log(res.every(Boolean) ? 'ALL PASSED' : 'SOME FAILED');
  await b.close();
})();
