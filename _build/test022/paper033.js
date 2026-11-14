// v033: quick look at the admin dashboard and map in the paper (light) look and in Sinhala. BASE=http://localhost:8034
const { chromium } = require('playwright');
const B = process.env.BASE || 'http://localhost:8034';
(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(() => { localStorage.setItem('aiyo.onboarded', 'true'); localStorage.setItem('aiyo.settings', JSON.stringify({ lang: 'si', theme: 'paper' })); });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.request.post(B + '/api/auth/email', { headers: { origin: B }, data: { email: 'paper@aiyo.test', turnstile: 'tok' } });
  await p.request.post(B + '/api/auth/verify', { headers: { origin: B }, data: { email: 'paper@aiyo.test', code: '123456' } });
  await fetch(B + '/__role?email=paper@aiyo.test&role=admin');
  await p.goto(B + '/app/#/admin/overview'); await p.waitForSelector('.stat'); await p.waitForTimeout(800);
  await p.screenshot({ path: __dirname + '/shots033/paper-admin.png' });
  await p.goto(B + '/app/#/near'); await p.waitForSelector('.lkm-dot'); await p.waitForTimeout(900);
  await p.screenshot({ path: __dirname + '/shots033/paper-near-si.png' });
  console.log('errors', errs);
  await br.close();
})();
