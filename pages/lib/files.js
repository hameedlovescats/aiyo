// What is this file really? (v030)
// The browser says what type a file is, but anyone can lie about that (an HTML page renamed photo.jpg).
// We look at the first bytes of the file itself and only accept what we can recognise.
// Returns { kind: 'photo' | 'video' | 'audio' | 'document', mime, ext } or null.

const str = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));

export async function sniff(file) {
  const b = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  if (b.length < 8) return null;
  const a4 = str(b, 0, 4);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: 'photo', mime: 'image/jpeg', ext: 'jpg' };
  if (b[0] === 0x89 && str(b, 1, 3) === 'PNG') return { kind: 'photo', mime: 'image/png', ext: 'png' };
  if (str(b, 0, 6) === 'GIF87a' || str(b, 0, 6) === 'GIF89a') return { kind: 'photo', mime: 'image/gif', ext: 'gif' };
  if (a4 === 'RIFF' && str(b, 8, 4) === 'WEBP') return { kind: 'photo', mime: 'image/webp', ext: 'webp' };
  if (a4 === 'RIFF' && str(b, 8, 4) === 'WAVE') return { kind: 'audio', mime: 'audio/wav', ext: 'wav' };
  if (a4 === 'RIFF' && str(b, 8, 4) === 'AVI ') return { kind: 'video', mime: 'video/x-msvideo', ext: 'avi' };
  if (str(b, 4, 4) === 'ftyp') {
    const brand = str(b, 8, 4);
    if (/^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/.test(brand)) return { kind: 'photo', mime: 'image/heic', ext: 'heic' };
    if (/^(avif|avis)$/.test(brand)) return { kind: 'photo', mime: 'image/avif', ext: 'avif' };
    if (/^(M4A |M4B |F4A )$/.test(brand)) return { kind: 'audio', mime: 'audio/mp4', ext: 'm4a' };
    if (brand === 'qt  ') return { kind: 'video', mime: 'video/quicktime', ext: 'mov' };
    if (/^3g/.test(brand)) return { kind: 'video', mime: 'video/3gpp', ext: '3gp' };
    return { kind: 'video', mime: 'video/mp4', ext: 'mp4' };
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { kind: 'video', mime: 'video/webm', ext: 'webm' };
  if (a4 === 'OggS') return { kind: 'audio', mime: 'audio/ogg', ext: 'ogg' };
  if (a4 === 'fLaC') return { kind: 'audio', mime: 'audio/flac', ext: 'flac' };
  if (str(b, 0, 5) === '#!AMR') return { kind: 'audio', mime: 'audio/amr', ext: 'amr' };
  if (str(b, 0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return { kind: 'audio', mime: 'audio/mpeg', ext: 'mp3' };
  if (str(b, 0, 5) === '%PDF-') return { kind: 'document', mime: 'application/pdf', ext: 'pdf' };
  if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) return { kind: 'document', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ext: 'docx' };
  if (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) return { kind: 'document', mime: 'application/msword', ext: 'doc' };
  return null;
}
