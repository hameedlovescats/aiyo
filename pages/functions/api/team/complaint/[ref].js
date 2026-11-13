// GET  /api/team/complaint/REF : one complaint with contact, files and history (team only)
// POST /api/team/complaint/REF {status, public_note, note}: move it along; every change is logged in complaint_events
import { json, sameOrigin, currentUser, isTeam, rest, restJson, STATUSES, validRef } from '../../../../lib/auth.js';

async function load(env, ref) {
  const [c] = await restJson(env, `complaints?ref=eq.${ref}&select=id,ref,status,created_at,updated_at,channel,category,district,place,what,has_voice,guide_id,confirmed_true,review_note,public_note,user_id,`
    + 'complaint_contacts(contact),complaint_media(kind,r2_key,mime_type,size_bytes,gps_lat,gps_lng),complaint_events(status,note,created_at,by_user)');
  return c || null;
}

export async function onRequestGet({ request, env, params }) {
  const { user, cookies } = await currentUser(request, env);
  if (!isTeam(user)) return json({ error: 'Only the aiyo team can see this.' }, user ? 403 : 401, cookies);
  const ref = String(params.ref || '').toUpperCase();
  if (!validRef(ref)) return json({ error: 'Not found.' }, 404, cookies);
  const c = await load(env, ref);
  if (!c) return json({ error: 'Not found.' }, 404, cookies);
  // names of team members in the history
  const ids = [...new Set((c.complaint_events || []).map((e) => e.by_user).filter(Boolean))];
  let who = {};
  if (ids.length) (await restJson(env, `profiles?id=in.(${ids.join(',')})&select=id,email,name`)).forEach((p) => { who[p.id] = p.name || p.email; });
  return json({
    ref: c.ref, status: c.status, created_at: c.created_at, updated_at: c.updated_at, channel: c.channel, category: c.category, district: c.district,
    place: c.place, what: c.what, has_voice: c.has_voice, guide_id: c.guide_id, review_note: c.review_note, public_note: c.public_note,
    signed_in_sender: !!c.user_id, contact: (c.complaint_contacts && c.complaint_contacts.contact) || (Array.isArray(c.complaint_contacts) && c.complaint_contacts[0] && c.complaint_contacts[0].contact) || '',
    media: c.complaint_media || [],
    events: (c.complaint_events || []).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => ({ status: e.status, note: e.note, at: e.created_at, by: who[e.by_user] || '' })),
  }, 200, cookies);
}

export async function onRequestPost({ request, env, params }) {
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const { user, cookies } = await currentUser(request, env);
  if (!isTeam(user)) return json({ error: 'Only the aiyo team can do this.' }, user ? 403 : 401, cookies);
  const ref = String(params.ref || '').toUpperCase();
  if (!validRef(ref)) return json({ error: 'Not found.' }, 404, cookies);
  const b = await request.json().catch(() => ({}));
  const status = String(b.status || '');
  if (!STATUSES.includes(status)) return json({ error: 'Pick a status.' }, 400, cookies);
  const c = await load(env, ref);
  if (!c) return json({ error: 'Not found.' }, 404, cookies);
  const patch = { status, updated_at: new Date().toISOString() };
  if (typeof b.public_note === 'string') patch.public_note = b.public_note.trim().slice(0, 500) || null;
  if (typeof b.note === 'string' && b.note.trim()) patch.review_note = b.note.trim().slice(0, 2000);
  const r = await rest(env, `complaints?id=eq.${c.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  if (!r.ok) return json({ error: 'Couldn’t save. Try again.' }, 502, cookies);
  await rest(env, 'complaint_events', { method: 'POST', body: JSON.stringify({ complaint_id: c.id, status, note: (b.note || '').trim().slice(0, 2000) || null, by_user: user.id }) });
  return json({ ok: true }, 200, cookies);
}
