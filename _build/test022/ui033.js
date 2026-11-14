// v033 browser checks: the island map in Near me, the admin dashboard, equal home columns.
// Run:  node server.mjs 8034   then   BASE=http://localhost:8034 node ui033.js   (screenshots in shots033/)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const B = process.env.BASE || 'http://localhost:8034';
const OUT = path.join(__dirname, 'shots033');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const DC = { Colombo: [6.87, 79.93], Gampaha: [7.09, 80.02], Kandy: [7.29, 80.64], Galle: [6.12, 80.27], Jaffna: [9.66, 80.03], Batticaloa: [7.73, 81.69], Kurunegala: [7.49, 80.36], Anuradhapura: [8.31, 80.4], Matara: [6.03, 80.53], Badulla: [6.99, 81.06], Ratnapura: [6.68, 80.4], Trincomalee: [8.59, 81.21] };
const CATS = ['garbage', 'road', 'water', 'lights', 'drain', 'power'];
const TEXT = { garbage: 'A resident reported garbage piling up beside the bus stop for more than a week.', road: 'A resident reported a deep pothole on the main road that fills with water when it rains.',
  water: 'A resident reported no tap water in the lane for four days.', lights: 'A resident reported that three streetlights on the road have been off for two weeks.',
  drain: 'A resident reported a blocked drain that floods the footpath after rain.', power: 'A resident reported repeated power cuts every evening this week.' };

