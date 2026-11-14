// GET /api/auth/callback?code=…: Google sign-in and the emailed sign-in link come back here; swap the code for a session, then open the app
import { ready, readCookies, authApi, sessionCookies, cookie } from '../../../lib/auth.js';
import { logActivity } from '../../../lib/activity.js';

export async function onRequestGet(ctx) {
  const { request, env } = ctx;
  const url = new URL(request.url);
  const fail = () => new Response(null, { status: 302, headers: { location: '/app/?signin=failed#/signin', 'set-cookie': cookie('aiyo_pkce', '', 0, '/api/auth') } });
  if (!ready(env)) return fail();
  const code = url.searchParams.get('code');
  const verifier = readCookies(request).aiyo_pkce;
  if (!code || !verifier) return fail();
  const r = await authApi(env, 'token?grant_type=pkce', { method: 'POST', body: JSON.stringify({ auth_code: code, code_verifier: verifier }) });
  if (!r.ok) { console.log('pkce exchange failed', r.status); await logActivity(ctx, { action: 'auth.signin_failed', detail: { method: 'link or Google' } }); return fail(); }
  const s = await r.json();
  const prov = (s.user && s.user.app_metadata && s.user.app_metadata.provider) || '';
  await logActivity(ctx, { actorId: s.user && s.user.id, action: 'auth.signed_in', detail: { method: prov === 'google' ? 'Google' : 'email link' } });
  const h = new Headers({ location: '/app/?signin=ok#/mine', 'cache-control': 'no-store' });
  sessionCookies(s).forEach((c) => h.append('set-cookie', c));
  h.append('set-cookie', cookie('aiyo_pkce', '', 0, '/api/auth'));
  return new Response(null, { status: 302, headers: h });
}
