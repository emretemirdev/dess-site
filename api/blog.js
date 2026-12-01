// /blog, /blog/:slug ve İngilizceleri /en/blog, /en/blog/:slug sayfalarını sunucuda üretir.
import { loadPosts, published, langOf } from './posts.js';
import { shell, loadContent, igHandle, originOf, sendHtml } from './_layout.js';
import { logoSvg } from './_logo.js';
import { md, esc, plain, readMinutes } from '../lib/md.js';
import { UI, PATHS, localize } from '../lib/i18n.js';
import { verifyPreview } from './_auth.js';
import { legalPage } from './_legal.js';

const CSS = `
.posts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px 28px;padding-bottom:clamp(80px,10vw,140px)}
.post{display:flex;flex-direction:column;text-decoration:none}
.post .cv{aspect-ratio:4/3;border-radius:16px;overflow:hidden;background:#33373A;margin-bottom:18px;display:grid;place-items:center}
.post .cv img{width:100%;height:100%;object-fit:cover;transition:transform .6s cubic-bezier(.2,.7,.1,1)}
.post:hover .cv img{transform:scale(1.04)}
.post .cv .mark{height:60%;width:auto;fill:#45494B}
.meta{font-size:14px;color:var(--mute)}
.post h2{margin:6px 0 8px;font:700 24px/1.25 Poppins,sans-serif;letter-spacing:-.015em;transition:color .2s}
.post:hover h2{color:var(--y)}
.post p{margin:0;color:#D0CDC3;font-size:16px}
.post.big{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:40px;align-items:center}
.post.big .cv{margin:0;aspect-ratio:16/10}
.post.big h2{font-size:clamp(30px,3.4vw,46px);line-height:1.1}
.empty{padding:60px 0 140px;color:var(--mute);font-size:18px}
article{padding-bottom:40px}
.ahead{max-width:900px;padding-top:clamp(50px,7vw,100px)}
.ahead h1{font-size:clamp(38px,5.6vw,76px);line-height:1.05;margin-top:10px}
.cover{margin:clamp(36px,5vw,60px) 0;border-radius:20px;overflow:hidden;aspect-ratio:16/8;background:#33373A}
.cover img{width:100%;height:100%;object-fit:cover;display:block}
article .prose{margin:0 auto}
article .cta{max-width:720px;margin:60px auto 0}
.more{border-top:1px solid var(--line);margin-top:clamp(60px,8vw,110px);padding-top:clamp(40px,5vw,70px)}
.more h2{margin:0 0 30px;font:800 32px/1.1 Poppins,sans-serif}
.more .posts{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:900px){.posts,.more .posts{grid-template-columns:minmax(0,1fr)}.post.big{grid-template-columns:minmax(0,1fr);gap:0}.post.big .cv{margin-bottom:18px}}
`;

export default async function handler(req, res) {
  if (req.query.page === 'legal') return legalPage(req, res);
  const preview = verifyPreview(req.query.preview);
  const lang = req.query.lang === 'en' ? 'en' : 'tr';
  const U = UI[lang], P = PATHS[lang];
  const origin = originOf(req);
  const slug = String(req.query.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const fmt = (d) => { try { return new Intl.DateTimeFormat(U.intl, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d + 'T12:00:00')); } catch { return d; } };
  let all = [], C = {};
  try { [all, C] = await Promise.all([loadPosts({ preview }), loadContent({ preview })]); all = published(all, { preview }); } catch (e) { console.error(e); }
  const SEO = (localize(C, lang).seo || {}).blog || {};
  const ig = igHandle(C);
  const posts = all.filter((p) => langOf(p) === lang);
  const card = (p, big = false) => `<a class="post${big ? ' big' : ''}" href="${P.post(esc(p.slug))}" data-cur="${U.read}">
  <div class="cv">${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy">` : logoSvg()}</div>
  <div><span class="meta">${fmt(p.date)} · ${readMinutes(p.body)} ${U.minRead}</span>
  <h2>${esc(p.title)}</h2>${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}</div></a>`;
  const base = { lang, origin, ig, css: CSS, current: 'blog', preview };

  if (!slug) {
    const body = `<div class="wrap"><div class="head"><h1>${U.blogTitle}</h1><p class="lead">${U.blogLead}</p></div>
      ${posts.length ? `<div class="posts">${posts.map((p, i) => card(p, i === 0)).join('')}</div>` : `<p class="empty">${U.blogEmpty}</p>`}</div>`;
    return sendHtml(res, 200, shell({ ...base, title: SEO.title || `${U.blogTitle} | Dess Creative & Studio`, desc: SEO.desc || U.blogDesc, image: SEO.image || undefined, url: origin + P.blog, alt: { tr: '/blog', en: '/en/blog' }, body }), 30, preview);
  }

  const p = all.find((x) => x.slug === slug);
  if (p && langOf(p) !== lang) { // yazı diğer dilde: doğru adrese yönlendir
    res.setHeader('Location', PATHS[langOf(p)].post(p.slug) + (preview ? `?preview=${encodeURIComponent(req.query.preview)}` : ''));
    return res.status(308).send('');
  }
  if (!p) {
    return sendHtml(res, 404, shell({
      ...base, title: `${U.postMissing} | Dess Creative & Studio`, desc: U.postMissingLead, url: origin + P.blog, alt: { tr: '/blog', en: '/en/blog' },
      body: `<div class="wrap"><div class="head"><h1>${U.postMissing}</h1><p class="lead">${U.postMissingLead}</p><p style="margin-top:28px"><a class="btn y" href="${P.blog}">${U.allPosts}</a></p></div></div>`,
    }), 10, preview);
  }
  const others = posts.filter((x) => x.slug !== slug).slice(0, 2);
  const desc = p.seoDesc || p.excerpt || plain(p.body).slice(0, 160);
  const url = origin + P.post(p.slug);
  const coverAbs = p.cover ? (p.cover.startsWith('/') ? origin + p.cover : p.cover) : undefined;
  const body = `<article class="wrap">
    <div class="ahead"><a class="back" href="${P.blog}">${U.allPosts}</a>
      <span class="meta" style="display:block">${fmt(p.date)} · ${readMinutes(p.body)} ${U.minRead}</span>
      <h1>${esc(p.title)}</h1>${p.excerpt ? `<p class="lead">${esc(p.excerpt)}</p>` : ''}</div>
    ${p.cover ? `<div class="cover"><img src="${esc(p.cover)}" alt=""></div>` : '<div style="height:50px"></div>'}
    <div class="prose">${md(p.body)}</div>
    <div class="cta"><b>${U.ctaPost}</b><a class="btn dark" href="${lang === 'en' ? '/en#iletisim' : '/#iletisim'}">${U.ctaBtn}</a></div>
    ${others.length ? `<section class="more"><h2>${U.more}</h2><div class="posts">${others.map((x) => card(x)).join('')}</div></section>` : ''}
  </article>`;
  return sendHtml(res, 200, shell({
    ...base, title: p.seoTitle || `${p.title} | Dess Creative & Studio`, desc, url, image: p.cover, type: 'article', body,
    alt: { [lang]: P.post(p.slug) },
    jsonld: {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: desc, inLanguage: lang,
      datePublished: p.date, image: coverAbs, mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'Dess Creative & Studio' },
      publisher: { '@type': 'Organization', name: 'Dess Creative & Studio' },
    },
  }), 30, preview);
}