(async () => {
  // seed: posted and fixed complaints around the island, plus some still being checked
  const rows = [];
  let i = 0;
  for (const [d, [la, ln]] of Object.entries(DC)) {
    const n = 1 + (i % 3);
    for (let k = 0; k < n; k++) {
      const cat = CATS[(i + k) % CATS.length];
      const fixed = (i + k) % 3 === 0;
      const day = new Date(Date.now() - (i * 3 + k) * 86400000).toISOString();
      rows.push({ status: fixed ? 'fixed' : 'posted', category: cat, district: d, public_text: TEXT[cat], public_place: ['Main Street', 'Temple Road', 'Station Road', 'Lake Road'][k % 4],
        office: ['Municipal Council', 'Road Development Authority', 'Water Board', 'CEB'][k % 4], evidence_level: ['A', 'B', 'B'][k % 3], created_at: day, posted_at: day, updated_at: day,
        map_lat: k === 1 ? +(la + 0.03).toFixed(3) : null, map_lng: k === 1 ? +(ln - 0.02).toFixed(3) : null, channel: 'app', has_voice: false });
    }
    i++;
  }
  rows.push({ status: 'new', district: 'Kandy', category: 'road', what: 'x', channel: 'app' }, { status: 'reviewing', district: 'Colombo', category: 'garbage', what: 'y', channel: 'web' });
  await fetch(B + '/__seed', { method: 'POST', body: JSON.stringify({ table: 'complaints', rows }) });

  const browser = await chromium.launch();
  const mk = async (opts) => {
    const ctx = await browser.newContext({ ...opts });
    await ctx.addInitScript(() => { try { localStorage.setItem('aiyo.onboarded', 'true'); localStorage.setItem('aiyo.skipInstall', 'true'); } catch (e) {} });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404|401|403/.test(m.text())) errs.push(m.text()); });
    return { ctx, p, errs };
  };

  /* ---------- the map, desktop ---------- */
  {
    const { ctx, p, errs } = await mk({ viewport: { width: 1360, height: 900 } });
    await p.goto(B + '/app/#/near');
    await p.waitForSelector('.lkm-dot', { timeout: 8000 });
    await p.waitForTimeout(900);
    const n = await p.$$eval('.lkm-dot', (d) => d.length);
    ok(n === rows.filter((r) => ['posted', 'fixed'].includes(r.status)).length, 'every posted complaint is a dot (' + n + ')');
    ok(await p.$eval('.lkmap', (e) => e.dataset.flat === '0'), 'the map starts tilted');
    const greens = await p.$$eval('.lkm-dot.is-fixed', (d) => d.length);
    ok(greens === rows.filter((r) => r.status === 'fixed').length, 'fixed complaints are green (' + greens + ')');
    ok(/being checked/.test(await p.textContent('.lkm-legend')), 'the legend counts complaints being checked');
    await p.screenshot({ path: path.join(OUT, 'map-desktop-tilted.png') });
    // tap a dot: the map lays flat and the card opens
    await p.click('.lkm-dot >> nth=4', { force: true });
    await p.waitForTimeout(1200);
    ok(await p.$eval('.lkmap', (e) => e.dataset.flat === '1'), 'tapping a dot lays the map flat');
    ok(await p.isVisible('[data-lkpop]') && /Open the post/.test(await p.textContent('[data-lkpop]')), 'a floating card opens for that complaint');
    const vb = await p.$eval('.lkm-svg', (s) => s.getAttribute('viewBox').split(' ').map(Number));
    ok(vb[2] < 200, 'the map zooms in on the complaint (view ' + Math.round(vb[2]) + ' wide)');
    const inBox = await p.evaluate(() => { const a = document.querySelector('[data-lkpop]').getBoundingClientRect(), b = document.querySelector('.lkmap').getBoundingClientRect(); return a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom; });
    ok(inBox, 'the card stays inside the map');
    await p.screenshot({ path: path.join(OUT, 'map-desktop-card.png') });
    await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    ok(await p.isHidden('[data-lkpop]'), 'Escape closes the card');
    await p.click('[data-act="lkm-reset"]');
    await p.waitForTimeout(900);
    ok(await p.$eval('.lkmap', (e) => e.dataset.flat === '0'), 'the reset button tilts it back');
    // wheel zoom
    const box = await p.$eval('.lkm-stage', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.move(box[0], box[1]);
    await p.mouse.wheel(0, -500);
    await p.waitForTimeout(900);
    ok(await p.$eval('.lkmap', (e) => e.dataset.flat === '1'), 'zooming with the wheel lays it flat');
    // pick a district from the list: flies there
    await p.selectOption('#n-d', 'Kandy');
    await p.waitForTimeout(1000);
    const vb2 = await p.$eval('.lkm-svg', (s) => s.getAttribute('viewBox').split(' ').map(Number));
    ok(vb2[2] < 300 && (await p.$$eval('.lkm-dot.is-away', (d) => d.length)) > 0, 'choosing a district flies to it and dims the others');
    await p.screenshot({ path: path.join(OUT, 'map-desktop-kandy.png') });
    await p.selectOption('#n-d', '');
    ok(!errs.length, 'no script errors on the map' + (errs.length ? ': ' + errs.join(' | ').slice(0, 300) : ''));
    await ctx.close();
  }

  /* ---------- the map, phone ---------- */
  {
    const { ctx, p, errs } = await mk({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    await p.goto(B + '/app/#/near');
    await p.waitForSelector('.lkm-dot', { timeout: 8000 });
    await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(OUT, 'map-phone-tilted.png') });
    await p.tap('.lkm-dot >> nth=2', { force: true });
    await p.waitForTimeout(1200);
    ok(await p.isVisible('[data-lkpop]'), 'on a phone, tapping a dot opens the card');
    const inBox = await p.evaluate(() => { const a = document.querySelector('[data-lkpop]').getBoundingClientRect(), b = document.querySelector('.lkmap').getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; });
    ok(inBox, 'on a phone, the card fits inside the map');
    await p.screenshot({ path: path.join(OUT, 'map-phone-card.png') });
    const tgt = await p.$$eval('.lkm-ctrl button', (bs) => bs.every((b) => b.offsetWidth >= 44 && b.offsetHeight >= 44));
    ok(tgt, 'map buttons are at least 44 px');
    const hs = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    ok(hs, 'no sideways scrolling on a phone');
    ok(!errs.length, 'no script errors on the phone map' + (errs.length ? ': ' + errs.join(' | ').slice(0, 300) : ''));
    await ctx.close();
  }

  /* ---------- home columns ---------- */
  {
    const { ctx, p, errs } = await mk({ viewport: { width: 1360, height: 900 } });
    await p.request.post(B + '/api/auth/email', { headers: { origin: B }, data: { email: 'home033@aiyo.test', turnstile: 'tok' } });
    await p.request.post(B + '/api/auth/verify', { headers: { origin: B }, data: { email: 'home033@aiyo.test', code: '123456' } });
    for (const [label, mine] of [['none', []], ['four', [1, 2, 3, 4].map((k) => ({ ref: 'AB12CD3' + k, type: 'road', where: 'Kandy', what: 'x', at: new Date().toISOString(), status: 'new' }))]]) {
      await p.goto(B + '/app/#/home');
      await p.evaluate((m) => localStorage.setItem('aiyo.mine', JSON.stringify(m)), mine);
      await p.reload();
      await p.waitForSelector('.home-cols .glist .row', { timeout: 8000 });
      await p.waitForTimeout(500);
      const h = await p.evaluate(() => { const cols = [...document.querySelectorAll('.home-cols > .col')]; const hero = cols[0].querySelector('.hero').getBoundingClientRect(); const last = [...cols[1].querySelectorAll('.sec')].pop().getBoundingClientRect(); return [Math.round(hero.bottom), Math.round(last.bottom)]; });
      ok(Math.abs(h[0] - h[1]) <= 2, `home: "What went wrong" box and the right column end on the same line (${label} complaints: ${h[0]} / ${h[1]})`);
      await p.screenshot({ path: path.join(OUT, `home-desktop-${label}.png`) });
    }
    ok(!errs.length, 'no script errors on home' + (errs.length ? ': ' + errs.join(' | ').slice(0, 300) : ''));
    await ctx.close();
  }

  /* ---------- admin dashboard ---------- */
  {
    const { ctx, p, errs } = await mk({ viewport: { width: 1360, height: 900 } });
    await p.request.post(B + '/api/auth/email', { headers: { origin: B }, data: { email: 'boss033@aiyo.test', turnstile: 'tok' } });
    await p.request.post(B + '/api/auth/verify', { headers: { origin: B }, data: { email: 'boss033@aiyo.test', code: '123456' } });
    await fetch(B + '/__role?email=boss033@aiyo.test&role=admin');
    await p.goto(B + '/app/#/team');
    await p.waitForTimeout(600);
    ok(/#\/admin\/complaints/.test(p.url()), 'the old Team address opens the admin dashboard');
    ok(await p.isVisible('.tabs a[href="#/admin"]'), 'the side bar says Admin, not Team');
    await p.goto(B + '/app/#/admin/overview');
    await p.waitForSelector('.adm-stats .stat', { timeout: 8000 });
    await p.waitForTimeout(400);
    ok((await p.$$eval('.adm-nav a', (a) => a.map((x) => x.textContent.trim()))).join('|').includes('Activity log'), 'an admin sees Overview, Complaints, Users, Activity log, Team');
    await new Promise((r) => setTimeout(r, 700));
    await p.screenshot({ path: path.join(OUT, 'admin-overview.png'), fullPage: true });
    await p.goto(B + '/app/#/admin/users');
    await p.waitForSelector('.urow', { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 700));
    await p.screenshot({ path: path.join(OUT, 'admin-users.png'), fullPage: true });
    await p.fill('[data-aq]', 'boss');
    await p.waitForTimeout(400);
    ok((await p.$$eval('.urow', (r) => r.length)) === 1, 'searching the users narrows the list');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-aq')), 'the search box keeps focus while the list updates');
    await p.click('.urow');
    await p.waitForSelector('#au-role', { timeout: 8000 });
    ok(await p.$eval('#au-role', (s) => s.disabled), 'an admin can’t change their own role from the page');
    await new Promise((r) => setTimeout(r, 700));
    await p.screenshot({ path: path.join(OUT, 'admin-user.png'), fullPage: true });
    await p.goto(B + '/app/#/admin/activity');
    await p.waitForSelector('.act-row', { timeout: 8000 });
    ok((await p.$$eval('.act-row', (r) => r.length)) > 3, 'the activity log lists actions');
    await new Promise((r) => setTimeout(r, 700));
    await p.screenshot({ path: path.join(OUT, 'admin-activity.png'), fullPage: true });
    await p.click('[data-act="act-kind"][data-k="signin"]');
    await p.waitForTimeout(500);
    ok((await p.$$eval('.act-row b', (b) => b.map((x) => x.textContent))).every((x) => /sign|Signed|account/i.test(x)), 'the sign-in filter works on the page');
    await p.goto(B + '/app/#/admin/complaints');
    await p.waitForSelector('.adm-nav', { timeout: 8000 });
    await p.waitForTimeout(600);
    await new Promise((r) => setTimeout(r, 700));
    await p.screenshot({ path: path.join(OUT, 'admin-complaints.png') });
    ok(!errs.length, 'no script errors in the admin dashboard' + (errs.length ? ': ' + errs.join(' | ').slice(0, 300) : ''));
    // phone
    const ph = await mk({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const st = await ctx.storageState();
    await ph.ctx.addCookies(st.cookies);
    await ph.p.goto(B + '/app/#/admin/overview');
    await ph.p.waitForSelector('.adm-stats .stat', { timeout: 8000 });
    await ph.p.waitForTimeout(400);
    ok(await ph.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'admin overview: no sideways scrolling on a phone');
    await new Promise((r) => setTimeout(r, 700));
    await ph.p.screenshot({ path: path.join(OUT, 'admin-phone-overview.png'), fullPage: true });
    await ph.p.goto(B + '/app/#/admin/activity');
    await ph.p.waitForSelector('.act-row', { timeout: 8000 });
    ok(await ph.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'activity log: no sideways scrolling on a phone');
    await new Promise((r) => setTimeout(r, 700));
    await ph.p.screenshot({ path: path.join(OUT, 'admin-phone-activity.png') });
    await ph.p.goto(B + '/app/#/admin/users');
    await ph.p.waitForSelector('.urow', { timeout: 8000 });
    ok(await ph.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'users: no sideways scrolling on a phone');
    await new Promise((r) => setTimeout(r, 700));
    await ph.p.screenshot({ path: path.join(OUT, 'admin-phone-users.png') });
    ok(!ph.errs.length, 'no script errors in the admin dashboard on a phone' + (ph.errs.length ? ': ' + ph.errs.join(' | ').slice(0, 300) : ''));
    await ph.ctx.close();
    // a team member sees only the overview and the queue
    const tm = await mk({ viewport: { width: 1360, height: 900 } });
    await tm.p.request.post(B + '/api/auth/email', { headers: { origin: B }, data: { email: 'crew033@aiyo.test', turnstile: 'tok' } });
    await tm.p.request.post(B + '/api/auth/verify', { headers: { origin: B }, data: { email: 'crew033@aiyo.test', code: '123456' } });
    await fetch(B + '/__role?email=crew033@aiyo.test&role=team');
    await tm.p.goto(B + '/app/#/admin/users');
    await tm.p.waitForSelector('.adm-nav', { timeout: 8000 });
    ok((await tm.p.$$eval('.adm-nav a', (a) => a.length)) === 2 && !(await tm.p.$('.urow')), 'a team member sees only Overview and Complaints');
    await tm.ctx.close();
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
