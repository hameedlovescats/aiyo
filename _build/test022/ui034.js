// v034 checks: the Download section on the website, the Download link in the menus, and the app logo going back to the website.
// Run:  node server.mjs 8034   then   BASE=http://localhost:8034 node ui034.js   (screenshots in shots034/)
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const B = process.env.BASE || 'http://localhost:8034';
const OUT = path.join(__dirname, 'shots034');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const br = await chromium.launch();
  const page = async (opts) => { const ctx = await br.newContext(opts); await ctx.addInitScript(() => { try { localStorage.setItem('aiyo.onboarded', 'true'); localStorage.setItem('aiyo.consent', '"no"'); } catch (e) {} }); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e))); return p; };
  for (const w of [1360, 1000]) {
    const p = await page({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    await p.goto(B + '/');
    const nav = await p.$$eval('.hdr .nav a', (a) => a.map((x) => x.textContent.trim()));
    ok(nav.join('|') === 'The story|Why nothing changes|How it works|Guides|Download', `desktop ${w}: menu reads ${nav.join(' · ')}`);
    const fits = await p.evaluate(() => { const h = document.querySelector('.hdr'); return h.scrollWidth <= h.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });
    ok(fits, `desktop ${w}: the header fits`);
    await p.screenshot({ path: path.join(OUT, `site-header-${w}.png`), clip: { x: 0, y: 0, width: w, height: 90 } });
    ok(!(await p.$('#download, .download')), `desktop ${w}: the home page has no Download section of its own`);
    await p.click('.hdr .nav a[href="download.html"]');
    await p.waitForLoadState('domcontentloaded');
    await p.waitForTimeout(500);
    ok(/\/download(\.html)?$/.test(new URL(p.url()).pathname) && (await p.textContent('h1')).includes('Put aiyoo! on your phone'), `desktop ${w}: Download opens its own page`);
    ok(await p.$eval('.hdr .nav a[aria-current="page"]', (a) => a.textContent.trim() === 'Download'), `desktop ${w}: the menu shows you are on Download`);
    await p.screenshot({ path: path.join(OUT, `site-download-${w}.png`) });
    ok(!(await p.$('.dl-card.is-you')), `desktop ${w}: no phone is marked on a computer`);
    ok(await p.isVisible('.dl-qr-svg'), `desktop ${w}: the QR code shows on a computer`);
    ok(!p.errs.length, `desktop ${w}: no script errors ${p.errs.join(' | ')}`);
  }
  for (const [name, dev] of [['android', devices['Pixel 7']], ['iphone', devices['iPhone 14']]]) {
    const p = await page({ ...dev, reducedMotion: 'reduce' });
    await p.goto(B + '/download.html');
    await p.waitForTimeout(800);
    const first = await p.$eval('.dl-cards .dl-card', (c) => c.dataset.dl);
    const you = await p.$eval('.dl-card.is-you', (c) => c.dataset.dl).catch(() => '');
    ok(you === (name === 'iphone' ? 'ios' : 'android'), `${name}: “Your phone” marks the right card (${you})`);
    ok(name !== 'iphone' || first === 'ios', `${name}: the iPhone steps come first on an iPhone`);
    ok(!(await p.isVisible('.dl-qr')), `${name}: no QR code on a phone`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${name}: no sideways scrolling`);
    await p.screenshot({ path: path.join(OUT, `site-download-${name}.png`), fullPage: false });
    await p.click('.menu');
    await p.waitForTimeout(400);
    ok(await p.isVisible('#sheet a[href="download.html"]'), `${name}: Download is in the phone menu`);
    ok(!p.errs.length, `${name}: no script errors ${p.errs.join(' | ')}`);
  }
  // the app: the aiyoo! logo goes back to the website
  {
    const p = await page({ viewport: { width: 1360, height: 900 } });
    await p.goto(B + '/app/#/guides');
    await p.waitForSelector('.side-brand');
    ok(await p.$eval('.side-brand', (a) => a.getAttribute('href') === '/'), 'app (desktop): the aiyoo! logo links to the website');
    await p.click('.side-brand');
    await p.waitForLoadState('domcontentloaded');
    ok(new URL(p.url()).pathname === '/', 'app (desktop): clicking the logo opens the website (' + p.url() + ')');
    const q = await page({ ...devices['Pixel 7'] });
    await q.goto(B + '/app/#/home');
    await q.waitForSelector('a.word');
    ok(await q.$eval('a.word', (a) => a.getAttribute('href') === '/' && a.getAttribute('aria-label') === 'aiyoo! website'), 'app (phone): the aiyo! word on Home links to the website');
    await q.goto(B + '/app/#/guides');
    await q.waitForSelector('.tabs a[href="#/home"]');
    ok(await q.isVisible('.tabs a[href="#/home"]'), 'app (phone): Home in the tab bar still goes to the app’s home');
    await q.goto(B + '/app/#/home');
    await q.waitForSelector('a.word');
    await q.screenshot({ path: path.join(OUT, 'app-phone-home.png') });
  }
  await br.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
