// Test harness: serves ../site and runs the real Pages Functions against an in-memory fake of Supabase (Auth + a small
// PostgREST subset), Turnstile and R2. Usage: node server.mjs [port] [authReady=1]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = process.env.AIYO_SITE || path.join(HERE, '..', 'site');
const PORT = +(process.argv[2] || 8022);
const SB = 'https://sb.test';

/* ---------------- fake database ---------------- */
const db = { users: [], profiles: [], complaints: [], complaint_contacts: [], complaint_media: [], complaint_events: [], rate_hits: [], activity_log: [] };
const sim = { tsHost: null, sbDown: false };   // v030: test switches (/__sim)
const tokens = new Map();   // access token -> user id
const refresh = new Map();  // refresh token -> user id
const codes = new Map();    // email -> code
export const DB = db;
const now = () => new Date().toISOString();

function rowsFor(table) { return db[table]; }
function addComputed(table, r) {
  if (table === 'complaints') r.ref = r.id.replace(/-/g, '').slice(0, 8).toUpperCase();
  return r;
}
function parseFilter(key, val) {
  // returns predicate
  if (/^not\./.test(val)) { const f = parseFilter(key, val.slice(4)); return (r) => !f(r); }
  const m = /^(eq|in|is|ilike|like|lt|gt|gte|lte)\.(.*)$/.exec(val);
  if (!m) return () => true;
  const [, op, arg] = m;
  const cmp = (a, b) => (typeof a === 'number' && !isNaN(+b) ? a - +b : (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0));
  if (op === 'eq') return (r) => String(r[key]) === decodeURIComponent(arg);
  if (op === 'is') return (r) => (arg === 'null' ? r[key] == null : true);
  if (op === 'in') { const list = arg.replace(/^\(|\)$/g, '').split(','); return (r) => list.includes(String(r[key])); }
  if (op === 'lt') return (r) => r[key] != null && cmp(r[key], decodeURIComponent(arg)) < 0;
  if (op === 'gt') return (r) => r[key] != null && cmp(r[key], decodeURIComponent(arg)) > 0;
  if (op === 'gte') return (r) => r[key] != null && cmp(r[key], decodeURIComponent(arg)) >= 0;
  if (op === 'lte') return (r) => r[key] != null && cmp(r[key], decodeURIComponent(arg)) <= 0;
  if (op === 'like') { const re = new RegExp('^' + decodeURIComponent(arg).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'); return (r) => re.test(String(r[key] ?? '')); }
  if (op === 'ilike') { const needle = decodeURIComponent(arg).replace(/\*/g, '').toLowerCase(); return (r) => String(r[key] || '').toLowerCase().includes(needle); }
  return () => true;
}
function orFilter(val) {
  const inner = decodeURIComponent(val).replace(/^\(|\)$/g, '');
  const parts = inner.split(/,(?=\w+\.)/).map((p) => { const [k, ...rest] = p.split('.'); return parseFilter(k, rest.join('.')); });
  return (r) => parts.some((f) => f(r));
}
function splitTop(s) { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } if (cur) out.push(cur); return out; }
function project(table, r, select) {
  if (!select || select === '*') return { ...r };
  const o = {};
  for (const f of splitTop(select)) {
    const m = /^(\w+)\((.*)\)$/.exec(f);
    if (m) {
      const [, child, sub] = m;
      // v032: a file's parent complaint (many-to-one)
      if (child === 'complaints' && table === 'complaint_media') { const p = db.complaints.find((x) => x.id === r.complaint_id); o[child] = p ? project('complaints', p, sub) : null; continue; }
      const fk = 'complaint_id';
      const kids = db[child].filter((k) => k[fk] === r.id);
      if (sub === 'count') o[child] = [{ count: kids.length }];
      else if (child === 'complaint_contacts') o[child] = kids[0] ? project(child, kids[0], sub) : null;
      else o[child] = kids.map((k) => project(child, k, sub));
    } else if (f === '*') Object.assign(o, r);
    else o[f] = r[f];
  }
  return o;
}
async function rest(method, table, params, body, headers) {
  let list = rowsFor(table);
  if (!list) return [404, { message: 'no table ' + table }];
  const preds = [];
  let select = null, order = null, limit = null;
  for (const [k, v] of params) {
    if (k === 'select') select = v; else if (k === 'order') order = v; else if (k === 'limit') limit = +v;
    else if (k === 'or') preds.push(orFilter(v)); else preds.push(parseFilter(k, v));
  }
  const match = list.filter((r) => preds.every((p) => p(r)));
  if (method === 'POST') {
    const rows = (Array.isArray(body) ? body : [body]).map((b) => addComputed(table, { id: table === 'complaint_events' || table === 'activity_log' ? db[table].length + 1 : randomUUID(), created_at: now(), ...(table === 'complaints' ? { status: 'new', updated_at: now() } : {}), ...(table === 'rate_hits' || table === 'activity_log' ? { at: now() } : {}), ...b }));
    list.push(...rows);
    return [201, rows];
  }
  if (method === 'PATCH') { match.forEach((r) => Object.assign(r, body)); return [204, null]; }
  if (method === 'DELETE') { db[table] = list.filter((r) => !match.includes(r)); return [204, null]; }
  if (method === 'HEAD') return [200, null, { 'content-range': `0-0/${match.length}` }];
  let out = match.slice();
  if (order) { const [k, dir] = order.split(',')[0].split('.'); out.sort((a, b) => (typeof a[k] === 'number' && typeof b[k] === 'number' ? a[k] - b[k] : String(a[k] ?? '').localeCompare(String(b[k] ?? ''))) * (dir === 'desc' ? -1 : 1)); }
  if (limit) out = out.slice(0, limit);
  return [200, out.map((r) => project(table, r, select))];
}
function userFor(at) { const id = tokens.get(at); return id && db.users.find((u) => u.id === id); }
function session(u) {
  const at = 'at-' + randomUUID(), rt = 'rt-' + randomUUID();
  tokens.set(at, u.id); refresh.set(rt, u.id);
  return { access_token: at, refresh_token: rt, expires_in: 3600, user: u };
}
async function auth(method, p, params, body, headers) {
  if (p === 'otp') { codes.set(body.email, '123456'); console.log('[fake supabase] code for', body.email, '= 123456'); return [200, {}]; }
  if (p === 'verify') {
    if (codes.get(body.email) !== body.token) return [403, { msg: 'Token has expired or is invalid' }];
    let u = db.users.find((x) => x.email === body.email);
    if (!u) {
      u = { id: randomUUID(), email: body.email, user_metadata: {} }; db.users.push(u);
      db.profiles.push({ id: u.id, email: u.email, name: null, role: 'public', created_at: now() });   // the trigger
    }
    return [200, session(u)];
  }
  if (p === 'user') { const u = userFor((headers.authorization || '').replace('Bearer ', '')); return u ? [200, u] : [401, { msg: 'invalid' }]; }
  if (p === 'token' && params.get('grant_type') === 'refresh_token') {
    const id = refresh.get(body.refresh_token); const u = id && db.users.find((x) => x.id === id);
    return u ? [200, session(u)] : [400, { msg: 'bad refresh' }];
  }
  if (p === 'admin/users' && method === 'GET') return [200, { users: params.get('page') === '1' ? db.users.map((u) => ({ ...u, last_sign_in_at: u.last_sign_in_at || now(), app_metadata: { provider: 'email', providers: ['email'] }, email_confirmed_at: now() })) : [] }];
  { const m = /^admin\/users\/([0-9a-f-]{36})$/.exec(p); if (m && method === 'DELETE') { const id = m[1]; db.users = db.users.filter((u) => u.id !== id); db.profiles = db.profiles.filter((u) => u.id !== id); db.complaints.forEach((c) => { if (c.user_id === id) c.user_id = null; }); db.activity_log.forEach((r) => { if (r.actor_id === id) r.actor_id = null; }); return [200, {}]; } }
  { const m = /^admin\/users\/([0-9a-f-]{36})$/.exec(p); if (m && method === 'GET') { const u = db.users.find((x) => x.id === m[1]); return u ? [200, { ...u, app_metadata: { provider: 'email' } }] : [404, {}]; } }
  if (p === 'logout') { tokens.delete((headers.authorization || '').replace('Bearer ', '')); return [204, null]; }
  return [404, {}];
}
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const req = input instanceof Request ? input : null;
  const url = new URL(req ? req.url : String(input));
  if (url.origin === SB && sim.sbDown) return new Response('{"message":"down"}', { status: 503 });
  if (url.origin === SB) {
    const method = (init.method || (req && req.method) || 'GET').toUpperCase();
    const headers = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    let body = init.body ? JSON.parse(init.body) : null;
    const [kind, , ...rest2] = url.pathname.split('/').filter(Boolean);
    const p = rest2.join('/');
    // raw query pairs (keep PostgREST syntax intact)
    const params = url.search.slice(1).split('&').filter(Boolean).map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i), kv.slice(i + 1)]; });
    const [status, data, extra] = kind === 'auth' ? await auth(method, p, new URLSearchParams(url.search), body, headers) : await rest(method, p, params, body, headers);
    return new Response(data == null || method === 'HEAD' ? null : JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...(extra || {}) } });
  }
  if (url.hostname === 'challenges.cloudflare.com') return new Response(JSON.stringify({ success: true, ...(sim.tsHost ? { hostname: sim.tsHost } : {}) }), { headers: { 'content-type': 'application/json' } });
  return realFetch(input, init);
};

