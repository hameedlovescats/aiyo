// POST /api/complaint   (v022: accounts, claim tokens, category, district, channel;
//                        v030: files checked by their content, photo location kept privately for the team)
// Receives the complaint form, checks it isn't a bot (Cloudflare Turnstile), saves the complaint in
// Supabase (private tables) and the photos / videos / voice notes / documents in Cloudflare R2
// (private bucket aiyo-complaints). Replies with a short reference the person can quote.
//
// Needs (Cloudflare Pages project aiyo-lk):
//   secrets  SUPABASE_SECRET_KEY, TURNSTILE_SECRET_KEY   (set in the dashboard, never in code)
//   vars     SUPABASE_URL                                 (wrangler.toml)
//   binding  COMPLAINTS -> R2 bucket aiyo-complaints      (wrangler.toml)

import { stripLocation } from '../../lib/strip.js';
import { sniff } from '../../lib/files.js';
import { ready, currentUser, randomToken, sha256, rateLimit, clientIp, sameOrigin, turnstileHostOk } from '../../lib/auth.js';

const CATEGORIES = ['water', 'road', 'garbage', 'power', 'office', 'other'];
const DISTRICTS = ['Colombo', 'Gampaha', 'Kalutara', 'Kandy', 'Matale', 'Nuwara Eliya', 'Galle', 'Matara', 'Hambantota', 'Jaffna', 'Kilinochchi',
  'Mannar', 'Vavuniya', 'Mullaitivu', 'Batticaloa', 'Ampara', 'Trincomalee', 'Kurunegala', 'Puttalam', 'Anuradhapura', 'Polonnaruwa', 'Badulla',
  'Monaragala', 'Ratnapura', 'Kegalle'];

const MAX_FILES = 6;
const MAX_FILE = 50 * 1024 * 1024;   // 50 MB per file (same limit as the database)
const MAX_TOTAL = 90 * 1024 * 1024;  // Cloudflare accepts up to 100 MB per request on the free plan

const reply = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export async function onRequestPost({ request, env }) {
  // only accept the form from this site
  // (v030: a browser always says where a form comes from; no origin, or another site, is refused)
  if (!sameOrigin(request)) return reply({ error: 'This form only works on the aiyo website.' }, 403);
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

  if (what.length < 10 && !hasVoice) return reply({ error: 'Tell us what happened: type at least a sentence, or record a voice note.' }, 400);
  if (!saysTrue) return reply({ error: 'Please tick the box to confirm it’s true.' }, 400);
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

  // 3. save the complaint (Supabase, server-side secret key; the tables are closed to the public)
  const sb = (path, body) => fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_SECRET_KEY, 'content-type': 'application/json', prefer: 'return=representation' },
    body: JSON.stringify(body),
  });
  // v022: the app sends its own channel, the problem type and the district; a signed-in sender is linked to the complaint,
  // and an anonymous sender gets a secret "claim" so their phone can follow it (only its hash is stored)
  const row0 = {
    channel: fd.get('channel') === 'app' ? 'app' : 'web', what: what || null, has_voice: hasVoice, place: place || null, confirmed_true: saysTrue, guide_id: guide,
  };
  const cat = String(fd.get('category') || '');
  const dist = String(fd.get('district') || '');
  if (CATEGORIES.includes(cat)) row0.category = cat;
  if (DISTRICTS.includes(dist)) row0.district = dist;
  let claim = null, cookies = [];
  if (ready(env)) {
    const me = await currentUser(request, env).catch(() => ({ user: null, cookies: [] }));
    cookies = me.cookies || [];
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

  // 4. files -> R2, one row each in complaint_media
  const now = new Date();
  const folder = `complaints/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${id}`;
  const items = real.slice();
  if (hasVoice) items.push({ f: voice, kind: 'voice', mime: voiceInfo.mime === 'video/webm' ? 'audio/webm' : voiceInfo.mime === 'video/mp4' ? 'audio/mp4' : voiceInfo.mime, ext: voiceInfo.ext === 'mp4' ? 'm4a' : voiceInfo.ext });
  let failed = 0;
  for (let n = 0; n < items.length; n++) {
    const { f, kind, mime, ext } = items[n];
    const key = `${folder}/${n + 1}-${kind}.${ext}`;
    try {
      // photos and videos: read the GPS location (kept privately for the team) and take it out of the file (lib/strip.js)
      const loc = kind === 'photo' || kind === 'video' ? await stripLocation(f) : { blob: f, gps: null };
      const body = loc.blob;
      await env.COMPLAINTS.put(key, body, { httpMetadata: { contentType: mime } });
      const row = { complaint_id: id, kind, r2_key: key, mime_type: mime, size_bytes: body.size, uploaded: true };
      if (loc.gps) { row.gps_lat = loc.gps.lat; row.gps_lng = loc.gps.lng; }
      const m = await sb('complaint_media', row);
      if (!m.ok) { failed++; console.log('media row failed', m.status); }
    } catch (e) {
      failed++;
      console.log('r2 put failed', key, String(e).slice(0, 200));
    }
  }

  const out = reply({ ok: true, ref, files: items.length - failed, failed, ...(claim ? { claim } : {}), linked: !!row0.user_id });
  cookies.forEach((c) => out.headers.append('set-cookie', c));
  return out;
}

export function onRequest() {
  return reply({ error: 'Send the complaint form here with POST.' }, 405);
}
