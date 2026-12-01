// Görsel ve video kütüphanesi (giriş gerekli).
// GET              → yüklenen tüm dosyalar; her birinin sitede kullanılıp kullanılmadığı
// POST {data,name} → tarayıcıda küçültülmüş görseli (base64) yükler (4 MB'a kadar)
// POST ?client=1   → büyük dosyalar (video) için doğrudan depoya yükleme izni üretir (Vercel Blob client upload)
// DELETE {url}     → dosyayı siler (kullanılıyorsa force:true ister)
import { put, list, del } from '@vercel/blob';
import { handleUpload } from '@vercel/blob/client';
import { requireAuth } from './_auth.js';
import { readLatest } from './_store.js';
import { logAction } from './_log.js';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const slugName = (s) => String(s || 'gorsel').toLowerCase()
  .replace(/[çğıöşüâî]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' }[c]))
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'gorsel';

async function usedText() {
  const [c, p, dc, dp] = await Promise.all([readLatest('content/'), readLatest('posts/'), readLatest('draft/'), readLatest('draftposts/')]);
  return JSON.stringify([c, p, dc, dp]);
}

export default async function handler(req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'POST' && req.query.client) {
      const user = await requireAuth(req, res);
      if (!user) return;
      const json = await handleUpload({
        body: req.body,
        request: req,
        onBeforeGenerateToken: async (pathname) => {
          if (!/^uploads\//.test(pathname)) throw new Error('Geçersiz dosya yolu.');
          return {
            allowedContentTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp'],
            maximumSizeInBytes: 300 * 1024 * 1024,
            addRandomSuffix: true,
            tokenPayload: user.id,
          };
        },
      });
      await logAction(user, 'Büyük dosya yükledi');
      return res.status(200).json(json);
    }

    const user = await requireAuth(req, res);
    if (!user) return;

    if (req.method === 'GET') {
      const blobs = [];
      let cursor;
      do { const r = await list({ prefix: 'uploads/', cursor, limit: 1000 }); blobs.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined; } while (cursor);
      const used = await usedText();
      blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      return res.status(200).json({
        files: blobs.map((b) => ({ url: b.url, pathname: b.pathname, size: b.size, at: b.uploadedAt, used: used.includes(b.url) })),
      });
    }

    if (req.method === 'POST') {
      const { data, name } = req.body || {};
      const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(data || ''));
      if (!m) return res.status(400).json({ error: 'Geçerli bir JPG, PNG veya WEBP görsel gönderin.' });
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 4 * 1024 * 1024) return res.status(413).json({ error: 'Görsel 4 MB sınırını aşıyor.' });
      const blob = await put(`uploads/${slugName(name)}.${TYPES[m[1]]}`, buf, { access: 'public', addRandomSuffix: true, contentType: m[1] });
      await logAction(user, `Görsel yükledi (${slugName(name)})`);
      return res.status(200).json({ url: blob.url });
    }

    if (req.method === 'DELETE') {
      const url = String(req.body?.url || '');
      if (!url) return res.status(400).json({ error: 'Dosya belirtilmedi.' });
      const { blobs } = await list({ prefix: 'uploads/', limit: 1000 });
      const hit = blobs.find((b) => b.url === url);
      if (!hit) return res.status(404).json({ error: 'Dosya bulunamadı.' });
      if (!req.body?.force && (await usedText()).includes(url)) return res.status(409).json({ error: 'Bu dosya sitede kullanılıyor.' });
      await del(url);
      await logAction(user, `Dosya sildi (${hit.pathname.replace('uploads/', '')})`);
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Desteklenmeyen istek' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Sunucu hatası: ' + (e.message || 'bilinmiyor') });
  }
}
