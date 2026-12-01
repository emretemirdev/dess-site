// /isler (tüm işler), /isler/:slug (proje sayfası) ve İngilizceleri /en/work, /en/work/:slug.
// Sayfalar sunucuda üretilir; arama motorları ve paylaşım önizlemeleri içeriği tam görür.
import { shell, loadContent, igHandle, originOf, sendHtml } from './_layout.js';
import { SCENES } from './_scenes.js';
import { md, esc, plain } from '../lib/md.js';
import { localize, UI, PATHS, CATS } from '../lib/i18n.js';
import { videoHtml } from '../lib/video.js';
import { verifyPreview } from './_auth.js';

const okUrl = (u) => (/^(https:\/\/|\/(?!\/))/.test(String(u || '')) ? String(u) : '');

const CSS = `
.whead{padding:clamp(40px,6vw,80px) 0 clamp(26px,3vw,40px)}
.whead h1{font-size:clamp(48px,8.6vw,130px);line-height:.95}
.wmeta{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}
.wmeta span{padding:7px 14px;border:1px solid var(--line);border-radius:999px;font-size:14.5px;color:#E5E2D8}
.hero3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;view-transition-name:work-hero}
.hero3 svg{display:block;width:100%;aspect-ratio:4/5;background:#202324;border-radius:4px}
.hero1{view-transition-name:work-hero;border-radius:14px;overflow:hidden;background:#fff}
.hero1 img{display:block;width:100%;height:auto}
.wgrid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:40px clamp(40px,7vw,110px);padding:clamp(50px,7vw,100px) 0}
.wgrid .sum{margin:0;font:700 clamp(24px,2.6vw,36px)/1.3 Poppins,sans-serif;letter-spacing:-.02em;text-wrap:pretty}
.facts{margin:0;display:grid;gap:22px;align-content:start}
.facts dt{font-size:13.5px;color:var(--mute);margin-bottom:4px}
.facts dd{margin:0;font-weight:500}
.facts ul{margin:0;padding:0;list-style:none;display:grid;gap:4px}
.sect{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:20px clamp(40px,7vw,110px);padding:clamp(40px,5vw,70px) 0;border-top:1px solid var(--line)}
.sect h2{margin:0;font:800 clamp(28px,3vw,40px)/1.1 Poppins,sans-serif;letter-spacing:-.025em;color:var(--y)}
.sect .prose p:last-child{margin-bottom:0}
.res{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:24px;padding:clamp(40px,5vw,70px) 0;border-top:1px solid var(--line)}
.res b{display:block;font:850 clamp(48px,6vw,92px)/1 Poppins,sans-serif;letter-spacing:-.04em;color:var(--y)}
.res span{color:#D0CDC3}
.gal{display:grid;gap:clamp(12px,1.6vw,22px);padding-bottom:clamp(50px,7vw,100px)}
.gal img{display:block;width:100%;height:auto;border-radius:14px;background:#33373A}
.gal.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.vid{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;margin-bottom:clamp(12px,1.6vw,22px)}
.vid iframe,.vid video{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:contain;background:#000}
.next{display:block;border-top:1px solid var(--line);padding:clamp(50px,7vw,100px) 0;text-decoration:none}
.next small{display:block;color:var(--mute);font-size:15px;margin-bottom:10px}
.next b{display:block;font:900 clamp(44px,9vw,150px)/.95 Poppins,sans-serif;letter-spacing:-.045em;transition:color .3s,transform .5s cubic-bezier(.2,.7,.1,1)}
.next:hover b{color:var(--y);transform:translateX(18px)}
.wcta{margin-bottom:clamp(60px,8vw,110px)}
.filters{display:flex;flex-wrap:wrap;gap:8px;margin-top:30px}
.filters button{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--mute);font:500 15px Poppins,sans-serif;cursor:pointer}
.filters button[aria-pressed=true]{background:var(--y);border-color:var(--y);color:#000;font-weight:700}
.wlist{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:44px 26px;padding-bottom:clamp(80px,10vw,140px)}
.wcard{text-decoration:none;display:block}
.wcard[hidden]{display:none}
.wcard .cv{aspect-ratio:4/3;border-radius:16px;overflow:hidden;background:#33373A;margin-bottom:16px}
.wcard .cv img,.wcard .cv svg{display:block;width:100%;height:100%;object-fit:cover;transition:transform .6s cubic-bezier(.2,.7,.1,1)}
.wcard:hover .cv img,.wcard:hover .cv svg{transform:scale(1.04)}
.wcard b{display:block;font:750 23px/1.2 Poppins,sans-serif;letter-spacing:-.015em;transition:color .2s}
.wcard:hover b{color:var(--y)}
.wcard span{color:var(--mute);font-size:14.5px}
@media(max-width:900px){.wgrid,.sect{grid-template-columns:minmax(0,1fr)}.wlist{grid-template-columns:repeat(2,minmax(0,1fr))}.gal.two{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){.wlist{grid-template-columns:minmax(0,1fr)}}
`;

