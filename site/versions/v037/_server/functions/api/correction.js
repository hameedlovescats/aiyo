// POST /api/correction (v030): ask for a correction, a reply to be added, or a takedown.
// Anyone can use it: the person who sent a complaint, someone affected by a post, or the office named in it.
// It lands in the team's queue like a complaint (place "Correction request", marked URGENT when it is about safety
// or private details), so it is reviewed by a person and every decision is logged. Bot check and a rate limit apply.
import { json, sameOrigin, botCheck, rateLimit, clientIp, ready, currentUser } from '../../lib/auth.js';
import { logActivity } from '../../lib/activity.js';

const WHO = { sender: 'I sent the complaint', affected: 'I am affected by the post', office: 'I speak for the office named', other: 'Someone else' };
const WANT = { correct: 'Correct a mistake', reply: 'Add our reply', remove: 'Take it down' };

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  if (!sameOrigin(request)) return json({ error: 'This form only works on the aiyoo website.' }, 403);
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY || !env.TURNSTILE_SECRET_KEY) return json({ error: 'This form isn’t switched on yet. Please email us instead.' }, 503);
  const b = await request.json().catch(() => ({}));
  const post = String(b.post || '').trim().slice(0, 300);
  const text = String(b.what || '').trim().slice(0, 3000);
  const contact = String(b.contact || '').trim().slice(0, 120);
  const who = WHO[b.who] ? b.who : 'other';
  const want = WANT[b.want] ? b.want : 'correct';
  const urgent = b.urgent === true;
  if (text.length < 10) return json({ error: 'Tell us what is wrong: at least a sentence.' }, 400);
  if (contact.length < 5) return json({ error: 'Leave a phone number or email so we can reply to you.' }, 400);
  if (b.true !== true) return json({ error: 'Please tick the box to confirm it’s true.' }, 400);
  if (!(await botCheck(env, b.turnstile, request))) return json({ error: 'The bot check didn’t pass. Refresh the page and try again.' }, 403);
  if (ready(env) && !(await rateLimit(env, 'corr-ip:' + clientIp(request), 10, 3600))) return json({ error: 'That’s a lot of requests in a short time. Please wait a while and try again.' }, 429);

  const body = [
    `CORRECTION REQUEST${urgent ? ' (URGENT: safety or private details)' : ''}`,
    `Wants: ${WANT[want]}`,
    `From: ${WHO[who]}`,
    `About: ${post || 'not given'}`,
    '',
    text,
  ].join('\n');
  const sb = (path, row) => fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    method: 'POST', headers: { apikey: env.SUPABASE_SECRET_KEY, 'content-type': 'application/json', prefer: 'return=representation' }, body: JSON.stringify(row),
  });
  const res = await sb('complaints', { channel: 'web', category: 'other', what: body, place: urgent ? 'Correction request — URGENT' : 'Correction request', confirmed_true: true, has_voice: false });
  if (!res.ok) {
    console.log('correction insert failed', res.status);
    return json({ error: 'We couldn’t save it just now. Please try again in a minute, or email us.' }, 502);
  }
  const [row] = await res.json();
  const c = await sb('complaint_contacts', { complaint_id: row.id, contact });
  if (!c.ok) console.log('correction contact failed', c.status);
  const ref = row.id.replace(/-/g, '').slice(0, 8).toUpperCase();
  const me = ready(env) ? await currentUser(request, env).catch(() => ({ user: null })) : { user: null };
  await logActivity(ctx, { user: me.user, action: 'correction.sent', type: 'complaint', ref, detail: { want, from: who, urgent } });
  return json({ ok: true, ref });
}

export function onRequest() {
  return json({ error: 'Send the form here with POST.' }, 405);
}
