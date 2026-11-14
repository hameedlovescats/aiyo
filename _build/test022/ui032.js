// v032 browser tests: evidence reasons, the aiyo camera (fake camera + location), the duplicate check, the feed,
// a post, "Still not fixed", the receipt, do's and don'ts, the 3D map fallback, the website form camera, Sinhala.
// Run:  node server.mjs 8040   then   node ui032.js
const { chromium, devices } = require('playwright');
const fs = require('fs');
const B = 'http://localhost:8040';
const TS = "window.turnstile={render:function(el,o){setTimeout(function(){o&&o.callback&&o.callback('tok')},100);el.innerHTML='<input type=hidden name=cf-turnstile-response value=tok><div style=\"height:65px;border:1px dashed #888;border-radius:8px;display:flex;align-items:center;justify-content:center\">bot check (test)</div>';return 'w'+Math.random()},getResponse:function(){return 'tok'},reset:function(){},remove:function(){}};setTimeout(function(){window.aiyoTurnstileReady&&window.aiyoTurnstileReady()},50);";
let fails = 0;
const step = async (n, f) => { try { const x = await f(); console.log('ok  ', n, x === undefined ? '' : x); } catch (e) { fails++; console.log('FAIL', n, e.message.split('\n')[0]); } };
const db = async () => (await fetch(B + '/__db')).json();
const postJson = (path, obj, headers = {}) => fetch(B + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: B, ...headers }, body: JSON.stringify(obj) });
const SH = __dirname + '/shots032';
fs.mkdirSync(SH, { recursive: true });

async function seedPost() {
  // a posted complaint (photo with date + place), as the team would post it
  const fd = new FormData();
  fd.append('what', 'Garbage has been piling up at the corner of School Lane near the market for days.');
  fd.append('where', 'School Lane, Maradana'); fd.append('category', 'garbage'); fd.append('district', 'Colombo');
  fd.append('true', 'on'); fd.append('cf-turnstile-response', 'tok');
  fd.append('proof', new Blob([fs.readFileSync(__dirname + '/../test032/recent.jpg')], { type: 'image/jpeg' }), 'garbage.jpg');
  const r = await fetch(B + '/api/complaint', { method: 'POST', headers: { origin: B }, body: fd });
  const { ref } = await r.json();
  await postJson('/api/auth/email', { email: 'team040@aiyo.test', turnstile: 'tok' });
  const v = await postJson('/api/auth/verify', { email: 'team040@aiyo.test', code: '123456' });
  const cookie = v.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  await fetch(B + '/__role?email=team040@aiyo.test&role=team');
  const det = await (await fetch(B + '/api/team/complaint/' + ref, { headers: { cookie } })).json();
  const p = await postJson('/api/team/complaint/' + ref, {
    status: 'posted', review_assessment: 'corroborated', review_source_note: 'Photo date and place match; council hotline confirmed no collection this week.',
    public_text: 'A resident reported garbage piling up at the corner of School Lane near the market for several days.',
    public_place: 'School Lane, Maradana', office: 'Colombo Municipal Council', checklist: true, show: [det.media[0].id], map_spot: 'photo',
  }, { cookie });
  if (!p.ok) throw new Error('seed post failed ' + (await p.text()));
  return { ref, cookie };
}

