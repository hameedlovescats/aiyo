// v026 check: footer links on the home page, the button's animation, and the logo trial (?logo=1).
// Local: python _build\serve.py, then  node _build\test_v026.js
// Live:  set BASE=https://aiyo-lk.pages.dev && set LIVE=1 && node _build\test_v026.js      (sends nothing)
let pw; try { pw = require('playwright-core'); } catch (e) { pw = require('playwright'); }
const { chromium } = pw;
const BASE = process.env.BASE || 'http://127.0.0.1:5180';
const LIVE = !!process.env.LIVE;
const page = (n) => BASE + (LIVE ? (n === 'index' ? '/' : '/' + n) : '/' + n + '.html');
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(process.env.CHANNEL === 'none' ? {} : { channel: 'msedge' });
  const errs = [];
  const c = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await c.addInitScript(() => { try { localStorage.setItem('aiyo-consent-v1', 'no'); } catch (e) {} });
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(String(e)));

  await p.goto(page('index')); await p.waitForTimeout(2000);
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(2500);
  const covered = await p.evaluate(() => Array.from(document.querySelectorAll('.foot-links a, .foot-links button')).filter((a) => {
    a.scrollIntoView({ block: 'center' }); const r = a.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !(top === a || a.contains(top));
  }).map((a) => a.textContent.trim()));
  ok(covered.length === 0, 'home page: every footer link can be clicked ' + JSON.stringify(covered));
  await p.click('.foot-links a[href="privacy.html"]'); await p.waitForTimeout(1500);
  ok(/\/privacy(\.html)?$/.test(new URL(p.url()).pathname), 'home page: the footer Privacy link opens the Privacy page');

  await p.goto(page('guides')); await p.waitForTimeout(1200);
  ok(await p.locator('.fab.is-live').count() === 1 && await p.locator('.fab-fly').count() === 0, 'button is switched on straight away, no flight without the trial address');
  ok(await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.fr-run')); return s.animationName === 'fab-orbit' && s.animationDuration === '3.2s'; }), 'the spark circles every 3.2 seconds');

  await p.goto(page('guides') + '?logo=1'); await p.waitForTimeout(600);
  ok(await p.locator('.fab.is-wait').count() === 1, 'trial: the button waits for the "!" to arrive');
  await p.waitForSelector('.fab-fly', { timeout: 5000 }).catch(() => {});
  ok(await p.locator('.fab-fly').count() === 1, 'trial: the "!" leaves the logo');
  await p.waitForTimeout(1600);
  ok(await p.locator('.fab.is-live').count() === 1 && await p.locator('.fab-fly').count() === 0 && await p.locator('.logo-bang.is-sync').count() === 1, 'trial: it lands, the button switches on and the logo beats with it');
  await p.click('.logo'); await p.waitForTimeout(1200);
  ok(/^\/(index\.html)?$/.test(new URL(p.url()).pathname), 'trial: the logo still goes to the home page');
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close();
})();
