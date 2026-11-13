// Full test of the complaint form, start to finish, without touching the real database or storage.
//   1. starts a stand-in for Supabase on this laptop (records what would have been saved)
//   2. runs the site + server code locally with Wrangler (local storage, Cloudflare's always-pass test bot check)
//   3. opens the home page in Edge, fills the form, attaches a photo that has GPS location in it, presses Send
//   4. checks the reference number, the saved rows, that the location was removed, and the new pages and files
// Run after make_deploy.py:   node D:\AIYO\_build\test_form.js
const { chromium } = require('playwright-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');

const PAGES = path.join(__dirname, '..', 'pages');
const DEPLOY = path.join(__dirname, '..', 'deploy');
const PHOTO = path.join(__dirname, 'test', 'gps-photo.jpg');   // 1017-byte JPEG with GPS + XMP location
const STATE = path.join(__dirname, 'test', '.wrangler-state');
const PORT = 8799, DB = 5199, KEY = 'local-test-key';
const results = [];
const ok = (name, pass, info = '') => { results.push([pass, name, info]); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); };

// 1. stand-in database
const rows = { complaints: [], complaint_contacts: [], complaint_media: [] };
const db = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const table = (req.url.split('/rest/v1/')[1] || '').split('?')[0];
    if (req.headers.apikey !== KEY) { res.writeHead(401); return res.end('{"message":"bad key"}'); }
    if (req.method !== 'POST' || !rows[table]) { res.writeHead(404); return res.end('{}'); }
    const row = { id: crypto.randomUUID(), ...JSON.parse(body) };
    rows[table].push(row);
    res.writeHead(201, { 'content-type': 'application/json' });
    res.end(JSON.stringify([row]));
  });
}).listen(DB, '127.0.0.1');

// 2. local site + server code
try { fs.rmSync(STATE, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch (e) {}
const args = ['wrangler', 'pages', 'dev', DEPLOY, '--port', PORT, '--ip', '127.0.0.1', '--persist-to', STATE,
  '--binding', `SUPABASE_URL=http://127.0.0.1:${DB}`, '--binding', `SUPABASE_SECRET_KEY=${KEY}`,
  '--binding', 'TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA'];   // Cloudflare's public always-pass test key
const wr = spawn('npx ' + args.join(' '), { cwd: PAGES, shell: true, env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
let wlog = '';
wr.stdout.on('data', (d) => (wlog += d)); wr.stderr.on('data', (d) => (wlog += d));
const stop = async () => {
  try { process.platform === 'win32' ? spawnSync('taskkill', ['/pid', String(wr.pid), '/T', '/F']) : wr.kill(); } catch (e) {}
  db.close();
  await new Promise((r) => setTimeout(r, 1500));   // let the local server let go of its files
  try { fs.rmSync(STATE, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 }); } catch (e) { console.log('note: could not remove', STATE); }
};
const base = `http://localhost:${PORT}`;
const get = (p, opt) => fetch(base + p, { redirect: 'manual', ...opt });

(async () => {
  for (let i = 0; ; i++) {
    try { if ((await get('/')).status) break; } catch (e) {}
    if (i > 120) throw new Error('local server did not start:\n' + wlog.slice(-1500));
    await new Promise((r) => setTimeout(r, 500));
  }

  // pages and files
  const home = await (await get('/')).text();
  ok('home has share preview tags', /property="og:image" content="https:\/\/[^"]+\/og\.jpg"/.test(home) && !home.includes('%SITE%'));
  ok('home links privacy, terms, contact', /href="privacy\.html"/.test(home) && /href="terms\.html"/.test(home) && home.includes('mailto:'));
  for (const [p, type] of [['/privacy', 'text/html'], ['/terms', 'text/html'], ['/og.jpg', 'image/jpeg'], ['/favicon.ico', ''], ['/icon.svg', 'image/svg'],
    ['/apple-touch-icon.png', 'image/png'], ['/site.webmanifest', ''], ['/sitemap.xml', 'xml'], ['/robots.txt', 'text/plain']]) {
    const r = await get(p);
    ok(`${p} answers`, r.status === 200 && (r.headers.get('content-type') || '').includes(type), `${r.status} ${r.headers.get('content-type')}`);
  }
  const g = await (await get('/guides/g07')).text();
  ok('guide page has canonical + structured data', /rel="canonical" href="https:\/\/[^"]+\/guides\/g07"/.test(g) && g.includes('application/ld+json'));
  const csp = (await get('/')).headers.get('content-security-policy') || '';
  ok('security policy allows visitor counting', csp.includes('static.cloudflareinsights.com') && csp.includes('https://cloudflareinsights.com'));

  // the server refuses a complaint without the bot check
  const fd = new FormData(); fd.set('what', 'no bot check here at all'); fd.set('true', 'on');
  const nob = await get('/api/complaint', { method: 'POST', body: fd, headers: { origin: base } });
  ok('refuses a complaint without the bot check', nob.status === 400, String(nob.status));

  // 3. the real form in Edge
  const b = await chromium.launch(process.env.EDGE === '0' ? {} : { channel: 'msedge', headless: true });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '/');
  await p.fill('#f-what', 'TEST ONLY. Automatic check of the complaint form: the street light outside the test school has been off for a month.');
  await p.fill('#f-where', 'Test Road, Colombo 07');
  await p.fill('#f-contact', 'test@example.com');
  await p.check('[data-true]');
  await p.setInputFiles('[data-files]', PHOTO);
  // wait for the bot check to finish (polling, because the site's security policy blocks injected script helpers)
  for (let t = 0; !(await p.locator('[name="cf-turnstile-response"]').inputValue().catch(() => '')); t++) {
    if (t > 90) throw new Error('bot check never finished');
    await p.waitForTimeout(500);
  }
  await p.click('[data-send]');
  await p.waitForSelector('[data-f-done]:not([hidden])', { timeout: 45000 });
  const done = (await p.textContent('[data-f-done]')).replace(/\s+/g, ' ').trim();
  ok('form shows a reference number', /reference is [0-9A-F]{8}/.test(done), done.slice(0, 90));
  await p.goto(base + '/privacy');
  ok('privacy page has no script errors', errors.length === 0, errors.join(' | ').slice(0, 200));
  await b.close();

  // 4. what was saved
  const c = rows.complaints[0] || {};
  ok('complaint saved', rows.complaints.length === 1 && c.what?.startsWith('TEST ONLY') && c.place === 'Test Road, Colombo 07' && c.confirmed_true === true);
  ok('contact saved separately', rows.complaint_contacts.length === 1 && rows.complaint_contacts[0].contact === 'test@example.com');
  const m = rows.complaint_media[0] || {};
  const orig = fs.statSync(PHOTO).size;
  ok('photo stored', rows.complaint_media.length === 1 && m.kind === 'photo' && /^complaints\/\d{4}\/\d{2}\/[0-9a-f-]+\/1-photo\.jpg$/.test(m.r2_key || ''), m.r2_key);
  ok('location removed from the photo', m.size_bytes > 0 && m.size_bytes < orig, `${orig} -> ${m.size_bytes} bytes`);

  const failed = results.filter(([pass]) => !pass).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  await stop();
  process.exit(failed ? 1 : 0);
})().catch(async (e) => {
  console.error('ERR', e.message);
  console.error(wlog.slice(-1500));
  await stop();
  process.exit(1);
});
