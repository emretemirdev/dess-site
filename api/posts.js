import { readLatest, writeVersion } from './_store.js';
import { requireAuth, sessionUser, verifyPreview, issuePreview } from './_auth.js';
import { versionList, readVersion } from './content.js';
import { logAction } from './_log.js';
import SEED from './_seed-posts.js';

// Blog yazıları: "posts/" altına sürümlü kaydedilir.
// GET                 → yayındaki yazılar (gövdesiz), yeniden eskiye. ?lang=tr|en ile filtrelenir.
// GET ?all=1          → (giriş) taslaklar dahil tüm yazılar, gövdeleriyle
// GET ?preview=…      → önizleme taslağındaki yazılar
// GET ?versions=1 / ?version=<id> → (giriş) kayıt geçmişi
// POST / POST ?draft=1 → (giriş) kaydet / önizleme taslağı
// Zamanlı yayın: "Yayında" işaretli ama tarihi ileride olan yazı, o gün (İstanbul saatiyle) kendiliğinden görünür.
const PREFIX = 'posts/';
const DRAFT = 'draftposts/';

const slugify = (t) => String(t || '').toLowerCase()
  .replace(/[çğıöşüâî]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' }[c]))
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

export const todayIst = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

// Depoda hiç kayıt yoksa ilk yazılar (_seed-posts.js) gösterilir.
export async function loadPosts({ preview = false } = {}) {
  const d = (preview && (await readLatest(DRAFT))) || (await readLatest(PREFIX));
  return Array.isArray(d?.posts) ? d.posts : SEED;
}
export const langOf = (p) => (p.lang === 'en' ? 'en' : 'tr');
export const isLive = (p) => p.status === 'published' && String(p.date) <= todayIst();
export const published = (ps, { preview = false } = {}) => ps
  .filter((p) => p.slug && p.title && (preview || isLive(p)))
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));

function clean(posts) {
  const seen = new Set();
  return posts.map((p, i) => {
    let slug = slugify(p.slug || p.title) || `yazi-${i + 1}`;
    while (seen.has(slug)) slug += '-2';
    seen.add(slug);
    return {
      id: String(p.id || slug),
      slug,
      title: String(p.title || '').slice(0, 200),
      date: /^\d{4}-\d{2}-\d{2}$/.test(p.date) ? p.date : todayIst(),
      lang: p.lang === 'en' ? 'en' : 'tr',
      status: p.status === 'published' ? 'published' : 'draft',
      cover: /^(https:\/\/|\/(?!\/))/.test(p.cover || '') ? p.cover : '',
      excerpt: String(p.excerpt || '').slice(0, 400),
      seoTitle: String(p.seoTitle || '').slice(0, 120),
      seoDesc: String(p.seoDesc || '').slice(0, 300),
      body: String(p.body || ''),
    };
  });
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
      if (req.query.all) {
        if (await sessionUser(req)) {
          res.setHeader('Cache-Control', 'no-store');
          return res.status(200).json({ posts: await loadPosts(), today: todayIst() });
        }
      }
      const preview = !!(req.query.preview && verifyPreview(req.query.preview));
      const all = await loadPosts({ preview });
      const limit = Math.min(50, Number(req.query.limit) || 50);
      const lang = req.query.lang === 'en' ? 'en' : req.query.lang === 'tr' ? 'tr' : null;
      res.setHeader('Cache-Control', preview ? 'no-store' : 'public, s-maxage=10, stale-while-revalidate=120');
      return res.status(200).json({
        posts: published(all, { preview }).filter((p) => !lang || langOf(p) === lang).slice(0, limit).map(({ body, ...p }) => p),
      });
    }
    if (req.method === 'POST') {
      const user = await requireAuth(req, res);
      if (!user) return;
      const posts = req.body?.posts;
      if (!Array.isArray(posts)) return res.status(400).json({ error: 'posts bir liste olmalı.' });
      const data = { posts: clean(posts), updatedAt: new Date().toISOString(), updatedBy: user.name };
      if (JSON.stringify(data).length > 3_000_000) return res.status(413).json({ error: 'Yazılar çok büyük.' });
      if (req.query.draft) {
        await writeVersion(DRAFT, `by_${user.id}.json`, data, 3);
        return res.status(200).json({ ok: true, preview: issuePreview() });
      }
      await writeVersion(PREFIX, `by_${user.id}.json`, data, 20);
      await logAction(user, 'Blog yazılarını kaydetti');
      return res.status(200).json({ ok: true, posts: data.posts });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Desteklenmeyen istek' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Sunucu hatası: ' + (e.message || 'bilinmiyor') });
  }
}
