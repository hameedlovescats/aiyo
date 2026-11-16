// Evidence rules (v032). Shared by the complaint form, the team screens and the public feed.
//
// Every complaint either carries supporting files or says why it can't (evidence_absence_reason, see complaint.js).
// From what arrives, the server works out how much the FILES themselves tell us (for sorting the team's queue and the
// label on a post). This is NOT verification: a human review (review_assessment = corroborated + a written source note)
// is still required before anything is posted.
//   A  date and place intact in the file, or taken with the aiyoo camera
//   B  a file without its date and place, or a document / audio file
//   C  no supporting file (the reporter's own account, including a voice note)

export const REASONS = ['event_passed', 'unsafe_or_prohibited', 'verbal_only', 'not_photographable', 'lost_document', 'identity_concern', 'other'];

export const CATEGORIES = ['water', 'road', 'garbage', 'power', 'office', 'lights', 'drain', 'transport', 'health', 'school', 'phone', 'other'];

export const LEVELS = ['A', 'B', 'C'];

// a photo or video counts as "recent" when it was taken within 30 days before it arrived (and not in the future)
const RECENT_MS = 30 * 864e5;

export function mediaLevel(m, arrived = Date.now()) {
  if (m.kind !== 'photo' && m.kind !== 'video') return 'B';
  if (m.in_app) return 'A';
  const t = m.taken_at ? Date.parse(m.taken_at) : NaN;
  const recent = Number.isFinite(t) && t <= arrived + 864e5 && arrived - t <= RECENT_MS;
  const placed = typeof m.gps_lat === 'number' && typeof m.gps_lng === 'number';
  return recent && placed ? 'A' : 'B';
}

export function evidenceLevel(media, arrived = Date.now()) {
  const proof = (media || []).filter((m) => m.kind !== 'voice');
  if (!proof.length) return 'C';
  return proof.some((m) => mediaLevel(m, arrived) === 'A') ? 'A' : 'B';
}

// 64-bit "difference hash" of a photo, sent by the browser as 16 hex characters.
// Two photos of the same scene (resized, re-saved, screenshotted) have hashes a few bits apart.
export const validHash = (h) => /^[0-9a-f]{16}$/.test(String(h || ''));
export function hamming(a, b) {
  if (!validHash(a) || !validHash(b)) return 64;
  let d = 0;
  for (let i = 0; i < 16; i += 4) {
    let x = parseInt(a.slice(i, i + 4), 16) ^ parseInt(b.slice(i, i + 4), 16);
    while (x) { d += x & 1; x >>= 1; }
  }
  return d;
}

// what the browser says about each attached file (the in-app camera, the photo hash). Never trusted for anything
// that matters on its own: the server reads the file itself; this only adds the app's own capture record.
export function readMeta(raw, count) {
  let list = [];
  try { list = JSON.parse(String(raw || '[]')); } catch (e) { list = []; }
  if (!Array.isArray(list)) list = [];
  const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
  const out = [];
  for (let i = 0; i < count; i++) {
    const m = list.find((x) => x && x.i === i) || {};
    const at = typeof m.at === 'string' && Number.isFinite(Date.parse(m.at)) ? new Date(Date.parse(m.at)).toISOString() : null;
    out.push({
      in_app: m.inApp === true,
      dhash: validHash(m.dhash) ? m.dhash : null,
      sha256: /^[0-9a-f]{64}$/.test(String(m.sha256 || '')) ? m.sha256 : null,
      device_at: at,
      lat: num(m.lat, -90, 90), lng: num(m.lng, -180, 180), acc: num(m.acc, 0, 100000), heading: num(m.heading, 0, 360),
    });
  }
  return out;
}

// how far apart two points are, in metres
export function metres(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

// words for comparing two complaints ("broken street light near the school" ~ "street light broken at school")
const STOP = new Set('the a an and or of to in on at for is it was were be been has have had with this that there near from by my our we i you they he she not no very too still been since'.split(' '));
export function words(s) {
  return [...new Set(String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)))];
}
export function overlap(a, b) {
  const A = new Set(words(a)), B = words(b);
  if (!A.size || !B.length) return 0;
  const hit = B.filter((w) => A.has(w)).length;
  return hit / Math.min(A.size, B.length);
}

// district centre points (for map dots when the team doesn't pin a spot)
export const DISTRICT_CENTRE = {
  Colombo: [6.87, 79.93], Gampaha: [7.09, 80.02], Kalutara: [6.58, 80.09], Kandy: [7.29, 80.64], Matale: [7.62, 80.62],
  'Nuwara Eliya': [6.97, 80.77], Galle: [6.12, 80.27], Matara: [6.03, 80.53], Hambantota: [6.24, 81.12], Jaffna: [9.66, 80.03],
  Kilinochchi: [9.39, 80.4], Mannar: [8.98, 79.9], Vavuniya: [8.75, 80.5], Mullaitivu: [9.27, 80.81], Batticaloa: [7.73, 81.69],
  Ampara: [7.29, 81.67], Trincomalee: [8.59, 81.21], Kurunegala: [7.49, 80.36], Puttalam: [8.04, 79.83], Anuradhapura: [8.31, 80.4],
  Polonnaruwa: [7.94, 81.0], Badulla: [6.99, 81.06], Monaragala: [6.87, 81.35], Ratnapura: [6.68, 80.4], Kegalle: [7.25, 80.35],
};
