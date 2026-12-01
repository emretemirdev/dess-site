// Dil desteği: hem tarayıcıda (ana sayfa) hem sunucuda (proje, blog, KVKK sayfaları) kullanılır.
// İçerik Türkçe girilir; İngilizce çeviriler içerikteki "en" alanında durur.
// Bir alanın çevirisi boşsa Türkçesi gösterilir, böylece site hiçbir zaman boş kalmaz.

const has = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v != null);
const overlay = (base, tr) => {
  const o = { ...base };
  if (tr && typeof tr === 'object') for (const k in tr) if (has(tr[k])) o[k] = tr[k];
  return o;
};

export function localize(C, lang) {
  if (lang !== 'en') return C;
  const E = C.en || {};
  const out = { ...C };
  for (const k of ['hero', 'manifesto', 'about']) out[k] = overlay(C[k] || {}, E[k]);
  for (const k of ['services', 'steps']) out[k] = (C[k] || []).map((x, i) => overlay(x, (E[k] || [])[i]));
  for (const k of ['sectors', 'budgets']) {
    const tr = C[k] || [], en = E[k] || [];
    out[k] = tr.map((x, i) => (has(en[i]) ? en[i] : x));
  }
  if (C.servicesLead || E.servicesLead) out.servicesLead = has(E.servicesLead) ? E.servicesLead : C.servicesLead;
  out.stats = (C.stats || []).map((x, i) => overlay(x, { l: (E.stats || [])[i]?.l }));
  out.seo = {};
  for (const k of ['home', 'work', 'blog']) out.seo[k] = overlay((C.seo || {})[k] || {}, ((E.seo || {})[k]) || {});
  out.projects = (C.projects || []).map((p) => {
    const t = (E.projects || {})[p.id] || {};
    const o = overlay(p, { sector: t.sector, text: t.text, done: t.done, challenge: t.challenge, approach: t.approach, seoTitle: t.seoTitle, seoDesc: t.seoDesc });
    if (Array.isArray(t.results) && t.results.length) o.results = t.results;
    return o;
  });
  return out;
}

// Müşteri listesi: eski kayıtlar düz isim, yenileri { name, logo, mono }
export const clientList = (C) => (C.clients || []).map((x) => (typeof x === 'string' ? { name: x } : { name: String(x?.name || ''), logo: x?.logo || '', mono: !!x?.mono })).filter((x) => x.name || x.logo);

export const PATHS = {
  tr: { home: '/', work: (s) => `/isler/${s}`, blog: '/blog', post: (s) => `/blog/${s}`, privacy: '/kvkk' },
  en: { home: '/en', work: (s) => `/en/work/${s}`, blog: '/en/blog', post: (s) => `/en/blog/${s}`, privacy: '/en/privacy' },
};

export const CATS = {
  tr: { sosyal: 'Sosyal medya', produksiyon: 'Fotoğraf & video', tasarim: 'Grafik tasarım', motion: '3D & motion', reklam: 'Reklam' },
  en: { sosyal: 'Social media', produksiyon: 'Photo & video', tasarim: 'Graphic design', motion: '3D & motion', reklam: 'Advertising' },
};

// Sunucuda üretilen sayfaların sabit metinleri
export const UI = {
  tr: {
    locale: 'tr_TR', intl: 'tr-TR', home: 'Ana sayfa', homeLabel: 'Dess Creative & Studio ana sayfa',
    nav: { work: 'İşler', about: 'Hakkında', services: 'Hizmetler', blog: 'Blog', contact: 'İletişim' },
    quote: 'Teklif al', other: 'EN', otherLabel: 'English version',
    footerCity: 'Şişli / İstanbul', privacy: 'KVKK aydınlatma metni', top: 'Başa dön',
    blogTitle: 'Blog', blogLead: 'Sosyal medya, prodüksiyon ve marka iletişimi üzerine notlarımız.',
    blogDesc: 'Dess Creative & Studio blogu: sosyal medya, fotoğraf ve video prodüksiyonu, marka iletişimi üzerine yazılar.',
    blogEmpty: 'İlk yazımız çok yakında burada.', allPosts: 'Tüm yazılar', minRead: 'dk okuma', read: 'Oku',
    postMissing: 'Yazı bulunamadı', postMissingLead: 'Bu yazı kaldırılmış ya da adresi değişmiş olabilir.',
    more: 'Diğer yazılar', ctaPost: 'Markanız için birlikte çalışalım.', ctaBtn: 'Projenizi anlatın',
    allWork: 'Tüm işler', brief: 'Brief', did: 'Ne yaptık', services: 'Hizmetler', sector: 'Sektör', year: 'Yıl',
    results: 'Sonuçlar', gallery: 'Kareler', next: 'Sonraki iş', nextCur: 'Sonraki',
    workMissing: 'İş bulunamadı', workMissingLead: 'Bu proje kaldırılmış ya da adresi değişmiş olabilir.',
    ctaWork: 'Markanız için de benzer bir iş çıkaralım.', placeholder: 'Görsel eklenecek',
  },
  en: {
    locale: 'en_GB', intl: 'en-GB', home: 'Home', homeLabel: 'Dess Creative & Studio home',
    nav: { work: 'Work', about: 'About', services: 'Services', blog: 'Blog', contact: 'Contact' },
    quote: 'Get a quote', other: 'TR', otherLabel: 'Türkçe sürüm',
    footerCity: 'Şişli / Istanbul', privacy: 'Privacy notice', top: 'Back to top',
    blogTitle: 'Blog', blogLead: 'Notes on social media, production and brand communication.',
    blogDesc: 'The Dess Creative & Studio blog: writing on social media, photo and video production and brand communication.',
    blogEmpty: 'Our first English post is coming soon.', allPosts: 'All posts', minRead: 'min read', read: 'Read',
    postMissing: 'Post not found', postMissingLead: 'This post may have been removed or moved.',
    more: 'More posts', ctaPost: 'Let’s work on your brand together.', ctaBtn: 'Tell us about your project',
    allWork: 'All work', brief: 'The brief', did: 'What we did', services: 'Services', sector: 'Sector', year: 'Year',
    results: 'Results', gallery: 'Frames', next: 'Next project', nextCur: 'Next',
    workMissing: 'Project not found', workMissingLead: 'This project may have been removed or moved.',
    ctaWork: 'Let’s make something like this for your brand.', placeholder: 'Image coming soon',
  },
};
