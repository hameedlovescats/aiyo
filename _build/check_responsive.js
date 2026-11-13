// Responsiveness check: opens each page type at many screen sizes in Edge and reports layout problems.
//   - text or controls that stick out past the screen edge (sideways scrolling / cut-off words)
//   - tap targets smaller than 32px (fingers miss them; 44px is the comfortable size)
//   - text smaller than 12px
//   - on the home page, also scrolls through the animated story and checks each step
// Writes a screenshot of every page at every size to _build\health\responsive\ for review.
// Run:  node D:\AIYO\_build\check_responsive.js [base url]      (default https://aiyo-lk.pages.dev)
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const BASE = (process.argv[2] || 'https://aiyo-lk.pages.dev').replace(/\/$/, '');
const OUT = path.join(__dirname, 'health', 'responsive');
fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[320, 640, 'small-phone'], [360, 780, 'android'], [390, 844, 'iphone'], [430, 932, 'big-phone'], [844, 390, 'phone-landscape'],
  [768, 1024, 'tablet'], [1024, 768, 'tablet-landscape'], [1280, 800, 'laptop'], [1920, 1080, 'desktop']];
const PAGES = [['/', 'home'], ['/guides', 'guides'], ['/guides/g07', 'guide'], ['/guides/g06', 'guide-on-hold'], ['/privacy', 'privacy'], ['/nope-404', '404']];

// runs inside the page: find problems in what's on screen right now
function audit() {
  const W = innerWidth, H = innerHeight, out = { over: [], small: [], tiny: [] };
  const vis = (el) => {
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.05) return false;
    if (el.closest('[aria-hidden="true"], .sr-only, [hidden], .skip, svg.defs')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const name = (el) => {
    const t = (el.innerText || el.getAttribute('aria-label') || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''} "${t}"`;
  };
  // 1. anything with its own text or a control that reaches past the left/right edge
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || /^(A|BUTTON|INPUT|SELECT|TEXTAREA|IMG|CANVAS)$/.test(el.tagName);
    if (!own) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) continue;
    if (r.right > W + 1 || r.left < -1) out.over.push(`${name(el)} x ${Math.round(r.left)}..${Math.round(r.right)} (screen ${W})`);
  }
  // 2. small tap targets
  for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, label.f-check, [role=button]')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) continue;
    // inline links inside a paragraph of text are fine by WCAG's exception
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.parentElement.closest('p, li') && !el.closest('nav')) continue;
    if (el.type === 'file') continue; // hidden behind the styled drop area
    if (r.width < 32 || r.height < 32) out.small.push(`${name(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  // 3. tiny text
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12) out.tiny.push(`${name(el)} ${fs}px`);
  }
  out.docWidth = document.documentElement.scrollWidth;
  return out;
}

(async () => {
  const b = await chromium.launch(process.env.EDGE === '0' ? {} : { channel: 'msedge', headless: true });
  const report = {};
  const add = (key, kind, items) => { for (const i of items) { (report[key] = report[key] || {})[kind] = report[key][kind] || new Set(); report[key][kind].add(i); } };
  for (const [w, h, label] of SIZES) {
    for (const motion of ['no-preference', 'reduce']) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: motion, bypassCSP: true,
        isMobile: w < 900 && h > w, hasTouch: w < 1100 });
      const p = await ctx.newPage();
      for (const [url, pname] of PAGES) {
        if (motion === 'reduce' && pname !== 'home') continue; // only the home page animates
        const key = `${pname} @ ${label} ${w}x${h}${motion === 'reduce' ? ' (reduced motion)' : ''}`;
        await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {});
        await p.waitForTimeout(pname === 'home' ? 1800 : 500);
        // walk down the page a screen at a time (the home story changes as you scroll)
        const total = await p.evaluate(() => document.documentElement.scrollHeight);
        const steps = pname === 'home' && motion !== 'reduce' ? Math.min(60, Math.ceil(total / (h * 0.5))) : Math.min(25, Math.ceil(total / h));
        for (let s = 0; s <= steps; s++) {
          await p.evaluate((y) => window.scrollTo(0, y), Math.round(s * (pname === 'home' && motion !== 'reduce' ? h * 0.5 : h)));
          await p.waitForTimeout(pname === 'home' && motion !== 'reduce' ? 220 : 60);
          const r = await p.evaluate(audit);
          add(key, 'sticks out past the screen edge', r.over);
          add(key, 'tap target under 32px', r.small);
          add(key, 'text under 12px', r.tiny);
          if (r.docWidth > w + 1) add(key, 'page scrolls sideways', [`page is ${r.docWidth}px wide on a ${w}px screen`]);
        }
        if (motion === 'no-preference') {
          await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
          await p.screenshot({ path: path.join(OUT, `${pname}-${label}.png`), fullPage: pname !== 'home' });
        }
      }
      await ctx.close();
    }
  }
  await b.close();
  let n = 0;
  const lines = [];
  for (const [key, kinds] of Object.entries(report)) {
    lines.push(`\n## ${key}`);
    for (const [kind, set] of Object.entries(kinds)) { lines.push(`  ${kind} (${set.size}):`); [...set].slice(0, 8).forEach((x) => lines.push('    - ' + x)); n += set.size; }
  }
  const text = `Responsiveness check of ${BASE} — ${new Date().toISOString().slice(0, 16)}\n${n ? n + ' findings' : 'no problems found'}` + lines.join('\n') + '\n';
  fs.writeFileSync(path.join(OUT, 'report.txt'), text);
  console.log(text);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
