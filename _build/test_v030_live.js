// v030 live check: attacks that are safe to try on the real site (nothing is saved, nobody is emailed).
// Run:  node _build\test_v030_live.js
const B = process.env.BASE || 'https://aiyo-lk.pages.dev';
const O = { origin: B };
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const form = () => { const fd = new FormData(); fd.append('what', 'Live security probe, please ignore.'); fd.append('true', 'on'); fd.append('cf-turnstile-response', 'made-up-token'); return fd; };
const post = (p, body, headers) => fetch(B + p, { method: 'POST', headers, body });
const pj = (p, o, h = O) => fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(o) });

(async () => {
  let r;
  ok((await post('/api/complaint', form(), {})).status === 403, 'complaint with no Origin: refused');
  ok((await post('/api/complaint', form(), { origin: 'https://evil.example' })).status === 403, 'complaint from another website: refused');
  ok((await post('/api/complaint', form(), { origin: 'null' })).status === 403, 'complaint from a sandboxed page (Origin: null): refused, no crash');
  r = await post('/api/complaint', form(), O);
  ok(r.status === 403, 'complaint with a made-up bot-check token: refused (' + r.status + ')');
  r = await pj('/api/correction', { what: 'Live security probe, please ignore.', contact: 'probe@example.invalid', true: true, turnstile: 'made-up' });
  ok(r.status === 403, 'correction request with a made-up bot-check token: refused (' + r.status + ')');
  ok((await pj('/api/correction', { what: 'x' }, { origin: 'https://evil.example' })).status === 403, 'correction request from another website: refused');
  ok((await fetch(B + '/api/complaint')).status === 405, 'GET on the complaint endpoint: 405');
  for (const p of ['/api/team/complaints', '/api/team/members', '/api/team/complaint/A1B2C3D4', '/api/team/media?key=../../etc/passwd', '/api/my/complaints']) {
    ok((await fetch(B + p)).status === 401, 'stranger on ' + p + ': 401');
  }
  ok((await fetch(B + '/api/team/complaints', { headers: { cookie: 'aiyo_at=at-1111; aiyo_rt=rt-2222' } })).status === 401, 'made-up session cookies: 401');
  r = await fetch(B + '/api/me', { headers: { cookie: 'aiyo_at=%E0%A4%A' } });
  ok(r.status === 200, 'a broken cookie does not crash the server');
  r = await fetch(B + '/api/track', { method: 'POST', headers: { ...O, 'content-type': 'application/json' }, body: 'x'.repeat(70 * 1024) });
  ok(r.status === 413, 'a 70 KB body to a small endpoint: 413');
  r = await fetch(B + '/api/me', { headers: { origin: 'https://evil.example' } });
  ok(!r.headers.get('access-control-allow-origin') && r.headers.get('x-content-type-options') === 'nosniff' && /no-store/.test(r.headers.get('cache-control') || ''), 'API replies: not readable by other websites, nosniff, not cached');
  const email = 'probe-' + Date.now() + '@example.invalid';
  let last;
  for (let i = 0; i < 7; i++) last = await pj('/api/auth/verify', { email, code: String(200000 + i) });
  ok(last.status === 429, 'guessing a sign-in code: blocked after 6 tries (' + last.status + ')');
  r = await fetch(B + '/correction');
  const html = await r.text();
  ok(r.status === 200 && /Something wrong\?/.test(html) && /data-corr/.test(html), 'the corrections page is online');
  r = await fetch(B + '/');
  const csp = r.headers.get('content-security-policy') || '';
  ok(!/unsafe-inline'[^;]*;/.test(csp.split('script-src')[1].split(';')[0] + ';') && /frame-ancestors 'none'/.test(csp), 'pages: strict script policy, cannot be framed');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exitCode = fails ? 1 : 0;
})();
