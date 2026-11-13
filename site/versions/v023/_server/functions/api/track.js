// POST /api/track {items:[{ref, claim}]}: status of complaints sent from this phone without an account.
// The claim is the secret the phone got back when it sent the complaint, so nobody can look up other people's.
import { ready, json, sameOrigin, restJson, sha256, validRef, publicView } from '../../lib/auth.js';

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ enabled: false, items: [] });
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  const b = await request.json().catch(() => ({}));
  const items = (Array.isArray(b.items) ? b.items : []).filter((x) => x && validRef(x.ref) && /^[0-9a-f]{32}$/.test(String(x.claim || ''))).slice(0, 50);
  if (!items.length) return json({ enabled: true, items: [] });
  const rows = await restJson(env, `complaints?ref=in.(${items.map((x) => x.ref).join(',')})&select=ref,status,created_at,updated_at,public_note,category,district,place,what,claim_hash`);
  const out = [];
  for (const x of items) {
    const h = await sha256(x.claim);
    const row = rows.find((r) => r.ref === x.ref && r.claim_hash === h);
    if (row) out.push(publicView(row));
  }
  return json({ enabled: true, items: out });
}
