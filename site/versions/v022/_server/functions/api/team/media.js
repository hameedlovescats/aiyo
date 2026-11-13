// GET /api/team/media?key=complaints/…: a photo, video, voice note or document from the private R2 bucket (team only)
import { json, currentUser, isTeam, restJson } from '../../../lib/auth.js';

export async function onRequestGet({ request, env }) {
  const { user, cookies } = await currentUser(request, env);
  if (!isTeam(user)) return json({ error: 'Only the aiyo team can see this.' }, user ? 403 : 401, cookies);
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!/^complaints\/[0-9]{4}\/[0-9]{2}\/[0-9a-f-]{36}\/[0-9]+-[a-z]+\.[a-z0-9]{1,5}$/.test(key)) return json({ error: 'Not found.' }, 404, cookies);
  const rows = await restJson(env, `complaint_media?r2_key=eq.${encodeURIComponent(key)}&select=mime_type`);
  if (!rows.length) return json({ error: 'Not found.' }, 404, cookies);
  const obj = await env.COMPLAINTS.get(key);
  if (!obj) return json({ error: 'Not found.' }, 404, cookies);
  const h = new Headers({ 'content-type': rows[0].mime_type || 'application/octet-stream', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' });
  if (!/^(image|video|audio)\//.test(rows[0].mime_type || '')) h.set('content-disposition', 'attachment');
  cookies.forEach((c) => h.append('set-cookie', c));
  return new Response(obj.body, { headers: h });
}
