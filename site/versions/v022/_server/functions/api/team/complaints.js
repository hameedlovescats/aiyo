// GET /api/team/complaints?status=new&q=…: the review queue (aiyo team and admins only)
import { json, currentUser, isTeam, restJson, STATUSES } from '../../../lib/auth.js';

export async function onRequestGet({ request, env }) {
  const { user, cookies } = await currentUser(request, env);
  if (!isTeam(user)) return json({ error: 'Only the aiyo team can see this.' }, user ? 403 : 401, cookies);
  const url = new URL(request.url);
  const status = url.searchParams.get('status') || 'new';
  const q = (url.searchParams.get('q') || '').replace(/[%*,()"\\]/g, ' ').trim().slice(0, 80);
  let path = 'complaints?select=ref,status,created_at,updated_at,channel,category,district,place,what,has_voice,guide_id,complaint_media(count)&order=created_at.desc&limit=200';
  if (STATUSES.includes(status)) path += `&status=eq.${status}`;
  if (q) path += `&or=(what.ilike.*${encodeURIComponent(q)}*,place.ilike.*${encodeURIComponent(q)}*,ref.ilike.*${encodeURIComponent(q.toUpperCase())}*)`;
  const rows = await restJson(env, path);
  // counts per status, for the filter row
  const counts = {};
  await Promise.all(STATUSES.map(async (s) => {
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/complaints?status=eq.${s}&select=id`, {
      method: 'HEAD', headers: { apikey: env.SUPABASE_SECRET_KEY, prefer: 'count=exact', range: '0-0' },
    });
    counts[s] = +((r.headers.get('content-range') || '').split('/')[1] || 0);
  }));
  return json({
    counts,
    items: rows.map((r) => ({ ...r, media: (r.complaint_media && r.complaint_media[0] && r.complaint_media[0].count) || 0, complaint_media: undefined })),
  }, 200, cookies);
}
