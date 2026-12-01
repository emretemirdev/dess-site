// Sunucuda üretilen sayfaların (işler, blog, KVKK) ortak iskeleti: başlık, menü, alt bilgi, stiller.
import { logoSvg } from './_logo.js';
import { esc } from '../lib/md.js';
import { UI, PATHS } from '../lib/i18n.js';
import DEFAULTS from './_defaults.js';
import { readLatest } from './_store.js';

export const BASE_CSS = `
:root{color-scheme:dark;--bg:#272A2B;--bg2:#1F2223;--ink:#F7F6F1;--mute:#A4A7A7;--y:#FBEB16;--y2:#C8B300;--line:#3B3F41}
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
.nav{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:22px;padding:14px max(5vw,18px);background:rgba(39,42,43,.85);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);view-transition-name:nav}
.mini{display:flex;align-items:center;gap:12px;text-decoration:none}.mini .mark{height:46px;width:14px;fill:var(--y)}.mini span{font:500 11px/1.25 Poppins,sans-serif;letter-spacing:.08em}
.nav ul{display:flex;gap:26px;list-style:none;margin:0 0 0 auto;padding:0}
.nav ul a{text-decoration:none;color:var(--mute);font-weight:500;font-size:15.5px}
.nav ul a:hover,.nav ul a[aria-current=page]{color:var(--ink)}
.nav .btn{min-height:44px}
.lang{font:600 13px/1 Poppins,sans-serif;letter-spacing:.06em;text-decoration:none;color:var(--mute);border:1px solid var(--line);border-radius:999px;padding:9px 11px}
.lang:hover{color:var(--ink);border-color:var(--mute)}
.head{padding:clamp(60px,9vw,120px) 0 clamp(36px,5vw,60px)}
h1{margin:0;font:800 clamp(44px,7vw,96px)/1 Poppins,sans-serif;letter-spacing:-.04em;text-wrap:balance}
.lead{color:var(--mute);max-width:52ch;margin:18px 0 0;font-size:18px}
.back{display:inline-block;margin-bottom:28px;color:var(--mute);text-decoration:none;font-size:15px}.back:hover{color:var(--y)}
.prose{max-width:720px;font-size:18.5px;line-height:1.8;color:#E4E1D7}
.prose h2{font:700 30px/1.2 Poppins,sans-serif;color:var(--ink);margin:2em 0 .6em;letter-spacing:-.02em}
.prose h3{font:700 22px/1.3 Poppins,sans-serif;color:var(--ink);margin:1.8em 0 .5em}
.prose p{margin:0 0 1.2em}
.prose a{color:var(--y);text-underline-offset:3px}
.prose strong{color:var(--ink)}
.prose ul,.prose ol{padding-left:1.2em;margin:0 0 1.3em}.prose li{margin-bottom:.4em}
.prose blockquote{margin:1.8em 0;padding:4px 0 4px 24px;border-left:4px solid var(--y);font:600 24px/1.45 Poppins,sans-serif;color:var(--ink)}
.prose img{max-width:100%;border-radius:14px;display:block}
.prose figure{margin:2em 0}.prose figcaption{font-size:14px;color:var(--mute);margin-top:10px}
.cta{background:var(--y);color:#1b1d1e;border-radius:22px;padding:clamp(26px,4vw,40px);display:flex;flex-wrap:wrap;gap:18px 30px;align-items:center;justify-content:space-between}
.cta b{font:800 clamp(24px,2.6vw,32px)/1.15 Poppins,sans-serif;letter-spacing:-.02em;max-width:20ch}
footer{border-top:1px solid var(--line);padding:36px 0 50px;color:var(--mute);font-size:14.5px}
footer .wrap{display:flex;flex-wrap:wrap;gap:14px 30px;justify-content:space-between}
footer nav{display:flex;gap:22px;flex-wrap:wrap}footer a{text-decoration:none}footer a:hover{color:var(--y)}
@view-transition{navigation:auto}
::view-transition-group(work-hero){animation-duration:.7s;animation-timing-function:cubic-bezier(.2,.7,.1,1)}
::view-transition-old(root){animation:.35s cubic-bezier(.4,0,1,1) both vt-out}
::view-transition-new(root){animation:.45s cubic-bezier(0,0,.2,1) .1s both vt-in}
@keyframes vt-out{to{opacity:0}}@keyframes vt-in{from{opacity:0;transform:translateY(24px)}}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
@media(max-width:900px){.nav ul{display:none}.nav .lang{margin-left:auto}}
`;

