// v019 checks on a built folder (default: local server on :8719 serving D:\AIYO\deploy) or the live site.
//   node D:\AIYO\_build\test_v019.js [base-url]
const { chromium } = require('playwright-core');
const BASE = (process.argv[2] || 'http://127.0.0.1:8719').replace(/\/$/, '');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  let fails = 0;
  const ok = (n, pass, info = '') => { if (!pass) fails++; console.log(`${pass ? 'PASS' : 'FAIL'}  ${n}${info ? '  (' + info + ')' : ''}`); };
  for (const [name, vp] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/turnstile|challenges\.cloudflare|Content Security|favicon/i.test(m.text())) errs.push(m.text()); });
    const ts = [];
    p.on('request', (r) => { if (/challenges\.cloudflare\.com/.test(r.url())) ts.push(r.url()); });
    await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    // the headline should be visible before the animation scripts finish
    const h1op = await p.$eval('#story-h', (el) => getComputedStyle(el).opacity);
    ok(`${name}: headline visible at first paint`, +h1op > 0.5, 'opacity ' + h1op);
    await p.waitForLoadState('load');
    await p.waitForTimeout(2500);
    ok(`${name}: bot check NOT loaded at the top of the page`, ts.length === 0, ts.length + ' requests');
    const cc = await p.$eval('.cc', (el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: innerWidth - r.right, b: innerHeight - r.bottom, h: el.hidden }; }).catch(() => null);
    ok(`${name}: cookie notice at bottom centre`, cc && !cc.h && Math.abs(cc.l - cc.r) < 2 && cc.b >= 12 && cc.b <= 30, JSON.stringify(cc));
    await p.screenshot({ path: `D:/AIYO/_build/v019-${name}-top.png` });
    const fonts = await p.evaluate(async () => {
      await document.fonts.load('800 40px "Anek Tamil"', 'நாளைக்கு வாங்க');
      await document.fonts.load('800 40px "Gemunu"', 'හෙට එන්න');
      await document.fonts.load('600 18px "Anek"', 'Anek');
      const got = [];
      document.fonts.forEach((f) => { if (f.status === 'loaded') got.push(f.family + ' ' + f.weight); });
      // a letter missing from the font would make the browser draw it in a fallback font: compare widths
      const c = document.createElement('canvas').getContext('2d');
      const w = (font, t) => { c.font = font; return c.measureText(t).width; };
      return { got, ta: [w('800 40px "Anek Tamil", monospace', 'நாளைக்கு வாங்க'), w('800 40px monospace', 'நாளைக்கு வாங்க')],
        si: [w('800 40px "Gemunu", monospace', 'හෙට එන්න'), w('800 40px monospace', 'හෙට එන්න')] };
    });
    ok(`${name}: Tamil font draws the site's Tamil`, fonts.got.some((f) => /Anek Tamil/.test(f)) && Math.abs(fonts.ta[0] - fonts.ta[1]) > 1, JSON.stringify(fonts.ta));
    ok(`${name}: Sinhala font draws the site's Sinhala`, Math.abs(fonts.si[0] - fonts.si[1]) > 1, JSON.stringify(fonts.si));
    // close the cookie notice, then go to the form: the bot check should load now
    await p.click('.cc [data-cc="no"]');
    await p.evaluate(() => document.querySelector('#send').scrollIntoView());
    await p.waitForTimeout(3500);
    ok(`${name}: bot check loads when the form is near`, ts.length > 0, ts.length + ' requests');
    await p.screenshot({ path: `D:/AIYO/_build/v019-${name}-form.png` });
    // the Tamil and Sinhala lines in the story
    for (const sel of ['.m-local[lang="ta"]', '.fw[lang="ta"]', '[lang="si"]']) {
      const el = await p.$(sel);
      if (!el) continue;
      const txt = (await el.textContent()).trim().slice(0, 24);
      const box = await el.boundingBox();
      ok(`${name}: ${sel} present`, !!txt, txt + (box ? ` ${Math.round(box.width)}x${Math.round(box.height)}` : ''));
    }
    ok(`${name}: no script errors`, errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // one guide page
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const r = await p.goto(BASE + '/guides/g04.html', { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  ok('guide page loads', r.status() === 200 && /aiyo! guides/.test(await p.title()), await p.title());
  ok('guide page: no script errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
  await b.close();
  console.log(fails ? `${fails} failed` : 'all passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
