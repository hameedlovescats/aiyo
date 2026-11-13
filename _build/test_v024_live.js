// v024 live check: the strict script policy blocks nothing we need; headers are on; database still answers.
// Sends no complaint and no email. Run: node D:\AIYO\_build\test_v024_live.js
const { chromium } = require('playwright-core');
const SITE = 'https://aiyo-lk.pages.dev';
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const res = []; const ok = (n, c, x) => { res.push(!!c); console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? '  ' + x : '')); };
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const csp = []; const errs = [];
  p.on('console', (m) => { const t = m.text(); if (/Content Security Policy|Refused to/i.test(t)) csp.push(t.slice(0, 200)); });
  p.on('pageerror', (e) => errs.push(e.message));
  const r = await p.goto(SITE + '/');
  const h = r.headers();
  ok('security headers present', /sha256-/.test(h['content-security-policy'] || '') && !/unsafe-inline'[^;]*;?\s*style/.test('') && !/script-src[^;]*unsafe-inline/.test(h['content-security-policy']) && h['cross-origin-opener-policy'] === 'same-origin' && /includeSubDomains/.test(h['strict-transport-security'] || ''));
  await p.waitForTimeout(1500);
  ok('story animation running (inline script allowed)', await p.evaluate(() => document.documentElement.classList.length > 0), await p.evaluate(() => document.documentElement.className));
  const acc = await p.$('.cc button:has-text("Accept"), .cc [data-cc="yes"]');
  if (acc) { await acc.click(); await p.waitForTimeout(3000); }
  ok('analytics loaded after Accept', await p.evaluate(() => typeof window.gtag === 'function' || !!document.querySelector('script[src*="googletagmanager"]')));
  await p.evaluate(() => document.querySelector('#send') && document.querySelector('#send').scrollIntoView());
  await p.waitForTimeout(4000);
  ok('bot check widget loads on the form', await p.evaluate(() => !!document.querySelector('iframe[src*="challenges.cloudflare.com"], .cf-turnstile iframe, [id^="cf-chl-widget"]')));
  for (const u of ['/guides.html', '/guides/g07.html', '/privacy.html']) { await p.goto(SITE + u); await p.waitForTimeout(800); }
  ok('privacy page mentions accounts', await p.evaluate(() => /Delete my account/.test(document.body.innerText)));
  await p.goto(SITE + '/app/');
  await p.waitForSelector('.welcome', { timeout: 15000 });
  await p.click('[data-act="w-skip"]'); await p.click('[data-act="w-guest"]');
  await p.waitForSelector('.hero');
  ok('app main landmark', !!(await p.$('main#app')));
  await p.goto(SITE + '/app/#/report/4'); await p.waitForTimeout(4000);
  ok('bot check loads in the app', await p.evaluate(() => !!document.querySelector('[data-ts] iframe, [data-ts] div')));
  const api = await p.evaluate(async () => [(await fetch('/api/me')).status, (await fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [{ ref: 'ABCDEF12', claim: '0'.repeat(32) }] }) })).status,
    (await fetch('/api/team/complaints')).status, (await fetch('/api/my/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status]);
  ok('API: me 200, track 200, team 401, delete 401', api.join() === '200,200,401,401', api.join());
  ok('no blocked scripts', !csp.length, csp.join(' | '));
  ok('no page errors', !errs.length, errs.join(' | '));
  console.log(res.every(Boolean) ? 'ALL PASSED' : 'SOME FAILED');
  await b.close();
})();
