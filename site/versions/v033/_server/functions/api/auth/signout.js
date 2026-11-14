// POST /api/auth/signout: end the session on this device
import { json, sameOrigin, readCookies, authApi, clearSession, ready, currentUser } from '../../../lib/auth.js';
import { logActivity } from '../../../lib/activity.js';

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const at = readCookies(request).aiyo_at;
  const me = ready(env) && at ? await currentUser(request, env).catch(() => ({ user: null })) : { user: null };
  if (me.user) await logActivity(ctx, { user: me.user, action: 'auth.signed_out' });
  if (ready(env) && at) await authApi(env, 'logout?scope=local', { method: 'POST', headers: { authorization: 'Bearer ' + at } }).catch(() => {});
  return json({ ok: true }, 200, clearSession());
}
