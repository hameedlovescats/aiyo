// Screenshot the cookie notice in a fresh browser (no saved choice), phone and desktop.
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  for (const [name, vp] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto('https://aiyo-lk.pages.dev/guides', { waitUntil: 'load' });
    await p.waitForSelector('.cc:not([hidden])', { timeout: 8000 });
    await p.waitForTimeout(400);
    const r = await p.$eval('.cc', el => { const x = el.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.width), Math.round(x.height)]; });
    console.log(name, 'box', r.join(','), 'title', await p.title());
    await p.screenshot({ path: `D:/AIYO/_build/cc-${name}.png` });
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });

