// Removes location data from photos and videos before they are stored.
// Phones often save the exact GPS spot where a photo or video was taken. That could show where the
// person who complained lives, so we take it out on arrival, before anything is saved.
//
//   JPEG photos:  empties the GPS part of the EXIF block (keeps rotation, so photos still show the right way up),
//                 and drops XMP / Photoshop blocks, which can also carry location.
//   MP4 / MOV:    blanks the location fields phones write (©xyz, 3GPP loci, Apple's ...location... keys).
//   Anything else is stored as it came (PNG / WebP / HEIC rarely carry GPS from the browser; documents never).
//
// Works on slices, so a large video isn't copied into memory: only the small header parts are read.
// Returns { blob, removed } — removed is true when location data was found and taken out.

const MB = 1024 * 1024;

const u8 = async (blob, start, end) => new Uint8Array(await blob.slice(start, end).arrayBuffer());
const str = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));

export async function stripLocation(file) {
  const type = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  try {
    if (type === 'image/jpeg' || /\.jpe?g$/.test(name)) return await stripJpeg(file);
    if (/^video\/(mp4|quicktime|3gpp|x-m4v)$/.test(type) || /\.(mp4|mov|m4v|3gp)$/.test(name)) return await stripMp4(file);
  } catch (e) {
    // never lose a complaint over this; store the original and say so in the log
    console.log('location strip failed', name, String(e).slice(0, 160));
  }
  return { blob: file, removed: false };
}

// ---------------------------------------------------------------- JPEG
export async function stripJpeg(file) {
  let head = await u8(file, 0, Math.min(file.size, 2 * MB));
  if (head[0] !== 0xff || head[1] !== 0xd8) return { blob: file, removed: false };
  const parts = [file.slice(0, 2)];
  let pos = 2, removed = false;
  for (;;) {
    if (pos + 4 > head.length) {
      if (head.length >= file.size || head.length >= 16 * MB) return { blob: file, removed: false };
      head = await u8(file, 0, Math.min(file.size, head.length * 2));
      continue;
    }
    if (head[pos] !== 0xff) return { blob: file, removed: false }; // not what we expect: leave it alone
    const marker = head[pos + 1];
    if (marker === 0xff) { parts.push(file.slice(pos, pos + 1)); pos++; continue; }
    if (marker === 0xda || marker === 0xd9) { parts.push(file.slice(pos)); break; } // image data starts
    const len = (head[pos + 2] << 8) | head[pos + 3];
    const end = pos + 2 + len;
    if (end > head.length) { // segment runs past what we read
      if (head.length >= file.size) return { blob: file, removed: false };
      head = await u8(file, 0, Math.min(file.size, Math.max(end + 4, head.length * 2)));
      continue;
    }
    const seg = head.subarray(pos, end);
    if (marker === 0xe1 && str(seg, 4, 6) === 'Exif\0\0') {
      const copy = seg.slice();
      if (blankExifGps(copy, 10)) removed = true;
      parts.push(copy);
    } else if (marker === 0xe1 || marker === 0xed) {
      removed = true; // XMP or Photoshop/IPTC block: drop it
    } else {
      parts.push(file.slice(pos, end));
    }
    pos = end;
  }
  return { blob: new Blob(parts, { type: file.type || 'image/jpeg' }), removed };
}

