// GET /api/me: is sign-in switched on, and who is signed in (v022)
import { ready, json, currentUser } from '../../lib/auth.js';

export async function onRequestGet({ request, env }) {
  const enabled = ready(env);
  if (!enabled) return json({ enabled: false, google: false, signedIn: false });
  const { user, cookies } = await currentUser(request, env);
  return json({ enabled, google: env.AUTH_GOOGLE === '1', signedIn: !!user, user }, 200, cookies);
}
