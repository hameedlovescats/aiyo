// Captures the animated home page at one screen size every half-screen of scrolling, for visual review.
// node frames.js <url> <w> <h> <outdir> [stepFraction] [maxFrames]
const { chromium } = require('playwright-core');
const fs = require('fs');
const [url, w, h, out, frac = '0.5', max = '80'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, isMobile: +w < 900 && +h > +w, hasTouch: +w < 1100 });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1800);
  const total = await p.evaluate(() => document.documentElement.scrollHeight);
  let n = 0;
  for (let y = 0; y < total && n < +max; y += Math.round(+h * +frac), n++) {
    await p.evaluate((yy) => window.scrollTo(0, yy), y);
    await p.waitForTimeout(450);
    await p.screenshot({ path: `${out}/f${String(n).padStart(3, '0')}.png` });
  }
  console.log('frames', n, 'page height', total);
  await b.close();
})();
