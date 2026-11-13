// v023 live check (reads only): first visit shows the welcome; guest goes home; header has one highlighted link.
// Run: node D:\AIYO\_build\test_v023_live.js
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const res = []; const ok = (n, c, x) => { res.push(!!c); console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? '  ' + x : '')); };
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('https://aiyo-lk.pages.dev/app/');
  await p.waitForSelector('.welcome', { timeout: 15000 }).then(() => ok('first visit shows the welcome', true)).catch(() => ok('first visit shows the welcome', false));
  await p.click('[data-act="w-skip"]');
  const btns = await p.$$eval('.w-actions .btn', (x) => x.map((y) => y.textContent.trim()));
  ok('last screen offers sign in and guest', btns.some((x) => /Sign in/.test(x)) && btns.some((x) => /guest/.test(x)), btns.join(' | '));
  await p.click('[data-act="w-guest"]');
  await p.waitForSelector('.hero', { timeout: 10000 }).then(() => ok('guest lands on Home (desktop)', true)).catch(() => ok('guest lands on Home (desktop)', false));
  await p.reload(); await p.waitForTimeout(1500);
  ok('welcome not shown again', !(await p.$('.welcome')), await p.evaluate(() => location.hash));
  await p.goto('https://aiyo-lk.pages.dev/');
  const nav = await p.$$eval('.nav a', (a) => a.map((x) => x.className + ':' + x.textContent.trim()));
  ok('only Open the app is highlighted', nav.filter((x) => /nav-app|nav-page/.test(x)).length === 1 && nav.some((x) => x.startsWith('nav-app:Open the app')), nav.join(', '));
  ok('no page errors', !errs.length, errs.join(' | '));
  console.log(res.every(Boolean) ? 'ALL PASSED' : 'SOME FAILED');
  await b.close();
})();
