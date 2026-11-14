/* aiyo! app offline support (v022).
   Keeps the app, its fonts, the district map and all guides on the phone, so the app opens and guides work without internet.
   Complaints themselves are never cached: /api/ always goes to the network. */
const VERSION = 'aiyo-app-033-1';
const SHELL = [
  './', 'app.css?v=0331', 'i18n.js?v=0331', 'app.js?v=0331', 'guides.json?v=033',
  'app-icon-180.png', 'app-icon-192.png', 'app-icon-512.png',
  '/map.js', '/evidence.js?v=032', '/site.webmanifest', '/favicon.ico', '/icon.svg',
  '/fonts/gemunu-libre-latin-wght-normal.woff2', '/fonts/gemunu-libre-latin-ext-wght-normal.woff2', '/fonts/gemunu-sinhala-app.woff2',
  '/fonts/anek-latin-trim.woff2', '/fonts/anek-latin-ext-trim.woff2', '/fonts/anek-tamil-app.woff2',
];

self.addEventListener('install', (e) => {
  // Cloudflare answers /app/index.html with a redirect to /app/, and browsers refuse a redirected answer when opening a page,
  // so every file is saved as a plain (non-redirected) copy
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => fetch(new Request(u, { cache: 'reload' })).then((res) => {
    if (!res.ok) throw new Error(u + ' ' + res.status);
    const clean = res.redirected ? new Response(res.body, { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
    return c.put(u, clean);
  })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('aiyo-app-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  // opening the app: the saved copy straight away (it works offline); updates arrive through a new service worker
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./').then((hit) => hit || fetch(req)).catch(() => caches.match('./')));
    return;
  }
  // everything else: saved copy first, then the network (and keep a copy of fonts/images seen later)
  e.respondWith(caches.match(req, { ignoreSearch: url.pathname.endsWith('.json') }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && /\.(woff2|png|svg|jpg)$/.test(url.pathname)) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  })));
});
