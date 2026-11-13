const { chromium } = require('playwright');
const B = 'http://localhost:8022';
const TS = "window.turnstile={render:function(el){el.innerHTML='<div style=\"height:65px;border:1px dashed #888\">bot check (test)</div>';return 1},getResponse:function(){return 'tok'},reset:function(){}};if(window.aiyoTurnstileReady)window.aiyoTurnstileReady();if(window.aiyoCorrTs)window.aiyoCorrTs();";
const ok = (c, m) => console.log((c ? 'ok   ' : 'FAIL ') + m);
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['microphone'] });
  await ctx.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: TS }));
  await ctx.addInitScript(() => { try { localStorage.setItem('aiyo-consent-v1', 'no'); sessionStorage.setItem('aiyo-fab-hint', '1'); } catch (e) {} });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  // home form mic
  await p.goto(B + '/index.html#send'); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('[data-cform]').scrollIntoView({ block: 'center' })); await p.waitForTimeout(800);
  await p.locator('[data-cform] .f-block').first().screenshot({ path: 'shots/v30-home-mic.png' });
  // slip: record a voice note and send it with no text
  await p.goto(B + '/guides/g01.html'); await p.waitForTimeout(1200);
  await p.click('.logo-fab'); await p.waitForTimeout(500);
  await p.click('[data-q-rec]'); await p.waitForTimeout(1800);
  ok(await p.getAttribute('[data-q-rec]', 'aria-pressed') === 'true', 'slip: the microphone records');
  await p.screenshot({ path: 'shots/v30-slip-rec.png' });
  await p.click('[data-q-rec]'); await p.waitForTimeout(600);
  ok(await p.locator('[data-q-rec-audio]').isVisible(), 'slip: the recording can be played back');
  await p.check('[data-q-true]');
  await p.screenshot({ path: 'shots/v30-slip-done-rec.png' });
  await p.click('.slip-send'); await p.waitForTimeout(1200);
  ok(await p.locator('[data-q-done]').isVisible(), 'slip: a voice note alone (no text) sends');
  const db = await (await fetch(B + '/__db')).json();
  const c = db.complaints[db.complaints.length - 1];
  const v = db.complaint_media.find((m) => m.complaint_id === c.id && m.kind === 'voice');
  ok(c.has_voice && v && /^audio\//.test(v.mime_type), 'the voice note is stored as audio: ' + (v && v.mime_type + ' ' + v.r2_key.split('/').pop()));
  // corrections page
  await p.goto(B + '/correction.html?guide=g12'); await p.waitForTimeout(1500);
  ok((await p.inputValue('#c-post')).includes('g12'), 'corrections page: opened from a guide, it fills in the guide');
  await p.screenshot({ path: 'shots/v30-correction.png', fullPage: true });
  await p.fill('#c-what', 'The fee on this guide is wrong; it went up last month.'); await p.fill('#c-contact', 'me@test.lk'); await p.check('[data-c-true]');
  await p.click('[data-c-send]'); await p.waitForTimeout(1000);
  ok(await p.locator('[data-c-done]').isVisible(), 'corrections page: sends and shows a reference');
  // privacy wording
  await p.goto(B + '/privacy.html'); await p.waitForTimeout(800);
  const pt = await p.textContent('main');
  ok(/only our team sees that location/.test(pt) && /1 January 2027/.test(pt) && !/protects these rights/.test(pt), 'privacy page: new location and data-protection wording');
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 2)));
  await b.close();
})();
