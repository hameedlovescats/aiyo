// Sign-in helpers for the /api functions (v022).
// Sign-in runs entirely on the server: the browser never sees a Supabase key. After someone signs in,
// their session lives in two cookies that page scripts can't read (HttpOnly):
//   aiyo_at  the short access token (about an hour)
//   aiyo_rt  the refresh token (60 days), used to get a new access token
// Roles come from public.profiles: 'public' (default), 'team' (reviews complaints) and 'admin' (also manages the team).
// Nothing here runs until AUTH_READY = "1" in wrangler.toml (set after migration 003 is in Supabase).

export const STATUSES = ['new', 'reviewing', 'approved', 'posted', 'fixed', 'rejected', 'duplicate'];
const REFRESH_DAYS = 60;

export const ready = (env) => env.AUTH_READY === '1' && !!env.SUPABASE_URL && !!env.SUPABASE_SECRET_KEY;

export function json(body, status = 200, cookies = []) {
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  cookies.forEach((c) => h.append('set-cookie', c));
  return new Response(JSON.stringify(body), { status, headers: h });
}

// only accept state-changing calls from our own pages
export function sameOrigin(request) {
  const o = request.headers.get('origin');
  if (!o) return request.method === 'GET';
  try { return new URL(o).host === new URL(request.url).host; } catch (e) { return false; }
}

export function readCookies(request) {
  const out = {};
  (request.headers.get('cookie') || '').split(/;\s*/).forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1));
  });
  return out;
}

export const cookie = (name, value, maxAge, path = '/') =>
  `${name}=${encodeURIComponent(value)}; Path=${path}; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
export const sessionCookies = (s) => [
  cookie('aiyo_at', s.access_token, Math.max(60, (s.expires_in || 3600) - 60)),
  cookie('aiyo_rt', s.refresh_token, REFRESH_DAYS * 86400),
];
export const clearSession = () => [cookie('aiyo_at', '', 0), cookie('aiyo_rt', '', 0)];

// Supabase Auth (GoTrue) and REST, called with the server-side key
export const authApi = (env, path, init = {}) => fetch(`${env.SUPABASE_URL}/auth/v1/${path}`, {
  ...init, headers: { apikey: env.SUPABASE_SECRET_KEY, 'content-type': 'application/json', ...(init.headers || {}) },
});
export const rest = (env, path, init = {}) => fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
  ...init, headers: { apikey: env.SUPABASE_SECRET_KEY, 'content-type': 'application/json', ...(init.headers || {}) },
});
export async function restJson(env, path, init) {
  const r = await rest(env, path, init);
  if (!r.ok) throw new Error(`supabase ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.status === 204 ? null : r.json();
}

// Who is calling? Refreshes an expired session on the way (the new cookies come back in `cookies`).
export async function currentUser(request, env) {
  const none = { user: null, cookies: [] };
  if (!ready(env)) return none;
  const c = readCookies(request);
  let at = c.aiyo_at;
  let cookies = [];
  let u = null;
  if (at) {
    const r = await authApi(env, 'user', { headers: { authorization: 'Bearer ' + at } });
    if (r.ok) u = await r.json();
  }
  if (!u && c.aiyo_rt) {
    const r = await authApi(env, 'token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: c.aiyo_rt }) });
    if (r.ok) {
      const s = await r.json();
      u = s.user; at = s.access_token; cookies = sessionCookies(s);
    } else {
      cookies = clearSession();
    }
  }
  if (!u) return { user: null, cookies };
  let prof = null;
  try { [prof] = await restJson(env, `profiles?id=eq.${u.id}&select=role,name,email`); } catch (e) { /* profile row missing */ }
  const meta = u.user_metadata || {};
  return {
    user: { id: u.id, email: u.email || (prof && prof.email) || '', name: (prof && prof.name) || meta.full_name || meta.name || '', role: (prof && prof.role) || 'public' },
    cookies, token: at,
  };
}

export const isTeam = (u) => !!u && (u.role === 'team' || u.role === 'admin');

// turnstile check, shared with the complaint form
export async function botCheck(env, token, request) {
  if (!token) return false;
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: String(token), remoteip: request.headers.get('cf-connecting-ip') || '' }),
  }).then((x) => x.json()).catch(() => ({ success: false }));
  return !!r.success;
}

// claim tokens: a random secret handed to whoever sent an anonymous complaint, so their phone can follow it
export function randomToken(bytes = 16) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const validRef = (r) => /^[0-9A-F]{8}$/.test(String(r || ''));

// what the public may see about their own complaint
export const publicView = (c) => ({
  ref: c.ref, status: c.status, created_at: c.created_at, updated_at: c.updated_at || c.created_at,
  note: c.public_note || '',   // only the note the team wrote for the person; review_note stays internal
  category: c.category || '', district: c.district || '', place: c.place || '', what: (c.what || '').slice(0, 280),
});
