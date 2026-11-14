// GET /api/feed?before=ISO&district=Colombo&category=garbage&limit=20 (v032)
// Posted complaints for the app's feed and map. Public, read-only, cached for a minute.
import { json } from '../../lib/auth.js';
import { CATEGORIES } from '../../lib/evidence.js';
import { loadPosts, cached } from '../../lib/feed.js';
import { DISTRICT_CENTRE } from '../../lib/evidence.js';

export async function onRequestGet({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return json({ items: [], off: true });
  const u = new URL(request.url).searchParams;
  const before = /^\d{4}-\d\d-\d\dT[\d:.]+(Z|[+-]\d\d:\d\d)?$/.test(u.get('before') || '') ? u.get('before') : '';
  const district = DISTRICT_CENTRE[u.get('district') || ''] ? u.get('district') : '';
  const category = CATEGORIES.includes(u.get('category') || '') ? u.get('category') : '';
  const limit = Math.min(50, Math.max(1, +(u.get('limit') || 20) || 20));
  const items = await loadPosts(env, { before, district, category, limit });
  return cached({ items, more: items.length === limit, next: items.length ? items[items.length - 1].posted_at : null });
}