// İçerik deposundan son içeriği okur; yoksa varsayılanı kullanır (alanlar üst üste bindirilir).
export async function loadContent({ preview = false } = {}) {
  let cur = null;
  try { cur = (preview && (await readLatest('draft/'))) || (await readLatest('content/')); } catch (e) { console.error(e); }
  const o = { ...DEFAULTS };
  if (cur && typeof cur === 'object') for (const k in cur) {
    const v = cur[k];
    if (v == null) continue;
    o[k] = (typeof v === 'object' && !Array.isArray(v) && DEFAULTS[k] && typeof DEFAULTS[k] === 'object' && !Array.isArray(DEFAULTS[k])) ? { ...DEFAULTS[k], ...v } : v;
  }
  return o;
}

export const igHandle = (C) => String(C?.contact?.instagram || '').replace(/^@/, '').replace(/[^\w.]/g, '') || 'desscreativeportfolyo';
export const originOf = (req) => `https://${req.headers['x-forwarded-host'] || req.headers.host}`;

export function shell({ lang = 'tr', title, desc, url, alt = {}, image, type = 'website', jsonld, body, ig, current = '', css = '', origin = '', preview = false }) {
  const U = UI[lang], P = PATHS[lang], other = lang === 'en' ? 'tr' : 'en';
  const home = P.home === '/' ? '/' : P.home;
  const sec = (h) => (lang === 'en' ? `/en${h}` : `/${h}`);
  const img = image && image.startsWith('/') ? origin + image : image;
  const altLinks = Object.entries(alt).map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${esc(origin + h)}">`).join('');
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${preview ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${esc(url)}">${altLinks}
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
${img ? `<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<meta property="og:locale" content="${U.locale}">
<meta property="og:site_name" content="Dess Creative &amp; Studio">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/lib/fx.css">
<style>${BASE_CSS}${css}</style>
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script><script defer src="/_vercel/insights/script.js"></script>
<script type="module" src="/lib/fx.js"></script>
</head>
<body>
<header class="nav">
  <a class="mini" href="${home}" aria-label="${esc(U.homeLabel)}">${logoSvg()}<span>CREATIVE<br>&amp; STUDIO</span></a>
  <ul><li><a href="${sec('#isler')}"${current === 'work' ? ' aria-current="page"' : ''}>${U.nav.work}</a></li><li><a href="${sec('#hakkinda')}">${U.nav.about}</a></li><li><a href="${sec('#hizmetler')}">${U.nav.services}</a></li><li><a href="${P.blog}"${current === 'blog' ? ' aria-current="page"' : ''}>${U.nav.blog}</a></li></ul>
  <a class="lang" href="${esc(alt[other] || PATHS[other].home)}" hreflang="${other}" lang="${other}" aria-label="${esc(U.otherLabel)}">${U.other}</a>
  <a class="btn y" href="${sec('#iletisim')}">${U.quote}</a>
</header>
<main>${body}</main>${preview ? PREVIEW_BAR : ''}
<footer><div class="wrap"><span>© ${new Date().getFullYear()} Dess Creative &amp; Studio, ${U.footerCity}</span>
<nav><a href="https://www.instagram.com/${esc(ig)}/" target="_blank" rel="noopener">Instagram</a><a href="${home}">${U.home}</a><a href="${P.blog}">${U.nav.blog}</a><a href="${P.privacy}">${U.privacy}</a></nav></div></footer>
</body>
</html>`;
}

// Önizleme modu: sayfanın altında sabit bir şerit; sitedeki iç bağlantılar önizleme anahtarını taşır.
export const PREVIEW_BAR = `<div style="position:fixed;left:50%;bottom:18px;translate:-50% 0;z-index:200;display:flex;gap:12px;align-items:center;background:#FBEB16;color:#1b1d1e;font:600 14px/1.3 Poppins,sans-serif;padding:12px 18px;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.4)">Önizleme: bu görünüm henüz yayında değil. Yayınlamak için panelde Kaydet'e basın.</div>
<script>(()=>{const k=new URLSearchParams(location.search).get('preview');if(!k)return;document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname.startsWith('/api'))return;u.searchParams.set('preview',k);a.href=u.href},true)})()</script>`;

export const sendHtml = (res, code, html, maxAge = 30, preview = false) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', preview ? 'no-store' : `public, s-maxage=${maxAge}, stale-while-revalidate=300`);
  return res.status(code).send(html);
};
