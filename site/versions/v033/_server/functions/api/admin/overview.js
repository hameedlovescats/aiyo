// GET /api/admin/overview: the numbers at the top of the dashboard (team and admins). Recent activity: admins only.
import { json, restJson, STATUSES } from '../../../lib/auth.js';
import { who, count, names, ACT_SEL } from '../../../lib/admin.js';

export async function onRequestGet({ request, env }) {
  const w = await who(request, env, 'team');
  if (w.stop) return w.stop;
  const { user, cookies } = w;
  const admin = user.role === 'admin';
  const since14 = new Date(Date.now() - 14 * 86400000).toISOString();
  const since1 = new Date(Date.now() - 86400000).toISOString();
  const [byStatus, recentRows, users, team, waitingNoFiles] = await Promise.all([
    Promise.all(STATUSES.map(async (s) => [s, await count(env, `complaints?status=eq.${s}`)])),
    restJson(env, `complaints?created_at=gte.${encodeURIComponent(since14)}&select=created_at,channel,evidence_basis&limit=5000`),
    count(env, 'profiles'),
    count(env, 'profiles?role=in.(team,admin)'),
    count(env, 'complaints?status=in.(new,reviewing)&evidence_basis=eq.statement_only'),
  ]);
  const status = Object.fromEntries(byStatus);
  // complaints per day, last 14 days (Sri Lanka time)
  const day = (iso) => new Date(new Date(iso).getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
  const days = [];
  for (let i = 13; i >= 0; i--) days.push({ day: day(new Date(Date.now() - i * 86400000).toISOString()), n: 0 });
  recentRows.forEach((r) => { const d = days.find((x) => x.day === day(r.created_at)); if (d) d.n++; });
  const out = {
    admin, status, total: Object.values(status).reduce((a, b) => a + b, 0), waiting: (status.new || 0) + (status.reviewing || 0), waiting_no_files: waitingNoFiles,
    last14: days, from_app: recentRows.filter((r) => r.channel === 'app').length, users, team,
  };
  if (admin) {
    out.actions_24h = await count(env, `activity_log?at=gte.${encodeURIComponent(since1)}`).catch(() => 0);
    const rows = await restJson(env, `activity_log?select=${ACT_SEL}&order=id.desc&limit=8`).catch(() => []);
    const who2 = await names(env, rows.flatMap((r) => [r.actor_id, r.target_type === 'user' ? r.target_ref : null]));
    out.recent = rows.map((r) => ({ ...r, actor: who2[r.actor_id] || null, target_user: r.target_type === 'user' ? who2[r.target_ref] || null : undefined }));
  }
  return json(out, 200, cookies);
}
