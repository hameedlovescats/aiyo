// v030 attack tests against the test server (node server.mjs 8030). Each line tries to break something.
// Run:  node server.mjs 8030   then   node sec030.js
const fs = require('fs');
const B = process.env.BASE || 'http://localhost:8030';
const O = { origin: B };
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const sim = (q) => fetch(B + '/__sim?' + q);
const db = async () => (await fetch(B + '/__db')).json();
const jpegGps = fs.readFileSync('shots/pothole.jpg');
const form = (extra = {}, files = []) => {
  const fd = new FormData();
  fd.append('what', extra.what || 'The street light outside the school has been off for a month.');
  fd.append('true', 'on'); fd.append('cf-turnstile-response', 'tok');
  for (const [k, v] of Object.entries(extra)) if (k !== 'what') fd.append(k, v);
  files.forEach(([field, buf, name, type]) => fd.append(field, new Blob([buf], { type }), name));
  // v032: a complaint with no supporting file needs a reason (the security checks below are about other things)
  if (!files.some(([field]) => field === 'proof') && !('evidence_reason' in extra)) fd.append('evidence_reason', 'verbal_only');
  return fd;
};
const post = (path, body, headers = O) => fetch(B + path, { method: 'POST', headers, body });
const postJson = (path, obj, headers = O) => fetch(B + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(obj) });
async function signIn(email) {
  await postJson('/api/auth/email', { email, turnstile: 'tok' });
  const r = await postJson('/api/auth/verify', { email, code: '123456' });
  return (r.headers.getSetCookie ? r.headers.getSetCookie() : []).map((c) => c.split(';')[0]).join('; ');
}

