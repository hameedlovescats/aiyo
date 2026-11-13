// POST /api/my/claim {items:[{ref, claim}]}: after signing in, link complaints this phone sent before to the account
import { json, sameOrigin, currentUser, rest, restJson, sha256, validRef } from '../../../lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const { user, cookies } = await currentUser(request, env);
  if (!user) return json({ error: 'Sign in first.' }, 401, cookies);
  const b = await request.json().catch(() => ({}));
  const items = (Array.isArray(b.items) ? b.items : []).filter((x) => x && validRef(x.ref) && /^[0-9a-f]{32}$/.test(String(x.claim || ''))).slice(0, 50);
  if (!items.length) return json({ linked: 0 }, 200, cookies);
  const rows = await restJson(env, `complaints?ref=in.(${items.map((x) => x.ref).join(',')})&user_id=is.null&select=id,ref,claim_hash`);
  let linked = 0;
  for (const x of items) {
    const h = await sha256(x.claim);
    const row = rows.find((r) => r.ref === x.ref && r.claim_hash === h);
    if (!row) continue;
    const r = await rest(env, `complaints?id=eq.${row.id}&user_id=is.null`, { method: 'PATCH', body: JSON.stringify({ user_id: user.id }) });
    if (r.ok) linked++;
  }
  return json({ linked }, 200, cookies);
}
