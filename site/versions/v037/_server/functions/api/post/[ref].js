// GET /api/post/REF (v032): one posted complaint, with its "Still not fixed" updates. Public, cached for a minute.
import { json, validRef } from '../../../lib/auth.js';
import { loadPost, cached } from '../../../lib/feed.js';

export async function onRequestGet({ env, params }) {
  const ref = String(params.ref || '').toUpperCase();
  if (!validRef(ref) || !env.SUPABASE_URL) return json({ error: 'Not found.' }, 404);
  const p = await loadPost(env, ref);
  if (!p) return json({ error: 'Not found.' }, 404);
  return cached({ post: p });
}