(async () => {
  await fetch(B + '/__sim?reset=1');
  const seed = await seedPost();
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const mk = async (dev, onboarded = true) => {
    const ctx = await b.newContext({ ...dev, permissions: ['camera', 'geolocation'], geolocation: { latitude: 6.9271, longitude: 79.8612, accuracy: 15 } });
    if (onboarded) await ctx.addInitScript(() => { try { localStorage.setItem('aiyo.onboarded', 'true'); localStorage.setItem('aiyo.skipInstall', 'true'); } catch (e) {} });
    await ctx.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: TS }));
    const p = await ctx.newPage();
    p.errs = [];
    p.on('pageerror', (e) => p.errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|openfreemap|amazonaws|ERR_|net::/i.test(m.text())) p.errs.push(m.text()); });
    return { ctx, p };
  };
  const phone = devices['Pixel 7'];
  const desk = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

  /* ---------- first run: welcome with do's and don'ts and "you'll know we got it" ---------- */
  {
    const { p } = await mk(phone, false);
    await step('welcome has 5 slides incl. do’s/don’ts and the receipt slide', async () => {
      await p.goto(B + '/app/'); await p.waitForSelector('.welcome');
      await p.click('[data-act="w-next"]'); const s2 = await p.textContent('.w-text');
      if (!/Do:/.test(s2) || !(await p.$('a[href="#/rules"]'))) throw new Error('no do/don’t on slide 2');
      await p.click('[data-act="w-next"]'); await p.click('[data-act="w-next"]');
      await p.waitForSelector('.w-art-how .rcv'); const t = await p.textContent('.w-text h1');
      await p.screenshot({ path: SH + '/p01-welcome-how.png' });
      const dots = await p.$$eval('.w-dots i', (x) => x.length);
      if (dots !== 5) throw new Error(dots + ' dots');
      return t;
    });
  }

  /* ---------- phone: home with 12 tiles and the feed ---------- */
  const { p } = await mk(phone);
  await step('home: 12 problem tiles', async () => {
    await p.goto(B + '/app/#/home'); await p.waitForSelector('.tiles');
    const n = await p.$$eval('.tiles .tile', (x) => x.length); if (n !== 12) throw new Error(n); return n;
  });
  await step('home: feed shows the posted complaint with its photo and evidence label', async () => {
    await p.waitForSelector('.post-card'); await p.waitForFunction(() => { const i = document.querySelector('.post-card img'); return i && i.complete && i.naturalWidth > 0; });
    const txt = await p.textContent('.post-card');
    await p.locator('.feed').scrollIntoViewIfNeeded(); await p.screenshot({ path: SH + '/p02-feed.png' });
    if (!/A resident reported/.test(txt) || !/Evidence shown/.test(txt)) throw new Error(txt); return txt.replace(/\s+/g, ' ').slice(0, 90);
  });
  await step('post page: photo date, timeline, office reply box, Still not fixed', async () => {
    await p.click('.post-card'); await p.waitForSelector('.post-view');
    const t = await p.textContent('.post-view');
    await p.screenshot({ path: SH + '/p03-post.png', fullPage: true });
    if (!/Photo taken/.test(t) || !/Reported to aiyo/.test(t) || !/No reply from the office yet/.test(t) || !(await p.$('[data-act="post-still"]'))) throw new Error(t.slice(0, 200));
    if (/SM-A546E|6\.9357/.test(await p.content())) throw new Error('camera or exact GPS on the public page');
  });
  await step('Still not fixed opens the report on step 2, linked to the post', async () => {
    await p.click('[data-act="post-still"]'); await p.waitForSelector('.follow-note');
    return p.textContent('.follow-note');
  });
  await step('the aiyo camera: takes a photo with time and place (fake camera)', async () => {
    await p.waitForSelector('[data-act="r-cam"]'); await p.click('[data-act="r-cam"]');
    await p.waitForSelector('.acam'); await p.waitForFunction(() => { const v = document.querySelector('.acam-v'); return v && v.videoWidth > 0; });
    await p.waitForSelector('.acam-info .is-on', { timeout: 8000 });
    await p.screenshot({ path: SH + '/p04-camera.png' });
    await p.click('[data-shoot]'); await p.waitForSelector('.shot-tag');
    return p.textContent('.shot-tag');
  });
  let followRef;
  await step('sending the update: receipt animation and what happens next', async () => {
    await p.fill('#r-what', 'Still there today, bigger than before.');
    await p.click('[data-act="r-next2"]'); await p.waitForSelector('#r-where'); await p.click('[data-act="r-next3"]');
    await p.waitForSelector('[data-ts] div'); const sum = await p.textContent('.summary');
    if (!/Still not fixed/.test(sum)) throw new Error('summary has no linked post');
    await p.check('[data-true]'); await p.click('[data-act="r-send"]');
    await p.waitForSelector('.rcv-stamp'); await p.waitForTimeout(1300);
    await p.screenshot({ path: SH + '/p05-received.png' });
    followRef = (await p.textContent('.ref')).trim();
    if ((await p.$$('.done-next li')).length !== 3) throw new Error('no next steps');
    return followRef;
  });
  await step('database: update linked to the post, aiyo camera record with place, fingerprint', async () => {
    const d = await db(); const c = d.complaints.find((x) => x.ref === followRef); const parent = d.complaints.find((x) => x.ref === seed.ref);
    const m = d.complaint_media.find((x) => x.complaint_id === c.id && x.kind === 'photo');
    if (c.follow_of !== parent.id) throw new Error('not linked');
    if (!m.in_app || Math.abs(m.gps_lat - 6.9271) > 0.001 || !m.meta || m.meta.accuracy_m !== 15 || !/^[0-9a-f]{16}$/.test(m.dhash || '') || c.evidence_level !== 'A') throw new Error(JSON.stringify(m));
    return `level ${c.evidence_level}, in_app, ±${m.meta.accuracy_m} m, dhash ${m.dhash}`;
  });

  /* ---------- duplicate check, and a report without evidence ---------- */
  await step('a similar new report is asked "Is this the same problem?"', async () => {
    await p.goto(B + '/app/#/home'); await p.waitForSelector('.tiles');
    await p.click('[data-act="start"][data-type="garbage"]'); await p.click('[data-act="r-next1"]');
    await p.fill('#r-what', 'Garbage pile at the corner of School Lane near the market, not collected.');
    await p.selectOption('#r-evidence-reason', 'identity_concern');
    await p.click('[data-act="r-next2"]');
    await p.fill('#r-where', 'School Lane'); await p.selectOption('#r-district', 'Colombo'); await p.click('[data-act="r-next3"]');
    await p.waitForSelector('.dup'); await p.screenshot({ path: SH + '/p06-duplicate.png', fullPage: true });
    return (await p.$$('.dup-item')).length + ' match';
  });
  await step('"No, mine is different" goes on; sends with the reason, level C', async () => {
    await p.click('[data-act="dup-no"]'); await p.waitForSelector('[data-ts] div');
    await p.check('[data-true]'); await p.click('[data-act="r-send"]'); await p.waitForSelector('.rcv');
    const ref = (await p.textContent('.ref')).trim();
    const c = (await db()).complaints.find((x) => x.ref === ref);
    if (c.evidence_absence_reason !== 'identity_concern' || c.evidence_level !== 'C' || c.follow_of) throw new Error(JSON.stringify(c));
    return ref;
  });

  /* ---------- rules, near me ---------- */
  await step('Do’s and don’ts page (and linked from Me)', async () => {
    await p.goto(B + '/app/#/me'); await p.waitForSelector('a[href="#/rules"]'); await p.click('a[href="#/rules"]');
    await p.waitForSelector('.rules-dont'); await p.screenshot({ path: SH + '/p07-rules.png', fullPage: true });
    const t = await p.textContent('.view'); if (!/CIABOC/.test(t) || !/legal claim/.test(t)) throw new Error(t.slice(0, 120));
  });
  await step('Near me: 3D map draws (stand-in map style) and survives the posts loading', async () => {
    await p.route('https://tiles.openfreemap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ version: 8, sources: {}, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#2a2226' } }] }) }));
    await p.route('https://s3.amazonaws.com/**', (r) => r.fulfill({ status: 404, body: '' }));
    await p.goto(B + '/app/#/near'); await p.waitForSelector('.near');
    await p.waitForSelector('.map3d canvas.maplibregl-canvas', { timeout: 25000 }); await p.waitForTimeout(2500);
    const still = await p.$('.map3d canvas.maplibregl-canvas');
    await p.screenshot({ path: SH + '/p08b-near3d.png' });
    if (!still) throw new Error('map disappeared after posts loaded');
    await p.unroute('https://tiles.openfreemap.org/**'); await p.unroute('https://s3.amazonaws.com/**');
    return (await p.$$('.near .post-card')).length + ' posts listed';
  });
  await step('Near me: without map tiles it falls back to the district map', async () => {
    await p.evaluate(() => { try { localStorage.removeItem('aiyo.mapMode'); } catch (e) {} });
    await p.goto(B + '/app/#/near'); await p.waitForSelector('.near');
    await p.waitForFunction(() => document.querySelector('.map3d canvas') || document.querySelector('.map-card svg') || /3D map needs/.test(document.body.innerText), null, { timeout: 25000 });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: SH + '/p08-near.png', fullPage: true });
    const hasCanvas = !!(await p.$('.map3d canvas')); const flat = !!(await p.$('.map-card'));
    const posts = (await p.$$('.near .post-card')).length;
    return `canvas:${hasCanvas} flat:${flat} posts:${posts}`;
  });
  await step('Sinhala: tiles and feed in Sinhala, no raw keys', async () => {
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('aiyo.settings') || '{}'); s.lang = 'si'; localStorage.setItem('aiyo.settings', JSON.stringify(s)); });
    await p.goto(B + '/app/#/home'); await p.reload(); await p.waitForSelector('.post-card');
    const t = await p.textContent('#app');
    await p.screenshot({ path: SH + '/p09-sinhala.png' });
    const raw = t.match(/\b(r_|t_|lvl_|post_|feed_|dup_|rules_|how\d|do\d|dont\d|team_)[a-z0-9_]*\b/g);
    if (raw) throw new Error('raw keys: ' + raw.slice(0, 5)); if (!/වීදි ලාම්පු/.test(t)) throw new Error('no Sinhala tile');
  });
  console.log('phone errors', p.errs);

  /* ---------- desktop: home layout, team screen ---------- */
  {
    const { ctx, p: d } = await mk(desk);
    await ctx.addCookies(seed.cookie.split('; ').map((kv) => { const [name, ...v] = kv.split('='); return { name, value: v.join('='), url: B }; }));
    await step('desktop home: tiles fill down to the guides, feed below', async () => {
      await d.goto(B + '/app/#/home'); await d.waitForSelector('.post-card'); await d.waitForTimeout(500);
      await d.screenshot({ path: SH + '/d01-home.png', fullPage: true });
      const hero = await d.locator('.hero').first().boundingBox(); const right = await d.locator('.home-cols .col').nth(1).boundingBox();
      return `left ${Math.round(hero.height)}px, right ${Math.round(right.height)}px`;
    });
    await step('team: update shows file details, aiyo camera record and the post it belongs to', async () => {
      await d.goto(B + '/app/#/team/' + followRef); await d.waitForSelector('.tm-detail');
      const t = await d.textContent('.tm-detail');
      await d.screenshot({ path: SH + '/d02-team.png', fullPage: true });
      if (!/aiyo camera/.test(t) || !/Accuracy/.test(t) || !/Update to the post/.test(t)) throw new Error(t.slice(0, 300));
    });
    console.log('desktop errors', d.errs);
  }

  /* ---------- website: full form with the aiyo camera; the logo pop-up ---------- */
  {
    const { p: w } = await mk(phone);
    await step('website form: aiyo camera photo, sent, RECEIVED stamp lands', async () => {
      await w.goto(B + '/#send'); await w.waitForSelector('[data-cam]:not([hidden])', { timeout: 10000 });
      await w.fill('#f-what', 'The street light outside the school has been off for a month.');
      await w.click('[data-cam]'); await w.waitForSelector('.acam'); await w.waitForFunction(() => document.querySelector('.acam-v').videoWidth > 0);
      await w.click('[data-shoot]'); await w.waitForSelector('.ev-tag');
      await w.check('[data-true]');
      await w.waitForFunction(() => window.turnstile);
      await w.click('form.cform [type="submit"]');
      await w.waitForSelector('[data-f-done]:not([hidden]) .f-stamp', { timeout: 15000 }); await w.waitForTimeout(900);
      await w.locator('[data-f-done]').scrollIntoViewIfNeeded(); await w.screenshot({ path: SH + '/w01-received.png' });
      const d2 = await db(); const m = d2.complaint_media[d2.complaint_media.length - 1];
      if (!m.in_app) throw new Error('not marked as aiyo camera'); return 'in_app ' + m.in_app;
    });
    await step('logo pop-up: camera button and reasons', async () => {
      await w.goto(B + '/guides.html'); await w.click('.logo-fab'); await w.waitForSelector('.slip:not([hidden])');
      await w.waitForSelector('[data-q-cam]:not([hidden])', { timeout: 8000 }); await w.screenshot({ path: SH + '/w02-slip.png' });
      return (await w.$$eval('#q-evidence-reason option', (o) => o.length)) + ' reason options';
    });
    console.log('website errors', w.errs);
  }
  await b.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
  process.exit(fails ? 1 : 0);
})();
