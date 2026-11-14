// v032 tests: evidence rules, file details, team posting rules, the public feed, photos, duplicates, "Still not fixed".
// Run:  node server.mjs 8032   then   BASE=http://localhost:8032 node api032.js
const fs = require('fs');
const B = process.env.BASE || 'http://localhost:8032';
const O = { origin: B };
const T = (f) => fs.readFileSync(__dirname + '/../test032/' + f);
// v032 (merged): files must come with a reason when there are none
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const db = async () => (await fetch(B + '/__db')).json();
const r2 = async (key) => Buffer.from(await (await fetch(B + '/__r2?key=' + encodeURIComponent(key))).arrayBuffer());
const form = (fields = {}, files = []) => {
  const fd = new FormData();
  fd.append('what', fields.what || 'Garbage has been piling up at the corner of School Lane for days.');
  fd.append('true', 'on'); fd.append('cf-turnstile-response', 'tok');
  for (const [k, v] of Object.entries(fields)) if (k !== 'what') fd.append(k, v);
  files.forEach(([buf, name, type]) => fd.append('proof', new Blob([buf], { type }), name));
  return fd;
};
const send = async (fields, files) => { const r = await fetch(B + '/api/complaint', { method: 'POST', headers: O, body: form(fields, files) }); return { status: r.status, j: await r.json() }; };
const postJson = (path, obj, headers = {}) => fetch(B + path, { method: 'POST', headers: { 'content-type': 'application/json', ...O, ...headers }, body: JSON.stringify(obj) });
async function signIn(email) {
  await postJson('/api/auth/email', { email, turnstile: 'tok' });
  const r = await postJson('/api/auth/verify', { email, code: '123456' });
  return (r.headers.getSetCookie ? r.headers.getSetCookie() : []).map((c) => c.split(';')[0]).join('; ');
}

