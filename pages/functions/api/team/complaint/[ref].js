// GET  /api/team/complaint/REF : one complaint with contact, files, file details, possible duplicates and history (team only)
// POST /api/team/complaint/REF {status, public_note, note, …}: move it along; every change is logged in complaint_events
// v032: nothing is approved or posted without a human review assessment of "corroborated" and a written note of what was
// checked (an upload, GPS, a voice note or a second report is not proof on its own). Posting also needs the public wording,
// the checklist, and which photos may be shown. Every change is logged with the assessment.
import { json, sameOrigin, currentUser, isTeam, rest, restJson, STATUSES, validRef } from '../../../../lib/auth.js';
import { LEVELS, hamming, metres } from '../../../../lib/evidence.js';
import { logActivity } from '../../../../lib/activity.js';

const MEDIA = 'id,kind,r2_key,mime_type,size_bytes,gps_lat,gps_lng,taken_at,camera,software,in_app,sha256,dhash,evidence_level,meta,public';
async function load(env, ref) {
  const [c] = await restJson(env, `complaints?ref=eq.${ref}&select=id,ref,status,created_at,updated_at,channel,category,district,place,what,has_voice,guide_id,confirmed_true,review_note,public_note,user_id,`
    + 'evidence_basis,evidence_absence_reason,evidence_absence_detail,review_assessment,review_source_note,'
    + 'evidence_level,follow_of,public_text,public_place,office,office_reply,posted_at,map_lat,map_lng,'
    + `complaint_contacts(contact),complaint_media(${MEDIA}),complaint_events(status,note,created_at,by_user)`);
  return c || null;
}

// the same photo sent before (identical file, or a near-identical picture), for the team to check
async function duplicates(env, c) {
  const mine = (c.complaint_media || []).filter((m) => m.sha256 || m.dhash);
  if (!mine.length) return [];
  const others = await restJson(env, `complaint_media?select=complaint_id,sha256,dhash,complaints(ref,created_at,status)&order=created_at.desc&limit=2000`);
  const seen = new Map();
  for (const o of others) {
    if (o.complaint_id === c.id) continue;
    const oc = Array.isArray(o.complaints) ? o.complaints[0] : o.complaints;
    if (!oc) continue;
    for (const m of mine) {
      const same = m.sha256 && o.sha256 === m.sha256;
      const d = m.dhash && o.dhash ? hamming(m.dhash, o.dhash) : 64;
      if (same || d <= 6) {
        const prev = seen.get(oc.ref);
        const how = same ? 'same file' : 'very similar photo';
        if (!prev || (same && prev.how !== 'same file')) seen.set(oc.ref, { ref: oc.ref, created_at: oc.created_at, status: oc.status, how });
      }
    }
  }
  return [...seen.values()].slice(0, 10);
}

export async function onRequestGet(ctx) {
  const { request, env, params } = ctx;
  const { user, cookies } = await currentUser(request, env);
  if (!isTeam(user)) return json({ error: 'Only the aiyoo team can see this.' }, user ? 403 : 401, cookies);
  const ref = String(params.ref || '').toUpperCase();
  if (!validRef(ref)) return json({ error: 'Not found.' }, 404, cookies);
  const c = await load(env, ref);
  if (!c) return json({ error: 'Not found.' }, 404, cookies);
  // names of team members in the history
  const ids = [...new Set((c.complaint_events || []).map((e) => e.by_user).filter(Boolean))];
  let who = {};
  if (ids.length) (await restJson(env, `profiles?id=in.(${ids.join(',')})&select=id,email,name`)).forEach((p) => { who[p.id] = p.name || p.email; });
  let parent = null;
  if (c.follow_of) { const [p] = await restJson(env, `complaints?id=eq.${c.follow_of}&select=ref,status,public_text`); parent = p || null; }
  const media = (c.complaint_media || []).map((m) => {
    const out = { ...m };
    // how far the photo was taken from the other photos in the same complaint (a quick consistency check)
    return out;
  });
  await logActivity(ctx, { user, action: 'team.complaint_opened', type: 'complaint', ref: c.ref, detail: { status: c.status } });
  const placed = media.filter((m) => typeof m.gps_lat === 'number');
  const spread = placed.length > 1 ? Math.round(Math.max(...placed.slice(1).map((m) => metres({ lat: placed[0].gps_lat, lng: placed[0].gps_lng }, { lat: m.gps_lat, lng: m.gps_lng })))) : null;
  return json({
    ref: c.ref, status: c.status, created_at: c.created_at, updated_at: c.updated_at, channel: c.channel, category: c.category, district: c.district,
    place: c.place, what: c.what, has_voice: c.has_voice, guide_id: c.guide_id, review_note: c.review_note, public_note: c.public_note,
    evidence_level: c.evidence_level || 'C', evidence_basis: c.evidence_basis, evidence_absence_reason: c.evidence_absence_reason,
    evidence_absence_detail: c.evidence_absence_detail, review_assessment: c.review_assessment, review_source_note: c.review_source_note,
    public_text: c.public_text, public_place: c.public_place, office: c.office, office_reply: c.office_reply, posted_at: c.posted_at,
    map_lat: c.map_lat, map_lng: c.map_lng, parent, spread_m: spread,
    signed_in_sender: !!c.user_id, contact: (c.complaint_contacts && c.complaint_contacts.contact) || (Array.isArray(c.complaint_contacts) && c.complaint_contacts[0] && c.complaint_contacts[0].contact) || '',
    media, duplicates: await duplicates(env, c),
    events: (c.complaint_events || []).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => ({ status: e.status, note: e.note, at: e.created_at, by: who[e.by_user] || '' })),
  }, 200, cookies);
}

