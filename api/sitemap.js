import { loadPosts, published } from './posts.js';

export default async function handler(req, res) {
  const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  let posts = [];
  try { posts = published(await loadPosts()); } catch (e) { console.error(e); }
  const urls = [
    { loc: `${origin}/`, pri: '1.0' },
    { loc: `${origin}/blog`, pri: '0.8' },
    ...posts.map((p) => ({ loc: `${origin}/blog/${p.slug}`, lastmod: p.date, pri: '0.7' })),
  ];
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.pri}</priority></url>`).join('\n')}
</urlset>`);
}