(async () => {
  await sim('reset=1');
  /* ---------------- forms from other sites (CSRF) ---------------- */
  ok((await post('/api/complaint', form(), {})).status === 403, 'complaint with no Origin header is refused');
  ok((await post('/api/complaint', form(), { origin: 'https://evil.example' })).status === 403, 'complaint from another website is refused');
  ok((await post('/api/complaint', form(), { origin: 'null' })).status === 403, 'complaint from a sandboxed page (Origin: null) is refused, not a crash');
  ok((await postJson('/api/my/delete', {}, { origin: 'https://evil.example' })).status === 403, 'account deletion from another website is refused');
  ok((await postJson('/api/team/members', { email: 'x@y.lk', role: 'admin' }, { origin: 'https://evil.example' })).status === 403, 'role change from another website is refused');

  /* ---------------- the bot check ---------------- */
  await sim('ts=evil.example');
  ok((await post('/api/complaint', form())).status === 403, 'a bot-check pass made on another website is refused');
  await sim('ts=');
  ok((await post('/api/complaint', (() => { const f = form(); f.delete('cf-turnstile-response'); return f; })())).status === 400, 'no bot check, no complaint');

  /* ---------------- uploads ---------------- */
  const html = Buffer.from('<html><script>alert(document.cookie)</script></html>');
  let r = await post('/api/complaint', form({}, [['proof', html, 'photo.jpg', 'image/jpeg']]));
  ok(r.status === 415, 'an HTML page renamed photo.jpg is refused (' + r.status + ')');
  r = await post('/api/complaint', form({}, [['proof', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'), 'x.svg', 'image/svg+xml']]));
  ok(r.status === 415, 'an SVG picture (can carry code) is refused');
  r = await post('/api/complaint', form({}, [['proof', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('<html>')]), 'x.html', 'text/html']]));
  ok(r.status === 415, 'anything the browser calls text/html is refused, even if it starts like a photo');
  r = await post('/api/complaint', form({}, [['voice', Buffer.from('MZ\x90\x00 this is an exe'), 'voice.webm', 'audio/webm']]));
  ok(r.status === 415, 'a voice note that is not audio is refused');
  r = await post('/api/complaint', form({}, Array.from({ length: 7 }, (_, i) => ['proof', jpegGps, `p${i}.jpg`, 'image/jpeg'])));
  ok(r.status === 400, 'more than 6 files is refused');
  r = await post('/api/complaint', form({ what: 'Water pipe burst on the main road, nobody came.' }, [['proof', jpegGps, 'pothole.jpg', ''], ['proof', Buffer.from('%PDF-1.4 test'), 'letter.pdf', 'application/pdf']]));
  const j = await r.json();
  ok(r.status === 200 && j.ok, 'a real photo (no type given by the browser) and a PDF are accepted');
  let d = await db();
  const c = d.complaints.find((x) => x.ref === j.ref);
  const media = d.complaint_media.filter((m) => m.complaint_id === c.id);
  const photo = media.find((m) => m.kind === 'photo');
  ok(photo && photo.mime_type === 'image/jpeg' && /\.jpg$/.test(photo.r2_key), 'the photo is stored as image/jpeg with a .jpg name (decided by its content)');
  ok(photo && Math.abs(photo.gps_lat - 6.922367) < 1e-5 && Math.abs(photo.gps_lng - 79.858333) < 1e-5, 'the photo’s location is kept for the team: ' + (photo && photo.gps_lat + ',' + photo.gps_lng));
  const stored = Buffer.from(await (await fetch(B + '/__r2?key=' + encodeURIComponent(photo.r2_key))).arrayBuffer());
  const { stripLocation } = await import(require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'pages', 'lib', 'strip.js')).href);
  const again = await stripLocation(new File([stored], 'p.jpg', { type: 'image/jpeg' }));
  ok(stored.length > 0 && again.gps === null && !again.removed, 'the stored photo no longer carries the location (read back: none found)');
  ok(stored.length === jpegGps.length && Buffer.compare(stored, jpegGps) !== 0, 'the stored photo is the same size but changed (GPS emptied)');

  /* ---------------- who can see what (access control) ---------------- */
  const pub = await signIn('someone@test.lk');
  const get = (p, cookie) => fetch(B + p, { headers: cookie ? { cookie } : {} });
  ok((await get('/api/team/complaints')).status === 401, 'team list: stranger gets 401');
  ok((await get('/api/team/complaints', pub)).status === 403, 'team list: ordinary account gets 403');
  ok((await get('/api/team/complaint/' + j.ref, pub)).status === 403, 'one complaint: ordinary account gets 403');
  ok((await get('/api/team/media?key=' + encodeURIComponent(photo.r2_key), pub)).status === 403, 'a photo file: ordinary account gets 403');
  ok((await get('/api/team/members', pub)).status === 403, 'member list: ordinary account gets 403');
  ok((await postJson('/api/team/members', { email: 'someone@test.lk', role: 'admin' }, { ...O, cookie: pub })).status === 403, 'an ordinary account cannot make itself admin');
  ok((await postJson('/api/team/complaint/' + j.ref, { status: 'posted' }, { ...O, cookie: pub })).status === 403, 'an ordinary account cannot change a complaint');
  const mine = await (await get('/api/my/complaints', pub)).json();
  ok(Array.isArray(mine.items) && mine.items.length === 0, 'an account only sees its own complaints (none here)');
  r = await postJson('/api/track', { items: [{ ref: j.ref, claim: 'f'.repeat(32) }] });
  ok((await r.json()).items.length === 0, 'tracking someone else’s complaint with a guessed code shows nothing');
  r = await postJson('/api/my/claim', { items: [{ ref: j.ref, claim: '0'.repeat(32) }] }, { ...O, cookie: pub });
  ok((await r.json()).linked === 0, 'claiming someone else’s complaint with a guessed code fails');
  const forged = 'aiyo_at=at-' + '1'.repeat(36);
  ok((await get('/api/team/complaints', forged)).status === 401, 'a made-up session cookie is refused');

  /* ---------------- odd input (injection, traversal, crashes) ---------------- */
  const team = await signIn('team@test.lk');
  await fetch(B + '/__role?email=team@test.lk&role=team');
  for (const q of ['),status.eq.new', '*', "'; drop table complaints;--", '%00', 'a,b(c)', '"><img src=x onerror=alert(1)>']) {
    r = await get('/api/team/complaints?q=' + encodeURIComponent(q), team);
    ok(r.status === 200, 'search text cannot break the database query: ' + JSON.stringify(q));
  }
  r = await get('/api/team/complaints?status=' + encodeURIComponent('new&select=*'), team);
  ok(r.status === 200, 'an odd status filter is ignored');
  for (const k of ['../../etc/passwd', 'complaints/2026/11/../../x', photo.r2_key + '/../1-photo.jpg', '']) {
    ok((await get('/api/team/media?key=' + encodeURIComponent(k), team)).status === 404, 'file path tricks get 404: ' + JSON.stringify(k));
  }
  ok((await get('/api/team/complaint/' + encodeURIComponent('A1B2C3D4,status'), team)).status === 404, 'a malformed reference gets 404');
  ok((await get('/api/me', '%E0%A4%A')).status === 200 && (await get('/api/me', 'aiyo_at=%E0%A4%A')).status === 200, 'a broken cookie does not crash anything');
  r = await postJson('/api/track', { items: Array.from({ length: 2000 }, () => ({ ref: 'AAAAAAAA', claim: '0'.repeat(32) })) });
  ok(r.status === 413 || r.status === 200, 'a huge tracking request is refused or capped (' + r.status + ')');
  r = await fetch(B + '/api/track', { method: 'POST', headers: { ...O, 'content-type': 'application/json' }, body: 'x'.repeat(70 * 1024) });
  ok(r.status === 413, 'a 70 KB body to a small endpoint is refused (413)');
  r = await fetch(B + '/api/track', { method: 'POST', headers: { ...O, 'content-type': 'application/json' }, body: '{"items":' });
  ok(r.status === 200, 'broken JSON is handled calmly');
  await sim('down=1');
  r = await postJson('/api/track', { items: [{ ref: 'AAAAAAAA', claim: '0'.repeat(32) }] });
  const txt = await r.text();
  await sim('down=0');
  ok(r.status >= 400 && /^\{/.test(txt) && !/at |\.js:\d/.test(txt), 'if the database is down, a plain message comes back (no stack trace): ' + r.status);

  /* ---------------- guessing and flooding (rate limits) ---------------- */
  await sim('reset=1');
  let last;
  for (let i = 0; i < 7; i++) last = await postJson('/api/auth/verify', { email: 'victim@test.lk', code: String(100000 + i) });
  ok(last.status === 429, 'guessing a sign-in code: blocked after 6 tries');
  for (let i = 0; i < 4; i++) last = await postJson('/api/auth/email', { email: 'victim@test.lk', turnstile: 'tok' });
  ok(last.status === 429, 'asking for sign-in emails to one address: blocked after 3');
  await sim('reset=1');
  for (let i = 0; i < 16; i++) last = await post('/api/complaint', form());
  ok(last.status === 429, 'flooding complaints from one connection: blocked after 15 an hour');

  /* ---------------- replies ---------------- */
  r = await get('/api/me');
  ok(r.headers.get('x-content-type-options') === 'nosniff' && /no-store/.test(r.headers.get('cache-control') || '') && !r.headers.get('access-control-allow-origin'), 'API replies: nosniff, not cached, not readable by other websites');
  r = await get('/api/team/media?key=' + encodeURIComponent(photo.r2_key), team);
  ok(r.status === 200 && /sandbox/.test(r.headers.get('content-security-policy') || '') && r.headers.get('content-type') === 'image/jpeg', 'files are served sandboxed, with the type found from their content');

  /* ---------------- corrections page ---------------- */
  const corr = (o, h) => postJson('/api/correction', { want: 'remove', post: 'https://instagram.com/p/x', what: 'This post shows my house number and my face.', who: 'affected', contact: '0771234567', urgent: true, true: true, turnstile: 'tok', ...o }, h);
  ok((await corr({}, { origin: 'https://evil.example' })).status === 403, 'correction request from another website is refused');
  ok((await corr({ contact: '' })).status === 400, 'correction request needs a phone or email to reply to');
  ok((await corr({ turnstile: '' })).status === 403, 'correction request needs the bot check');
  r = await corr({});
  const cj = await r.json();
  d = await db();
  const cr = d.complaints.find((x) => x.ref === cj.ref);
  ok(r.status === 200 && cr && cr.place === 'Correction request — URGENT' && /Take it down/.test(cr.what) && d.complaint_contacts.some((x) => x.complaint_id === cr.id), 'an urgent takedown request lands in the team queue, marked URGENT');

  /* ---------------- stored script in a complaint (XSS) ---------------- */
  await sim('reset=1');
  const evil = '<img src=x onerror="window.__pwned=1"><script>window.__pwned=1</script>';
  r = await post('/api/complaint', form({ what: evil + ' water leak for a week', where: evil, contact: evil }));
  const evilRef = (await r.json()).ref;
  let pw; try { pw = require('playwright-core'); } catch (e) { pw = (() => { try { return require('playwright-core'); } catch (e) { return require('playwright'); } })(); }
  const br = await pw.chromium.launch(process.env.CHANNEL === 'msedge' ? { channel: 'msedge' } : {});
  const ctx = await br.newContext({ viewport: { width: 1400, height: 900 } });
  await ctx.addCookies(team.split('; ').map((kv) => { const [name, value] = kv.split('='); return { name, value, url: B }; }));
  await ctx.addInitScript(() => { try { localStorage.setItem('aiyo.onboarded', 'true'); } catch (e) {} });
  const pg = await ctx.newPage();
  await pg.goto(B + '/app/#/team/' + evilRef); await pg.waitForTimeout(2500);
  const seen = await pg.evaluate(() => ({ pwned: window.__pwned || 0, imgs: document.querySelectorAll('.tm-detail img[src="x"]').length, text: (document.querySelector('.tm-detail') || {}).textContent || '' }));
  ok(seen.pwned === 0 && seen.imgs === 0 && seen.text.includes('<img src=x'), 'code hidden in a complaint shows as text on the team screen, never runs');
  await br.close();

  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exitCode = fails ? 1 : 0;
})();
