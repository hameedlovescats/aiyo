// Runs in front of every /api call (v030). Static pages never come through here.
// - any unexpected error becomes a plain JSON reply (never a stack trace or a Cloudflare error page)
// - small requests stay small: only the complaint form may send a large body
// - every API reply is marked: don't sniff, don't cache, don't embed on other sites
const LIMIT = 64 * 1024;

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  const len = +request.headers.get('content-length') || 0;
  if (url.pathname !== '/api/complaint' && len > LIMIT) return reply({ error: 'That request is too large.' }, 413);
  let res;
  try {
    res = await next();
  } catch (e) {
    console.log('api error', url.pathname, String(e && e.message || e).slice(0, 200));
    return reply({ error: 'Something went wrong on our side. Please try again in a minute.' }, 500);
  }
  res = new Response(res.body, res);
  res.headers.set('x-content-type-options', 'nosniff');
  if (!res.headers.has('cache-control')) res.headers.set('cache-control', 'no-store');
  if (!res.headers.has('cross-origin-resource-policy')) res.headers.set('cross-origin-resource-policy', 'same-origin');
  res.headers.set('x-robots-tag', 'noindex');
  return res;
}

function reply(body, status) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}
