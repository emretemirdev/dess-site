import { loadPosts, published } from './posts.js';
import { readLatest } from './_store.js';
import { logoSvg } from './_logo.js';
import { md, esc, plain, readMinutes } from '../lib/md.js';

// /blog ve /blog/:slug sayfalarını sunucuda HTML olarak üretir (vercel.json yönlendirir).
// Böylece arama motorları ve sosyal medya önizlemeleri yazıları tam olarak görür.

const trDate = (d) => { try { return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d + 'T12:00:00')); } catch { return d; } };

const CSS = `
:root{color-scheme:dark;--bg:#272A2B;--bg2:#1F2223;--ink:#F7F6F1;--mute:#A4A7A7;--y:#FBEB16;--line:#3B3F41}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.65 Poppins,system-ui,sans-serif;overflow-x:clip}
a{color:inherit}
::selection{background:var(--y);color:#000}
:focus-visible{outline:3px solid var(--y);outline-offset:3px;border-radius:4px}
.wrap{max-width:1240px;margin:0 auto;padding:0 max(5vw,18px)}
.btn{display:inline-flex;align-items:center;min-height:50px;padding:0 24px;border-radius:999px;font:600 16px/1 Poppins,sans-serif;text-decoration:none;border:1.5px solid var(--ink);color:var(--ink);transition:background .25s,color .25s}
.btn:hover{background:var(--ink);color:var(--bg)}
.btn.y{background:var(--y);border-color:var(--y);color:#1b1d1e}
.btn.y:hover{background:var(--ink);border-color:var(--ink)}
.btn.dark{background:var(--bg);border-color:var(--bg);color:var(--ink)}
.nav{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:28px;padding:14px max(5vw,18px);background:rgba(39,42,43,.85);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.mini{display:flex;align-items:center;gap:12px;text-decoration:none}.mini .mark{height:46px;width:14px;fill:var(--y)}.mini span{font:500 11px/1.25 Poppins,sans-serif;letter-spacing:.08em}
.nav ul{display:flex;gap:26px;list-style:none;margin:0 0 0 auto;padding:0}
.nav ul a{text-decoration:none;color:var(--mute);font-weight:500;font-size:15.5px}
.nav ul a:hover,.nav ul a[aria-current=page]{color:var(--ink)}
.nav .btn{min-height:44px}
.head{padding:clamp(60px,9vw,120px) 0 clamp(36px,5vw,60px)}
h1{margin:0;font:800 clamp(44px,7vw,96px)/1 Poppins,sans-serif;letter-spacing:-.04em;text-wrap:balance}
.lead{color:var(--mute);max-width:52ch;margin:18px 0 0;font-size:18px}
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
.back{display:inline-block;margin-bottom:28px;color:var(--mute);text-decoration:none;font-size:15px}.back:hover{color:var(--y)}
.ahead{max-width:900px;padding-top:clamp(50px,7vw,100px)}
.ahead h1{font-size:clamp(38px,5.6vw,76px);line-height:1.05;margin-top:10px}
.cover{margin:clamp(36px,5vw,60px) 0;border-radius:20px;overflow:hidden;aspect-ratio:16/8;background:#33373A}
.cover img{width:100%;height:100%;object-fit:cover;display:block}
.prose{max-width:720px;margin:0 auto;font-size:18.5px;line-height:1.8;color:#E4E1D7}
.prose h2{font:700 30px/1.2 Poppins,sans-serif;color:var(--ink);margin:2em 0 .6em;letter-spacing:-.02em}
.prose h3{font:700 22px/1.3 Poppins,sans-serif;color:var(--ink);margin:1.8em 0 .5em}
.prose p{margin:0 0 1.2em}
.prose a{color:var(--y);text-underline-offset:3px}
.prose strong{color:var(--ink)}
.prose ul,.prose ol{padding-left:1.2em;margin:0 0 1.3em}.prose li{margin-bottom:.4em}
.prose blockquote{margin:1.8em 0;padding:4px 0 4px 24px;border-left:4px solid var(--y);font:600 24px/1.45 Poppins,sans-serif;color:var(--ink)}
.prose img{max-width:100%;border-radius:14px;display:block}
.prose figure{margin:2em 0}.prose figcaption{font-size:14px;color:var(--mute);margin-top:10px}
.cta{max-width:720px;margin:60px auto 0;background:var(--y);color:#1b1d1e;border-radius:22px;padding:clamp(26px,4vw,40px);display:flex;flex-wrap:wrap;gap:18px 30px;align-items:center;justify-content:space-between}
.cta b{font:800 clamp(24px,2.6vw,32px)/1.15 Poppins,sans-serif;letter-spacing:-.02em;max-width:18ch}
.more{border-top:1px solid var(--line);margin-top:clamp(60px,8vw,110px);padding-top:clamp(40px,5vw,70px)}
.more h2{margin:0 0 30px;font:800 32px/1.1 Poppins,sans-serif}
.more .posts{grid-template-columns:repeat(2,minmax(0,1fr))}
footer{border-top:1px solid var(--line);padding:36px 0 50px;color:var(--mute);font-size:14.5px}
footer .wrap{display:flex;flex-wrap:wrap;gap:14px 30px;justify-content:space-between}
footer nav{display:flex;gap:22px;flex-wrap:wrap}footer a{text-decoration:none}footer a:hover{color:var(--y)}
@media(max-width:900px){.nav ul{display:none}.nav .btn{margin-left:auto}.posts,.more .posts{grid-template-columns:minmax(0,1fr)}.post.big{grid-template-columns:minmax(0,1fr);gap:0}.post.big .cv{margin-bottom:18px}}
`;

