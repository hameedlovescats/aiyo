// GET /api/auth/google: send the person to Google (through Supabase), using PKCE so no secret touches the browser
import { ready, cookie, randomToken } from '../../../lib/auth.js';

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function onRequestGet({ request, env }) {
  if (!ready(env) || env.AUTH_GOOGLE !== '1') return Response.redirect(new URL('/app/?signin=off#/signin', request.url).toString(), 302);
  const verifier = randomToken(32);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const back = new URL('/api/auth/callback', request.url).toString();
  const to = `${env.SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(back)}`
    + `&code_challenge=${challenge}&code_challenge_method=s256`;
  return new Response(null, { status: 302, headers: { location: to, 'set-cookie': cookie('aiyo_pkce', verifier, 600, '/api/auth'), 'cache-control': 'no-store' } });
}
