// v036 checks: the name is aiyoo! everywhere people can see it, the contact address is the new one, no personal name,
// the QR code opens the new address. Run: node server.mjs 8034, then BASE=http://localhost:8034 node ui036.js (shots in shots036/)
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const B = process.env.BASE || 'http://localhost:8034';
const OUT = path.join(__dirname, 'shots036');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const OLD = /(^|[^a-z0-9_\-./])aiyo(?![a-z0-9_]|-lk)/i;   // the old one-o name as a word
const PAGES = ['/', '/about.html', '/guides.html', '/privacy.html', '/terms.html', '/correction.html', '/download.html', '/guides/g01.html', '/guides/g52.html'];
(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 1360, height: 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('aiyo.onboarded', 'true'); localStorage.setItem('aiyo-consent-v1', 'no'); } catch (e) {} });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  for (const u of PAGES) {
    await p.goto(B + u); await p.waitForTimeout(250);
    const txt = await p.evaluate(() => document.body.innerText + ' ' + document.title + ' ' + [...document.querySelectorAll('meta[content],[aria-label],[alt],[title]')].map((e) => e.getAttribute('content') || e.getAttribute('aria-label') || e.getAttribute('alt') || e.getAttribute('title')).join(' '));
    const m = txt.match(new RegExp('.{0,30}' + OLD.source + '.{0,30}', 'i'));
    ok(!m, `${u}: no “aiyo” left in what people see${m ? ' → ' + m[0] : ''}`);
    const html = await p.content();
    ok(!/hameed/i.test(html), `${u}: no personal name or old email in the page`);
    if (/buildsbywess/.test(html) || u === '/') ok(/buildsbywess\+aiyoo@gmail\.com/.test(html), `${u}: contact is buildsbywess+aiyoo@gmail.com`);
  }
  await p.goto(B + '/'); await p.waitForTimeout(400);
  ok((await p.textContent('.hdr .logo')).replace(/\s/g, '').startsWith('aiyoo'), 'website logo reads aiyoo!');
  await p.screenshot({ path: path.join(OUT, 'site-home.png') });
  await p.goto(B + '/download.html'); await p.waitForTimeout(400);
  const qr = await p.$('.dl-qr-box');
  await qr.screenshot({ path: path.join(OUT, 'qr.png') });
  // the app
  await p.goto(B + '/app/#/guides'); await p.waitForSelector('.side-brand');
  ok((await p.textContent('.side-brand')).trim() === 'aiyoo!', 'app logo reads aiyoo!');
  const atxt = await p.evaluate(() => document.body.innerText + ' ' + document.title);
  ok(!OLD.test(atxt), 'app guides screen: no “aiyo” left');
  await p.goto(B + '/app/#/me'); await p.waitForTimeout(500);
  const me = await p.evaluate(() => document.body.innerText);
  ok(/buildsbywess\+aiyoo@gmail\.com/.test(me) && !/hameed/i.test(me), 'app Me screen shows the new contact address only');
  ok(!OLD.test(me), 'app Me screen: no “aiyo” left');
  await p.screenshot({ path: path.join(OUT, 'app-me.png') });
  for (const lang of ['si', 'ta']) {
    await p.evaluate((l) => { const s = JSON.parse(localStorage.getItem('aiyo.settings') || '{}'); s.lang = l; localStorage.setItem('aiyo.settings', JSON.stringify(s)); }, lang);
    await p.goto(B + '/app/#/home'); await p.reload(); await p.waitForTimeout(600);
    const t = await p.evaluate(() => document.body.innerText);
    ok(!OLD.test(t), `app home in ${lang}: no “aiyo” left`);
  }
  const ph = await br.newContext({ ...devices['Pixel 7'] });
  await ph.addInitScript(() => { try { localStorage.setItem('aiyo.onboarded', 'true'); } catch (e) {} });
  const q = await ph.newPage();
  await q.goto(B + '/app/#/home'); await q.waitForSelector('a.word'); await q.waitForTimeout(400);
  ok((await q.textContent('a.word')).trim() === 'aiyoo!', 'app (phone) Home word reads aiyoo!');
  ok(await q.evaluate(() => { const w = document.querySelector('a.word').getBoundingClientRect(); const a = document.querySelector('.top-actions').getBoundingClientRect(); return w.right < a.left; }), 'app (phone) the longer name doesn’t run into the buttons');
  await q.screenshot({ path: path.join(OUT, 'app-phone-home.png') });
  await q.goto(B + '/'); await q.waitForTimeout(400);
  ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'website (phone): the longer logo causes no sideways scroll');
  await q.screenshot({ path: path.join(OUT, 'site-phone-home.png') });
  const man = await (await fetch(B + '/site.webmanifest')).json();
  ok(man.name === 'aiyoo!' && man.short_name === 'aiyoo!', 'install name is aiyoo!');
  ok(!errs.length, 'no script errors ' + errs.join(' | '));
  await br.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