function shell({ title, desc, url, image, type = 'website', jsonld, body, ig }) {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<meta property="og:locale" content="tr_TR">
<meta property="og:site_name" content="Dess Creative &amp; Studio">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>
<body>
<header class="nav">
  <a class="mini" href="/" aria-label="Dess Creative & Studio ana sayfa">${logoSvg()}<span>CREATIVE<br>&amp; STUDIO</span></a>
  <ul><li><a href="/#isler">Çalışmalar</a></li><li><a href="/#hakkinda">Hakkında</a></li><li><a href="/#hizmetler">Hizmetler</a></li><li><a href="/blog" aria-current="page">Blog</a></li></ul>
  <a class="btn y" href="/#iletisim">Teklif al</a>
</header>
<main>${body}</main>
<footer><div class="wrap"><span>© ${new Date().getFullYear()} Dess Creative &amp; Studio, Şişli / İstanbul</span>
<nav><a href="https://www.instagram.com/${esc(ig)}/" target="_blank" rel="noopener">Instagram</a><a href="/">Ana sayfa</a><a href="/blog">Blog</a></nav></div></footer>
</body>
</html>`;
}

const card = (p, big = false) => `<a class="post${big ? ' big' : ''}" href="/blog/${esc(p.slug)}">
  <div class="cv">${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy">` : logoSvg()}</div>
  <div><span class="meta">${trDate(p.date)} · ${readMinutes(p.body)} dk okuma</span>
  <h2>${esc(p.title)}</h2>${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}</div></a>`;

export default async function handler(req, res) {
  const origin = `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  const slug = String(req.query.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  let posts = [], ig = 'desscreativeportfolyo';
  try {
    const [all, content] = await Promise.all([loadPosts(), readLatest('content/')]);
    posts = published(all);
    if (content?.contact?.instagram) ig = String(content.contact.instagram).replace(/^@/, '').replace(/[^\w.]/g, '') || ig;
  } catch (e) { console.error(e); }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');

  if (!slug) {
    const body = `<div class="wrap"><div class="head"><h1>Blog</h1><p class="lead">Sosyal medya, prodüksiyon ve marka iletişimi üzerine notlarımız.</p></div>
      ${posts.length ? `<div class="posts">${posts.map((p, i) => card(p, i === 0)).join('')}</div>` : '<p class="empty">İlk yazımız çok yakında burada.</p>'}</div>`;
    return res.status(200).send(shell({
      title: 'Blog | Dess Creative & Studio',
      desc: 'Dess Creative & Studio blogu: sosyal medya, fotoğraf ve video prodüksiyonu, marka iletişimi üzerine yazılar.',
      url: `${origin}/blog`, body, ig,
    }));
  }

  const i = posts.findIndex((p) => p.slug === slug);
  if (i < 0) {
    res.setHeader('Cache-Control', 'public, s-maxage=10');
    return res.status(404).send(shell({
      title: 'Yazı bulunamadı | Dess Creative & Studio', desc: 'Aradığınız yazı bulunamadı.', url: `${origin}/blog`, ig,
      body: `<div class="wrap"><div class="head"><h1>Yazı bulunamadı</h1><p class="lead">Bu yazı kaldırılmış ya da adresi değişmiş olabilir.</p><p style="margin-top:28px"><a class="btn y" href="/blog">Tüm yazılar</a></p></div></div>`,
    }));
  }
  const p = posts[i];
  const others = posts.filter((x) => x.slug !== slug).slice(0, 2);
  const desc = p.excerpt || plain(p.body).slice(0, 160);
  const url = `${origin}/blog/${p.slug}`;
  const body = `<article class="wrap">
    <div class="ahead"><a class="back" href="/blog">Tüm yazılar</a>
      <span class="meta" style="display:block">${trDate(p.date)} · ${readMinutes(p.body)} dk okuma</span>
      <h1>${esc(p.title)}</h1>${p.excerpt ? `<p class="lead">${esc(p.excerpt)}</p>` : ''}</div>
    ${p.cover ? `<div class="cover"><img src="${esc(p.cover)}" alt=""></div>` : '<div style="height:50px"></div>'}
    <div class="prose">${md(p.body)}</div>
    <div class="cta"><b>Markanız için birlikte çalışalım.</b><a class="btn dark" href="/#iletisim">Projenizi anlatın</a></div>
    ${others.length ? `<section class="more"><h2>Diğer yazılar</h2><div class="posts">${others.map((x) => card(x)).join('')}</div></section>` : ''}
  </article>`;
  return res.status(200).send(shell({
    title: `${p.title} | Dess Creative & Studio`, desc, url, image: p.cover, type: 'article', body, ig,
    jsonld: {
      '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: desc,
      datePublished: p.date, image: p.cover || undefined, mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'Dess Creative & Studio' },
      publisher: { '@type': 'Organization', name: 'Dess Creative & Studio' },
    },
  }));
}
