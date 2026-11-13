// POST /api/auth/verify {email, code}: check the emailed code and start a session (cookies)
import { ready, json, sameOrigin, authApi, sessionCookies, rateLimit, tooMany, clientIp, sha256 } from '../../../lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ error: 'Sign-in isn’t switched on yet.' }, 503);
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const b = await request.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const token = String(b.code || '').replace(/\D/g, '').slice(0, 10);
  if (!email || token.length < 6) return json({ error: 'That code didn’t work. Check it, or send a new one.' }, 400);
  // a 6-digit code can't be guessed: 6 tries per address and 20 per connection every 15 minutes
  if (!(await rateLimit(env, 'code-to:' + (await sha256(email)).slice(0, 32), 6, 900))) return tooMany();
  if (!(await rateLimit(env, 'code-ip:' + clientIp(request), 20, 900))) return tooMany();
  const r = await authApi(env, 'verify', { method: 'POST', body: JSON.stringify({ type: 'email', email, token }) });
  if (!r.ok) return json({ error: 'That code didn’t work. Check it, or send a new one.' }, 400);
  const s = await r.json();
  if (!s.access_token) return json({ error: 'That code didn’t work. Check it, or send a new one.' }, 400);
  return json({ ok: true }, 200, sessionCookies(s));
}
