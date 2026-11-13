// v022 live check with sign-in switched on. Reads only: sends no complaint and no email.
// Run: node D:\AIYO\_build\test022\live_auth_check.js
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('https://aiyo-lk.pages.dev/app/#/home');
  await p.waitForSelector('.hero');
  const out = await p.evaluate(async () => {
    const me = await fetch('/api/me').then((r) => r.json());
    const tr = await fetch('/api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [{ ref: 'ABCDEF12', claim: '0'.repeat(32) }] }) });
    const em = await fetch('/api/auth/email', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'x@example.com' }) });
    return { me, track: [tr.status, await tr.text()], emailWithoutBotCheck: [em.status, await em.text()] };
  });
  console.log(JSON.stringify(out, null, 1));
  await p.goto('https://aiyo-lk.pages.dev/app/#/signin');
  await p.waitForSelector('#si-email', { timeout: 10000 }).then(() => console.log('sign-in screen shows the email form')).catch(() => console.log('NO email form'));
  await p.screenshot({ path: 'D:\\AIYO\\_build\\test022\\live-signin.png' });
  await b.close();
})();
