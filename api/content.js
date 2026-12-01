import { readLatest, writeVersion } from './_store.js';
import { requireAuth } from './_auth.js';

// Site içeriği: her kayıtta "content/" altına yeni sürüm yazılır, son 10 sürüm saklanır.
const PREFIX = 'content/';

function validate(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return 'İçerik bir nesne olmalı.';
  if (c.projects && !Array.isArray(c.projects)) return 'projects bir liste olmalı.';
  if (JSON.stringify(c).length > 500_000) return 'İçerik çok büyük.';
  return null;
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', req.query.fresh ? 'no-store' : 'public, s-maxage=5, stale-while-revalidate=60');
      return res.status(200).json((await readLatest(PREFIX)) || {});
    }
    if (req.method === 'POST') {
      if (!requireAuth(req, res)) return;
      const body = req.body;
      const err = validate(body);
      if (err) return res.status(400).json({ error: err });
      body.updatedAt = new Date().toISOString();
      await writeVersion(PREFIX, 'content.json', body);
      return res.status(200).json({ ok: true, updatedAt: body.updatedAt });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Desteklenmeyen istek' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Sunucu hatası: ' + (e.message || 'bilinmiyor') });
  }
}
