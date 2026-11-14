// The public side of a posted complaint (v032). Only what the team wrote for the public, never the sender's own words,
// contact, account, exact GPS or anything internal. Shared by /api/feed, /api/post/REF and /api/similar.
import { restJson } from './auth.js';
import { DISTRICT_CENTRE } from './evidence.js';

export const PUBLIC = ['posted', 'fixed'];
const SEL = 'id,ref,status,category,district,office,public_text,public_place,office_reply,evidence_level,created_at,posted_at,updated_at,map_lat,map_lng,'
  + 'complaint_media(id,kind,public,taken_at,in_app)';

const photos = (c) => (c.complaint_media || []).filter((m) => m.public && m.kind === 'photo')
  .map((m) => ({ id: m.id, taken_at: m.taken_at || null, in_app: !!m.in_app }));

// a small, steady shift per complaint so district-only dots don't sit on top of each other
const jitter = (ref, i) => ((parseInt(String(ref).slice(i, i + 2), 16) || 0) / 255 - 0.5) * 0.08;

export function shape(c, ups = []) {
  const own = photos(c);
  const upPhotos = ups.flatMap((u) => photos(u).map((p) => ({ ...p, update: true })));
  const all = own.concat(upPhotos);
  const dated = all.map((p) => p.taken_at).filter(Boolean).sort();
  let lat = typeof c.map_lat === 'number' ? c.map_lat : null, lng = typeof c.map_lng === 'number' ? c.map_lng : null, spot = 'pin';
  if (lat == null && DISTRICT_CENTRE[c.district]) { [lat, lng] = DISTRICT_CENTRE[c.district]; lat += jitter(c.ref, 0); lng += jitter(c.ref, 2); spot = 'district'; }
  return {
    ref: c.ref, status: c.status, category: c.category || 'other', district: c.district || '', place: c.public_place || '', text: c.public_text || '',
    office: c.office || '', reply: c.office_reply || '', level: c.evidence_level || 'B',
    first_reported: c.created_at, posted_at: c.posted_at || c.updated_at, fixed_at: c.status === 'fixed' ? c.updated_at : null,
    photos: own, updates: ups.length, update_photos: upPhotos,
    first_photo: dated[0] || null, last_photo: dated[dated.length - 1] || null,
    lat, lng, spot,
  };
}

// posted complaints (not the updates), newest first
export async function loadPosts(env, { before = '', limit = 20, district = '', category = '', since = '' } = {}) {
  let path = `complaints?status=in.(posted,fixed)&follow_of=is.null&select=${SEL}&order=posted_at.desc&limit=${Math.min(100, Math.max(1, limit)) * 2}`;
  if (before) path += `&posted_at=lt.${encodeURIComponent(before)}`;
  if (since) path += `&created_at=gte.${encodeURIComponent(since)}`;
  if (district) path += `&district=eq.${encodeURIComponent(district)}`;
  if (category) path += `&category=eq.${encodeURIComponent(category)}`;
  const rows = (await restJson(env, path)).filter((c) => c.public_text && PUBLIC.includes(c.status)).slice(0, limit);
  return withUpdates(env, rows);
}

export async function withUpdates(env, rows) {
  if (!rows.length) return [];
  const ups = await restJson(env, `complaints?follow_of=in.(${rows.map((r) => r.id).join(',')})&status=in.(posted,fixed)&select=follow_of,created_at,complaint_media(id,kind,public,taken_at,in_app)&order=created_at.asc&limit=500`);
  return rows.map((c) => shape(c, ups.filter((u) => u.follow_of === c.id)));
}

export async function loadPost(env, ref) {
  const [c] = await restJson(env, `complaints?ref=eq.${ref}&follow_of=is.null&select=${SEL}`);
  if (!c || !PUBLIC.includes(c.status) || !c.public_text) return null;
  const [p] = await withUpdates(env, [c]);
  return p;
}

export const cached = (body, seconds = 60) => new Response(JSON.stringify(body), {
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${seconds}` },
});
