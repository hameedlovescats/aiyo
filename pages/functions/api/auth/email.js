// POST /api/auth/email {email, turnstile}: email a sign-in link (and a 6-digit code once the email template includes it).
// Supabase Auth, no password. PKCE: the link only works in the browser that asked for it (the secret half stays in a cookie here).
import { logActivity } from '../../../lib/activity.js';
import { ready, json, sameOrigin, authApi, botCheck, cookie, randomToken, rateLimit, tooMany, clientIp, sha256 } from '../../../lib/auth.js';

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  if (!ready(env)) return json({ error: 'Sign-in isn’t switched on yet.' }, 503);
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const b = await request.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'Enter a full email address.' }, 400);
  if (!(await botCheck(env, b.turnstile, request))) return json({ error: 'The bot check didn’t pass. Please try again.' }, 403);
  // at most 5 emails per 10 minutes from one connection, and 3 per 10 minutes to one address
  if (!(await rateLimit(env, 'mail-ip:' + clientIp(request), 5, 600))) return tooMany();
  if (!(await rateLimit(env, 'mail-to:' + (await sha256(email)).slice(0, 32), 3, 600))) return tooMany();
  const verifier = randomToken(32);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const back = new URL('/api/auth/callback', request.url).toString();
  const r = await authApi(env, `otp?redirect_to=${encodeURIComponent(back)}`, {
    method: 'POST', body: JSON.stringify({ email, create_user: true, code_challenge: challenge, code_challenge_method: 's256' }),
  });
  if (r.status === 429) return json({ error: 'Too many emails asked for. Wait a few minutes and try again.' }, 429);
  if (!r.ok) {
    const t = (await r.text()).slice(0, 300);
    console.log('otp failed', r.status, t.replace(/[^\s@]+@[^\s@]+/g, '[email]'));
    if (/not authorized/i.test(t)) return json({ error: 'Email sign-in is open to the aiyoo team only for now. Please try again later.' }, 403);
    return json({ error: 'We couldn’t send the email just now. Please try again.' }, 502);
  }
  await logActivity(ctx, { action: 'auth.code_sent', detail: { email_domain: email.split('@')[1] } });
  return json({ ok: true }, 200, [cookie('aiyo_pkce', verifier, 3600, '/api/auth')]);
}
