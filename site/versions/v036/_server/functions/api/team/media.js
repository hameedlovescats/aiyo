// GET /api/team/media?key=complaints/…: a photo, video, voice note or document from the private R2 bucket (team only)
import { json, currentUser, isTeam, restJson } from '../../../lib/auth.js';
import { logActivity } from '../../../lib/activity.js';

export async function onRequestGet(ctx) {
  const { request, env } = ctx;
  const { user, cookies } = await currentUser(request, env);
  if (!isTeam(user)) return json({ error: 'Only the aiyoo team can see this.' }, user ? 403 : 401, cookies);
  const key = new URL(request.url).searchParams.get('key') || '';
  if (!/^complaints\/[0-9]{4}\/[0-9]{2}\/[0-9a-f-]{36}\/[0-9]+-[a-z]+\.[a-z0-9]{1,5}$/.test(key)) return json({ error: 'Not found.' }, 404, cookies);
  const rows = await restJson(env, `complaint_media?r2_key=eq.${encodeURIComponent(key)}&select=id,kind,mime_type,complaints(ref)`);
  if (!rows.length) return json({ error: 'Not found.' }, 404, cookies);
  const obj = await env.COMPLAINTS.get(key);
  if (!obj) return json({ error: 'Not found.' }, 404, cookies);
  const type = String(rows[0].mime_type || '').toLowerCase();
  const owner = Array.isArray(rows[0].complaints) ? rows[0].complaints[0] : rows[0].complaints;
  // a file is opened once per view, but the browser may ask for a video in several pieces: log only the first piece
  if (!/bytes=[1-9]/.test(request.headers.get('range') || '')) await logActivity(ctx, { user, action: 'team.file_opened', type: 'complaint', ref: owner && owner.ref, detail: { kind: rows[0].kind } });
  // v024: only plain photos, videos and audio open in the browser; anything else downloads.
  // The sandbox stops any code inside a file from running on the site, even if someone opens it directly.
  const inline = /^(image\/(jpeg|png|gif|webp|heic|heif|avif)|video\/[a-z0-9.+-]+|audio\/[a-z0-9.+-]+)$/.test(type);
  const h = new Headers({
    'content-type': inline ? type : 'application/octet-stream', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'none'; img-src 'self'; media-src 'self'; sandbox", 'cross-origin-resource-policy': 'same-origin',
  });
  if (!inline) h.set('content-disposition', 'attachment');
  cookies.forEach((c) => h.append('set-cookie', c));
  return new Response(obj.body, { headers: h });
}
