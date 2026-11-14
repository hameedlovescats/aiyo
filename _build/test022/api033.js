// v033 tests: the activity log, the admin dashboard endpoints, the map endpoint and the /admin address.
// Run:  node server.mjs 8033   then   BASE=http://localhost:8033 node api033.js
const B = process.env.BASE || 'http://localhost:8033';
const O = { origin: B };
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const db = async () => (await fetch(B + '/__db')).json();
const postJson = (path, obj, headers = {}) => fetch(B + path, { method: 'POST', headers: { 'content-type': 'application/json', ...O, ...headers }, body: JSON.stringify(obj) });
const get = (path, cookie) => fetch(B + path, { headers: cookie ? { cookie } : {} });
async function signIn(email) {
  await postJson('/api/auth/email', { email, turnstile: 'tok' });
  const r = await postJson('/api/auth/verify', { email, code: '123456' });
  return (r.headers.getSetCookie ? r.headers.getSetCookie() : []).map((c) => c.split(';')[0]).join('; ');
}
const send = async (fields = {}, cookie) => {
  const fd = new FormData();
  fd.append('what', 'The streetlight on Temple Road has been off for two weeks.'); fd.append('true', 'on'); fd.append('cf-turnstile-response', 'tok');
  fd.append('channel', 'app'); fd.append('category', 'lights'); fd.append('district', 'Kandy');
  fd.append('evidence_reason', 'event_passed');
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  const r = await fetch(B + '/api/complaint', { method: 'POST', headers: { ...O, 'cf-connecting-ip': '203.0.113.7', ...(cookie ? { cookie } : {}) }, body: fd });
  return { status: r.status, j: await r.json() };
};
const acts = async () => (await db()).activity_log;