function sceneFor(p, i, U) {
  if (p.img) return `<image href="${esc(p.img)}" x="${-400 * i}" width="1200" height="500" preserveAspectRatio="xMidYMid slice"/>`;
  if (SCENES.includes(`id="s-${p.id}"`)) return `<use href="#s-${p.id}" x="${-400 * i}" width="1200" height="500"/>`;
  return `<g transform="translate(${-400 * i} 0)"><rect width="1200" height="500" fill="#33373A"/><text x="600" y="268" text-anchor="middle" font-family="Poppins" font-weight="800" font-size="84" fill="#FBEB16">${esc(p.name)}</text><text x="600" y="318" text-anchor="middle" font-family="Poppins" font-size="20" fill="#A4A7A7">${esc(U.placeholder)}</text></g>`;
}
const tri = (p, U, cls = 'hero3') => `<div class="${cls}" aria-hidden="true">${[0, 1, 2].map((i) => `<svg viewBox="0 0 400 500">${sceneFor(p, i, U)}</svg>`).join('')}</div>`;
const cover = (p, U) => {
  const g = p.gallery[0];
  if (!p.img && g) return `<img src="${esc(g)}" alt="" loading="lazy">`;
  if (p.img) return `<img src="${esc(p.img)}" alt="" loading="lazy">`;
  return `<svg viewBox="150 0 900 500" preserveAspectRatio="xMidYMid slice">${sceneFor(p, 0, U)}</svg>`;
};

