// Draws the share-preview image and the tab icons into the site folder, using Edge on this laptop.
//   site/og.jpg (1200x630, small enough for WhatsApp previews)  site/apple-touch-icon.png (180)  site/icon-192.png  site/icon-512.png  site/favicon.ico (16+32+48)
// The icon artwork is site/icon.svg; the preview artwork is _build/art/og.html.
// Run:  node D:\AIYO\_build\make_art.js        (optional: AIYO_SITE / EDGE=0 to use bundled Chromium)
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const SITE = process.env.AIYO_SITE || path.join(__dirname, '..', 'site');
const ART = path.join(__dirname, 'art');
const url = (p) => 'file:///' + p.replace(/\\/g, '/');

(async () => {
  const b = await chromium.launch(process.env.EDGE === '0' ? {} : { channel: 'msedge', headless: true });
  const shot = async (file, w, h, out, scale = 1, type = 'png') => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    const p = await ctx.newPage();
    await p.goto(url(file));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(200);
    const buf = await p.screenshot(type === 'jpeg' ? { type, quality: 86 } : { type, omitBackground: true });
    await ctx.close();
    if (out) fs.writeFileSync(out, buf);
    return buf;
  };
  await shot(path.join(ART, 'og.html'), 1200, 630, path.join(SITE, 'og.jpg'), 1, 'jpeg');

  // icons: draw the SVG at each size on a page of exactly that size
  const svg = fs.readFileSync(path.join(SITE, 'icon.svg'), 'utf8');
  const page = (s, square) => {
    const f = path.join(ART, `_icon${s}.html`);
    const art = square ? svg.replace('rx="14"', 'rx="0"') : svg; // iOS rounds the corners itself
    fs.writeFileSync(f, `<!doctype html><style>html,body{margin:0;width:${s}px;height:${s}px;background:transparent}svg{display:block;width:${s}px;height:${s}px}</style>${art}`);
    return f;
  };
  const ico = [];
  for (const [s, name, square] of [[180, 'apple-touch-icon.png', true], [192, 'icon-192.png'], [512, 'icon-512.png'], [16], [32], [48]]) {
    const buf = await shot(page(s, square), s, s, name ? path.join(SITE, name) : null);
    if (!name) ico.push([s, buf]);
    fs.unlinkSync(path.join(ART, `_icon${s}.html`));
  }
  await b.close();

  // favicon.ico: an ICO file can hold PNG images directly
  const head = Buffer.alloc(6 + 16 * ico.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
  let off = head.length;
  ico.forEach(([s, png], i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(png.length, e + 8); head.writeUInt32LE(off, e + 12);
    off += png.length;
  });
  fs.writeFileSync(path.join(SITE, 'favicon.ico'), Buffer.concat([head, ...ico.map(([, p]) => p)]));
  for (const f of ['og.jpg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'favicon.ico']) {
    console.log(f.padEnd(22), fs.statSync(path.join(SITE, f)).size, 'bytes');
  }
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
