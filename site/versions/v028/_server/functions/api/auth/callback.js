// GET /api/auth/callback?code=…: Google sign-in and the emailed sign-in link come back here; swap the code for a session, then open the app
import { ready, readCookies, authApi, sessionCookies, cookie } from '../../../lib/auth.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const fail = () => new Response(null, { status: 302, headers: { location: '/app/?signin=failed#/signin', 'set-cookie': cookie('aiyo_pkce', '', 0, '/api/auth') } });
  if (!ready(env)) return fail();
  const code = url.searchParams.get('code');
  const verifier = readCookies(request).aiyo_pkce;
  if (!code || !verifier) return fail();
  const r = await authApi(env, 'token?grant_type=pkce', { method: 'POST', body: JSON.stringify({ auth_code: code, code_verifier: verifier }) });
  if (!r.ok) { console.log('pkce exchange failed', r.status); return fail(); }
  const s = await r.json();
  const h = new Headers({ location: '/app/?signin=ok#/mine', 'cache-control': 'no-store' });
  sessionCookies(s).forEach((c) => h.append('set-cookie', c));
  h.append('set-cookie', cookie('aiyo_pkce', '', 0, '/api/auth'));
  return new Response(null, { status: 302, headers: h });
}
