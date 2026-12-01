import { readLatest, writeVersion, versions } from './_store.js';
import { requireAuth, issuePreview, verifyPreview, loadUsers, OWNER } from './_auth.js';
import { logAction } from './_log.js';

// Site içeriği: her kayıtta "content/" altına yeni sürüm yazılır, son 20 sürüm saklanır.
// GET                    → yayındaki içerik (herkese açık)
// GET ?preview=anahtar   → önizleme taslağı (panelden "Önizle")
// GET ?versions=1        → (giriş) kayıt geçmişi: [{ id, at, by }]
// GET ?version=<id>      → (giriş) eski bir sürümün içeriği
// POST                   → (giriş) kaydet
// POST ?draft=1          → (giriş) önizleme taslağı kaydet, önizleme anahtarı döndür
const PREFIX = 'content/';
const DRAFT = 'draft/';

function validate(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return 'İçerik bir nesne olmalı.';
  if (c.projects && !Array.isArray(c.projects)) return 'projects bir liste olmalı.';
  if (JSON.stringify(c).length > 800_000) return 'İçerik çok büyük.';
  return null;
}

// Sürüm listesi: dosya adındaki "by_<kullanıcı>" kısmından kaydedeni bulur.
export async function versionList(prefix) {
  const [vs, users] = await Promise.all([versions(prefix), loadUsers()]);
  const names = Object.fromEntries([[OWNER.id, OWNER.name], ...users.map((u) => [u.id, u.name])]);
  return vs.map((b) => { const m = b.pathname.match(/by_([a-z0-9]+)/); return { id: b.pathname, at: b.uploadedAt, by: m ? names[m[1]] || 'Silinmiş kullanıcı' : '' }; });
}
export async function readVersion(prefix, id) {
  const b = (await versions(prefix)).find((x) => x.pathname === id);
  if (!b) return null;
  const r = await fetch(b.url, { cache: 'no-store' });
  return r.ok ? r.json() : null;
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      if (req.query.versions || req.query.version) {
        if (!(await requireAuth(req, res))) return;
        res.setHeader('Cache-Control', 'no-store');
        if (req.query.versions) return res.status(200).json({ versions: await versionList(PREFIX) });
        const v = await readVersion(PREFIX, String(req.query.version));
        return v ? res.status(200).json(v) : res.status(404).json({ error: 'Sürüm bulunamadı.' });
      }
      if (req.query.preview && verifyPreview(req.query.preview)) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).json((await readLatest(DRAFT)) || (await readLatest(PREFIX)) || {});
      }
      res.setHeader('Cache-Control', req.query.fresh ? 'no-store' : 'public, s-maxage=5, stale-while-revalidate=60');
      return res.status(200).json((await readLatest(PREFIX)) || {});
    }
    if (req.method === 'POST') {
      const user = await requireAuth(req, res);
      if (!user) return;
      const body = req.body;
      const err = validate(body);
      if (err) return res.status(400).json({ error: err });
      body.updatedAt = new Date().toISOString();
      body.updatedBy = user.name;
      if (req.query.draft) {
        await writeVersion(DRAFT, `by_${user.id}.json`, body, 3);
        return res.status(200).json({ ok: true, preview: issuePreview() });
      }
      await writeVersion(PREFIX, `by_${user.id}.json`, body, 20);
      await logAction(user, 'Site içeriğini kaydetti');
      return res.status(200).json({ ok: true, updatedAt: body.updatedAt });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Desteklenmeyen istek' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Sunucu hatası: ' + (e.message || 'bilinmiyor') });
  }
}
