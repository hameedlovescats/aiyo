// A polite load test from this laptop (v030): many requests at once to the live site, then speed and errors.
// It can't create 100,000 real people (one laptop, one home connection), but it shows how Cloudflare copes with
// bursts and whether anything slows down. Run:  node _build\load_test.js
const B = process.env.BASE || 'https://aiyo-lk.pages.dev';
const PLAN = [
  ['home page', '/', 1500, 150],
  ['a guide page', '/guides/g01', 1000, 150],
  ['stylesheet + scripts', ['/styles.css?v=030', '/app.js?v=025', '/fab.js?v=030', '/app/app.js?v=030', '/app/guides.json?v=030'], 1500, 200],
  ['app sign-in check (/api/me, server code)', '/api/me', 400, 80],
];
async function run(name, paths, total, conc) {
  const list = Array.isArray(paths) ? paths : [paths];
  const times = []; let errors = 0, bytes = 0, i = 0;
  const codes = {};
  const t0 = Date.now();
  async function worker() {
    while (i < total) {
      const n = i++;
      const s = performance.now();
      try {
        const r = await fetch(B + list[n % list.length], { headers: { 'accept-encoding': 'gzip, br' } });
        const buf = await r.arrayBuffer();
        bytes += buf.byteLength;
        codes[r.status] = (codes[r.status] || 0) + 1;
        if (r.status >= 400) errors++;
      } catch (e) { errors++; codes.net = (codes.net || 0) + 1; }
      times.push(performance.now() - s);
    }
  }
  await Promise.all(Array.from({ length: conc }, worker));
  const secs = (Date.now() - t0) / 1000;
  times.sort((a, b) => a - b);
  const q = (p) => Math.round(times[Math.min(times.length - 1, Math.floor(times.length * p))]);
  console.log(`${name.padEnd(42)} ${total} requests, ${conc} at once: ${Math.round(total / secs)}/s, median ${q(0.5)} ms, 95% under ${q(0.95)} ms, slowest ${q(1)} ms, errors ${errors}, codes ${JSON.stringify(codes)}, ${(bytes / 1048576).toFixed(1)} MB`);
}
(async () => { for (const p of PLAN) await run(...p); })();