/* ---------------- fake R2 ---------------- */
const r2 = new Map();
const COMPLAINTS = {
  async put(key, body, opts) { r2.set(key, { buf: Buffer.from(await new Response(body).arrayBuffer()), type: opts && opts.httpMetadata && opts.httpMetadata.contentType }); },
  async get(key) { const o = r2.get(key); return o ? { body: o.buf } : null; },
};
const env = { SUPABASE_URL: SB, SUPABASE_SECRET_KEY: 'test-key', TURNSTILE_SECRET_KEY: 'x', COMPLAINTS, AUTH_READY: process.argv[3] === '0' ? '0' : '1', AUTH_GOOGLE: '1' };

/* ---------------- routing like Cloudflare Pages ---------------- */
const FN = process.env.AIYO_FN || path.join(HERE, 'functions');
function findRoute(p) {
  const parts = p.split('/').filter(Boolean);
  const walk = (dir, i, params) => {
    if (i === parts.length) { const f = dir + '.js'; return fs.existsSync(f) ? { file: f, params } : null; }
    const exact = path.join(dir, parts[i]);
    if (i === parts.length - 1 && fs.existsSync(exact + '.js')) return { file: exact + '.js', params };
    if (fs.existsSync(exact) && fs.statSync(exact).isDirectory()) { const r = walk(exact, i + 1, params); if (r) return r; }
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      for (const f of fs.readdirSync(dir)) {
        const m = /^\[(\w+)\]\.js$/.exec(f);
        if (m && i === parts.length - 1) return { file: path.join(dir, f), params: { ...params, [m[1]]: parts[i] } };
      }
    }
    return null;
  };
  return walk(FN, 0, {});
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.jpg': 'image/jpeg' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === '/__db') { res.setHeader('content-type', 'application/json'); return res.end(JSON.stringify(db)); }
    if (url.pathname === '/__sim') { sim.tsHost = url.searchParams.get('ts') || null; sim.sbDown = url.searchParams.get('down') === '1'; if (url.searchParams.get('reset') === '1') db.rate_hits.length = 0; return res.end('ok'); }
    if (url.pathname === '/__seed') { const chunks = []; for await (const c of req) chunks.push(c); const b = JSON.parse(Buffer.concat(chunks).toString() || '{}'); (b.rows || []).forEach((r) => db[b.table].push(addComputed(b.table, { id: randomUUID(), created_at: now(), ...r }))); return res.end('ok'); }
    if (url.pathname === '/__r2') { const o = r2.get(url.searchParams.get('key')); res.setHeader('content-type', 'application/octet-stream'); return res.end(o ? o.buf : ''); }
    if (url.pathname === '/__role') { const p = db.profiles.find((x) => x.email === url.searchParams.get('email')); if (p) p.role = url.searchParams.get('role'); return res.end(p ? 'ok' : 'none'); }
    if (url.pathname.startsWith('/api/')) {
      const r = findRoute(url.pathname);
      if (!r) { res.statusCode = 404; return res.end('{}'); }
      const mod = await import(pathToFileURL(r.file).href);
      const chunks = []; for await (const c of req) chunks.push(c);
      const request = new Request(url.href, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks), duplex: 'half' });
      const name = 'onRequest' + req.method[0] + req.method.slice(1).toLowerCase();
      const h = mod[name] || mod.onRequest;
      if (!h) { res.statusCode = 405; return res.end('{}'); }
      // v030: run functions/api/_middleware.js in front, like Cloudflare Pages does
      const mwFile = path.join(FN, 'api', '_middleware.js');
      const run = () => h({ request, env, params: r.params });
      const out = fs.existsSync(mwFile) ? await (await import(pathToFileURL(mwFile).href)).onRequest({ request, env, params: r.params, next: run }) : await run();
      res.statusCode = out.status;
      out.headers.forEach((v, k) => { if (k !== 'set-cookie') res.setHeader(k, v); });
      const sc = out.headers.getSetCookie ? out.headers.getSetCookie() : [];
      if (sc.length) res.setHeader('set-cookie', sc.map((c) => c.replace('; Secure', '')));   // plain http in tests
      return res.end(Buffer.from(await out.arrayBuffer()));
    }
    let f = path.join(SITE, decodeURIComponent(url.pathname));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('not found'); }
    res.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream');
    res.end(fs.readFileSync(f));
  } catch (e) { console.error(e); res.statusCode = 500; res.end(JSON.stringify({ error: String(e) })); }
}).listen(PORT, () => console.log('test server on', PORT, 'auth', env.AUTH_READY));
