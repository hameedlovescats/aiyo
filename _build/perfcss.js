// Same local frame-rate test, but tries several CSS switches on one page to find what is slow.
// Usage: node perfcss.js <url>   (variants are listed below). Scrolls only the file -> snap part.
const { chromium } = require('playwright-core');
const url = process.argv[2];
const W = +(process.env.VW || 2560), H = +(process.env.VH || 1440);
const variants = [
  ['as is', ''],
  ['stamps: no ink filter', '.stamp{filter:none!important}'],
  ['stamps: no blend mode', '.stamp{mix-blend-mode:normal!important}'],
  ['no will-change', '.stamp,.fixed-in,.post,.file{will-change:auto!important}'],
  ['file: no paper texture', '.file{background:#D9B87A!important}'],
  ['no film grain', 'body::after{display:none!important}'],
  ['FIXED: no ink filter', '.fixed-in{filter:none!important}'],
  ['all of the above', '.stamp,.fixed-in{filter:none!important}.stamp{mix-blend-mode:normal!important}body::after{display:none!important}'],
];
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--disable-frame-rate-limit'] });
  for (const [name, css] of variants) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'networkidle' });
    if (css) await p.addStyleTag({ content: css });
    await p.waitForTimeout(3000);
    const res = await p.evaluate(() => new Promise((res) => {
      const top = (s) => document.querySelector(s).getBoundingClientRect().top + scrollY;
      const from = top('#file') - innerHeight, to = top('#green');
      const marks = ['#file', '#why', '#snap'].map((s) => [s, top(s)]);
      const sec = (y) => { let n = 'travel'; for (const [s, t] of marks) if (y >= t - 10) n = s; return n; };
      window.scrollTo(0, from);
      const out = {};
      setTimeout(() => {
        let last = performance.now(); const t0 = last;
        const f = (t) => { const y = Math.min(to, from + (t - t0) * 1.6); window.scrollTo(0, y); const k = sec(y); (out[k] = out[k] || []).push(t - last); last = t; if (y < to) requestAnimationFrame(f); else res(out); };
        requestAnimationFrame(f);
      }, 800);
    }));
    const fps = (d) => { d = d.slice(1); return (1000 / (d.reduce((a, c) => a + c, 0) / d.length)).toFixed(0).padStart(4); };
    console.log(name.padEnd(26) + Object.entries(res).map(([k, d]) => `${k} ${fps(d)}`).join('   '));
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