// Empties the GPS directory inside an EXIF block (in place). t = where the TIFF data starts.
function blankExifGps(b, t) {
  const le = str(b, t, 2) === 'II';
  const r16 = (i) => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
  const r32 = (i) => (le ? (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0
    : ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0);
  const ok = (i, n) => i >= t && i + n <= b.length;
  const ifd0 = t + r32(t + 4);
  if (!ok(ifd0, 2)) return false;
  const n0 = r16(ifd0);
  let gps = -1;
  for (let k = 0; k < n0; k++) {
    const e = ifd0 + 2 + k * 12;
    if (!ok(e, 12)) return false;
    if (r16(e) === 0x8825) gps = t + r32(e + 8);
  }
  if (gps < 0 || !ok(gps, 2)) return false;
  const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const n = r16(gps);
  for (let k = 0; k < n; k++) {
    const e = gps + 2 + k * 12;
    if (!ok(e, 12)) break;
    const bytes = (SIZE[r16(e + 2)] || 1) * r32(e + 4);
    if (bytes > 4) { const at = t + r32(e + 8); if (ok(at, bytes)) b.fill(0, at, at + bytes); }
    b.fill(0, e, e + 12);
  }
  b[gps] = 0; b[gps + 1] = 0; // GPS directory now has 0 entries
  return n > 0;
}

// ---------------------------------------------------------------- MP4 / MOV
export async function stripMp4(file) {
  // find the 'moov' box (the index of the file, where phones put location) by reading only box headers
  let off = 0, moov = null;
  while (off + 8 <= file.size) {
    const h = await u8(file, off, Math.min(file.size, off + 16));
    let size = ((h[0] << 24) | (h[1] << 16) | (h[2] << 8) | h[3]) >>> 0;
    const type = str(h, 4, 4);
    if (size === 1) size = Number((BigInt(((h[8] << 24) | (h[9] << 16) | (h[10] << 8) | h[11]) >>> 0) << 32n) + BigInt(((h[12] << 24) | (h[13] << 16) | (h[14] << 8) | h[15]) >>> 0));
    else if (size === 0) size = file.size - off;
    if (size < 8) break;
    if (type === 'moov') { moov = [off, off + size]; break; }
    off += size;
  }
  if (!moov || moov[1] > file.size || moov[1] - moov[0] > 32 * MB) return { blob: file, removed: false };
  const m = await u8(file, moov[0], moov[1]);
  const hits = walk(m, 8, m.length);
  if (!hits) return { blob: file, removed: false };
  return { blob: new Blob([file.slice(0, moov[0]), m, file.slice(moov[1])], { type: file.type || 'video/mp4' }), removed: true };
}

const be32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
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

function walk(b, start, end) {
  let hits = 0;
  for (const x of boxes(b, start, end)) {
    if (x.type === '©xyz') { b.fill(0, x.body, x.end); hits++; }            // ©xyz: "+12.3456+078.9012/"
    else if (x.type === 'loci') { b.fill(0, x.body + 4, x.end); hits++; }       // 3GPP location
    else if (x.type === 'meta') hits += meta(b, x);
    else if (CONTAINERS.has(x.type)) hits += walk(b, x.body, x.end);
  }
  return hits;
}

// Apple 'meta' box: a 'keys' list and an 'ilst' list of values; blank every value whose key mentions location
function meta(b, x) {
  // QuickTime meta has no version field; MP4 meta does. Tell them apart by where 'hdlr' sits.
  const body = str(b, x.body + 4, 4) === 'hdlr' ? x.body : x.body + 4;
  const kids = boxes(b, body, x.end);
  let hits = 0;
  const loc = new Set();
  const keys = kids.find((k) => k.type === 'keys');
  if (keys) {
    const n = be32(b, keys.body + 4);
    let p = keys.body + 8;
    for (let i = 1; i <= n && p + 8 <= keys.end; i++) {
      const size = be32(b, p);
      if (size < 8) break;
      if (/location/i.test(str(b, p + 8, size - 8))) loc.add(i);
      p += size;
    }
  }
  for (const k of kids) {
    if (k.type === 'ilst') {
      for (const item of boxes(b, k.body, k.end)) {
        const idx = be32(b, item.start + 4);
        if (loc.has(idx) || item.type === '©xyz') {
          for (const d of boxes(b, item.body, item.end)) if (d.type === 'data') { b.fill(0, d.body + 8, d.end); hits++; }
        }
      }
    } else if (k.type === 'udta') hits += walk(b, k.body, k.end);
  }
  return hits;
}
