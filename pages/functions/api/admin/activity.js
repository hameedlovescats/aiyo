// GET /api/admin/activity?kind=complaint&q=REF|email&before=ID: the activity log, newest first, 100 at a time (admins only)
import { json, restJson, validRef } from '../../../lib/auth.js';
import { logActivity } from '../../../lib/activity.js';
import { who, names, ACT_SEL, uuid } from '../../../lib/admin.js';

const KINDS = { complaint: ['complaint.', 'correction.'], signin: ['auth.', 'account.'], team: ['team.'], admin: ['admin.'] };

export async function onRequestGet(ctx) {
  const { request, env } = ctx;
  const w = await who(request, env);
  if (w.stop) return w.stop;
  const u = new URL(request.url).searchParams;
  const before = +(u.get('before') || 0);
  const kind = KINDS[u.get('kind') || ''] ? u.get('kind') : '';
  const q = (u.get('q') || '').trim().slice(0, 120);
  let path = `activity_log?select=${ACT_SEL}&order=id.desc&limit=101`;
  if (before > 0) path += `&id=lt.${Math.floor(before)}`;
  if (kind) path += `&or=(${KINDS[kind].map((k) => `action.like.${k}*`).join(',')})`;
  if (q) {
    if (validRef(q.toUpperCase())) path += `&target_ref=eq.${q.toUpperCase()}`;
    else if (uuid(q.toLowerCase())) path += `&or=(actor_id.eq.${q.toLowerCase()},target_ref.eq.${q.toLowerCase()})`;
    else {
      const ps = await restJson(env, `profiles?email=ilike.*${encodeURIComponent(q.toLowerCase().replace(/[%*,()"\\]/g, ''))}*&select=id&limit=20`);
      if (!ps.length) return json({ items: [], more: false }, 200, w.cookies);
      path += `&actor_id=in.(${ps.map((p) => p.id).join(',')})`;
    }
  }
  let rows;
  try { rows = await restJson(env, path); } catch (e) { return json({ items: [], more: false, off: true }, 200, w.cookies); }
  const more = rows.length > 100;
  rows = rows.slice(0, 100);
  const n = await names(env, rows.flatMap((r) => [r.actor_id, r.target_type === 'user' ? r.target_ref : null]));
  if (!before) await logActivity(ctx, { user: w.user, action: 'admin.activity_opened', detail: kind || q ? { filtered: 'yes' } : {} });
  return json({ items: rows.map((r) => ({ ...r, actor: n[r.actor_id] || null, target_user: r.target_type === 'user' ? n[r.target_ref] || null : undefined })), more }, 200, w.cookies);
}
