// Checks the cookie notice on the live site: nothing from Google/Meta before "Accept", Google Analytics loads and
// sends a page view after "Accept" (not blocked by the security policy), "No thanks" keeps it off.
// Run:  node D:\AIYO\_build\test_consent.js [url]
const { chromium } = require('playwright-core');
const BASE = (process.argv[2] || 'https://aiyo-lk.pages.dev').replace(/\/$/, '');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  let fails = 0;
  const ok = (n, pass, info = '') => { if (!pass) fails++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${n}${info ? '  â€” ' + info : ''}`); };
  for (const [path, w, h] of [['/', 390, 844], ['/guides/g07', 1440, 900]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' });
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); // Meta ignores automated browsers
    const p = await ctx.newPage();
    const hits = [], blocked = [];
    p.on('request', (r) => { if (/googletagmanager|google-analytics|facebook/.test(r.url())) hits.push(r.url()); });
    p.on('response', (r) => { if (/facebook\.com\/tr/.test(r.url())) hits.push(r.url()); });
    p.on('console', (m) => { if (/Content Security Policy/i.test(m.text()) && !/challenges\.cloudflare\.com|data:,/.test(m.text())) blocked.push(m.text().slice(0, 140)); });
    await p.goto(BASE + path, { waitUntil: 'load' });
    await p.waitForTimeout(2500);
    ok(`${path} notice shows`, await p.isVisible('.cc'));
    ok(`${path} nothing from Google/Meta before Accept`, hits.length === 0, String(hits.length));
    await p.click('[data-cc="yes"]');
    await p.waitForTimeout(7000);
    const collect = hits.filter((u) => /collect/.test(u));
    ok(`${path} Google Analytics loads after Accept`, hits.some((u) => /gtag\/js\?id=G-85WY088T8P/.test(u)));
    ok(`${path} Meta Pixel loads and sends a page view after Accept`, hits.some((u) => /fbevents\.js/.test(u)) && hits.some((u) => /facebook\.com\/tr/.test(u) && /id=1160409472991011/.test(u)));
    ok(`${path} page view sent to Google Analytics`, collect.length > 0, collect[0] ? collect[0].slice(0, 70) : 'none');
    ok(`${path} nothing blocked by the security policy`, blocked.length === 0, blocked.join(' | '));
    ok(`${path} "Cookie settings" in footer`, (await p.locator('.foot-cc').count()) === 1);
    await ctx.close();
  }
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  const hits = [];
  p.on('request', (r) => { if (/googletagmanager|facebook/.test(r.url())) hits.push(1); });
  await p.goto(BASE + '/privacy', { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  await p.click('[data-cc="no"]');
  await p.reload({ waitUntil: 'load' });
  await p.waitForTimeout(2000);
  ok('"No thanks" keeps Google/Meta off and is remembered', hits.length === 0 && !(await p.isVisible('.cc')));
  await b.close();
  console.log(fails ? `\n${fails} failed` : '\nall passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
