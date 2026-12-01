// Kaynak dosyalardan türetilen dosyaları üretir. İçerik veya index.html değişince çalıştırın:
//   node scripts/build.mjs
// Ana sayfa şablonu tpl/home.html'dir (api/home.js bunu sunar). Üretilenler:
//   - tpl/home.html içindeki varsayılan içerik (content-default.json'dan)
//   - tpl/home-en.html  (İngilizce ana sayfa şablonu; sabit metinler çevrilmiş halde)
//   - api/_defaults.js  (sunucu sayfaları için varsayılan içerik)
//   - api/_scenes.js    (proje görseli olmayan işler için çizim sahneleri)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), s); console.log('yazıldı:', f); };

const content = JSON.parse(read('content-default.json'));
const json = JSON.stringify(content);

// 1) şablondaki varsayılan içerik
let html = read('tpl/home.html');
html = html.replace(/(<script type="application\/json" id="dess-default">)[\s\S]*?(<\/script>)/, (_, a, b) => a + json.replace(/</g, '\\u003c') + b);
write('tpl/home.html', html);

// 2) sunucu için varsayılanlar
write('api/_defaults.js', `// Otomatik üretildi (scripts/build.mjs). Elle düzenlemeyin; content-default.json'u değiştirin.\nexport default ${json};\n`);

// 3) çizim sahneleri
const m = html.match(/<!-- scenes:start -->([\s\S]*?)<!-- scenes:end -->/);
write('api/_scenes.js', `// Otomatik üretildi (scripts/build.mjs): index.html içindeki proje sahneleri.\nexport const SCENES = ${JSON.stringify(m ? m[1].trim() : '')};\n`);

// 4) İngilizce ana sayfa
const EN = {
  'meta.title': 'Dess Creative &amp; Studio | Social media &amp; creative production agency, Istanbul',
  'meta.desc': 'Dess Creative &amp; Studio is an Istanbul-based creative agency for social media management, photo and video production, 3D and motion, graphic design and ad management.',
  'nav.work': 'Work', 'nav.about': 'About', 'nav.services': 'Services', 'nav.blog': 'Blog', 'nav.contact': 'Contact',
  'nav.lang': 'TR', 'nav.langLabel': 'Türkçe sürüm', 'nav.quote': 'Get a quote', 'nav.homeLabel': 'Dess Creative &amp; Studio, back to top',
  'hero.cta': 'Tell us about your project', 'hero.work': 'Our work', 'hero.scroll': 'Scroll', 'hero.reel': 'Watch the showreel', 'reel.close': 'Close',
  'clients.label': 'Brands we work with', 'work.title': 'Selected work', 'work.filter': 'Filter work',
  'about.tag': 'About', 'about.title': 'Who we are', 'svc.title': 'Services',
  'blog.title': 'From the blog', 'blog.all': 'All posts',
  'contact.intro': 'Answer a few quick questions and your request goes straight to our team. We’ll get back to you shortly.',
  'contact.ig': 'Message us on Instagram', 'wiz.label': 'Quote wizard', 'wiz.back': 'Back',
  'foot.city': 'Şişli / Istanbul', 'foot.privacy': 'Privacy', 'foot.top': 'Back to top',
};
let en = html.replace('<html lang="tr"', '<html lang="en"');
// metin içerikleri
en = en.replace(/(<([a-z0-9]+)\b[^>]*\bdata-t="([^"]+)"[^>]*>)([^<]*)(<\/\2>)/g, (all, open, tag, key, txt, close) => (EN[key] != null ? open + EN[key] + close : all));
// aria-label ve meta içerikleri
en = en.replace(/data-t-aria="([^"]+)"([^>]*?)aria-label="[^"]*"/g, (all, key, mid) => (EN[key] ? `data-t-aria="${key}"${mid}aria-label="${EN[key]}"` : all));
en = en.replace(/data-t-content="([^"]+)" content="[^"]*"/g, (all, key) => (EN[key] ? `data-t-content="${key}" content="${EN[key]}"` : all));
// bağlantılar
en = en.replace(/href="\/blog"/g, 'href="/en/blog"').replace(/href="\/kvkk"/g, 'href="/en/privacy"');
en = en.replace('class="lang" href="/en" hreflang="en" lang="en"', 'class="lang" href="/" hreflang="tr" lang="tr"');
write('tpl/home-en.html', en);