export default async function handler(req, res) {
  const lang = req.query.lang === 'en' ? 'en' : 'tr';
  const U = UI[lang], P = PATHS[lang], CAT = CATS[lang];
  const origin = originOf(req);
  const slug = String(req.query.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const preview = verifyPreview(req.query.preview);
  const C = localize(await loadContent({ preview }), lang);
  const SEO = (C.seo || {}).work || {};
  const ig = igHandle(C);
  const all = (C.projects || []).map((p) => ({
    ...p, id: String(p.id || '').toLowerCase().replace(/[^a-z0-9-]/g, ''), img: okUrl(p.img),
    cats: (p.cats || []).filter((c) => CAT[c]), done: p.done || [],
    gallery: (p.gallery || []).map(okUrl).filter(Boolean), results: (p.results || []).filter((r) => r && (r.v || r.l)),
  })).filter((p) => p.id && p.name);
  const workIndex = P.work('').replace(/\/$/, '');
  const altIndex = { tr: '/isler', en: '/en/work' };
  const defs = SCENES;

  // Tüm işler
  if (!slug) {
    const used = Object.keys(CAT).filter((k) => all.some((p) => p.cats.includes(k)));
    const body = `<div class="wrap"><div class="head"><h1>${U.allWork}</h1>
      <div class="filters" role="group" aria-label="${esc(U.allWork)}">${[['*', lang === 'en' ? 'All' : 'Hepsi'], ...used.map((k) => [k, CAT[k]])].map(([k, v], i) => `<button type="button" data-f="${k}" aria-pressed="${i === 0}">${esc(v)}</button>`).join('')}</div></div>
      <div class="wlist">${all.map((p) => `<a class="wcard" href="${P.work(p.id)}" data-cats="${p.cats.join(' ')}" data-cur="${esc(lang === 'en' ? 'View' : 'İncele')}"><div class="cv">${cover(p, U)}</div><b>${esc(p.name)}</b><span>${esc(p.sector || '')}</span></a>`).join('')}</div></div>
      ${defs}
      <script>document.querySelector('.filters').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;document.querySelectorAll('.filters button').forEach(x=>x.setAttribute('aria-pressed',x===b));document.querySelectorAll('.wcard').forEach(c=>c.hidden=!(b.dataset.f==='*'||c.dataset.cats.split(' ').includes(b.dataset.f)))})</script>`;
    return sendHtml(res, 200, shell({
      lang, origin, ig, current: 'work', css: CSS, alt: altIndex, preview, image: okUrl(SEO.image) || undefined,
      title: SEO.title || `${U.allWork} | Dess Creative & Studio`,
      desc: SEO.desc || (lang === 'en' ? 'Brand identity, social media, photo and video production and 3D/motion work by Dess Creative & Studio.' : 'Dess Creative & Studio’nun marka kimliği, sosyal medya, fotoğraf ve video prodüksiyonu ile 3D/motion işleri.'),
      url: origin + workIndex, body,
    }), 30, preview);
  }

  const i = all.findIndex((p) => p.id === slug);
  if (i < 0) {
    return sendHtml(res, 404, shell({
      lang, origin, ig, css: CSS, title: `${U.workMissing} | Dess Creative & Studio`, desc: U.workMissingLead, url: origin + workIndex, alt: altIndex,
      body: `<div class="wrap"><div class="head"><h1>${U.workMissing}</h1><p class="lead">${U.workMissingLead}</p><p style="margin-top:28px"><a class="btn y" href="${workIndex}">${U.allWork}</a></p></div></div>`,
    }), 10);
  }
  const p = all[i];
  const nx = all[(i + 1) % all.length];
  const url = origin + P.work(p.id);
  const desc = p.seoDesc || p.text || plain(p.approach).slice(0, 160);
  const shareImg = okUrl(p.seoImage) || p.img || p.gallery[0];
  const video = videoHtml(p.video, { poster: p.img || '', title: p.name });
  const hero = p.img || SCENES.includes(`id="s-${p.id}"`) || !p.gallery.length ? tri(p, U) : `<div class="hero1"><img src="${esc(p.gallery[0])}" alt="${esc(p.name)}"></div>`;
  const gallery = p.img || SCENES.includes(`id="s-${p.id}"`) ? p.gallery : p.gallery.slice(1);
  const back = lang === 'en' ? '/en#isler' : '/#isler';
  const body = `<article class="wrap">
    <div class="whead"><a class="back" href="${back}">${U.allWork}</a>
      <h1>${esc(p.name)}</h1>
      <div class="wmeta">${[p.sector, ...p.cats.map((c) => CAT[c]), p.year].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>
    ${hero}
    <div class="wgrid"><p class="sum">${esc(p.text || '')}</p>
      <dl class="facts">${p.sector ? `<div><dt>${U.sector}</dt><dd>${esc(p.sector)}</dd></div>` : ''}${p.year ? `<div><dt>${U.year}</dt><dd>${esc(p.year)}</dd></div>` : ''}
        ${p.done.length ? `<div><dt>${U.services}</dt><dd><ul>${p.done.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></dd></div>` : ''}</dl></div>
    ${p.challenge ? `<section class="sect"><h2>${U.brief}</h2><div class="prose">${md(p.challenge)}</div></section>` : ''}
    ${p.approach ? `<section class="sect"><h2>${U.did}</h2><div class="prose">${md(p.approach)}</div></section>` : ''}
    ${p.results.length ? `<section class="res" aria-label="${U.results}">${p.results.map((r) => `<div><b>${esc(r.v)}</b><span>${esc(r.l)}</span></div>`).join('')}</section>` : ''}
    ${video ? `<div class="vid">${video}</div>` : ''}
    ${gallery.length ? `<section class="gal${gallery.length % 2 === 0 && gallery.length > 2 ? ' two' : ''}" aria-label="${U.gallery}">${gallery.map((g) => `<img src="${esc(g)}" alt="${esc(p.name)}" loading="lazy">`).join('')}</section>` : ''}
    <div class="cta wcta"><b>${U.ctaWork}</b><a class="btn dark" href="${lang === 'en' ? '/en#iletisim' : '/#iletisim'}">${U.ctaBtn}</a></div>
    ${nx && nx.id !== p.id ? `<a class="next" href="${P.work(nx.id)}" data-cur="${U.nextCur}"><small>${U.next}</small><b>${esc(nx.name)}</b></a>` : ''}
  </article>${defs}`;
  return sendHtml(res, 200, shell({
    lang, origin, ig, current: 'work', css: CSS, body, url, type: 'article', preview,
    alt: { tr: PATHS.tr.work(p.id), en: PATHS.en.work(p.id) },
    title: p.seoTitle || `${p.name} | Dess Creative & Studio`, desc, image: shareImg,
    jsonld: {
      '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.name, description: desc, url,
      image: shareImg ? (shareImg.startsWith('/') ? origin : '') + shareImg : undefined,
      creator: { '@type': 'Organization', name: 'Dess Creative & Studio' }, inLanguage: lang,
    },
  }), 30, preview);
}
