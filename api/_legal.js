// /kvkk (KVKK aydınlatma metni) ve /en/privacy (Privacy notice). blog.js üzerinden sunulur (?page=legal).
// Şirket unvanı, adres ve e-posta panelde "İletişim ve teklif" sekmesinden gelir.
// Not: Bu metin bir taslaktır; yayına almadan önce bir hukukçunun gözden geçirmesi önerilir.
import { shell, loadContent, igHandle, originOf, sendHtml } from './_layout.js';
import { md, esc } from '../lib/md.js';

const CSS = `.legal{padding:clamp(50px,7vw,100px) 0 clamp(80px,10vw,140px)}.legal h1{font-size:clamp(36px,5vw,64px);line-height:1.05;margin-bottom:10px}.legal .prose{margin-top:40px}.legal .upd{color:var(--mute);font-size:14.5px}`;

const TR = (c) => `## Veri sorumlusu

${c.company}${c.address ? `, ${c.address.replace(/\n/g, ', ')}` : ''}. İletişim: ${c.email || '-'}

Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında, web sitemizi ziyaret ettiğinizde ve teklif formunu doldurduğunuzda kişisel verilerinizin nasıl işlendiğini açıklar.

## Hangi verileri işliyoruz?

- **Teklif formu:** adınız, marka veya işletme adınız, telefon numaranız ya da e-posta adresiniz, eklediğiniz not ve formdaki seçimleriniz (sektör, ilgilendiğiniz hizmetler, bütçe aralığı, başlangıç zamanı).
- **Teknik veriler:** formun kötüye kullanılmasını önlemek için kısa süreli olarak IP adresi.
- **Ziyaret istatistikleri:** sayfa görüntüleme sayıları gibi, çerez kullanılmadan toplanan ve sizi doğrudan tanımlamayan toplu veriler.

## Hangi amaçlarla ve hangi hukuki sebeple?

Verilerinizi; teklif talebinize yanıt vermek, sizinle iletişime geçmek, ihtiyacınıza uygun bir teklif hazırlamak, sitenin güvenliğini sağlamak ve sitenin nasıl kullanıldığını genel olarak ölçmek amacıyla işliyoruz.

Bu işleme, KVKK m. 5/2-c (bir sözleşmenin kurulmasıyla doğrudan ilgili olması) ve m. 5/2-f (meşru menfaatimiz için zorunlu olması) hukuki sebeplerine dayanır.

## Verileriniz kimlere aktarılıyor?

Web sitemiz ve form verileri, Vercel Inc. (ABD) altyapısında, Avrupa Birliği'nde (Frankfurt) bulunan sunucularda barındırılır. Bu nedenle verileriniz yurt dışına aktarılır. Teklif talepleri ayrıca FormSubmit form iletim hizmeti aracılığıyla kendi e-posta adresimize bildirilir. Bu aktarım, formu gönderirken verdiğiniz açık rızaya (KVKK m. 9) dayanır.

Verileriniz bunun dışında üçüncü kişilerle paylaşılmaz, satılmaz veya pazarlama amacıyla kullanılmaz.

## Ne kadar süre saklıyoruz?

Teklif talepleri en fazla 2 yıl saklanır. Sizinle bir hizmet sözleşmesi kurulursa, ilgili veriler mevzuatın öngördüğü süreler boyunca saklanır. Süre dolduğunda veriler silinir veya anonim hale getirilir. Form verileri sunucularda şifrelenmiş olarak tutulur.

## Haklarınız

KVKK m. 11 uyarınca; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, KVKK m. 7'deki şartlar çerçevesinde silinmesini veya yok edilmesini isteme, bu işlemlerin aktarıldığı üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etme ve kanuna aykırı işleme sebebiyle zarara uğramanız halinde zararın giderilmesini talep etme haklarına sahipsiniz.

Başvurularınızı ${c.email ? `**${c.email}**` : 'iletişim adresimize'} üzerinden iletebilirsiniz. Başvurunuzu en geç 30 gün içinde yanıtlarız.`;

const EN = (c) => `## Data controller

${c.company}${c.address ? `, ${c.address.replace(/\n/g, ', ')}` : ''}. Contact: ${c.email || '-'}

This notice explains how we process your personal data when you visit our website and fill in the quote form, under Turkish Personal Data Protection Law No. 6698 ("KVKK").

## What data we process

- **Quote form:** your name, brand or business name, phone number or email address, any note you add and your selections in the form (sector, services, budget range, start date).
- **Technical data:** your IP address, kept briefly to prevent abuse of the form.
- **Visit statistics:** aggregate data such as page view counts, collected without cookies and without directly identifying you.

## Why and on what legal basis

We process your data to respond to your quote request, contact you, prepare a suitable proposal, keep the site secure and measure how the site is used in general.

This is based on KVKK Art. 5/2-c (directly related to entering into a contract) and Art. 5/2-f (necessary for our legitimate interests).

## Who we share it with

Our website and form data are hosted on Vercel Inc. (USA) infrastructure, on servers in the European Union (Frankfurt). Your data is therefore transferred abroad. Quote requests are also forwarded to our own email address through the FormSubmit form relay service. This transfer is based on the explicit consent you give when submitting the form (KVKK Art. 9).

We do not otherwise share, sell or use your data for marketing.

## How long we keep it

Quote requests are kept for up to 2 years. If we enter into a service contract with you, the relevant data is kept for the periods required by law. After that, data is deleted or anonymised. Form data is stored encrypted on our servers.

## Your rights

Under KVKK Art. 11 you have the right to learn whether your data is processed, request information about it, learn the purpose of processing, know the third parties it is transferred to, request correction or deletion, object to outcomes based solely on automated analysis, and claim compensation for damage caused by unlawful processing.

You can send requests to ${c.email ? `**${c.email}**` : 'our contact address'}. We will respond within 30 days.`;

export async function legalPage(req, res) {
  const lang = req.query.lang === 'en' ? 'en' : 'tr';
  const origin = originOf(req);
  const C = await loadContent();
  const c = { company: String(C.contact?.company || 'Dess Creative & Studio'), address: String(C.contact?.address || ''), email: String(C.contact?.email || '') };
  const title = lang === 'en' ? 'Privacy notice' : 'KVKK aydınlatma metni';
  const body = `<div class="wrap legal"><h1>${title}</h1><p class="upd">${lang === 'en' ? 'Last updated: December 2026' : 'Son güncelleme: Aralık 2026'}</p>
    <div class="prose">${md(lang === 'en' ? EN(c) : TR(c))}</div></div>`;
  return sendHtml(res, 200, shell({
    lang, origin, ig: igHandle(C), css: CSS, body, title: `${title} | Dess Creative & Studio`,
    desc: lang === 'en' ? 'How Dess Creative & Studio processes personal data.' : 'Dess Creative & Studio kişisel verilerin işlenmesine ilişkin aydınlatma metni.',
    url: origin + (lang === 'en' ? '/en/privacy' : '/kvkk'), alt: { tr: '/kvkk', en: '/en/privacy' },
  }), 300);
}
