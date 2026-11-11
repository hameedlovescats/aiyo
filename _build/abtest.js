// Fair A/B frame-rate test on this laptop's real graphics chip (hidden Edge window, nothing leaves this computer).
// Each version: load, one unmeasured warm-up scroll, then one measured scroll. Order A B B A.
const { chromium } = require('playwright-core');
const [A, B] = process.argv.slice(2);
const W = +(process.env.VW || 2560), H = +(process.env.VH || 1440);
const scrollRun = (p, measure) => p.evaluate((measure) => new Promise((res) => {
  window.scrollTo(0, 0);
  setTimeout(() => {
    const Hh = document.documentElement.scrollHeight - innerHeight;
    const marks = ['#file', '#why', '#snap', '#green', '#how', '#guides', '#send'].map((s) => [s, document.querySelector(s).getBoundingClientRect().top + scrollY]);
    const sec = (y) => { let n = 'story'; for (const [s, t] of marks) if (y >= t - 10) n = s; return n; };
    const out = {}; let last = performance.now(); const t0 = last; let done = false;
    setTimeout(() => { if (!done) { done = true; res({ timeout: true, out }); } }, 45000);
    const f = (t) => {
      if (done) return;
      const y = Math.min(Hh, (t - t0) * 1.6);
      const k = sec(window.scrollY);
      if (measure) (out[k] = out[k] || []).push(t - last);
      last = t;
      window.scrollTo(0, y);
      if (y < Hh) requestAnimationFrame(f); else { done = true; res({ out }); }
    };
    requestAnimationFrame(f);
  }, 1200);
}), measure);
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
  const rows = [];
  for (const url of [A, B, B, A]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load' });
    await p.waitForTimeout(3500);
    await scrollRun(p, false);           // warm-up
    const r = await scrollRun(p, true);  // measured
    const cells = Object.entries(r.out).map(([k, d]) => {
      const avg = d.reduce((a, c) => a + c, 0) / d.length;
      return `${k} ${String(Math.round(1000 / avg)).padStart(4)}fps/${d.filter((x) => x > 100).length}`;
    });
    console.log((url === A ? 'A ' : 'B ') + (r.timeout ? '(timeout) ' : '') + cells.join('  '));
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
