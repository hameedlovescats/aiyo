// v028 check (replaces test_v025, test_v026 and test_v027): the outlined logo, its "!" as the complaint button, the centred slip, the quick form, footer links,
// the cookie notice's Privacy link, and the Privacy/Terms specimen.
// Local: python _build\serve.py, then  node _build\test_v028.js
// Live:  set BASE=https://aiyo-lk.pages.dev && set LIVE=1 && node _build\test_v028.js      (sends nothing)
let pw; try { pw = require('playwright-core'); } catch (e) { pw = require('playwright'); }
const { chromium, devices } = pw;
const BASE = process.env.BASE || 'http://127.0.0.1:5180';
const LIVE = !!process.env.LIVE;
const page = (n) => BASE + (LIVE ? (n === 'index' ? '/' : '/' + n) : '/' + n + (n.includes('.') ? '' : '.html'));
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const homePath = (u) => /^\/(index\.html)?$/.test(new URL(u).pathname);
(async () => {
  const b = await chromium.launch(process.env.CHANNEL === 'none' ? {} : { channel: 'msedge' });
  const errs = [];
  const mk = async (opt, consent) => {
    const c = await b.newContext(opt);
    if (consent !== false) await c.addInitScript(() => { try { localStorage.setItem('aiyo-consent-v1', 'no'); } catch (e) {} });
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { const t = m.text(); if (/Content Security Policy|Refused to/i.test(t) && !/data:,/.test(t)) errs.push(t.slice(0, 200)); });
    if (!LIVE) await p.route('**/turnstile/v0/api.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.turnstile={render:function(){return 1},getResponse:function(){return "tok"},reset:function(){}};if(window.aiyoTurnstileReady)window.aiyoTurnstileReady();' }));
    return p;
  };
  const scrollTo = async (p, y) => { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(1100); };
  const logoAt = (p) => p.evaluate(() => { const r = document.querySelector('.hdr .logo').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; });

  /* ---------- a guide page on a laptop ---------- */
  const p = await mk({ viewport: { width: 1400, height: 900 } });
  let posted = null;
  if (!LIVE) await p.route('**/api/complaint', async (r) => { posted = r.request().postData() || ''; await r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, ref: 'AB12CD34', files: 0, failed: 0 }) }); });
  await p.goto(page('guides/g01')); await p.waitForTimeout(900);
  ok(await p.locator('.hdr-right .hdr-app').count() === 1 && await p.locator('.hdr .hdr-cta').count() === 0, 'header: Open the app, no Send button');
  const at0 = await logoAt(p);
  ok(await p.locator('.hdr .logo-wrap .logo').count() === 1 && await p.locator('.hdr .logo-wrap .logo-fab').count() === 1 && await p.locator('.hdr .logo .logo-bang').count() === 0, 'the logo is "aiyo" (home link) plus its "!" (button)');
  ok(await p.evaluate(() => { const r = document.querySelector('.logo-ring .lr-run'), w = document.querySelector('.logo-wrap').getBoundingClientRect(), g = document.querySelector('.logo-ring').getBoundingClientRect();
    return getComputedStyle(r).animationName === 'lr-run' && getComputedStyle(r).animationDuration === '2.6s' && Math.abs(g.width - w.width) < 1 && +r.getAttribute('width') > 60; }), 'the logo has an outline with a line running round it every 2.6 seconds');
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.shout b')).animationName === 'shout' && getComputedStyle(document.querySelector('.shout b')).animationDuration === '2.6s'), 'the "!" shouts every 2.6 seconds');
  await scrollTo(p, 900);
  ok(JSON.stringify(await logoAt(p)) === JSON.stringify(at0) && await p.locator('.logo-fab').isVisible(), 'scrolled: the logo stays where it is, in the header');
  ok(await p.locator('.dock, .fab').count() === 0, 'no separate floating button');
  await p.click('.logo-fab');
  ok(await p.locator('.slip').isVisible() && await p.evaluate(() => document.activeElement.id) === 'q-what', 'the "!" opens the slip, cursor in "What happened?"');
  if (LIVE) {
    await p.waitForSelector('.slip [data-q-bot] > *', { state: 'attached', timeout: 20000 }).catch(() => {});
    ok(await p.locator('.slip [data-q-bot] > *').count() >= 1 && await p.evaluate(() => !!window.turnstile), 'live: the bot check loads inside the slip');
  } else {
    await p.click('.slip-send');
    ok((await p.locator('[data-q-error]').innerText()).includes('Tell us what happened'), 'empty form is refused with a plain message');
    await p.fill('#q-what', 'The street light outside the school has been off for a month.');
    await p.fill('#q-where', 'School Lane, Kaduwela');
    await p.check('[data-q-true]');
    await p.click('.slip-send'); await p.waitForTimeout(500);
    ok(posted && /name="what"\r\n\r\nThe street light/.test(posted) && /name="true"\r\n\r\non/.test(posted) && /name="cf-turnstile-response"\r\n\r\ntok/.test(posted) && /name="guide"\r\n\r\ng01/.test(posted), 'sends what, where, true, bot check and the guide number');
    ok(await p.locator('[data-q-done]').isVisible() && (await p.locator('[data-q-ref]').innerText()) === 'AB12CD34', 'shows RECEIVED with the reference');
    await p.click('[data-q-again]');
  }
  await p.keyboard.press('Escape');
  ok(await p.locator('.slip').isHidden() && await p.evaluate(() => document.activeElement.classList.contains('logo-fab')), 'Escape closes it and returns to the "!"');
  await p.click('.logo-fab'); await p.waitForTimeout(400);
  const sb2 = await p.locator('.slip').boundingBox();
  ok(sb2 && Math.abs(sb2.x + sb2.width / 2 - 700) < 3 && Math.abs(sb2.y + sb2.height / 2 - 450) < 3, 'the slip opens in the middle of the screen');
  ok(await p.locator('.slip-back').isVisible(), 'the page behind is dimmed');
  await p.mouse.click(120, 820); await p.waitForTimeout(300);
  ok(await p.locator('.slip').isHidden() && await p.locator('.slip-back').isHidden(), 'clicking outside it closes it');
  await p.click('.logo-fab'); await p.waitForTimeout(300);
  await p.click('.slip-x'); await p.waitForTimeout(300);
  ok(await p.locator('.slip').isHidden(), 'the × closes it');
  await p.click('.hdr .logo'); await p.waitForTimeout(1500);
  ok(homePath(p.url()), 'tapping "aiyo" still opens the home page');

  /* ---------- the home page ---------- */
  await p.goto(page('index')); await p.waitForTimeout(1500);
  ok(await p.locator('.hdr .logo').getAttribute('href') === '#top', 'home: "aiyo" still goes back to the top');
  await scrollTo(p, 1e6); await p.waitForTimeout(1500);
  const covered = await p.evaluate(() => Array.from(document.querySelectorAll('.foot-links a, .foot-links button')).filter((a) => {
    a.scrollIntoView({ block: 'center' }); const r = a.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !(top === a || a.contains(top));
  }).map((a) => a.textContent.trim()));
  ok(covered.length === 0, 'home: every footer link can be clicked ' + JSON.stringify(covered));
  await p.click('.foot-links a[href="privacy.html"]'); await p.waitForTimeout(1500);
  ok(/\/privacy(\.html)?$/.test(new URL(p.url()).pathname), 'home: the footer Privacy link opens the Privacy page');

  /* ---------- Privacy and Terms ---------- */
  const p2 = await mk({ viewport: { width: 1400, height: 900 } }, false);
  await p2.goto(page('privacy')); await p2.waitForTimeout(2200);
  ok(await p2.locator('.cc a').getAttribute('href') === '#cookies', 'privacy page: the cookie notice link points at the cookies paragraph');
  await p2.click('.cc a'); await p2.waitForTimeout(1500);
  const y = await p2.evaluate(() => document.getElementById('cookies').getBoundingClientRect().top);
  ok(y > -50 && y < 800, 'privacy page: the link scrolls to it');
  await p2.click('.cc [data-cc="no"]');
  await scrollTo(p2, 0);
  ok(await p2.evaluate(() => { const s = document.querySelector('.spec'); return getComputedStyle(s).display === 'block' && !s.classList.contains('s5'); }), 'specimen shown beside the text, not finished at the top');
  await scrollTo(p2, 1e6);
  ok(await p2.evaluate(() => document.querySelector('.spec').classList.contains('s7')), 'specimen finishes at the bottom');
  await p2.goto(page('terms')); await p2.waitForTimeout(1200);
  ok(await p2.locator('.deal li.on').count() === 0, 'terms: nothing ticked at the top');
  await scrollTo(p2, 1e6);
  ok(await p2.locator('.deal li.on').count() === 10, 'terms: all ten lines ticked at the bottom');

  /* ---------- a phone ---------- */
  const ph = await mk({ ...devices['Pixel 7'] }, false);
  await ph.goto(page('guides')); await ph.waitForTimeout(2200);
  ok(await ph.locator('.hdr-app').isVisible() && await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: Open the app in the header, no sideways scroll');
  await ph.click('.cc [data-cc="no"]'); await ph.waitForTimeout(400);
  const lb = await ph.locator('.logo-fab').boundingBox();
  ok(lb && lb.height >= 30, 'phone: the "!" is in the header');
  await ph.click('.logo-fab'); await ph.waitForTimeout(500);
  const sb3 = await ph.locator('.slip').boundingBox();
  const vw = ph.viewportSize();
  ok(sb3 && sb3.width > 380 && Math.abs(sb3.x + sb3.width / 2 - vw.width / 2) < 3 && Math.abs(sb3.y + sb3.height / 2 - vw.height / 2) < 3, 'phone: the slip opens in the middle of the screen');
  await ph.mouse.click(vw.width / 2, 6); await ph.waitForTimeout(400);
  ok(await ph.locator('.slip').isHidden(), 'phone: tapping outside it closes it');
  await ph.click('.menu'); await ph.waitForTimeout(400);
  await ph.click('.logo-fab'); await ph.waitForTimeout(500);
  ok(await ph.locator('#sheet').isHidden() && await ph.locator('.slip').isVisible(), 'phone: the "!" closes the menu and opens the slip');
  await ph.goto(page('privacy')); await ph.waitForTimeout(800);
  ok(await ph.locator('.spec').isHidden(), 'phone: the specimen is not shown');

  /* ---------- reduced motion: no shout ---------- */
  const rm = await mk({ viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce' });
  await rm.goto(page('guides')); await rm.waitForTimeout(600);
  ok(await rm.evaluate(() => getComputedStyle(document.querySelector('.shout b')).animationName === 'none' && getComputedStyle(document.querySelector('.lr-run')).opacity === '0'), 'reduced motion: the "!" and the line stay still');

  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close();
})();
