// POST /api/similar {category, district, where, what} (v032)
// Before someone sends a complaint, the app asks: is this already posted? Returns up to 3 posted complaints with the
// same kind of problem in the same district from the last 90 days, best match first. Only public information.
import { json, sameOrigin, rateLimit, clientIp, ready } from '../../lib/auth.js';
import { CATEGORIES, DISTRICT_CENTRE, overlap } from '../../lib/evidence.js';
import { loadPosts } from '../../lib/feed.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Not allowed.' }, 403);
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return json({ items: [] });
  if (ready(env) && !(await rateLimit(env, 'similar-ip:' + clientIp(request), 60, 3600))) return json({ items: [] });
  const b = await request.json().catch(() => ({}));
  const category = CATEGORIES.includes(b.category) ? b.category : '';
  const district = DISTRICT_CENTRE[b.district] ? b.district : '';
  if (!category || !district) return json({ items: [] });
  const since = new Date(Date.now() - 90 * 864e5).toISOString();
  const posts = await loadPosts(env, { district, category, limit: 40, since });
  const text = `${String(b.where || '').slice(0, 300)} ${String(b.what || '').slice(0, 1000)}`;
  const scored = posts.map((p) => ({ p, s: overlap(text, `${p.place} ${p.text} ${p.office}`) + (p.status === 'fixed' ? -0.2 : 0) }))
    .sort((x, y) => y.s - x.s);
  // same district + same problem type is already a likely match; wording decides the order
  return json({ items: scored.slice(0, 3).map((x) => ({ ...x.p, score: Math.round(x.s * 100) / 100 })) });
}
