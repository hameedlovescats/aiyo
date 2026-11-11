// Local frame-rate test: opens a hidden Edge window on this laptop (real graphics chip),
// scrolls the page at a steady speed and reports frames per second per section. Nothing leaves this computer.
const { chromium } = require('playwright-core');
const urls = process.argv.slice(2);
const W = +(process.env.VW || 2560), H = +(process.env.VH || 1440), RATE = +(process.env.RATE || 1);
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--disable-frame-rate-limit'] });
  for (const url of urls) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p);
    await p.goto(url, { waitUntil: 'networkidle' });
    await p.waitForTimeout(3500);
    if (RATE > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    const gpu = await p.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); } catch (e) { return 'unknown'; } });
    const res = await p.evaluate(() => new Promise((res) => {
      const Hh = document.documentElement.scrollHeight - innerHeight;
      const marks = ['#file', '#why', '#snap', '#green', '#how', '#guides', '#send'].map((s) => [s, document.querySelector(s).getBoundingClientRect().top + scrollY]);
      const sec = (y) => { let n = 'story'; for (const [s, top] of marks) if (y >= top - 10) n = s; return n; };
      const out = {}; let last = performance.now(); const t0 = last; const V = 1.6;
      const f = (t) => { const y = Math.min(Hh, (t - t0) * V); window.scrollTo(0, y); const k = sec(y); (out[k] = out[k] || []).push(t - last); last = t; if (y < Hh) requestAnimationFrame(f); else res(out); };
      requestAnimationFrame(f);
    }));
    const stat = (d) => { d = d.slice(1); if (d.length < 3) return 'too few frames'; const avg = d.reduce((a, c) => a + c, 0) / d.length; const s = [...d].sort((a, c) => a - c); return `fps ${(1000 / avg).toFixed(0).padStart(3)}  p95 ${s[Math.floor(s.length * .95)].toFixed(1).padStart(5)}ms  slow(>20ms) ${(100 * d.filter((x) => x > 20).length / d.length).toFixed(0).padStart(3)}%`; };
    console.log(`\n${url}  ${W}x${H}  CPU x${RATE}  GPU: ${gpu}`);
    for (const [k, d] of Object.entries(res)) console.log(`  ${k.padEnd(8)} ${stat(d)}`);
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
