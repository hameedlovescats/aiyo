// Diagnostic: scroll the page and log every frame that takes longer than 100ms, with where it happened.
// Has a 60s safety limit. Nothing leaves this computer.
const { chromium } = require('playwright-core');
const url = process.argv[2];
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const logs = [];
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
  await p.goto(url, { waitUntil: 'load' });
  await p.waitForTimeout(3500);
  const r = await p.evaluate(() => new Promise((res) => {
    const H = document.documentElement.scrollHeight - innerHeight;
    const marks = ['#file', '#why', '#snap', '#green', '#how', '#guides', '#send'].map((s) => [s, document.querySelector(s).getBoundingClientRect().top + scrollY]);
    const sec = (y) => { let n = 'story'; for (const [s, t] of marks) if (y >= t - 10) n = s; return n; };
    const long = []; let last = performance.now(); const t0 = last; let n = 0, done = false;
    setTimeout(() => { if (!done) { done = true; res({ timeout: true, n, long, lite: document.documentElement.classList.contains('lite') }); } }, 60000);
    const f = (t) => {
      if (done) return;
      const y = Math.min(H, (t - t0) * 1.6); const prevSec = sec(window.scrollY);
      window.scrollTo(0, y); n++;
      if (t - last > 100) long.push({ ms: Math.round(t - last), at: prevSec, y: Math.round(y), lite: document.documentElement.classList.contains('lite') });
      last = t;
      if (y < H) requestAnimationFrame(f); else { done = true; res({ n, ms: Math.round(t - t0), long, lite: document.documentElement.classList.contains('lite') }); }
    };
    requestAnimationFrame(f);
  }));
  console.log(url, JSON.stringify(r));
  if (logs.length) console.log(logs.slice(0, 8).join('\n'));
  await b.close();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
