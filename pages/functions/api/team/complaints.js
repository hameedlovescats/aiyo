// GET /api/team/complaints?status=new&q=…: the review queue (aiyoo team and admins only)
import { json, currentUser, isTeam, restJson, STATUSES } from '../../../lib/auth.js';

export async function onRequestGet({ request, env }) {
  const { user, cookies } = await currentUser(request, env);
  if (!isTeam(user)) return json({ error: 'Only the aiyoo team can see this.' }, user ? 403 : 401, cookies);
  const url = new URL(request.url);
  const status = url.searchParams.get('status') || 'new';
  const q = (url.searchParams.get('q') || '').replace(/[%*,()"\\]/g, ' ').trim().slice(0, 80);
  let path = 'complaints?select=ref,status,created_at,updated_at,channel,category,district,place,what,has_voice,guide_id,evidence_basis,review_assessment,evidence_level,follow_of,complaint_media(count)&order=evidence_basis.asc,created_at.desc&limit=200';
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
  // Evidence-backed submissions are listed first, without claiming they have been verified.
  const triage = { attachment_submitted: 0, pending_file_review: 1, not_assessed: 2, statement_only: 3 };
  rows.sort((a, b) => (triage[a.evidence_basis] ?? 2) - (triage[b.evidence_basis] ?? 2) || b.created_at.localeCompare(a.created_at));
  return json({
    counts,
    items: rows.map((r) => ({ ...r, media: (r.complaint_media && r.complaint_media[0] && r.complaint_media[0].count) || 0, complaint_media: undefined })),
  }, 200, cookies);
}
