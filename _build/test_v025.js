// v025 check. Run the local preview first (python _build\serve.py), then:  node _build\test_v025.js
// On the live site (sends nothing: the send step is answered by the test itself):
//   set BASE=https://aiyo-lk.pages.dev && set LIVE=1 && node _build\test_v025.js
const { chromium, devices } = require('playwright-core');
const LIVE = !!process.env.LIVE;
const BASE = process.env.BASE || 'http://127.0.0.1:5180';
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch(process.env.CHANNEL === 'none' ? {} : { channel: 'msedge' });
  const errs = [];
  const mk = async (opt) => {
    const c = await b.newContext(opt); const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { const t = m.text(); // the bot check's own frame logs "data:," notices about its own rules; they are Cloudflare's, not this site's
      if (/Content Security Policy|Refused to/i.test(t) && !/data:,/.test(t)) errs.push(t.slice(0, 200)); });
    if (!LIVE) await p.route('**/turnstile/v0/api.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.turnstile={render:function(){return 1},getResponse:function(){return "tok"},reset:function(){}};if(window.aiyoTurnstileReady)window.aiyoTurnstileReady();' }));
    return p;
  };
  let p = await mk({ viewport: { width: 1400, height: 900 } });
  let posted = null;
  await p.route('**/api/complaint', async (r) => { posted = r.request().postData() || ''; await r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, ref: 'AB12CD34', files: 0, failed: 0 }) }); });

  // guide page: header, stamp, quick form
  await p.goto(BASE + (LIVE ? '/guides/g01' : '/guides/g01.html')); await p.waitForTimeout(600);
  ok(await p.locator('.hdr-right .hdr-app').count() === 1 && await p.locator('.hdr .hdr-cta').count() === 0, 'header: Open the app replaces the Send button');
  ok(await p.locator('.nav .nav-app').count() === 0, 'header: no second Open the app in the middle');
  ok(await p.locator('.fab').isVisible() && (await p.locator('.fab').boundingBox()).width <= 56, 'the button shows on a guide page, 56px or smaller');
  await p.click('.fab');
  ok(await p.locator('.slip').isVisible() && await p.evaluate(() => document.activeElement.id) === 'q-what', 'slip opens with the cursor in "What happened?"');
  if (LIVE) {
    await p.waitForSelector('.slip [data-q-bot] > *', { state: 'attached', timeout: 20000 }).catch(() => {});
    ok(await p.locator('.slip [data-q-bot] > *').count() >= 1 && await p.evaluate(() => !!window.turnstile), 'live: the bot check loads inside the slip');
  } else {
  await p.click('.slip-send');
    ok((await p.locator('[data-q-error]').innerText()).includes('Tell us what happened'), 'empty form is refused with a plain message');
    await p.fill('#q-what', 'The street light outside the school has been off for a month.');
    await p.click('.slip-send');
    ok((await p.locator('[data-q-error]').innerText()).includes('tick the box'), 'asks for the "true" tick');
    await p.fill('#q-where', 'School Lane, Kaduwela');
    await p.check('[data-q-true]');
    await p.click('.slip-send'); await p.waitForTimeout(500);
    ok(posted && /name="what"\r\n\r\nThe street light/.test(posted) && /name="where"\r\n\r\nSchool Lane/.test(posted) && /name="true"\r\n\r\non/.test(posted) && /name="cf-turnstile-response"\r\n\r\ntok/.test(posted) && /name="guide"\r\n\r\ng01/.test(posted), 'sends what, where, true, bot check and the guide number');
    ok(await p.locator('[data-q-done]').isVisible() && (await p.locator('[data-q-ref]').innerText()) === 'AB12CD34' && await p.locator('.slip-form').isHidden(), 'shows RECEIVED with the reference');
    await p.click('[data-q-again]');
    ok(await p.locator('.slip-form').isVisible() && (await p.inputValue('#q-what')) === '', '"Send another" gives an empty form');
  }
  await p.keyboard.press('Escape');
  await p.evaluate(() => window.scrollTo(0, 1e6)); await p.waitForTimeout(900);
  ok(await p.locator('.fab.is-away').count() === 1, 'the button hides at the footer, so it never covers the links');
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(600);
  ok(await p.locator('.slip').isHidden() && await p.evaluate(() => document.activeElement.classList.contains('fab')), 'Escape closes it and returns to the button');

  // home: stamp waits for the opening screen, hides at the full form; both bot checks render
  await p.goto(BASE + (LIVE ? '/' : '/index.html')); await p.waitForTimeout(1500);
  ok(await p.locator('.fab.is-away').count() === 1, 'home: button hidden on the opening screen');
  await p.evaluate(() => document.querySelector('#how').scrollIntoView()); await p.waitForTimeout(900);
  ok(await p.locator('.fab.is-away').count() === 0, 'home: button shows after scrolling');
  await p.evaluate(() => document.querySelector('[data-cform]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(900);
  ok(await p.locator('.fab.is-away').count() === 1, 'home: button steps aside at the full form');

  // privacy: cookie link, specimen
  const p2 = await mk({ viewport: { width: 1400, height: 900 } });
  await p2.goto(BASE + (LIVE ? '/privacy' : '/privacy.html')); await p2.waitForTimeout(2200);
  ok(await p2.locator('.cc a').getAttribute('href') === '#cookies', 'privacy page: cookie notice link points at the cookies paragraph');
  await p2.click('.cc a'); await p2.waitForTimeout(1500);
  const y = await p2.evaluate(() => document.getElementById('cookies').getBoundingClientRect().top);
  ok(y > -50 && y < 800, 'privacy page: the link scrolls to it (top ' + Math.round(y) + ')');
  ok(await p2.evaluate(() => { const s = document.querySelector('.spec'); return getComputedStyle(s).display === 'block' && s.classList.contains('s1') && !s.classList.contains('s5'); }), 'specimen follows the scroll (step 1 on, step 5 off)');
  await p2.evaluate(() => window.scrollTo(0, 1e6)); await p2.waitForTimeout(800);
  ok(await p2.evaluate(() => document.querySelector('.spec').classList.contains('s7')), 'specimen finishes at the bottom');
  await p2.goto(BASE + (LIVE ? '/terms' : '/terms.html')); await p2.waitForTimeout(2000);
  ok(await p2.locator('.cc a').getAttribute('href') === '/privacy.html#cookies' && (!LIVE || (await (await p2.request.get(BASE + '/fab.js')).text()).includes('Complaint slip')), 'other pages: cookie link goes to the privacy page');
  ok(await p2.locator('.deal li.on').count() === 0, 'terms: nothing ticked at the top');
  await p2.evaluate(() => window.scrollTo(0, 1e6)); await p2.waitForTimeout(800);
  ok(await p2.locator('.deal li.on').count() === 10, 'terms: all ten lines ticked at the bottom');

  // phone
  const ph = await mk({ ...devices['Pixel 7'] });
  await ph.goto(BASE + (LIVE ? '/guides' : '/guides.html')); await ph.waitForTimeout(2200);
  ok(await ph.locator('.hdr-app').isVisible() && await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone: Open the app in the header, no sideways scroll');
  ok(await ph.locator('.cc').isVisible() && await ph.evaluate(() => getComputedStyle(document.querySelector('.fab')).opacity === '0'), 'phone: the button waits while the cookie notice is showing');
  await ph.click('.cc [data-cc="no"]'); await ph.waitForTimeout(500);
  ok(await ph.evaluate(() => getComputedStyle(document.querySelector('.fab')).opacity === '1'), 'phone: the button shows once the notice is answered');
  await ph.click('.menu'); await ph.waitForTimeout(500);
  ok(await ph.locator('.fab.is-away').count() === 1, 'phone: the button hides while the menu is open');
  await ph.click('.menu');
  await ph.goto(BASE + (LIVE ? '/privacy' : '/privacy.html')); await ph.waitForTimeout(800);
  ok(await ph.locator('.spec').isHidden(), 'phone: specimen is not shown');
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await b.close();
})();
