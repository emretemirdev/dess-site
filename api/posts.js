import { readLatest, writeVersion } from './_store.js';
import { requireAuth, verifyToken } from './_auth.js';
import SEED from './_seed-posts.js';

// Blog yazıları: "posts/" altına sürümlü kaydedilir.
// GET            → yayındaki yazıların listesi (içerik gövdesi olmadan), yeniden eskiye
// GET ?all=1     → (giriş yapılmışsa) taslaklar dahil tüm yazılar, gövdeleriyle
// POST           → (giriş yapılmışsa) tüm yazı listesini kaydeder
const PREFIX = 'posts/';

const slugify = (t) => String(t || '').toLowerCase()
  .replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]))
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

// Depoda hiç kayıt yoksa ilk yazılar (_seed-posts.js) gösterilir.
export async function loadPosts() {
  const d = await readLatest(PREFIX);
  return Array.isArray(d?.posts) ? d.posts : SEED;
}
export const langOf = (p) => (p.lang === 'en' ? 'en' : 'tr');
export const published = (ps) => ps
  .filter((p) => p.status === 'published' && p.slug && p.title)
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const all = await loadPosts();
      const h = req.headers.authorization || '';
      if (req.query.all && verifyToken(h.startsWith('Bearer ') ? h.slice(7) : '')) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).json({ posts: all });
      }
      const limit = Math.min(50, Number(req.query.limit) || 50);
      const lang = req.query.lang === 'en' ? 'en' : req.query.lang === 'tr' ? 'tr' : null;
      res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=120');
      return res.status(200).json({
        posts: published(all).filter((p) => !lang || langOf(p) === lang).slice(0, limit).map(({ body, ...p }) => p),
      });
    }
    if (req.method === 'POST') {
      if (!requireAuth(req, res)) return;
      const posts = req.body?.posts;
      if (!Array.isArray(posts)) return res.status(400).json({ error: 'posts bir liste olmalı.' });
      const seen = new Set();
      const clean = posts.map((p, i) => {
        let slug = slugify(p.slug || p.title) || `yazi-${i + 1}`;
        while (seen.has(slug)) slug += '-2';
        seen.add(slug);
        return {
          id: String(p.id || slug),
          slug,
          title: String(p.title || '').slice(0, 200),
          date: /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : new Date().toISOString().slice(0, 10),
          lang: p.lang === 'en' ? 'en' : 'tr',
          status: p.status === 'published' ? 'published' : 'draft',
          cover: /^(https:\/\/|\/(?!\/))/.test(p.cover || '') ? p.cover : '',
          excerpt: String(p.excerpt || '').slice(0, 400),
          body: String(p.body || ''),
        };
      });
      const data = { posts: clean, updatedAt: new Date().toISOString() };
      if (JSON.stringify(data).length > 3_000_000) return res.status(413).json({ error: 'Yazılar çok büyük.' });
      await writeVersion(PREFIX, 'posts.json', data);
      return res.status(200).json({ ok: true, posts: clean });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Desteklenmeyen istek' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Sunucu hatası: ' + (e.message || 'bilinmiyor') });
  }
}