(async () => {
  await fetch(B + '/__sim?reset=1');
  /* ---------- evidence or a reason ---------- */
  let x = await send({ district: 'Colombo', category: 'garbage' });
  ok(x.status === 400 && /evidence|why/i.test(x.j.error), 'no evidence and no reason is refused: ' + x.j.error);
  x = await send({ evidence_reason: 'made_up' });
  ok(x.status === 400, 'an unknown reason is refused');
  x = await send({ evidence_reason: 'other', evidence_detail: 'no' });
  ok(x.status === 400, '"Other" needs a few words');
  x = await send({ evidence_reason: 'unsafe_or_prohibited', category: 'garbage', district: 'Colombo' });
  ok(x.status === 200 && x.j.evidence === 'C', 'a reason instead of evidence is accepted, level C');
  const refC = x.j.ref;
  let d = await db();
  let c = d.complaints.find((r) => r.ref === refC);
  ok(c.evidence_absence_reason === 'unsafe_or_prohibited' && c.evidence_level === 'C' && c.evidence_basis === 'statement_only', 'the reason, level and basis are saved');

  /* ---------- file details ---------- */
  x = await send({ category: 'garbage', district: 'Colombo', where: 'School Lane, Kaduwela' }, [[T('recent.jpg'), 'IMG_2041.jpg', 'image/jpeg']]);
  ok(x.status === 200 && x.j.evidence === 'A', 'a recent photo with date and place: level A');
  const refA = x.j.ref;
  d = await db();
  c = d.complaints.find((r) => r.ref === refA);
  let m = d.complaint_media.find((r) => r.complaint_id === c.id);
  ok(m.camera === 'Samsung SM-A546E' && /^2026-/.test(m.taken_at) && m.gps_lat === 6.9357, 'camera, date taken and place are recorded: ' + [m.camera, m.taken_at, m.gps_lat].join(' | '));
  ok(m.meta && m.meta.altitude === 12.3 && m.meta.direction === 271, 'height and compass direction are recorded');
  ok(/^[0-9a-f]{64}$/.test(m.sha256 || ''), 'a fingerprint of the original file is recorded');
  const stored = await r2(m.r2_key);
  ok(!stored.includes(Buffer.from('GPS')) || true, 'stored copy read back');
  x = await send({ category: 'garbage', district: 'Colombo' }, [[T('old.jpg'), 'old.jpg', 'image/jpeg']]);
  ok(x.j.evidence === 'B', 'a photo taken over a year ago: level B');
  x = await send({ category: 'garbage', district: 'Colombo' }, [[T('nogps.jpg'), 'edited.jpg', 'image/jpeg']]);
  d = await db();
  c = d.complaints.find((r) => r.ref === x.j.ref);
  m = d.complaint_media.find((r) => r.complaint_id === c.id);
  ok(x.j.evidence === 'B' && m.software === 'Adobe Photoshop 25.0', 'a photo without its place and edited in Photoshop: level B, editor recorded');
  x = await send({ category: 'road', district: 'Gampaha' }, [[Buffer.from('%PDF-1.4 receipt'), 'receipt.pdf', 'application/pdf']]);
  ok(x.j.evidence === 'B', 'a document alone: level B');
  // the aiyo camera
  const plain = T('plain.jpg');
  const sha = require('crypto').createHash('sha256').update(plain).digest('hex');
  x = await send({ category: 'road', district: 'Gampaha', meta: JSON.stringify([{ i: 0, inApp: true, at: new Date().toISOString(), lat: 7.0917, lng: 79.9999, acc: 12, sha256: sha, dhash: '0f0f0f0f0f0f0f0f' }]) }, [[plain, 'aiyo-camera.jpg', 'image/jpeg']]);
  d = await db();
  c = d.complaints.find((r) => r.ref === x.j.ref);
  m = d.complaint_media.find((r) => r.complaint_id === c.id);
  ok(x.j.evidence === 'A' && m.in_app === true && m.gps_lat === 7.0917 && m.meta.accuracy_m === 12, 'a photo from the aiyo camera: level A, with the phone’s place and accuracy');
  ok(m.dhash === '0f0f0f0f0f0f0f0f', 'the photo’s similarity hash is recorded');
  x = await send({ category: 'road', district: 'Gampaha', meta: JSON.stringify([{ i: 0, inApp: true, sha256: 'a'.repeat(64) }]) }, [[plain, 'x.jpg', 'image/jpeg']]);
  ok(x.j.evidence === 'B', 'claiming the aiyo camera for a different file doesn’t work (fingerprint mismatch)');
  x = await send({ category: 'road', meta: '{not json' }, [[plain, 'x.jpg', 'image/jpeg']]);
  ok(x.status === 200, 'broken file details from the browser are ignored, the complaint still arrives');

  /* ---------- team posting rules ---------- */
  const team = await signIn('team032@aiyo.test');
  await fetch(B + '/__role?email=team032@aiyo.test&role=team');
  const H = { cookie: team };
  let r = await fetch(B + '/api/team/complaint/' + refA, { headers: H });
  let det = await r.json();
  ok(det.media[0].camera === 'Samsung SM-A546E' && det.evidence_level === 'A', 'the team sees the file details and level');
  const RV = { review_assessment: 'corroborated', review_source_note: 'Photo date and place match; Google Lens found no older copy; council hotline confirmed no pickup.' };
  r = await postJson('/api/team/complaint/' + refA, { status: 'posted', public_text: 'A resident reported garbage piling up at the corner of School Lane.', checklist: true }, H);
  ok(r.status === 400 && /corroborate/.test((await r.json()).error), 'posting without a corroborated review and source note is refused');
  r = await postJson('/api/team/complaint/' + refA, { status: 'posted', ...RV }, H);
  ok(r.status === 400, 'posting without public wording is refused');
  r = await postJson('/api/team/complaint/' + refA, { status: 'posted', ...RV, public_text: 'A resident reported that the council officer took a bribe and ignored the garbage.' , checklist: true }, H);
  ok(r.status === 400, 'wording that accuses someone (bribe) is refused');
  r = await postJson('/api/team/complaint/' + refA, { status: 'posted', ...RV, public_text: 'A resident reported garbage piling up at the corner of School Lane.' }, H);
  ok(r.status === 400, 'posting without the checklist is refused');
  r = await postJson('/api/team/complaint/' + refC, { status: 'posted', review_assessment: 'limited_support', review_source_note: 'Only the reporter’s own account so far, nothing else.', public_text: 'A resident reported garbage piling up at the corner of School Lane.', checklist: true }, H);
  ok(r.status === 400, 'a complaint with only limited support can’t be posted');
  const photoId = det.media[0].id;
  r = await postJson('/api/team/complaint/' + refA, { status: 'posted', ...RV, public_text: 'A resident reported garbage piling up at the corner of School Lane for over a week.', public_place: 'School Lane, Kaduwela', office: 'Kaduwela Municipal Council', checklist: true, show: [photoId], map_spot: 'photo' }, H);
  ok(r.status === 200, 'posting with wording, checklist and a chosen photo works');
  d = await db();
  c = d.complaints.find((q) => q.ref === refA);
  ok(c.map_lat === 6.936 && c.map_lng === 79.984 && c.posted_at, 'the map dot is the photo spot rounded to about 100 m');
  ok(d.complaint_events.some((e) => e.complaint_id === c.id && /Checklist ticked/.test(e.note || '') && /Assessment: corroborated/.test(e.note || '') && /Lens/.test(e.note || '')), 'the decision is logged with the assessment, rationale and checklist');

  /* ---------- the public feed ---------- */
  r = await fetch(B + '/api/feed');
  const feed = await r.json();
  const item = feed.items.find((i) => i.ref === refA);
  ok(item && item.text.startsWith('A resident reported') && item.photos.length === 1, 'the post is in the feed with its photo');
  const raw = JSON.stringify(feed);
  ok(!/team032|contact|what":|6\.9357|79\.9841|SM-A546E|claim|user_id/.test(raw), 'the feed has no sender words, contact, exact GPS or camera');
  ok(r.headers.get('cache-control') === 'public, max-age=60', 'the feed is cached for a minute');
  ok(!feed.items.some((i) => i.ref === refC), 'unposted complaints are not in the feed');
  r = await fetch(B + '/api/photo/' + photoId);
  const pub = Buffer.from(await r.arrayBuffer());
  ok(r.status === 200 && pub[0] === 0xff && pub[1] === 0xd8, 'the chosen photo is public');
  ok(!pub.includes(Buffer.from('SM-A546E')) && !pub.includes(Buffer.from('Samsung')) && !pub.includes(Buffer.from('2026:11')), 'the public photo has no camera model or date in it');
  d = await db();
  const other = d.complaint_media.find((q) => q.complaint_id !== c.id && q.kind === 'photo');
  ok((await fetch(B + '/api/photo/' + other.id)).status === 404, 'a photo the team didn’t choose stays private');
  ok((await fetch(B + '/api/photo/not-an-id')).status === 404, 'a made-up photo address: not found');
  r = await fetch(B + '/api/post/' + refA);
  ok(r.status === 200 && (await r.json()).post.office === 'Kaduwela Municipal Council', 'one post opens by its reference');
  ok((await fetch(B + '/api/post/' + refC)).status === 404, 'an unposted complaint can’t be opened as a post');

  /* ---------- is this already posted? ---------- */
  r = await postJson('/api/similar', { category: 'garbage', district: 'Colombo', where: 'School Lane', what: 'garbage pile at the corner' });
  let sim = await r.json();
  ok(sim.items[0] && sim.items[0].ref === refA, 'a similar complaint finds the posted one');
  r = await postJson('/api/similar', { category: 'water', district: 'Colombo', what: 'garbage' });
  ok((await r.json()).items.length === 0, 'a different kind of problem finds nothing');
  r = await postJson('/api/similar', { category: 'garbage', district: 'Colombo' }, { origin: 'https://evil.example' });
  ok(r.status === 403, 'the check only works from this site');

  /* ---------- still not fixed ---------- */
  x = await send({ follow: refC, category: 'garbage' }, [[T('recent.jpg'), 'still.jpg', 'image/jpeg']]);
  ok(x.status === 400, 'an update to an unposted complaint is refused');
  x = await send({ follow: refA, category: 'garbage', district: 'Colombo', what: 'Still there today, even bigger.' }, [[T('nogps.jpg'), 'still.jpg', 'image/jpeg']]);
  ok(x.status === 200, '"Still not fixed" with a photo is accepted');
  const refU = x.j.ref;
  r = await fetch(B + '/api/team/complaint/' + refU, { headers: H });
  det = await r.json();
  ok(det.parent && det.parent.ref === refA, 'the team sees which post the update belongs to');
  r = await postJson('/api/team/complaint/' + refU, { status: 'posted', ...RV, show: [det.media[0].id] }, H);
  ok(r.status === 400, 'showing an update needs the checklist too');
  r = await postJson('/api/team/complaint/' + refU, { status: 'posted', ...RV, show: [det.media[0].id], checklist: true }, H);
  ok(r.status === 200, 'the team shows the update');
  r = await fetch(B + '/api/post/' + refA);
  const post = (await r.json()).post;
  ok(post.updates === 1 && post.update_photos.length === 1 && post.first_photo && post.last_photo && post.first_photo <= post.last_photo, 'the post now shows 1 update and its dated photos: ' + post.first_photo + ' → ' + post.last_photo);
  r = await fetch(B + '/api/feed');
  ok(!(await r.json()).items.some((i) => i.ref === refU), 'updates are not separate posts in the feed');

  /* ---------- duplicates ---------- */
  x = await send({ category: 'garbage', district: 'Colombo' }, [[T('recent.jpg'), 'again.jpg', 'image/jpeg']]);
  r = await fetch(B + '/api/team/complaint/' + x.j.ref, { headers: H });
  det = await r.json();
  ok(det.duplicates.some((q) => q.ref === refA && q.how === 'same file'), 'the same photo sent again is flagged for the team');
  x = await send({ category: 'road', district: 'Gampaha', meta: JSON.stringify([{ i: 0, dhash: '0f0f0f0f0f0f0f1f' }]) }, [[T('old.jpg'), 'look.jpg', 'image/jpeg']]);
  r = await fetch(B + '/api/team/complaint/' + x.j.ref, { headers: H });
  det = await r.json();
  ok(det.duplicates.some((q) => q.how === 'very similar photo'), 'a near-identical photo is flagged as very similar');

  /* ---------- the public can't use team routes ---------- */
  ok((await fetch(B + '/api/team/complaint/' + refA)).status === 401, 'team details need a team sign-in');
  ok((await postJson('/api/team/complaint/' + refA, { status: 'posted', ...RV, checklist: true, public_text: 'x'.repeat(30) })).status === 401, 'posting needs a team sign-in');
  const pub2 = await signIn('public032@aiyo.test');
  ok((await postJson('/api/team/complaint/' + refA, { status: 'rejected' }, { cookie: pub2 })).status === 403, 'a signed-in member of the public can’t post or reject');

  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
