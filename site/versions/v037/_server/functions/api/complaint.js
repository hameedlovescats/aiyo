// POST /api/complaint   (v022: accounts, claim tokens, category, district, channel;
//                        v030: files checked by their content, photo location kept privately for the team)
// Receives the complaint form, checks it isn't a bot (Cloudflare Turnstile), saves the complaint in
// Supabase (private tables) and the photos / videos / voice notes / documents in Cloudflare R2
// (private bucket aiyo-complaints). Replies with a short reference the person can quote.
//
// Needs (Cloudflare Pages project aiyoo-lk):
//   secrets  SUPABASE_SECRET_KEY, TURNSTILE_SECRET_KEY   (set in the dashboard, never in code)
//   vars     SUPABASE_URL                                 (wrangler.toml)
//   binding  COMPLAINTS -> R2 bucket aiyo-complaints      (wrangler.toml)

import { stripLocation } from '../../lib/strip.js';
import { sniff } from '../../lib/files.js';
import { logActivity } from '../../lib/activity.js';
import { ready, currentUser, randomToken, sha256, rateLimit, clientIp, sameOrigin, turnstileHostOk, validRef } from '../../lib/auth.js';
import { CATEGORIES, readMeta, mediaLevel, evidenceLevel } from '../../lib/evidence.js';

const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');

// A voice message is the reporter's account, not independent supporting evidence.
const NO_EVIDENCE_REASONS = ['event_passed', 'unsafe_or_prohibited', 'verbal_only',
  'not_photographable', 'lost_document', 'identity_concern', 'other'];
const DISTRICTS = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya', 'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi',
  'Mannar', 'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee', 'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
  'Monaragala', 'Ratnapura', 'Kegalle'];

