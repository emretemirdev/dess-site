import { loadPosts, published, langOf } from './posts.js';
import { loadContent, originOf } from './_layout.js';
import { PATHS } from '../lib/i18n.js';

export default async function handler(req, res) {
  const origin = originOf(req);
  let posts = [], projects = [];
  try {
    const [ps, C] = await Promise.all([loadPosts(), loadContent()]);
    posts = published(ps);
    projects = (C.projects || []).map((p) => String(p.id || '').toLowerCase().replace(/[^a-z0-9-]/g, '')).filter(Boolean);
  } catch (e) { console.error(e); }
  const pair = (tr, en, pri) => [
    { loc: origin + tr, pri, alt: { tr, en } },
    { loc: origin + en, pri, alt: { tr, en } },
  ];
  const urls = [
    ...pair('/', '/en', '1.0'),
    ...pair('/isler', '/en/work', '0.9'),
    ...projects.flatMap((id) => pair(PATHS.tr.work(id), PATHS.en.work(id), '0.8')),
    ...pair('/blog', '/en/blog', '0.7'),
    ...posts.map((p) => ({ loc: origin + PATHS[langOf(p)].post(p.slug), lastmod: p.date, pri: '0.7' })),
    ...pair('/kvkk', '/en/privacy', '0.2'),
  ];
  const alt = (a) => (a ? Object.entries(a).map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${origin + h}"/>`).join('') : '');
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}${alt(u.alt)}<priority>${u.pri}</priority></url>`).join('\n')}
</urlset>`);
}
