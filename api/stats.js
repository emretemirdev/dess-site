// Ziyaretçi istatistikleri (giriş gerekli): Vercel Web Analytics API'sinden okunur.
// Gerekli ortam değişkeni: VERCEL_TOKEN (Vercel → Account Settings → Tokens).
// GET ?days=1|7|30 → { total, daily, pages, referrers, countries, devices }
import { requireAuth } from './_auth.js';

const API = 'https://api.vercel.com/v1/query/web-analytics/visits';
const PROJECT = () => process.env.STATS_PROJECT_ID || process.env.VERCEL_PROJECT_ID || 'prj_MuE10vaRpyU3b1pj14mOrQRpNLLE';
const TEAM = () => process.env.STATS_TEAM_ID || 'team_hz6w5uIiW19iUOUAu1UQ20vd';
const cache = new Map();

async function q(kind, params) {
  const u = new URL(`${API}/${kind}`);
  u.searchParams.set('projectId', PROJECT());
  u.searchParams.set('teamId', TEAM());
  for (const [k, v] of Object.entries(params)) if (v != null) u.searchParams.set(k, v);
  const r = await fetch(u, { headers: { authorization: `Bearer ${process.env.VERCEL_TOKEN}` } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j?.error?.message || `Vercel ${r.status}`), { status: r.status });
  return j.data;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!(await requireAuth(req, res))) return;
  if (!process.env.VERCEL_TOKEN) return res.status(200).json({ configured: false });
  const days = [1, 7, 30].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
  const key = String(days);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 5 * 60 * 1000) return res.status(200).json(hit.data);

  // İstanbul saatine göre gün başlangıcı
  const now = new Date();
  const ist = new Date(now.getTime() + 3 * 3600 * 1000);
  const startIst = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - (days - 1) * 86400000;
  const since = new Date(startIst - 3 * 3600 * 1000).toISOString();
  const until = now.toISOString();
  const range = { since, until };
  try {
    const [total, daily, pages, referrers, countries, devices] = await Promise.all([
      q('count', range),
      q('aggregate', { ...range, by: days === 1 ? 'hour' : 'day' }),
      q('aggregate', { ...range, by: 'requestPath', limit: 12 }),
      q('aggregate', { ...range, by: 'referrerHostname', limit: 8 }),
      q('aggregate', { ...range, by: 'country', limit: 8 }),
      q('aggregate', { ...range, by: 'deviceType', limit: 4 }),
    ]);
    const data = { configured: true, days, since, until, total, daily, pages, referrers, countries, devices, at: new Date().toISOString() };
    cache.set(key, { at: Date.now(), data });
    return res.status(200).json(data);
  } catch (e) {
    console.error(e);
    const msg = e.status === 403 || e.status === 401 ? 'Vercel erişim anahtarı (VERCEL_TOKEN) geçersiz ya da bu projeye yetkisi yok.' : e.message;
    return res.status(502).json({ error: 'İstatistikler alınamadı: ' + msg });
  }
}
