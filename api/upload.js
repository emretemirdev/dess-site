import { put } from '@vercel/blob';
import { requireAuth } from './_auth.js';

// Panel görseli tarayıcıda küçültüp (en fazla ~2400px) base64 olarak gönderir.
// Vercel fonksiyonlarında istek gövdesi sınırı 4,5 MB olduğu için 4 MB üstü reddedilir.
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Yalnızca POST' });
  if (!requireAuth(req, res)) return;
  try {
    const { data, name } = req.body || {};
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(String(data || ''));
    if (!m) return res.status(400).json({ error: 'Geçerli bir JPG, PNG veya WEBP görsel gönderin.' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 4 * 1024 * 1024) return res.status(413).json({ error: 'Görsel 4 MB sınırını aşıyor.' });
    const slug = String(name || 'gorsel').toLowerCase()
      .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]))
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'gorsel';
    const blob = await put(`uploads/${slug}.${TYPES[m[1]]}`, buf, {
      access: 'public',
      addRandomSuffix: true,
      contentType: m[1],
    });
    return res.status(200).json({ url: blob.url });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Yükleme başarısız: ' + (e.message || 'bilinmiyor') });
  }
}
