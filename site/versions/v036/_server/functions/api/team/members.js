// GET  /api/team/members: the aiyoo team (admins only)
// POST /api/team/members {email, role}: give someone a role. They must have signed in once (that creates their profile).
import { json, sameOrigin, currentUser, rest, restJson } from '../../../lib/auth.js';
import { logActivity } from '../../../lib/activity.js';

const ROLES = ['public', 'team', 'admin'];

export async function onRequestGet({ request, env }) {
  const { user, cookies } = await currentUser(request, env);
  if (!user || user.role !== 'admin') return json({ error: 'Only an admin can see this.' }, user ? 403 : 401, cookies);
  const rows = await restJson(env, 'profiles?role=in.(team,admin)&select=id,email,name,role,created_at&order=role.asc,email.asc');
  return json({ items: rows }, 200, cookies);
}

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const { user, cookies } = await currentUser(request, env);
  if (!user || user.role !== 'admin') return json({ error: 'Only an admin can do this.' }, user ? 403 : 401, cookies);
  const b = await request.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase();
  const role = String(b.role || '');
  if (!email || !ROLES.includes(role)) return json({ error: 'Enter their email and pick a role.' }, 400, cookies);
  if (email === (user.email || '').toLowerCase() && role !== 'admin') return json({ error: 'You can’t remove your own admin role.' }, 400, cookies);
  const found = await restJson(env, `profiles?email=eq.${encodeURIComponent(email)}&select=id,role`);
  if (!found.length) return json({ error: 'No account with that email yet. Ask them to sign in to aiyoo! once, then try again.' }, 404, cookies);
  const r = await rest(env, `profiles?id=eq.${found[0].id}`, { method: 'PATCH', body: JSON.stringify({ role }) });
  if (!r.ok) return json({ error: 'Couldn’t save. Try again.' }, 502, cookies);
  await logActivity(ctx, { user, action: 'admin.role_changed', type: 'user', ref: found[0].id, detail: { from: found[0].role, to: role } });
  return json({ ok: true }, 200, cookies);
}
