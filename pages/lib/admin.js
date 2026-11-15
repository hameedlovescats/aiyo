// Shared by the admin dashboard endpoints (v033). Admins see everything; team members see the overview and the queue.
import { json, currentUser, restJson } from './auth.js';

export async function who(request, env, need = 'admin') {
  const { user, cookies } = await currentUser(request, env);
  const ok = !!user && (need === 'team' ? (user.role === 'team' || user.role === 'admin') : user.role === 'admin');
  if (!ok) return { stop: json({ error: need === 'team' ? 'Only the aiyoo team can see this.' : 'Only an admin can see this.' }, user ? 403 : 401, cookies) };
  return { user, cookies };
}

export async function count(env, path) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}${path.includes('?') ? '&' : '?'}select=id`, {
    method: 'HEAD', headers: { apikey: env.SUPABASE_SECRET_KEY, prefer: 'count=exact', range: '0-0' },
  });
  return +((r.headers.get('content-range') || '').split('/')[1] || 0);
}

// sign-in details from Supabase Auth (last sign-in, how they sign in). The server-side key gives admin rights here.
export async function authUsers(env) {
  const out = [];
  for (let page = 1; page <= 10; page++) {
    const r = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=500`, { headers: { apikey: env.SUPABASE_SECRET_KEY } }).catch(() => null);
    if (!r || !r.ok) break;
    const j = await r.json().catch(() => ({}));
    const list = Array.isArray(j) ? j : j.users || [];
    out.push(...list);
    if (list.length < 500) break;
  }
  return out;
}
export const signin = (a) => {
  if (!a) return {};
  const provs = (a.app_metadata && (a.app_metadata.providers || [a.app_metadata.provider])) || [];
  return {
    last_sign_in_at: a.last_sign_in_at || null, confirmed: !!(a.email_confirmed_at || a.confirmed_at),
    methods: [...new Set(provs.filter(Boolean).map((p) => (p === 'google' ? 'Google' : p === 'email' ? 'Email' : p)))],
  };
};

// names for a list of account ids
export async function names(env, ids) {
  ids = [...new Set(ids.filter((x) => /^[0-9a-f-]{36}$/.test(String(x || ''))))];
  const map = {};
  if (!ids.length) return map;
  (await restJson(env, `profiles?id=in.(${ids.join(',')})&select=id,email,name,role`)).forEach((p) => { map[p.id] = { email: p.email, name: p.name || '', role: p.role }; });
  return map;
}

export const ACT_SEL = 'id,at,actor_id,actor_role,action,target_type,target_ref,detail,ip_hash,country,agent';
export const uuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(String(s || ''));