const MAX_FILES = 6;
const MAX_FILE = 50 * 1024 * 1024;   // 50 MB per file (same limit as the database)
const MAX_TOTAL = 90 * 1024 * 1024;  // Cloudflare accepts up to 100 MB per request on the free plan

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  // only accept the form from this site
  // (v030: a browser always says where a form comes from; no origin, or another site, is refused)
  if (!sameOrigin(request)) return reply({ error: 'This form only works on the aiyoo website.' }, 403);
  if ((+request.headers.get('content-length') || 0) > MAX_TOTAL + 2e6) {
    return reply({ error: 'That’s too much to send at once. Keep attachments under 90 MB in total.' }, 413);
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY || !env.TURNSTILE_SECRET_KEY || !env.COMPLAINTS) {
    return reply({ error: 'Sending isn’t switched on yet. Please try again later.' }, 503);
  }

  let fd;
  try { fd = await request.formData(); } catch (e) { return reply({ error: 'We couldn’t read that. Please try again.' }, 400); }

  // 1. bot check
  const token = fd.get('cf-turnstile-response');
  if (!token) return reply({ error: 'Wait for the check above the button to finish, then press Send again.' }, 400);
  const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: String(token), remoteip: request.headers.get('cf-connecting-ip') || '' }),
  }).then((r) => r.json()).catch(() => ({ success: false }));
  if (!check.success || !turnstileHostOk(check.hostname, request)) {
    return reply({ error: 'The bot check didn’t pass. Refresh the page and try again.' }, 403);
  }
  // v024: at most 15 complaints an hour from one connection
  if (ready(env) && !(await rateLimit(env, 'complaint-ip:' + clientIp(request), 15, 3600))) {
    return reply({ error: 'That’s a lot of complaints in a short time. Please wait a while and try again.' }, 429);
  }

  // 2. read and check the fields
  const what = String(fd.get('what') || '').trim().slice(0, 5000);
  const place = String(fd.get('where') || '').trim().slice(0, 300);
  const contact = String(fd.get('contact') || '').trim().slice(0, 120);
  const saysTrue = ['on', 'true', '1'].includes(String(fd.get('true') || ''));
  const guide = /^g\d{1,3}$/.test(String(fd.get('guide') || '')) ? String(fd.get('guide')) : null;
  const voice = fd.get('voice');
  const hasVoice = !!(voice && typeof voice === 'object' && voice.size > 0);
  const files = fd.getAll('proof').filter((f) => f && typeof f === 'object' && f.size > 0);
  const absenceReason = String(fd.get('evidence_reason') || '');
  const absenceDetail = String(fd.get('evidence_detail') || '').trim().slice(0, 400);

  if (what.length < 10 && !hasVoice) return reply({ error: 'Tell us what happened: type at least a sentence, or record a voice note.' }, 400);
  if (!saysTrue) return reply({ error: 'Please tick the box to confirm it’s true.' }, 400);
  if (!files.length && !NO_EVIDENCE_REASONS.includes(absenceReason)) return reply({ error: 'Please choose why you cannot add supporting evidence.' }, 400);
  if (!files.length && absenceReason === 'other' && absenceDetail.length < 10) return reply({ error: 'Please briefly explain why you cannot add supporting evidence.' }, 400);
  if (files.length > MAX_FILES) return reply({ error: `Please attach up to ${MAX_FILES} files.` }, 400);
  let total = hasVoice ? voice.size : 0;
  const nameOf = (f) => String(f.name || 'file').replace(/[\u0000-\u001f<>]/g, '').slice(0, 60);
  const real = [];
  for (const f of files) {
    if (f.size > MAX_FILE) return reply({ error: `“${nameOf(f)}” is over 50 MB.` }, 413);
    // v030: check what the file really is from its first bytes, not from what the browser claims
    const s = await sniff(f);
    if (!s || /svg|xml|html/i.test(f.type || '')) return reply({ error: `“${nameOf(f)}” isn’t a photo, video, audio, PDF or Word file.` }, 415);
    real.push({ f, kind: s.kind, mime: s.mime, ext: s.ext });
    total += f.size;
  }
  let voiceInfo = null;
  if (hasVoice) {
    voiceInfo = await sniff(voice);
    if (!voiceInfo || (voiceInfo.kind !== 'audio' && voiceInfo.mime !== 'video/webm' && voiceInfo.mime !== 'video/mp4')) return reply({ error: 'The voice note didn’t record properly. Please record it again.' }, 415);
  }
  if (hasVoice && voice.size > MAX_FILE) return reply({ error: 'The voice note is too long. Keep it under about 20 minutes.' }, 413);
  if (total > MAX_TOTAL) return reply({ error: 'That’s too much to send at once. Keep attachments under 90 MB in total.' }, 413);

  // 3. v032: read every file before anything is saved: when and where it was taken (as the file says), the camera,
  //    editing software, a fingerprint of the original, and the aiyoo camera's own record. Kept privately for the team.
  //    None of this proves the complaint is true; it helps the team check it (see lib/evidence.js).
  const meta = readMeta(fd.get('meta'), real.length);
  const arrived = Date.now();
  const prepared = [];
  for (let n = 0; n < real.length; n++) {
    const { f, kind, mime, ext } = real[n];
    const m = meta[n];
    let loc = { blob: f, gps: null, info: {} };
    try { if (kind === 'photo' || kind === 'video') loc = await stripLocation(f); } catch (e) { /* keep the original */ }
    const info = loc.info || {};
    let fp = null;
    if (f.size <= 20 * 1024 * 1024) { try { fp = hex(await crypto.subtle.digest('SHA-256', await f.arrayBuffer())); } catch (e) { fp = null; } }
    const rec = { kind, mime, ext, blob: loc.blob, gps: loc.gps, taken_at: info.taken_at || null, in_app: false, sha256: fp, dhash: kind === 'photo' ? m.dhash : null, extra: {} };
    // the aiyoo camera took this photo itself; the time and place are what the phone reported (they can be faked)
    if (m.in_app && kind === 'photo' && (!m.sha256 || m.sha256 === fp)) {
      rec.in_app = true;
      const dev = m.device_at ? Date.parse(m.device_at) : NaN;
      rec.taken_at = Number.isFinite(dev) && Math.abs(dev - arrived) < 6 * 3600e3 ? new Date(dev).toISOString() : new Date(arrived).toISOString();
      rec.extra.taken_from = 'aiyoo camera';
      rec.extra.received_at = new Date(arrived).toISOString();
      if (Number.isFinite(dev)) rec.extra.clock_gap_s = Math.round((arrived - dev) / 1000);
      if (!rec.gps && m.lat != null && m.lng != null) rec.gps = { lat: Math.round(m.lat * 1e6) / 1e6, lng: Math.round(m.lng * 1e6) / 1e6 };
      if (m.acc != null) rec.extra.accuracy_m = Math.round(m.acc);
      if (m.heading != null) rec.extra.heading = Math.round(m.heading);
    } else if (info.taken_at) rec.extra.taken_from = info.taken_from || 'file';
    if (info.make || info.model) rec.camera = [info.make, info.model].filter(Boolean).join(' ').slice(0, 80);
    if (info.software) rec.software = String(info.software).slice(0, 80);
    ['altitude', 'direction', 'gps_time'].forEach((k) => { if (info[k] != null) rec.extra[k] = info[k]; });
    rec.level = mediaLevel({ kind, in_app: rec.in_app, taken_at: rec.taken_at, gps_lat: rec.gps && rec.gps.lat, gps_lng: rec.gps && rec.gps.lng }, arrived);
    prepared.push(rec);
  }
  const level = evidenceLevel(prepared.map((r) => ({ kind: r.kind, in_app: r.in_app, taken_at: r.taken_at, gps_lat: r.gps && r.gps.lat, gps_lng: r.gps && r.gps.lng })), arrived);

  // 4. save the complaint (Supabase, server-side secret key; the tables are closed to the public)
  const sb = (path, body) => fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_SECRET_KEY, 'content-type': 'application/json', prefer: 'return=representation' },
    body: JSON.stringify(body),
  });
  // v022: the app sends its own channel, the problem type and the district; a signed-in sender is linked to the complaint,
  // and an anonymous sender gets a secret "claim" so their phone can follow it (only its hash is stored)
  const row0 = {
    channel: fd.get('channel') === 'app' ? 'app' : 'web', what: what || null, has_voice: hasVoice, place: place || null, confirmed_true: saysTrue, guide_id: guide,
    evidence_basis: files.length ? 'pending_file_review' : 'statement_only',
    evidence_absence_reason: files.length ? null : absenceReason,
    evidence_absence_detail: !files.length && absenceReason === 'other' ? absenceDetail : null,
    evidence_level: level,
  };
  // v032: "Still not fixed" / "it's the same problem": linked to a complaint that is already posted
  const follow = String(fd.get('follow') || '').toUpperCase();
  if (follow) {
    if (!validRef(follow)) return reply({ error: 'That post wasn’t found.' }, 400);
    const pr = await fetch(`${env.SUPABASE_URL}/rest/v1/complaints?ref=eq.${follow}&select=id,status,follow_of`, { headers: { apikey: env.SUPABASE_SECRET_KEY } });
    const [parent] = pr.ok ? await pr.json() : [];
    if (!parent || !['posted', 'fixed'].includes(parent.status)) return reply({ error: 'That post wasn’t found.' }, 400);
    row0.follow_of = parent.follow_of || parent.id;
  }
  const cat = String(fd.get('category') || '');
  const dist = String(fd.get('district') || '');
  if (CATEGORIES.includes(cat)) row0.category = cat;
  if (DISTRICTS.includes(dist)) row0.district = dist;
  let claim = null, cookies = [], sender = null;
  if (ready(env)) {
    const me = await currentUser(request, env).catch(() => ({ user: null, cookies: [] }));
    cookies = me.cookies || [];
    sender = me.user;
    if (me.user) row0.user_id = me.user.id;
    else { claim = randomToken(); row0.claim_hash = await sha256(claim); }
  }
  const res = await sb('complaints', row0);
  if (!res.ok) {
    console.log('supabase insert failed', res.status, (await res.text()).slice(0, 300));
    return reply({ error: 'We couldn’t save it just now. Please try again in a minute.' }, 502);
  }
  const [row] = await res.json();
  const id = row.id;
  const ref = id.replace(/-/g, '').slice(0, 8).toUpperCase();

  if (contact) {
    const c = await sb('complaint_contacts', { complaint_id: id, contact });
    if (!c.ok) console.log('contact insert failed', c.status);
  }

  // 5. files -> R2, one row each in complaint_media (the stored copy has no GPS in it)
  const now = new Date();
  const folder = `complaints/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${id}`;
  const items = prepared.slice();
  if (hasVoice) items.push({ blob: voice, kind: 'voice', mime: voiceInfo.mime === 'video/webm' ? 'audio/webm' : voiceInfo.mime === 'video/mp4' ? 'audio/mp4' : voiceInfo.mime, ext: voiceInfo.ext === 'mp4' ? 'm4a' : voiceInfo.ext, extra: {} });
  let failed = 0, storedSupporting = 0;
  for (let n = 0; n < items.length; n++) {
    const it = items[n];
    const key = `${folder}/${n + 1}-${it.kind}.${it.ext}`;
    try {
      await env.COMPLAINTS.put(key, it.blob, { httpMetadata: { contentType: it.mime } });
      const row = { complaint_id: id, kind: it.kind, r2_key: key, mime_type: it.mime, size_bytes: it.blob.size, uploaded: true };
      if (it.gps) { row.gps_lat = it.gps.lat; row.gps_lng = it.gps.lng; }
      if (it.taken_at) row.taken_at = it.taken_at;
      if (it.camera) row.camera = it.camera;
      if (it.software) row.software = it.software;
      if (it.in_app) row.in_app = true;
      if (it.sha256) row.sha256 = it.sha256;
      if (it.dhash) row.dhash = it.dhash;
      if (it.level) row.evidence_level = it.level;
      if (it.extra && Object.keys(it.extra).length) row.meta = it.extra;
      const m = await sb('complaint_media', row);
      if (!m.ok) { failed++; console.log('media row failed', m.status); }
      else if (it.kind !== 'voice') storedSupporting++;
    } catch (e) {
      failed++;
      console.log('r2 put failed', key, String(e).slice(0, 200));
    }
  }

  // An upload is supporting material, NOT independent verification of a complaint.
  // Do not award the evidence-priority label until media is actually in R2 + DB.
  let evidenceBasis = files.length ? 'not_assessed' : 'statement_only';
  if (files.length) {
    const desired = storedSupporting ? 'attachment_submitted' : 'not_assessed';
    const updated = await fetch(`${env.SUPABASE_URL}/rest/v1/complaints?id=eq.${id}`, {
      method: 'PATCH', headers: { apikey: env.SUPABASE_SECRET_KEY, 'content-type': 'application/json', prefer: 'return=minimal' },
      body: JSON.stringify({ evidence_basis: desired }),
    }).catch(() => null);
    if (updated && updated.ok) evidenceBasis = desired;
  }
  await logActivity(ctx, { user: sender, action: 'complaint.sent', type: 'complaint', ref, detail: {
    channel: row0.channel, category: row0.category || '', district: row0.district || '', files: items.length - failed, voice: hasVoice, evidence: evidenceBasis, level, update_of: follow || '' } });
  const out = reply({ ok: true, ref, received_at: row.created_at, status: 'new', reviewed: false,
    evidence_basis: evidenceBasis, evidence: level, files: items.length - failed, failed, ...(claim ? { claim } : {}), linked: !!row0.user_id });
  cookies.forEach((c) => out.headers.append('set-cookie', c));
  return out;
}

export function onRequest() {
  return reply({ error: 'Send the complaint form here with POST.' }, 405);
}
