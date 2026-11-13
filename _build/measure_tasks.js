// Long main-thread tasks on the home page with a slow-phone CPU (4x slower). node measure_tasks.js [url] [runs]
const { chromium } = require('playwright-core');
const URL = process.argv[2] || 'http://127.0.0.1:8719/';
const RUNS = +(process.argv[3] || 3);
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  for (let i = 0; i < RUNS; i++) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => {
      window.__lt = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
    });
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto(URL, { waitUntil: 'load' });
    await p.waitForTimeout(7000);
    const lt = await p.evaluate(() => window.__lt);
    const tbt = lt.reduce((a, d) => a + Math.max(0, d - 50), 0);
    console.log(`run ${i + 1}: blocking ${tbt} ms, longest ${Math.max(0, ...lt)} ms, tasks [${lt.sort((a, c) => c - a).slice(0, 6).join(', ')}]`);
    await ctx.close();
  }
  await b.close();
})();
