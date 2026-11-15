// GET  /api/admin/user/ID: one account: details, complaints sent, what they did, what was done to them (admins only)
// POST /api/admin/user/ID {role}: change their role
import { json, sameOrigin, rest, restJson } from '../../../../lib/auth.js';
import { logActivity } from '../../../../lib/activity.js';
import { who, signin, names, ACT_SEL, uuid } from '../../../../lib/admin.js';

const ROLES = ['public', 'team', 'admin'];

export async function onRequestGet(ctx) {
  const { request, env, params } = ctx;
  const w = await who(request, env);
  if (w.stop) return w.stop;
  const id = String(params.id || '');
  if (!uuid(id)) return json({ error: 'Not found.' }, 404, w.cookies);
  const [[p], a, complaints, did, about] = await Promise.all([
    restJson(env, `profiles?id=eq.${id}&select=id,email,name,role,created_at`),
    fetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${id}`, { headers: { apikey: env.SUPABASE_SECRET_KEY } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    restJson(env, `complaints?user_id=eq.${id}&select=ref,status,created_at,updated_at,category,district,place,channel,evidence_basis&order=created_at.desc&limit=200`),
    restJson(env, `activity_log?actor_id=eq.${id}&select=${ACT_SEL}&order=id.desc&limit=100`).catch(() => []),
    restJson(env, `activity_log?target_type=eq.user&target_ref=eq.${id}&select=${ACT_SEL}&order=id.desc&limit=50`).catch(() => []),
  ]);
  if (!p) return json({ error: 'Not found.' }, 404, w.cookies);
  const n = await names(env, about.map((r) => r.actor_id));
  await logActivity(ctx, { user: w.user, action: 'admin.user_opened', type: 'user', ref: id });
  const meta = (a && a.user_metadata) || {};
  return json({
    user: { ...p, name: p.name || meta.full_name || meta.name || '', ...signin(a), phone: (a && a.phone) || '' },
    complaints, activity: did, about: about.map((r) => ({ ...r, actor: n[r.actor_id] || null })),
  }, 200, w.cookies);
}

export async function onRequestPost(ctx) {
  const { request, env, params } = ctx;
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const w = await who(request, env);
  if (w.stop) return w.stop;
  const id = String(params.id || '');
  if (!uuid(id)) return json({ error: 'Not found.' }, 404, w.cookies);
  const b = await request.json().catch(() => ({}));
  const role = String(b.role || '');
  if (!ROLES.includes(role)) return json({ error: 'Pick a role.' }, 400, w.cookies);
  if (id === w.user.id && role !== 'admin') return json({ error: 'You can’t remove your own admin role.' }, 400, w.cookies);
  const [p] = await restJson(env, `profiles?id=eq.${id}&select=id,role`);
  if (!p) return json({ error: 'Not found.' }, 404, w.cookies);
  if (p.role === role) return json({ ok: true }, 200, w.cookies);
  const r = await rest(env, `profiles?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ role }) });
  if (!r.ok) return json({ error: 'Couldn’t save. Try again.' }, 502, w.cookies);
  await logActivity(ctx, { user: w.user, action: 'admin.role_changed', type: 'user', ref: id, detail: { from: p.role, to: role } });
  return json({ ok: true }, 200, w.cookies);
}
