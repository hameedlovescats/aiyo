// /admin (v033): a short address for the admin dashboard, which lives inside the app (sign-in and role checks happen there)
export function onRequest() {
  return new Response(null, { status: 302, headers: { location: '/app/#/admin', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}
