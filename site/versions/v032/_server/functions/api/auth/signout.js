// POST /api/auth/signout: end the session on this device
import { json, sameOrigin, readCookies, authApi, clearSession, ready } from '../../../lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const at = readCookies(request).aiyo_at;
  if (ready(env) && at) await authApi(env, 'logout?scope=local', { method: 'POST', headers: { authorization: 'Bearer ' + at } }).catch(() => {});
  return json({ ok: true }, 200, clearSession());
}