(async () => {
  await fetch(B + '/__sim?reset=1');
  /* ---------- the log fills as people act ---------- */
  const a = await send();
  ok(a.status === 200, 'an anonymous complaint is accepted (' + a.status + ' ' + JSON.stringify(a.j).slice(0, 80) + ')');
  let L = await acts();
  const sent = L.find((r) => r.action === 'complaint.sent' && r.target_ref === a.j.ref);
  ok(!!sent, 'sending a complaint is logged');
  ok(sent && sent.actor_role === 'anonymous' && !sent.actor_id, 'an anonymous sender is logged as "anonymous", with no account');
  ok(sent && sent.detail.channel === 'app' && sent.detail.district === 'Kandy' && sent.detail.files === 0, 'the log says where it came from, the district and the number of files');
  ok(sent && !JSON.stringify(sent).includes('Temple Road'), 'the words of the complaint are not in the log');
  ok(sent && /^[0-9a-f]{16}$/.test(sent.ip_hash || '') && !JSON.stringify(sent).includes('203.0.113.7'), 'the IP address is kept only as a scrambled code');

  const pub = await signIn('pub033@aiyo.test');
  L = await acts();
  ok(L.some((r) => r.action === 'auth.code_sent' && r.detail.email_domain === 'aiyo.test' && !JSON.stringify(r).includes('pub033')), 'a sign-in email is logged with the email domain only');
  const pubUser = (await db()).profiles.find((p) => p.email === 'pub033@aiyo.test');
  ok(L.some((r) => r.action === 'auth.signed_in' && r.actor_id === pubUser.id), 'signing in is logged against the account');
  await postJson('/api/auth/verify', { email: 'pub033@aiyo.test', code: '000000' });
  ok((await acts()).some((r) => r.action === 'auth.code_failed'), 'a wrong code is logged');
  const b = await send({}, pub);
  ok((await acts()).some((r) => r.action === 'complaint.sent' && r.target_ref === b.j.ref && r.actor_id === pubUser.id && r.actor_role === 'public'), 'a signed-in complaint is logged against the account');

  /* ---------- who may see the dashboard ---------- */
  ok((await get('/api/admin/overview')).status === 401, 'the overview needs a sign-in');
  ok((await get('/api/admin/overview', pub)).status === 403, 'a member of the public can’t see the overview');
  ok((await get('/api/admin/users', pub)).status === 403, 'a member of the public can’t see the users');
  ok((await get('/api/admin/activity', pub)).status === 403, 'a member of the public can’t see the activity log');
  const team = await signIn('team033@aiyo.test');
  await fetch(B + '/__role?email=team033@aiyo.test&role=team');
  const ov = await (await get('/api/admin/overview', team)).json();
  ok(ov.total >= 2 && ov.waiting >= 2 && Array.isArray(ov.last14) && ov.last14.length === 14, 'the team sees the overview numbers (total ' + ov.total + ')');
  ok(!ov.admin && ov.recent === undefined, 'the team doesn’t get the activity in the overview');
  ok((await get('/api/admin/users', team)).status === 403, 'the team can’t see the users');
  ok((await get('/api/admin/activity', team)).status === 403, 'the team can’t see the activity log');
  // team actions are logged
  await get('/api/team/complaint/' + a.j.ref, team);
  ok((await acts()).some((r) => r.action === 'team.complaint_opened' && r.target_ref === a.j.ref && r.actor_role === 'team'), 'a team member opening a complaint is logged');

  const admin = await signIn('admin033@aiyo.test');
  await fetch(B + '/__role?email=admin033@aiyo.test&role=admin');
  const ov2 = await (await get('/api/admin/overview', admin)).json();
  ok(ov2.admin && Array.isArray(ov2.recent) && ov2.recent.length > 0 && ov2.actions_24h > 0, 'an admin sees the latest activity in the overview');
  const us = await (await get('/api/admin/users', admin)).json();
  const pu = us.items && us.items.find((u) => u.email === 'pub033@aiyo.test');
  ok(us.total >= 3 && !!pu, 'an admin sees every account (' + us.total + ')');
  ok(pu && pu.complaints === 1 && pu.methods.includes('Email') && !!pu.last_sign_in_at, 'each account shows complaints sent, how they sign in and the last sign-in');
  ok(us.anonymous_complaints >= 1, 'the list says how many complaints came without an account');
  ok((await acts()).some((r) => r.action === 'admin.users_opened'), 'opening the user list is logged');
  const one = await (await get('/api/admin/user/' + pubUser.id, admin)).json();
  ok(one.user && one.user.email === 'pub033@aiyo.test' && one.complaints.length === 1 && one.complaints[0].ref === b.j.ref, 'one account shows its complaints');
  ok(one.activity.some((r) => r.action === 'auth.signed_in') && one.activity.some((r) => r.action === 'complaint.sent'), 'one account shows what it did');
  ok((await acts()).some((r) => r.action === 'admin.user_opened' && r.target_ref === pubUser.id), 'opening an account is logged');
  ok((await get('/api/admin/user/not-an-id', admin)).status === 404, 'a bad account id is refused');

  /* ---------- roles ---------- */
  const noOrigin = await fetch(B + '/api/admin/user/' + pubUser.id, { method: 'POST', headers: { 'content-type': 'application/json', cookie: admin }, body: '{"role":"team"}' });
  ok(noOrigin.status === 403, 'a role change from another site is refused');
  const rr = await postJson('/api/admin/user/' + pubUser.id, { role: 'team' }, { cookie: admin });
  ok(rr.status === 200 && (await db()).profiles.find((p) => p.id === pubUser.id).role === 'team', 'an admin can give a role');
  const rl = (await acts()).find((r) => r.action === 'admin.role_changed' && r.target_ref === pubUser.id);
  ok(rl && rl.detail.from === 'public' && rl.detail.to === 'team', 'the role change is logged with before and after');
  const adminUser = (await db()).profiles.find((p) => p.email === 'admin033@aiyo.test');
  ok((await postJson('/api/admin/user/' + adminUser.id, { role: 'public' }, { cookie: admin })).status === 400, 'an admin can’t remove their own admin role');
  ok((await postJson('/api/admin/user/' + pubUser.id, { role: 'admin' }, { cookie: team })).status === 403, 'the team can’t give roles');
  const about = await (await get('/api/admin/user/' + pubUser.id, admin)).json();
  ok(about.about.some((r) => r.action === 'admin.role_changed' && r.actor && r.actor.email === 'admin033@aiyo.test'), 'the account shows who changed its role');

  /* ---------- the log itself ---------- */
  const al = await (await get('/api/admin/activity', admin)).json();
  ok(al.items.length > 5 && al.items[0].id > al.items[al.items.length - 1].id, 'the activity log is newest first');
  ok(al.items.some((r) => r.actor && r.actor.email), 'log rows carry the account’s name or email');
  const byRef = await (await get('/api/admin/activity?q=' + a.j.ref, admin)).json();
  ok(byRef.items.length >= 2 && byRef.items.every((r) => r.target_ref === a.j.ref), 'searching by complaint ref finds what happened to it');
  const byMail = await (await get('/api/admin/activity?q=pub033', admin)).json();
  ok(byMail.items.length >= 2 && byMail.items.every((r) => r.actor_id === pubUser.id), 'searching by email finds what that account did');
  const signins = await (await get('/api/admin/activity?kind=signin', admin)).json();
  ok(signins.items.length >= 3 && signins.items.every((r) => /^(auth|account)\./.test(r.action)), 'the sign-in filter shows sign-ins only');
  const older = await (await get('/api/admin/activity?before=3', admin)).json();
  ok(older.items.every((r) => r.id < 3), 'older rows page by id');

  /* ---------- the log keeps nothing secret ---------- */
  const all = JSON.stringify(await acts());
  ok(!/123456|000000/.test(all), 'no sign-in codes in the log');
  ok(!/aiyo_at|aiyo_rt|at-[0-9a-f]{8}/.test(all), 'no session tokens in the log');
  ok(!/pub033@|team033@|admin033@/.test(all), 'no email addresses are written into the log rows');

  /* ---------- account deletion leaves the rows, unlinked ---------- */
  const gone = await signIn('gone033@aiyo.test');
  const goneUser = (await db()).profiles.find((p) => p.email === 'gone033@aiyo.test');
  await postJson('/api/my/delete', {}, { cookie: gone });
  ok((await acts()).some((r) => r.action === 'account.deleted' && !r.actor_id && r.actor_role === 'deleted account'), 'deleting an account is logged without linking to it');
  ok(!JSON.stringify((await acts()).filter((r) => r.action === 'account.deleted')).includes(goneUser.id), 'the deleted account’s id is not in that row');

  /* ---------- the map ---------- */
  const m = await (await get('/api/map')).json();
  ok(Array.isArray(m.items) && typeof m.checking === 'object', 'the map endpoint answers');
  ok(m.checking.Kandy >= 2, 'the map counts complaints still being checked, per district (Kandy ' + m.checking.Kandy + ')');
  ok(!JSON.stringify(m).includes('Temple Road'), 'unchecked complaints are not on the map');
  /* ---------- /admin ---------- */
  const ad = await fetch(B.replace(/\/$/, '') + '/admin', { redirect: 'manual' });
  ok(ad.status === 302 && ad.headers.get('location') === '/app/#/admin' || ad.status === 404, '/admin goes to the dashboard (or is served by Cloudflare: ' + ad.status + ')');

  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
