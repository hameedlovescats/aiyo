// POST /api/my/delete: delete my account (v024). Complaints already sent stay with the aiyoo team but are no longer linked to anyone.
import { json, sameOrigin, currentUser, authApi, clearSession } from '../../../lib/auth.js';
import { logActivity } from '../../../lib/activity.js';

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const { user, cookies } = await currentUser(request, env);
  if (!user) return json({ error: 'Sign in first.' }, 401, cookies);
  if (user.role === 'admin') return json({ error: 'An admin account can’t delete itself. Ask another admin to remove your role first.' }, 400, cookies);
  // the gateway turns the server-side key into admin rights when no Authorization header is sent
  const r = await authApi(env, `admin/users/${user.id}`, { method: 'DELETE' });
  if (!r.ok) return json({ error: 'We couldn’t delete the account just now. Please try again.' }, 502, cookies);
  // the account is gone, so the row is not linked to it (only that someone deleted their account)
  await logActivity(ctx, { action: 'account.deleted', role: 'deleted account', detail: { had_role: user.role } });
  return json({ ok: true }, 200, clearSession());
}
