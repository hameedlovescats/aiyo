const { chromium, devices } = require('playwright');
const TS = "window.turnstile={render:function(el){el.innerHTML='<div style=\"height:65px;border:1px dashed #888;border-radius:8px;display:flex;align-items:center;justify-content:center\">bot check (test)</div>';return 'w'+Math.random()},getResponse:function(){return 'tok'},reset:function(){},remove:function(){}};setTimeout(function(){window.aiyoTurnstileReady&&window.aiyoTurnstileReady()},50);";
const results = [];
const step = async (n, f) => { try { const x = await f(); console.log('ok  ', n, x === undefined ? '' : x); results.push(true); } catch (e) { console.log('FAIL', n, e.message.split('\n')[0]); results.push(false); } };
const dbget = async (port) => (await fetch(`http://localhost:${port}/__db`)).json();
async function ctxFor(b, dev, port) {
  const ctx = await b.newContext(dev);
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('fresh')) { localStorage.setItem('aiyo.onboarded', 'true'); } } catch (e) {} });   // v030: skip the first-run welcome
  await ctx.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: TS }));
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push(m.text()); });
  p.errs = errs; p.base = `http://localhost:${port}`;
  return { ctx, p };
}
async function report(p, type, text, district) {
  await p.goto(p.base + '/app/#/home'); await p.waitForSelector('.hero');
  await p.click(`[data-act="start"][data-type="${type}"]`); await p.click('[data-long="weeks"]'); await p.click('[data-act="r-next1"]');
  await p.fill('#r-what', text); await p.setInputFiles('[data-files]', 'shots/pothole.jpg'); await p.click('[data-act="r-next2"]');
  await p.fill('#r-where', 'Lake Rd'); await p.selectOption('#r-district', district); await p.click('[data-act="r-next3"]');
  await p.waitForSelector('[data-ts] div'); await p.check('[data-true]'); await p.click('[data-act="r-send"]'); await p.waitForSelector('.done');
  return p.textContent('.ref');
}
(async () => {
  const b = await chromium.launch();
  const D = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
  const { ctx: dc, p: d } = await ctxFor(b, D, 8022);
  let ref1;
  await step('desktop opens straight to the app (no install page)', async () => { await d.goto(d.base + '/app/'); await d.waitForSelector('.hero'); await d.waitForSelector('.glist'); await d.screenshot({ path: 'shots/d01-home.png' }); return await d.evaluate(() => location.hash); });
  await step('desktop sidebar visible', async () => { const box = await d.locator('.tabs').boundingBox(); if (box.width > 300 || box.x !== 0) throw new Error(JSON.stringify(box)); return Math.round(box.width) + 'px wide'; });
  await step('anonymous report on desktop', async () => { ref1 = await report(d, 'water', 'No water in our lane for 5 days. No notice from the water board.', 'Kandy'); await d.screenshot({ path: 'shots/d02-done.png' }); return ref1; });
  await step('db: category, district, channel, claim hash, no user', async () => {
    const db = await dbget(8022); const c = db.complaints.find((x) => x.ref === ref1);
    const ok = c.category === 'water' && c.district === 'Kandy' && c.channel === 'app' && /^[0-9a-f]{64}$/.test(c.claim_hash) && !c.user_id && db.complaint_media.length === 1;
    if (!ok) throw new Error(JSON.stringify(c)); return c.what; });
  await step('phone kept the claim', async () => { const m = await d.evaluate(() => JSON.parse(localStorage.getItem('aiyo.mine'))); if (!/^[0-9a-f]{32}$/.test(m[0].claim)) throw new Error('no claim'); });
  await step('mine split view on desktop', async () => { await d.click('[data-act="done-mine"]'); await d.waitForSelector('.split .track'); await d.screenshot({ path: 'shots/d03-mine.png' }); });
  await step('sign in by email code', async () => {
    await d.goto(d.base + '/app/#/signin'); await d.waitForSelector('#si-email'); await d.waitForSelector('[data-ts] div');
    await d.screenshot({ path: 'shots/d04-signin.png' });
    await d.fill('#si-email', 'hameed@test.lk'); await d.click('[data-act="si-send"]'); await d.waitForSelector('#si-code');
    await d.screenshot({ path: 'shots/d05-code.png' });
    await d.fill('#si-code', '000000'); await d.click('[data-act="si-verify"]'); await d.waitForSelector('[data-serr]:not([hidden])'); const bad = await d.textContent('[data-serr]');
    await d.fill('#si-code', '123456'); await d.click('[data-act="si-verify"]'); await d.waitForFunction(() => location.hash.startsWith('#/mine'));
    return 'wrong code said: ' + bad; });
  await step('session is in HttpOnly cookies (page cannot read them)', async () => { const c = await d.evaluate(() => document.cookie); const all = await dc.cookies(); if (c.includes('aiyo_')) throw new Error('readable!'); return all.filter((x) => x.name.startsWith('aiyo_')).map((x) => x.name + (x.httpOnly ? '(httpOnly)' : '')).join(' '); });
  await step('earlier anonymous complaint linked to the account', async () => { await d.waitForTimeout(600); const db = await dbget(8022); const u = db.users[0]; const c = db.complaints.find((x) => x.ref === ref1); if (c.user_id !== u.id) throw new Error('not linked'); });
  await step('non-team cannot open team API', async () => { const r = await d.evaluate(() => fetch('/api/team/complaints').then((x) => x.status)); if (r !== 403) throw new Error(r); return r; });
  await fetch('http://localhost:8022/__role?email=hameed@test.lk&role=admin');
  await step('admin sees Admin in sidebar', async () => { await d.goto(d.base + '/app/#/home'); await d.reload(); await d.waitForSelector('a.tab[href="#/admin"]', { timeout: 5000 }); });
  await step('team queue + detail (split)', async () => { await d.goto(d.base + '/app/#/admin/complaints'); await d.waitForSelector('.tm-detail', { timeout: 8000 }); await d.waitForSelector('.tm-media img'); await d.screenshot({ path: 'shots/d06-team.png' }); });
  await step('team: posting without a corroborated review is refused on screen', async () => {
    await d.click('[data-act="tm-pick"][data-s="posted"]'); await d.click('[data-act="tm-save"]'); await d.waitForSelector('[data-tmerr]:not([hidden])');
    return d.textContent('[data-tmerr]'); });
  await step('team moves it to Posted with a review, public wording and the checklist', async () => {
    await d.selectOption('#tm-assessment', 'corroborated');
    await d.fill('#tm-rationale', 'Photo date and place match the report; NWSDB Kandy hotline confirmed the outage on 12 Nov.');
    if (!(await d.$('details.tm-post[open]'))) await d.click('details.tm-post summary');
    await d.fill('#tm-ptext', 'A resident reported no water in a lane in Kandy for five days, with no notice from the water board.');
    await d.fill('#tm-pplace', 'Lake Rd, Kandy'); await d.fill('#tm-office', 'NWSDB Kandy');
    const show = await d.$$('[data-tm-show]'); for (const x of show) await x.check();
    for (const x of await d.$$('[data-tm-ck]')) await x.check();
    await d.click('[data-act="tm-pick"][data-s="posted"]'); await d.fill('#tm-public', 'Posted on Instagram and sent to the water board.'); await d.fill('#tm-note', 'Called NWSDB Kandy, no answer.');
    await d.click('[data-act="tm-save"]'); await d.waitForTimeout(900);
    const db = await dbget(8022); const c = db.complaints.find((x) => x.ref === ref1); if (c.status !== 'posted' || !c.public_text || !db.complaint_media.some((m) => m.public)) throw new Error(c.status + ' ' + JSON.stringify(c.public_text));
    await d.click('[data-act="tm-filter"][data-s="posted"]'); await d.waitForSelector('.tm-hist'); await d.screenshot({ path: 'shots/d07-team-posted.png' }); return c.public_note; });
  await step('media served only to team', async () => { const key = (await dbget(8022)).complaint_media[0].r2_key; const s1 = await d.evaluate((k) => fetch('/api/team/media?key=' + encodeURIComponent(k)).then((x) => x.status), key); const s2 = (await fetch('http://localhost:8022/api/team/media?key=' + encodeURIComponent(key))).status; if (s1 !== 200 || s2 !== 401) throw new Error(s1 + ' ' + s2); return `team ${s1}, stranger ${s2}`; });
  await step('person sees the new status + team note in Mine', async () => { await d.goto(d.base + '/app/#/mine'); await d.waitForTimeout(1200); await d.goto(d.base + '/app/#/mine/' + ref1); await d.waitForSelector('.tl li.on >> nth=2'); const n = await d.textContent('.track .note'); await d.screenshot({ path: 'shots/d08-mine-posted.png' }); return n; });
  await step('members page: unknown email message', async () => { await d.goto(d.base + '/app/#/members'); await d.waitForSelector('#mb-email'); await d.fill('#mb-email', 'nobody@test.lk'); await d.click('[data-act="mb-save"]'); await d.waitForSelector('.toast'); return d.textContent('.toast'); });
  await step('profile shows account + sign out', async () => { await d.goto(d.base + '/app/#/me'); await d.waitForSelector('[data-act="signout"]'); await d.screenshot({ path: 'shots/d09-me.png' }); await d.click('[data-act="signout"]'); await d.waitForSelector('.toast'); const me = await d.evaluate(() => fetch('/api/me').then((x) => x.json())); if (me.signedIn) throw new Error('still signed in'); });
  await step('desktop guides', async () => { await d.goto(d.base + '/app/#/guides'); await d.waitForSelector('.gcards'); await d.screenshot({ path: 'shots/d10-guides.png' }); });
  await step('desktop paper look', async () => { await d.goto(d.base + '/app/#/home'); await d.waitForSelector('.hero'); await d.click('[data-act="look"]'); await d.screenshot({ path: 'shots/d11-home-paper.png' }); await d.click('[data-act="look"]'); });
  await step('desktop report step', async () => { await d.click('.fab'); await d.waitForSelector('.choice'); await d.screenshot({ path: 'shots/d12-report.png' }); });
  console.log('desktop errors', d.errs);

  // phone: anonymous person follows their complaint without an account
  const P = { ...devices['Pixel 7'], deviceScaleFactor: 1 };
  const { p } = await ctxFor(b, P, 8022);
  let ref2;
  await step('phone anonymous report', async () => { await p.goto(p.base + '/app/'); await p.evaluate(() => localStorage.setItem('aiyo.skipInstall', 'true')); ref2 = await report(p, 'road', 'Big pothole near the school gate, two bikes fell this week.', 'Galle'); return ref2; });
  await step('team rejects it with a note (API as admin)', async () => {
    await d.goto(d.base + '/app/#/signin'); await d.fill('#si-email', 'hameed@test.lk'); await d.waitForSelector('[data-ts] div'); await d.click('[data-act="si-send"]'); await d.fill('#si-code', '123456'); await d.click('[data-act="si-verify"]'); await d.waitForFunction(() => location.hash.startsWith('#/mine'));
    const r = await d.evaluate((ref) => fetch('/api/team/complaint/' + ref, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'duplicate', public_note: 'Grouped with 4 other reports of this pothole.' }) }).then((x) => x.status), ref2); if (r !== 200) throw new Error(r); });
  await step('phone sees it without signing in (/api/track)', async () => { await p.goto(p.base + '/app/#/mine'); await p.reload(); await p.waitForTimeout(1200); await p.goto(p.base + '/app/#/mine/' + ref2); await p.waitForSelector('.track'); await p.screenshot({ path: 'shots/p01-track.png' }); return await p.textContent('.track .note'); });
  await step('someone else cannot track it with a wrong claim', async () => { const r = await (await fetch('http://localhost:8022/api/track', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:8022' }, body: JSON.stringify({ items: [{ ref: ref2, claim: '0'.repeat(32) }] }) })).json(); if (r.items.length) throw new Error('leaked'); return 'nothing returned'; });
  await step('phone sign-in screen', async () => { await p.goto(p.base + '/app/#/signin'); await p.waitForSelector('#si-email'); await p.screenshot({ path: 'shots/p02-signin.png' }); });
  await step('phone profile (signed out) offers sign in', async () => { await p.goto(p.base + '/app/#/me'); await p.waitForSelector('a.btn[href="#/signin"]'); await p.screenshot({ path: 'shots/p03-me.png' }); });
  console.log('phone errors', p.errs);

  // sign-in switched off: nothing about accounts shows, sending still works
  const { p: o } = await ctxFor(b, P, 8023);
  await step('auth off: no sign-in prompts, report still sends', async () => { await o.goto(o.base + '/app/'); await o.evaluate(() => localStorage.setItem('aiyo.skipInstall', 'true')); const r = await report(o, 'garbage', 'Garbage not collected for two weeks on our road.', 'Colombo'); await o.goto(o.base + '/app/#/me'); await o.waitForSelector('.me-card'); if (await o.$('a[href="#/signin"]')) throw new Error('sign-in shown'); const m = await o.evaluate(() => JSON.parse(localStorage.getItem('aiyo.mine'))); return r + ' claim:' + (m[0].claim || 'none'); });
  console.log('auth-off errors', o.errs);
  console.log(results.every(Boolean) ? 'ALL PASSED' : `${results.filter((x) => !x).length} FAILED`);
  await b.close();
})();
