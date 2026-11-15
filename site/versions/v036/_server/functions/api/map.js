// GET /api/map (v033): every posted complaint as a dot for the app's map (posted ones amber, fixed ones green),
// and how many complaints in each district are still being checked (a number only: nothing about them is shown).
// Public, read-only, cached for a minute. Same public fields as the feed (lib/feed.js): nothing private.
import { json, restJson } from '../../lib/auth.js';
import { shape, cached, PUBLIC } from '../../lib/feed.js';

const SEL = 'id,ref,status,category,district,office,public_text,public_place,office_reply,evidence_level,created_at,posted_at,updated_at,map_lat,map_lng,complaint_media(id,kind,public,taken_at,in_app)';

export async function onRequestGet({ env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) return json({ items: [], checking: {}, off: true });
  const since = new Date(Date.now() - 90 * 86400000).toISOString();
  const [rows, pend] = await Promise.all([
    restJson(env, `complaints?status=in.(posted,fixed)&follow_of=is.null&select=${SEL}&order=posted_at.desc&limit=2000`),
    restJson(env, `complaints?status=in.(new,reviewing,approved)&follow_of=is.null&created_at=gte.${encodeURIComponent(since)}&select=district,place&limit=5000`).catch(() => []),
  ]);
  const items = rows.filter((c) => c.public_text && PUBLIC.includes(c.status)).map((c) => {
    const p = shape(c, []);
    return { ref: p.ref, status: p.status, category: p.category, district: p.district, place: p.place, text: p.text.slice(0, 220), office: p.office, level: p.level,
      first_reported: p.first_reported, posted_at: p.posted_at, fixed_at: p.fixed_at, photo: p.photos[0] ? p.photos[0].id : null, lat: p.lat, lng: p.lng, spot: p.spot };
  }).filter((p) => typeof p.lat === 'number');
  const checking = {};
  pend.forEach((c) => { if (c.district && !/^Correction request/.test(c.place || '')) checking[c.district] = (checking[c.district] || 0) + 1; });
  return cached({ items, checking }, 60);
}
