// GET /api/my/complaints: everything the signed-in person has sent (from any device)
import { json, currentUser, restJson, publicView } from '../../../lib/auth.js';

export async function onRequestGet({ request, env }) {
  const { user, cookies } = await currentUser(request, env);
  if (!user) return json({ error: 'Sign in first.' }, 401, cookies);
  const rows = await restJson(env, `complaints?user_id=eq.${user.id}&select=ref,status,created_at,updated_at,public_note,category,district,place,what&order=created_at.desc&limit=200`);
  return json({ items: rows.map(publicView) }, 200, cookies);
}
