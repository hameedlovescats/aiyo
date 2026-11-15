// The activity log (v033): a record of what was done on aiyoo!, when, and by which account. Admins only.
// What it keeps, and what it doesn't (see privacy.html, "Activity log"):
// - the action, the time, the account that did it (or "not signed in"), and what it was about (a complaint ref, a user)
// - a scrambled form of the connection's IP address (a keyed hash: the same connection gives the same code,
//   but the address itself can't be read back), the country Cloudflare reports, and the browser and system in two words
// - never passwords, codes, sign-in links, cookies, the words of a complaint, contact details or exact locations
// - nothing about people just reading public pages: no page-view tracking
// Rows older than 12 months are deleted. Rows stay when an account is deleted, but no longer point to it.
import { rest, clientIp } from './auth.js';

const enc = new TextEncoder();
const RETAIN_DAYS = 365;
let keyFor = '', keyP = null;
const hmacKey = (env) => {
  const k = 'aiyo-activity-v1:' + (env.SUPABASE_SECRET_KEY || '');
  if (keyFor !== k) { keyFor = k; keyP = crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); }
  return keyP;
};
export async function ipCode(env, request) {
  const ip = clientIp(request);
  if (!ip || ip === 'unknown') return null;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(ip));
  return [...new Uint8Array(sig)].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// "Chrome · Android": enough to tell devices apart, nothing that singles a phone out
export function device(ua) {
  ua = String(ua || '');
  if (!ua) return null;
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS X|Macintosh/i.test(ua) ? 'macOS' : /CrOS/i.test(ua) ? 'ChromeOS' : /Linux/i.test(ua) ? 'Linux' : 'Other';
  const br = /SamsungBrowser/i.test(ua) ? 'Samsung Internet' : /Edg\//i.test(ua) ? 'Edge' : /OPR\/|Opera/i.test(ua) ? 'Opera' : /Firefox|FxiOS/i.test(ua) ? 'Firefox'
    : /CriOS|Chrome\//i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : /bot|crawl|spider/i.test(ua) ? 'Bot' : 'Other';
  return br + ' · ' + os;
}

// only short, plain values go in "detail" (callers choose them; never free text people typed)
function clean(detail) {
  const out = {};
  Object.entries(detail || {}).slice(0, 16).forEach(([k, v]) => {
    if (v == null || v === '') return;
    if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
    else out[k] = String(v).slice(0, 120);
  });
  return out;
}

export const ACTIONS = [
  'complaint.sent', 'correction.sent', 'auth.code_sent', 'auth.code_failed', 'auth.signed_in', 'auth.signin_failed', 'auth.signed_out',
  'account.linked', 'account.deleted', 'team.complaint_opened', 'team.file_opened', 'team.complaint_saved',
  'admin.role_changed', 'admin.users_opened', 'admin.user_opened', 'admin.activity_opened',
];

// logActivity(context, {user, action, type, ref, detail}). Never throws and never holds the reply up for long:
// on Cloudflare it finishes after the reply has gone (waitUntil).
export async function logActivity(ctx, { user = null, actorId = null, role = null, action, type = null, ref = null, detail = {} }) {
  const { request, env } = ctx;
  if (!env || !env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY || !action) return;
  const work = (async () => {
    const row = {
      action: String(action).slice(0, 60),
      actor_id: (user && user.id) || actorId || null,
      actor_role: role || (user ? user.role || 'public' : actorId ? null : 'anonymous'),
      target_type: type, target_ref: ref == null ? null : String(ref).slice(0, 64),
      detail: clean(detail),
      ip_hash: await ipCode(env, request).catch(() => null),
      country: (request.cf && request.cf.country) || request.headers.get('cf-ipcountry') || null,
      agent: device(request.headers.get('user-agent')),
    };
    const r = await rest(env, 'activity_log', { method: 'POST', body: JSON.stringify(row), headers: { prefer: 'return=minimal' } });
    if (!r.ok) console.log('activity log failed', r.status);
    if (Math.random() < 0.01) {   // now and then, forget rows older than 12 months
      await rest(env, `activity_log?at=lt.${encodeURIComponent(new Date(Date.now() - RETAIN_DAYS * 86400000).toISOString())}`, { method: 'DELETE' });
    }
  })().catch((e) => console.log('activity log error', String(e && e.message || e).slice(0, 120)));
  if (typeof ctx.waitUntil === 'function') ctx.waitUntil(work);
  else await work;
}