const txt = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n) : undefined);

export async function onRequestPost(ctx) {
  const { request, env, params } = ctx;
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const { user, cookies } = await currentUser(request, env);
  if (!isTeam(user)) return json({ error: 'Only the aiyoo team can do this.' }, user ? 403 : 401, cookies);
  const ref = String(params.ref || '').toUpperCase();
  if (!validRef(ref)) return json({ error: 'Not found.' }, 404, cookies);
  const b = await request.json().catch(() => ({}));
  const status = String(b.status || '');
  if (!STATUSES.includes(status)) return json({ error: 'Pick a status.' }, 400, cookies);
  const c = await load(env, ref);
  if (!c) return json({ error: 'Not found.' }, 404, cookies);
  const assessments = ['unreviewed', 'needs_information', 'limited_support', 'corroborated', 'contradicted', 'unsafe_to_publish'];
  const assessment = String(b.review_assessment || c.review_assessment || 'unreviewed');
  const sourceNote = typeof b.review_source_note === 'string' ? b.review_source_note.trim().slice(0, 2000) : (c.review_source_note || '');
  if (!assessments.includes(assessment)) return json({ error: 'Choose a review assessment.' }, 400, cookies);
  // Publication requires a recorded review rationale and corroboration beyond the reporter's own account.
  // Uploaded media or in-app GPS alone do not constitute independent corroboration.
  if (['approved', 'posted'].includes(status) && (assessment !== 'corroborated' || sourceNote.length < 20)) {
    return json({ error: 'Before approving or posting, independently corroborate the report and record the source and rationale (at least 20 characters).' }, 400, cookies);
  }
  if (status === 'fixed' && !['approved', 'posted', 'fixed'].includes(c.status)) {
    return json({ error: 'Only a previously reviewed or posted issue may be marked fixed.' }, 400, cookies);
  }
  const patch = { status, review_assessment: assessment, review_source_note: sourceNote || null, updated_at: new Date().toISOString() };
  if (typeof b.public_note === 'string') patch.public_note = b.public_note.trim().slice(0, 500) || null;
  if (typeof b.note === 'string' && b.note.trim()) patch.review_note = b.note.trim().slice(0, 2000);
  // v032: what the public will see
  const pt = txt(b.public_text, 600), pp = txt(b.public_place, 200), of = txt(b.office, 120), rep = txt(b.office_reply, 600);
  if (pt !== undefined) patch.public_text = pt || null;
  if (pp !== undefined) patch.public_place = pp || null;
  if (of !== undefined) patch.office = of || null;
  if (rep !== undefined) patch.office_reply = rep || null;
  if (LEVELS.includes(b.evidence_level)) patch.evidence_level = b.evidence_level;
  const level = patch.evidence_level || c.evidence_level || 'C';
  const going = status === 'posted' || status === 'fixed';
  const text = patch.public_text !== undefined ? patch.public_text : c.public_text;
  if (going && !c.follow_of) {
    if (!text || text.length < 20) return json({ error: 'Write what the public will read (at least a sentence), starting “A resident reported…”.' }, 400, cookies);
    if (/\b(corrupt|bribe|bribery|thief|thieves|stole|steal|criminal|fraud|negligent)\b/i.test(text)) return json({ error: 'Take out words that accuse someone (bribe, corrupt, fraud, negligent…). Say what was seen, not why.' }, 400, cookies);
    if (b.checklist !== true) return json({ error: 'Tick every line of the checklist before posting.' }, 400, cookies);
  }
  if (going && c.follow_of && b.checklist !== true) return json({ error: 'Tick every line of the checklist before showing this update.' }, 400, cookies);
  if (going && !c.posted_at) patch.posted_at = new Date().toISOString();
  // where the dot goes on the public map: the photo's spot rounded to about 100 m, or just the district
  if (b.map_spot === 'photo') {
    const m = (c.complaint_media || []).find((x) => typeof x.gps_lat === 'number');
    if (m) { patch.map_lat = Math.round(m.gps_lat * 1000) / 1000; patch.map_lng = Math.round(m.gps_lng * 1000) / 1000; }
  } else if (b.map_spot === 'district') { patch.map_lat = null; patch.map_lng = null; }
  const r = await rest(env, `complaints?id=eq.${c.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
  if (!r.ok) return json({ error: 'Couldn’t save. Try again.' }, 502, cookies);
  // which photos may be shown with the post (the rest stay private)
  if (Array.isArray(b.show)) {
    const ok = new Set(b.show.map(String));
    for (const m of c.complaint_media || []) {
      if (m.kind !== 'photo') continue;
      const want = ok.has(m.id);
      if (!!m.public !== want) await rest(env, `complaint_media?id=eq.${m.id}`, { method: 'PATCH', body: JSON.stringify({ public: want }) });
    }
  }
  const auditNote = [
    'Evidence basis: ' + (c.evidence_basis || 'not_assessed') + ' / level ' + level,
    'Assessment: ' + assessment,
    'Rationale: ' + sourceNote,
    going && b.checklist === true ? 'Checklist ticked' : '',
    'Comment: ' + String(b.note || '').trim(),
  ].filter(Boolean).join(' | ').slice(0, 2000);
  const event = await rest(env, 'complaint_events', { method: 'POST', body: JSON.stringify({ complaint_id: c.id, status, note: auditNote, by_user: user.id }) });
  await logActivity(ctx, { user, action: 'team.complaint_saved', type: 'complaint', ref, detail: { from: c.status, to: status, assessment, posted: status === 'posted' } });
  if (!event.ok) return json({ error: 'Status saved but the review event could not be logged. Escalate to an administrator.' }, 502, cookies);
  return json({ ok: true }, 200, cookies);
}
