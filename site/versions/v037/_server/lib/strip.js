// Location in photos and videos (v030).
// Phones often save the exact GPS spot where a photo or video was taken. aiyoo uses that spot to check where the
// problem is, so on arrival we READ it (it is stored privately, for the aiyoo team only, never posted) and then
// REMOVE it from the file itself, so the stored file can't give away where the sender was if it is ever shared.
//
//   JPEG:            reads and empties the GPS part of the EXIF block (keeps rotation), drops XMP / Photoshop blocks
//   PNG:             reads the GPS from the eXIf chunk, then drops the chunk (and any XMP text chunk)
//   WebP:            reads the GPS from the EXIF chunk, then drops it (and any XMP chunk) and fixes the header
//   HEIC/HEIF/AVIF:  reads and empties the GPS part of the Exif item (iPhone photos)
//   MP4 / MOV / 3GP: reads the ISO 6709 location (©xyz, Apple's location keys), then blanks every location field
//   Anything else is stored as it came (documents and voice notes don't carry GPS).
//
// Works on slices, so a large video isn't copied into memory: only the small header parts are read.
// Returns { blob, removed, gps, info } — removed is true when location data was found and taken out;
// gps is { lat, lng } when a usable location was found, otherwise null;
// info (v032) is what else the file says: taken_at, make, model, software, altitude, direction, gps_time.

const MB = 1024 * 1024;

const u8 = async (blob, start, end) => new Uint8Array(await blob.slice(start, end).arrayBuffer());
const str = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
const be32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const be16 = (b, i) => (b[i] << 8) | b[i + 1];
const le32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const okGps = (g) => !!g && Number.isFinite(g.lat) && Number.isFinite(g.lng) && Math.abs(g.lat) <= 90 && Math.abs(g.lng) <= 180 && !(g.lat === 0 && g.lng === 0);
const round = (g) => (okGps(g) ? { lat: Math.round(g.lat * 1e6) / 1e6, lng: Math.round(g.lng * 1e6) / 1e6 } : null);

