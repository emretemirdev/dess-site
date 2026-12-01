// Ana sayfa (/) ve İngilizcesi (/en): tpl/ içindeki şablona güncel içeriği ve SEO etiketlerini yerleştirir.
// Böylece Google, WhatsApp ve sosyal medya önizlemeleri panelde girilen başlık, açıklama ve görseli görür,
// sayfa da içeriği ayrıca indirmeden açılır.
import fs from 'node:fs';
import path from 'node:path';
import { loadContent, originOf, PREVIEW_BAR } from './_layout.js';
import { verifyPreview } from './_auth.js';
import { localize } from '../lib/i18n.js';
import { esc } from '../lib/md.js';

const cache = {};
async function template(name, origin) {
  if (cache[name]) return cache[name];
  try {
    cache[name] = fs.readFileSync(path.join(process.cwd(), 'tpl', name), 'utf8');
  } catch {
    const r = await fetch(`${origin}/tpl/${name}`); // yedek yol: şablonu statik dosyadan oku
    if (!r.ok) throw new Error('Şablon okunamadı');
    cache[name] = await r.text();
  }
  return cache[name];
}

const DEF = {
  tr: { title: 'Dess Creative & Studio | Sosyal medya ve kreatif prodüksiyon ajansı, İstanbul', desc: 'Dess Creative & Studio: sosyal medya yönetimi, fotoğraf ve video prodüksiyonu, 3D ve motion, grafik tasarım ve reklam yönetimini tek çatı altında sunan İstanbul merkezli kreatif ajans.', locale: 'tr_TR' },
  en: { title: 'Dess Creative & Studio | Social media & creative production agency, Istanbul', desc: 'Dess Creative & Studio is an Istanbul-based creative agency for social media management, photo and video production, 3D and motion, graphic design and ad management.', locale: 'en_GB' },
};

export default async function handler(req, res) {
  const lang = req.query.lang === 'en' ? 'en' : 'tr';
  const origin = originOf(req);
  const preview = verifyPreview(req.query.preview);
  let html;
  try {
    html = await template(lang === 'en' ? 'home-en.html' : 'home.html', origin);
  } catch (e) {
    console.error(e);
    return res.status(500).send('Sayfa yüklenemedi.');
  }
  try {
    const C = await loadContent({ preview });
    const L = localize(C, lang);
    const seo = (L.seo || {}).home || {};
    const title = seo.title || DEF[lang].title;
    const desc = seo.desc || DEF[lang].desc;
    let img = seo.image || '/img/work/doyuyo.jpg';
    if (img.startsWith('/')) img = origin + img;
    const url = origin + (lang === 'en' ? '/en' : '/');
    const head = `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${preview ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${esc(url)}">
<link rel="alternate" hreflang="tr" href="${origin}/"><link rel="alternate" hreflang="en" href="${origin}/en"><link rel="alternate" hreflang="x-default" href="${origin}/">
<meta property="og:type" content="website"><meta property="og:site_name" content="Dess Creative &amp; Studio"><meta property="og:locale" content="${DEF[lang].locale}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Dess Creative & Studio', url: origin + '/', logo: origin + '/favicon.svg', sameAs: [`https://www.instagram.com/${String(C.contact?.instagram || 'desscreativeportfolyo').replace(/^@/, '')}/`].concat(/^https:/.test(C.contact?.linkedin || '') ? [C.contact.linkedin] : []) }).replace(/</g, '\\u003c')}</script>
`;
    html = html.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, head);
    html = html.replace(/<script type="application\/json" id="dess-default">[\s\S]*?<\/script>/,
      `<script type="application/json" id="dess-default" data-live="1">${JSON.stringify(C).replace(/</g, '\\u003c')}</script>`);
    // Arama motorları için başlık ve alt metni doğrudan HTML'e yaz (sayfa açılınca aynı metin canlandırılır)
    html = html.replace('<h1 id="h1" data-split></h1>', `<h1 id="h1" data-split>${esc(L.hero?.title || '')}</h1>`)
      .replace('<p id="hsub"></p>', `<p id="hsub">${esc(L.hero?.subtitle || '')}</p>`);
    if (preview) html = html.replace('</body>', `${PREVIEW_BAR}</body>`);
  } catch (e) {
    console.error('İçerik eklenemedi, şablon olduğu gibi gönderiliyor', e);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', preview ? 'no-store' : 'public, s-maxage=15, stale-while-revalidate=600');
  return res.status(200).send(html);
}
