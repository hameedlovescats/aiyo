// GET /api/admin/users?q=: everyone with an account, with how and when they last signed in and what they sent (admins only).
// People who send without an account have no account here; their complaints carry only what they chose to give.
import { json, restJson } from '../../../lib/auth.js';
import { logActivity } from '../../../lib/activity.js';
import { who, authUsers, signin } from '../../../lib/admin.js';

export async function onRequestGet(ctx) {
  const { request, env } = ctx;
  const w = await who(request, env);
  if (w.stop) return w.stop;
  const q = (new URL(request.url).searchParams.get('q') || '').trim().toLowerCase().slice(0, 80);
  const [profiles, auth, sent] = await Promise.all([
    restJson(env, 'profiles?select=id,email,name,role,created_at&order=created_at.desc&limit=5000'),
    authUsers(env),
    restJson(env, 'complaints?user_id=not.is.null&select=user_id,status&limit=20000'),
  ]);
  const a = Object.fromEntries(auth.map((u) => [u.id, u]));
  const tally = {};
  sent.forEach((c) => { const t = tally[c.user_id] || (tally[c.user_id] = { complaints: 0, open: 0, fixed: 0 }); t.complaints++; if (c.status === 'fixed') t.fixed++; else if (!['rejected', 'duplicate'].includes(c.status)) t.open++; });
  let items = profiles.map((p) => ({ id: p.id, email: p.email || '', name: p.name || (a[p.id] && a[p.id].user_metadata && (a[p.id].user_metadata.full_name || a[p.id].user_metadata.name)) || '', role: p.role, created_at: p.created_at, ...signin(a[p.id]), ...(tally[p.id] || { complaints: 0, open: 0, fixed: 0 }) }));
  if (q) items = items.filter((u) => u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q) || u.role === q);
  items.sort((x, y) => String(y.last_sign_in_at || y.created_at).localeCompare(String(x.last_sign_in_at || x.created_at)));
  await logActivity(ctx, { user: w.user, action: 'admin.users_opened', detail: q ? { search: 'yes' } : {} });
  return json({ items, total: profiles.length, anonymous_complaints: await anon(env) }, 200, w.cookies);
}
async function anon(env) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/complaints?user_id=is.null&select=id`, { method: 'HEAD', headers: { apikey: env.SUPABASE_SECRET_KEY, prefer: 'count=exact', range: '0-0' } });
  return +((r.headers.get('content-range') || '').split('/')[1] || 0);
}
