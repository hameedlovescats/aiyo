// GET /api/photo/ID (v032): a photo the team chose to show with a posted complaint. Everything else in the bucket
// stays private. The stored copy never has the GPS location in it (removed on arrival, lib/strip.js).
import { json, restJson } from '../../../lib/auth.js';
import { publicCopy } from '../../../lib/strip.js';

export async function onRequestGet({ env, params }) {
  const id = String(params.id || '').toLowerCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id) || !env.COMPLAINTS) return json({ error: 'Not found.' }, 404);
  const [m] = await restJson(env, `complaint_media?id=eq.${id}&select=r2_key,mime_type,kind,public,complaints(status)`);
  const st = m && m.complaints && (Array.isArray(m.complaints) ? m.complaints[0] : m.complaints);
  if (!m || !m.public || m.kind !== 'photo' || !st || !['posted', 'fixed'].includes(st.status)) return json({ error: 'Not found.' }, 404);
  const type = String(m.mime_type || '').toLowerCase();
  if (!/^image\/(jpeg|png|webp)$/.test(type)) return json({ error: 'Not found.' }, 404);
  const obj = await env.COMPLAINTS.get(m.r2_key);
  if (!obj) return json({ error: 'Not found.' }, 404);
  // the public copy: camera, dates and serial numbers blanked too (lib/strip.js)
  const body = await publicCopy(new Blob([await new Response(obj.body).arrayBuffer()], { type }));
  return new Response(body, { headers: {
    'content-type': type, 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; img-src 'self'; sandbox", 'cross-origin-resource-policy': 'same-origin',
  } });
}