export async function stripLocation(file) {
  const type = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  try {
    const head = await u8(file, 0, Math.min(file.size, 16));
    if (head[0] === 0xff && head[1] === 0xd8) return await stripJpeg(file);
    if (head[0] === 0x89 && str(head, 1, 3) === 'PNG') return await stripPng(file);
    if (str(head, 0, 4) === 'RIFF' && str(head, 8, 4) === 'WEBP') return await stripWebp(file);
    if (str(head, 4, 4) === 'ftyp') {
      const brand = str(head, 8, 4);
      if (/^(heic|heix|heim|heis|hevc|hevx|mif1|msf1|avif|avis)$/.test(brand) || /^image\//.test(type)) return await stripHeif(file);
      return await stripMp4(file);
    }
    if (/^video\//.test(type) || /\.(mp4|mov|m4v|3gp)$/.test(name)) return await stripMp4(file);
  } catch (e) {
    // never lose a complaint over this; store the original and say so in the log
    console.log('location strip failed', name.slice(-40), String(e).slice(0, 160));
  }
  return { blob: file, removed: false, gps: null, info: {} };
}

/* ---------------------------------------------------------------- EXIF (TIFF) */
// v032: also reads what else the photo says about itself (kept privately for the team, never posted):
//   when it was taken (DateTimeOriginal + time zone), camera make and model, editing software, height and compass direction.
// Then empties the GPS directory (in place), as before. t = where the TIFF data starts.
const isoTime = (s, off) => {
  const m = /^(\d{4}):(\d\d):(\d\d)[ T](\d\d):(\d\d):(\d\d)/.exec(s || '');
  if (!m || m[1] === '0000') return null;
  const z = /^[+-]\d\d:\d\d$/.test(off || '') ? off : '';
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${z}`;
};
export function exifGps(b, t, blank = true) {
  const le = str(b, t, 2) === 'II';
  if (!le && str(b, t, 2) !== 'MM') return { hits: 0, gps: null, info: {} };
  const r16 = (i) => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
  const r32 = (i) => (le ? (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0
    : ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0);
  const ok = (i, n) => i >= t && i + n <= b.length;
  const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  // read one directory's text tags (ASCII) into out, and note pointers to other directories
  const ascii = (e) => {
    const typ = r16(e + 2), count = r32(e + 4);
    if (typ !== 2 || !count) return null;
    const at = count > 4 ? t + r32(e + 8) : e + 8;
    if (!ok(at, Math.min(count, 64))) return null;
    return str(b, at, Math.min(count, 64)).replace(/\0.*$/s, '').replace(/[^\x20-\x7e]/g, '').trim() || null;
  };
  const info = {};
  const ifd0 = t + r32(t + 4);
  if (!ok(ifd0, 2)) return { hits: 0, gps: null, info };
  const n0 = r16(ifd0);
  let gpsAt = -1, exifAt = -1, dt = null;
  for (let k = 0; k < n0; k++) {
    const e = ifd0 + 2 + k * 12;
    if (!ok(e, 12)) return { hits: 0, gps: null, info };
    const tag = r16(e);
    if (tag === 0x8825) gpsAt = t + r32(e + 8);
    else if (tag === 0x8769) exifAt = t + r32(e + 8);
    else if (tag === 0x010f) info.make = ascii(e);
    else if (tag === 0x0110) info.model = ascii(e);
    else if (tag === 0x0131) info.software = ascii(e);
    else if (tag === 0x0132) dt = ascii(e);
  }
  if (exifAt >= 0 && ok(exifAt, 2)) {
    const n1 = r16(exifAt);
    let orig = null, dig = null, off = null;
    for (let k = 0; k < n1 && k < 200; k++) {
      const e = exifAt + 2 + k * 12;
      if (!ok(e, 12)) break;
      const tag = r16(e);
      if (tag === 0x9003) orig = ascii(e);
      else if (tag === 0x9004) dig = ascii(e);
      else if (tag === 0x9011) off = ascii(e);
    }
    info.taken_at = isoTime(orig || dig, off);
  }
  if (!info.taken_at && dt) info.taken_at = isoTime(dt, null);
  if (info.taken_at) info.taken_from = 'photo';
  if (gpsAt < 0 || !ok(gpsAt, 2)) return { hits: 0, gps: null, info: clean(info) };
  const n = r16(gpsAt);
  const tags = {};
  for (let k = 0; k < n; k++) {
    const e = gpsAt + 2 + k * 12;
    if (!ok(e, 12)) break;
    const tag = r16(e), typ = r16(e + 2), count = r32(e + 4);
    const bytes = (SIZE[typ] || 1) * count;
    const at = bytes > 4 ? t + r32(e + 8) : e + 8;
    if (ok(at, Math.min(bytes, 64))) {
      if (typ === 2) tags[tag] = str(b, at, Math.min(count, 12)).replace(/\0.*$/s, '');
      else if (typ === 1 && count === 1) tags[tag] = b[at];
      else if (typ === 5 && count >= 3 && ok(at, 24)) {
        const v = [0, 1, 2].map((j) => { const d = r32(at + j * 8 + 4); return d ? r32(at + j * 8) / d : 0; });
        tags[tag] = tag === 7 ? v : v[0] + v[1] / 60 + v[2] / 3600;
      } else if (typ === 5 && count === 1 && ok(at, 8)) {
        const d = r32(at + 4); tags[tag] = d ? r32(at) / d : null;
      }
    }
    if (blank) {
      if (bytes > 4 && ok(at, bytes)) b.fill(0, at, at + bytes);
      b.fill(0, e, e + 12);
    }
  }
  if (blank) { b[gpsAt] = 0; b[gpsAt + 1] = 0; } // GPS directory now has 0 entries
  let gps = null;
  if (typeof tags[2] === 'number' && typeof tags[4] === 'number') {
    gps = { lat: tags[2] * (/S/i.test(tags[1] || '') ? -1 : 1), lng: tags[4] * (/W/i.test(tags[3] || '') ? -1 : 1) };
  }
  if (typeof tags[6] === 'number' && Number.isFinite(tags[6])) info.altitude = Math.round(tags[6] * (tags[5] === 1 ? -1 : 1) * 10) / 10;
  if (typeof tags[0x11] === 'number' && Number.isFinite(tags[0x11])) info.direction = Math.round(tags[0x11]) % 360;
  // the satellite clock (UTC): GPSDateStamp + GPSTimeStamp
  if (typeof tags[0x1d] === 'string' && Array.isArray(tags[7])) {
    const m = /^(\d{4}):(\d\d):(\d\d)/.exec(tags[0x1d]);
    if (m) info.gps_time = `${m[1]}-${m[2]}-${m[3]}T${tags[7].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':')}Z`;
  }
  return { hits: n, gps: round(gps), info: clean(info) };
}
const clean = (o) => { const out = {}; for (const k in o) if (o[k] != null && o[k] !== '') out[k] = o[k]; return out; };
// the TIFF data inside an EXIF payload may start with "Exif\0\0"
const tiffStart = (b, i) => (str(b, i, 6) === 'Exif\0\0' ? i + 6 : i);

/* ---------------------------------------------------------------- JPEG */
export async function stripJpeg(file) {
  let head = await u8(file, 0, Math.min(file.size, 2 * MB));
  if (head[0] !== 0xff || head[1] !== 0xd8) return { blob: file, removed: false, gps: null };
  const parts = [file.slice(0, 2)];
  let pos = 2, removed = false, gps = null, info = {};
  for (;;) {
    if (pos + 4 > head.length) {
      if (head.length >= file.size || head.length >= 16 * MB) return { blob: file, removed: false, gps, info };
      head = await u8(file, 0, Math.min(file.size, head.length * 2));
      continue;
    }
    if (head[pos] !== 0xff) return { blob: file, removed: false, gps, info }; // not what we expect: leave it alone
    const marker = head[pos + 1];
    if (marker === 0xff) { parts.push(file.slice(pos, pos + 1)); pos++; continue; }
    if (marker === 0xda || marker === 0xd9) { parts.push(file.slice(pos)); break; } // image data starts
    const len = (head[pos + 2] << 8) | head[pos + 3];
    const end = pos + 2 + len;
    if (end > head.length) { // segment runs past what we read
      if (head.length >= file.size) return { blob: file, removed: false, gps, info };
      head = await u8(file, 0, Math.min(file.size, Math.max(end + 4, head.length * 2)));
      continue;
    }
    const seg = head.subarray(pos, end);
    if (marker === 0xe1 && str(seg, 4, 6) === 'Exif\0\0') {
      const copy = seg.slice();
      const x = exifGps(copy, 10);
      if (x.hits) removed = true;
      gps = gps || x.gps;
      info = Object.keys(info).length ? info : x.info;
      parts.push(copy);
    } else if (marker === 0xe1 || marker === 0xed) {
      removed = true; // XMP or Photoshop/IPTC block: drop it
    } else {
      parts.push(file.slice(pos, end));
    }
    pos = end;
  }
  return { blob: new Blob(parts, { type: file.type || 'image/jpeg' }), removed, gps, info };
}

/* ---------------------------------------------------------------- PNG */
export async function stripPng(file) {
  if (file.size > 40 * MB) return { blob: file, removed: false, gps: null };
  const b = await u8(file, 0, file.size);
  const parts = [b.subarray(0, 8)];
  let p = 8, removed = false, gps = null, info = {};
  while (p + 12 <= b.length) {
    const len = be32(b, p), type = str(b, p + 4, 4), end = p + 12 + len;
    if (end > b.length) return { blob: file, removed: false, gps: null };
    if (type === 'eXIf') {
      const x = exifGps(b.slice(p + 8, p + 8 + len), tiffStart(b.subarray(p + 8, p + 8 + len), 0), false);
      gps = x.gps; info = x.info; removed = true;        // drop the whole EXIF chunk
    } else if ((type === 'iTXt' || type === 'tEXt' || type === 'zTXt') && /^XML:com\.adobe\.xmp\0/.test(str(b, p + 8, Math.min(len, 18)))) {
      removed = true;                                    // XMP can also hold a location
    } else {
      parts.push(b.subarray(p, end));
    }
    p = end;
    if (type === 'IEND') break;
  }
  return removed ? { blob: new Blob(parts, { type: file.type || 'image/png' }), removed, gps, info } : { blob: file, removed: false, gps: null, info };
}

/* ---------------------------------------------------------------- WebP */
export async function stripWebp(file) {
  if (file.size > 40 * MB) return { blob: file, removed: false, gps: null };
  const b = await u8(file, 0, file.size);
  const keep = [];
  let p = 12, removed = false, gps = null, vp8x = -1, info = {};
  while (p + 8 <= b.length) {
    const type = str(b, p, 4), len = le32(b, p + 4), end = p + 8 + len + (len & 1);
    if (p + 8 + len > b.length) return { blob: file, removed: false, gps: null };
    if (type === 'EXIF') {
      const x = exifGps(b.slice(p + 8, p + 8 + len), tiffStart(b.subarray(p + 8, p + 8 + len), 0), false);
      gps = x.gps; info = x.info; removed = true;
    } else if (type === 'XMP ') {
      removed = true;
    } else {
      if (type === 'VP8X') vp8x = keep.reduce((a, c) => a + c.length, 0);
      keep.push(b.slice(p, Math.min(end, b.length)));
    }
    p = end;
  }
  if (!removed) return { blob: file, removed: false, gps: null, info };
  const body = new Uint8Array(keep.reduce((a, c) => a + c.length, 0));
  let o = 0;
  for (const c of keep) { body.set(c, o); o += c.length; }
  if (vp8x >= 0) body[vp8x + 8] &= ~0x0c;             // VP8X: no EXIF, no XMP any more
  const hdr = new Uint8Array(12);
  hdr.set(b.subarray(0, 12));
  const size = body.length + 4;
  hdr[4] = size & 255; hdr[5] = (size >> 8) & 255; hdr[6] = (size >> 16) & 255; hdr[7] = (size >>> 24) & 255;
  return { blob: new Blob([hdr, body], { type: file.type || 'image/webp' }), removed, gps, info };
}

/* ---------------------------------------------------------------- HEIC / HEIF / AVIF (iPhone photos) */
export async function stripHeif(file) {
  // the 'meta' box (item list + where each item is) sits near the start
  let off = 0, meta = null;
  while (off + 8 <= file.size && off < 64 * MB) {
    const h = await u8(file, off, Math.min(file.size, off + 16));
    let size = be32(h, 0);
    const type = str(h, 4, 4);
    if (size === 1) size = be32(h, 8) * 2 ** 32 + be32(h, 12);
    else if (size === 0) size = file.size - off;
    if (size < 8) break;
    if (type === 'meta') { meta = [off, off + size]; break; }
    off += size;
  }
  if (!meta || meta[1] - meta[0] > 4 * MB) return { blob: file, removed: false, gps: null };
  const m = await u8(file, meta[0], meta[1]);
  const kids = boxes(m, 12, m.length);            // meta is a full box: 8 header + 4 version/flags
  const iinf = kids.find((k) => k.type === 'iinf');
  const iloc = kids.find((k) => k.type === 'iloc');
  if (!iinf || !iloc) return { blob: file, removed: false, gps: null };
  // which item is the Exif block?
  const iv = m[iinf.body];
  const infes = boxes(m, iinf.body + 4 + (iv === 0 ? 2 : 4), iinf.end);
  let exifId = -1;
  for (const e of infes) {
    if (e.type !== 'infe') continue;
    const v = m[e.body];
    if (v < 2) continue;
    const id = v === 2 ? be16(m, e.body + 4) : be32(m, e.body + 4);
    const t = str(m, e.body + 4 + (v === 2 ? 2 : 4) + 2, 4);
    if (t === 'Exif') { exifId = id; break; }
  }
  if (exifId < 0) return { blob: file, removed: false, gps: null };
  // where is it in the file?
  const lv = m[iloc.body];
  let p = iloc.body + 4;
  const offSize = m[p] >> 4, lenSize = m[p] & 15, baseSize = m[p + 1] >> 4, idxSize = lv >= 1 ? m[p + 1] & 15 : 0;
  p += 2;
  const rd = (n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + m[p + i]; p += n; return v; };
  const count = lv < 2 ? rd(2) : rd(4);
  let at = -1, len = 0;
  for (let i = 0; i < count && p < iloc.end; i++) {
    const id = lv < 2 ? rd(2) : rd(4);
    const method = lv >= 1 ? rd(2) & 15 : 0;
    rd(2);                                         // data_reference_index
    const base = rd(baseSize);
    const extents = rd(2);
    for (let x = 0; x < extents; x++) {
      if (lv >= 1 && idxSize) rd(idxSize);
      const eo = rd(offSize), el = rd(lenSize);
      if (id === exifId && x === 0 && method === 0) { at = base + eo; len = el; }
    }
    if (id === exifId) { if (extents !== 1) at = -1; break; }
  }
  if (at < 0 || !len || at + len > file.size || len > 4 * MB) return { blob: file, removed: false, gps: null };
  const ex = await u8(file, at, at + len);
  const t = 4 + be32(ex, 0);                       // Exif item: 4-byte offset to the TIFF header
  if (t >= ex.length) return { blob: file, removed: false, gps: null };
  const x = exifGps(ex, tiffStart(ex, t));
  if (!x.hits) return { blob: file, removed: false, gps: x.gps, info: x.info };
  return { blob: new Blob([file.slice(0, at), ex, file.slice(at + len)], { type: file.type || 'image/heic' }), removed: true, gps: x.gps, info: x.info };
}

/* ---------------------------------------------------------------- MP4 / MOV */
export async function stripMp4(file) {
  // find the 'moov' box (the index of the file, where phones put location) by reading only box headers
  let off = 0, moov = null;
  while (off + 8 <= file.size) {
    const h = await u8(file, off, Math.min(file.size, off + 16));
    let size = be32(h, 0);
    const type = str(h, 4, 4);
    if (size === 1) size = be32(h, 8) * 2 ** 32 + be32(h, 12);
    else if (size === 0) size = file.size - off;
    if (size < 8) break;
    if (type === 'moov') { moov = [off, off + size]; break; }
    off += size;
  }
  if (!moov || moov[1] > file.size || moov[1] - moov[0] > 32 * MB) return { blob: file, removed: false, gps: null };
  const m = await u8(file, moov[0], moov[1]);
  const found = { gps: null, info: {} };
  const hits = walk(m, 8, m.length, found);
  const info = clean(found.info);
  if (info.taken_at) info.taken_from = info.taken_from || 'video';
  if (!hits) return { blob: file, removed: false, gps: found.gps, info };
  return { blob: new Blob([file.slice(0, moov[0]), m, file.slice(moov[1])], { type: file.type || 'video/mp4' }), removed: true, gps: found.gps, info };
}

// "+12.3456+078.9012/" or "+12.3456+078.9012+012.345/" (ISO 6709)
function iso6709(s) {
  const r = /([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)/.exec(s || '');
  return r ? round({ lat: parseFloat(r[1]), lng: parseFloat(r[2]) }) : null;
}

const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'udta', 'edts', 'stbl']);

function boxes(b, start, end) {
  const out = [];
  let p = start;
  while (p + 8 <= end) {
    let size = be32(b, p), hdr = 8;
    if (size === 1) { size = be32(b, p + 12) + be32(b, p + 8) * 2 ** 32; hdr = 16; }
    else if (size === 0) size = end - p;
    if (size < hdr || p + size > end) break;
    out.push({ type: str(b, p + 4, 4), start: p, body: p + hdr, end: p + size });
    p += size;
  }
  return out;
}

function walk(b, start, end, found) {
  let hits = 0;
  for (const x of boxes(b, start, end)) {
    if (x.type === '©xyz') {                                                     // ©xyz: 2-byte length, 2-byte language, text
      found.gps = found.gps || iso6709(str(b, x.body + 4, Math.min(80, x.end - x.body - 4)));
      b.fill(0, x.body, x.end); hits++;
    } else if (x.type === 'loci') { b.fill(0, x.body + 4, x.end); hits++; }       // 3GPP location
    else if (x.type === 'mvhd' && !found.info.taken_at) {                          // v032: when the video was recorded (UTC)
      const v = b[x.body];
      const secs = v === 1 ? be32(b, x.body + 4) * 2 ** 32 + be32(b, x.body + 8) : be32(b, x.body + 4);
      const ms = (secs - 2082844800) * 1000;                                          // seconds since 1904 -> since 1970
      if (secs > 2082844800 && ms < Date.now() + 864e5) found.info.taken_at = new Date(ms).toISOString().replace('.000Z', 'Z');
    }
    else if (x.type === 'meta') hits += meta(b, x, found);
    else if (CONTAINERS.has(x.type)) hits += walk(b, x.body, x.end, found);
  }
  return hits;
}

// Apple 'meta' box: a 'keys' list and an 'ilst' list of values; blank every value whose key mentions location
function meta(b, x, found) {
  // QuickTime meta has no version field; MP4 meta does. Tell them apart by where 'hdlr' sits.
  const body = str(b, x.body + 4, 4) === 'hdlr' ? x.body : x.body + 4;
  const kids = boxes(b, body, x.end);
  let hits = 0;
  const loc = new Set();
  const named = {};   // v032: key number -> make / model / software / creationdate
  const keys = kids.find((k) => k.type === 'keys');
  if (keys) {
    const n = be32(b, keys.body + 4);
    let p = keys.body + 8;
    for (let i = 1; i <= n && p + 8 <= keys.end; i++) {
      const size = be32(b, p);
      if (size < 8) break;
      const name = str(b, p + 8, size - 8);
      if (/location/i.test(name)) loc.add(i);
      else { const m = /quicktime\.(make|model|software|creationdate)$/.exec(name); if (m) named[i] = m[1]; }
      p += size;
    }
  }
  for (const k of kids) {
    if (k.type === 'ilst') {
      for (const item of boxes(b, k.body, k.end)) {
        const idx = be32(b, item.start + 4);
        if (named[idx]) {
          for (const d of boxes(b, item.body, item.end)) {
            if (d.type !== 'data') continue;
            const val = str(b, d.body + 8, Math.min(64, d.end - d.body - 8)).replace(/[^\x20-\x7e]/g, '').trim();
            if (!val) continue;
            if (named[idx] === 'creationdate') {
              const tm = Date.parse(val.replace(/([+-]\d\d)(\d\d)$/, '$1:$2'));
              if (Number.isFinite(tm)) { found.info.taken_at = val.replace(/([+-]\d\d)(\d\d)$/, '$1:$2'); found.info.taken_from = 'video'; }
            } else found.info[named[idx]] = val;
          }
        }
        if (loc.has(idx) || item.type === '©xyz') {
          for (const d of boxes(b, item.body, item.end)) {
            if (d.type !== 'data') continue;
            found.gps = found.gps || iso6709(str(b, d.body + 8, Math.min(80, d.end - d.body - 8)));
            b.fill(0, d.body + 8, d.end); hits++;
          }
        }
      }
    } else if (k.type === 'udta') hits += walk(b, k.body, k.end, found);
  }
  return hits;
}

/* ---------------------------------------------------------------- public copy (v032) */
// A photo the team shows with a post: the GPS is already gone (removed on arrival). For the public copy we also blank
// what could point to the sender's phone: camera make and model, editing software, dates, serial numbers, owner name,
// the maker's private notes and any comment. The picture itself and its rotation are untouched.
const IDENTITY = new Set([0x010f, 0x0110, 0x0131, 0x0132, 0x013b, 0x8298, 0x9003, 0x9004, 0x9010, 0x9011, 0x9012, 0x927c, 0x9286,
  0xa420, 0xa430, 0xa431, 0xa432, 0xa433, 0xa434, 0xa435]);
function blankIdentity(b, t) {
  const le = str(b, t, 2) === 'II';
  if (!le && str(b, t, 2) !== 'MM') return;
  const r16 = (i) => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
  const r32 = (i) => (le ? (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0
    : ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0);
  const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const dirs = [t + r32(t + 4)], done = new Set();
  while (dirs.length) {
    const d = dirs.pop();
    if (done.has(d) || d < t || d + 2 > b.length) continue;
    done.add(d);
    const n = r16(d);
    for (let k = 0; k < n && k < 300; k++) {
      const e = d + 2 + k * 12;
      if (e + 12 > b.length) break;
      const tag = r16(e), typ = r16(e + 2), count = r32(e + 4);
      if (tag === 0x8769 || tag === 0xa005) { dirs.push(t + r32(e + 8)); continue; }     // Exif and Interop directories
      if (!IDENTITY.has(tag)) continue;
      const bytes = (SIZE[typ] || 1) * count;
      const at = bytes > 4 ? t + r32(e + 8) : e + 8;
      if (at >= t && at + bytes <= b.length) b.fill(0, at, at + bytes);
    }
  }
}
export async function publicCopy(file) {
  const head = await u8(file, 0, Math.min(file.size, 4));
  if (head[0] !== 0xff || head[1] !== 0xd8) return file;                // PNG and WebP lost their EXIF on arrival
  const b = await u8(file, 0, Math.min(file.size, 16 * MB));
  const parts = [file.slice(0, 2)];
  let pos = 2;
  while (pos + 4 <= b.length) {
    if (b[pos] !== 0xff) return file;
    const marker = b[pos + 1];
    if (marker === 0xff) { pos++; continue; }
    if (marker === 0xda || marker === 0xd9) { parts.push(file.slice(pos)); return new Blob(parts, { type: 'image/jpeg' }); }
    const end = pos + 2 + ((b[pos + 2] << 8) | b[pos + 3]);
    if (end > b.length) return file;
    if (marker === 0xe1 && str(b, pos + 4, 6) === 'Exif\0\0') {
      const copy = b.slice(pos, end);
      blankIdentity(copy, 10);
      parts.push(copy);
    } else if (marker === 0xe1 || marker === 0xed || marker === 0xfe || (marker >= 0xe2 && marker <= 0xef && marker !== 0xe2)) {
      // XMP, Photoshop/IPTC, comments and other app blocks: dropped (APP2 keeps the colour profile)
    } else parts.push(file.slice(pos, end));
    pos = end;
  }
  return file;
}
