# Dess Creative & Studio — Web sitesi + Yönetim paneli

## Klasör yapısı

| Dosya | Ne işe yarar |
|---|---|
| `tpl/home.html` | Ana sayfa şablonu. `api/home.js` bunu güncel içerik ve SEO etiketleriyle doldurup `/` adresinde sunar. `tpl/home-en.html` İngilizcesidir (üretilir). |
| `admin/index.html` | Yönetim paneli (`siteadresi.com/admin`). |
| `api/login.js` | Kullanıcı adı + şifreyle giriş, 12 saatlik oturum anahtarı. |
| `api/stats.js` | Panelin İstatistik sekmesi için Vercel Web Analytics verisini okur (VERCEL_TOKEN). |
| `api/team.js` | Ekip üyeleri (ekle, rol, şifre sıfırla, erişimi kapat) ve hareket geçmişi. |
| `api/home.js` | Ana sayfayı sunucuda üretir (SEO, paylaşım görseli, önizleme). |
| `api/media.js` | Görsel/video yükleme, kütüphane listesi, silme; büyük dosyalar doğrudan depoya yüklenir. |
| `api/content.js` | İçeriği okur ve kaydeder. Son 20 kayıt geçmiş olarak saklanır; önizleme taslağı da buradan. |
| `api/posts.js` | Blog yazılarını okur ve kaydeder (taslaklar yalnızca panelde görünür). |
| `api/blog.js` | `/blog` ve `/blog/yazi-adresi` sayfalarını sunucuda üretir (Google ve paylaşım önizlemeleri için). |
| `api/sitemap.js` | `/sitemap.xml` — Google için site haritası (iki dil, işler ve yazılar dahil). |
| `api/work.js` | `/isler`, `/isler/proje-adresi` ve İngilizceleri `/en/work/...` sayfalarını sunucuda üretir. |
| `api/leads.js` | Teklif sihirbazından gelen talepleri şifreleyerek kaydeder ve panelde listeler. |
| `lib/notify.js` | Yeni talebi FormSubmit ile bildirim e-postasına gönderir. |
| `api/_legal.js` | `/kvkk` aydınlatma metni ve `/en/privacy` (blog.js üzerinden sunulur). |
| `api/_layout.js` | Sunucu sayfalarının ortak menüsü, alt bilgisi ve stilleri. |
| `api/_seed-posts.js` | İlk blog yazıları; panelden ilk "Kaydet"te depoya taşınır. |
| `lib/i18n.js` | İki dil desteği: İngilizce çevirileri Türkçe içeriğin üstüne bindirir, sabit metinler. |
| `lib/fx.js`, `lib/fx.css` | Akıllı imleç (işlerin üzerinde "İncele", yazılarda "Oku"). |
| `lib/md.js` | Yazı biçimlendirmesi (hem panel önizlemesi hem blog sayfası kullanır). |
| `img/work/` | Sunumdan alınan proje görselleri. Panelden yeni görsel yüklenince yerine onlar kullanılır. |
| `content-default.json` | Varsayılan içerik (TR + `en` altında İngilizce). Panel ilk açılışta bunu temel alır. |
| `scripts/build.mjs` | `index.html`, `en/index.html`, `api/_defaults.js`, `api/_scenes.js` dosyalarını üretir. |

> **Geliştirici notu:** `content-default.json` veya `tpl/home.html` değiştiğinde `node scripts/build.mjs` çalıştırıp çıkan dosyaları da gönderin. `tpl/home-en.html` bu komutla üretilir; elle düzenlemeyin. Vercel Hobby planında en fazla 12 API fonksiyonu olabilir (şu an 11).

## Vercel'e kurulum (bir kerelik)

### 1. Projeyi Vercel'e yükleyin
**Yol A — GitHub ile (önerilen):**
1. GitHub'da yeni bir depo açın (örn. `dess-site`) ve bu klasördeki tüm dosyaları yükleyin.
2. vercel.com → **Add New… → Project** → GitHub deposunu seçin → **Deploy**.

**Yol B — Komut satırıyla:**
```bash
npm i -g vercel
cd dess-site
vercel          # ilk kurulum, soruları Enter ile geçebilirsiniz
vercel --prod   # canlıya alır
```

### 2. Görsel ve içerik deposunu (Blob) bağlayın
1. Vercel'de projeyi açın → **Storage** sekmesi → **Create** → **Blob**.
2. Erişim türü sorulursa **Public** seçin (site görselleri herkese açık olmalı).
3. Depoyu bu projeye bağlayın. Vercel `BLOB_READ_WRITE_TOKEN` değişkenini otomatik ekler.

### 3. Panel şifresini tanımlayın
Proje → **Settings → Environment Variables**:

| Ad | Değer |
|---|---|
| `ADMIN_PASSWORD` | Panele giriş şifresi (uzun ve tahmin edilmesi zor olsun) |
| `AUTH_SECRET` | Rastgele uzun bir metin (örn. 40+ karakter). Değiştirilirse tüm oturumlar kapanır. |

### 4. Yeniden yayınlayın
Ortam değişkenleri yeni yayında devreye girer: **Deployments → son yayın → ⋯ → Redeploy**.

### 5. Teklif e-posta bildirimi
Form doldurulunca "yeni talep var" e-postası, panelde **İletişim ve teklif → Bildirim e-postası** alanındaki adrese (varsayılan `info@desscreative.com.tr`) gider. Ücretsiz **FormSubmit** hizmeti kullanılır; üyelik, şifre veya ayar gerekmez.

**Bir kerelik onay:** İlk talepte (ya da paneldeki **Deneme bildirimi gönder** ile) o adrese FormSubmit'ten **"Activate Form"** başlıklı bir e-posta gelir. İçindeki düğmeye bir kez basın; sonraki tüm talepler doğrudan gelir. Gelen e-postada "Yanıtla"ya basınca, müşteri e-posta bıraktıysa doğrudan ona yazılır.

Bildirim e-postası gelmese bile talepler kaybolmaz; panelde **Talepler** sekmesinde görünür.

### 6. Ziyaretçi istatistiği
1. Proje → **Analytics** → **Enable** (çerez kullanmaz). Sitedeki sayaç kodu hazır.
2. Panelde **İstatistik** sekmesinde görmek için: vercel.com → **Account Settings → Tokens → Create Token** (kapsam: projenin takımı). Proje → **Environment Variables** → `VERCEL_TOKEN` olarak ekleyin (Sensitive) ve Redeploy edin.

Panelde ziyaretçi, sayfa görüntüleme, teklif talebi ve dönüşüm oranı; günlük grafik, en çok bakılan işler ve yazılar, gelinen siteler (Instagram, Google…), ülkeler ve cihazlar görünür.

### 7. Alan adı
**Settings → Domains** kısmından ajansın alan adını ekleyip DNS kayıtlarını Vercel'in gösterdiği şekilde girin.

## Panelin kullanımı

`siteadresi.com/admin` → kullanıcı adı + şifre → düzenle → **Kaydet** (veya Ctrl/Cmd + S).

- **Giriş:** Ana yönetici kullanıcı adı `yonetici` (boş da bırakılabilir), şifresi Vercel'deki `ADMIN_PASSWORD`. Diğer çalışanlar için **Ekip ve geçmiş** sekmesinden ayrı kullanıcı açılır.
- **Roller:** Editör içerik, blog, talepler ve görselleri düzenler. Yönetici ayrıca ekibi yönetir ve hareket geçmişini görür.
- **Önizle:** Kaydetmeden, değişikliklerin sitede nasıl görüneceğini yeni sekmede açar (bağlantı 1 saat geçerli, Google'a kapalı).
- **Geçmiş:** Son 20 kaydı kimin, ne zaman yaptığını gösterir. "Bu sürümü aç" eski hali panele yükler; siteye dönmesi için Kaydet'e basılır.
- **SEO:** Ana sayfa, işler ve blog için Google başlığı, açıklaması ve paylaşım görseli. Her iş ve yazının kendi SEO alanı kendi ekranında.
- **Görseller:** Yüklenen tüm dosyalar, kullanılıp kullanılmadıkları ve boyutları. Kullanılmayanlar topluca silinebilir. Görsel alanlarındaki "Kütüphaneden seç" ile tekrar kullanılır.
- **Showreel:** Metinler ve showreel sekmesinde YouTube/Vimeo bağlantısı ya da video dosyası (300 MB'a kadar). Doluysa ana sayfada "Showreel'i izle" düğmesi çıkar. İşlere de ayrı video eklenebilir.
- **Müşteriler:** Her müşteriye logo (saydam PNG önerilir) ve "Beyaz göster" seçeneği.
- **Zamanlı yayın:** Blogda "Yayında" işaretli bir yazının tarihi ileri bir gün seçilirse, yazı o gün İstanbul saatiyle kendiliğinden yayına girer.
- **Talepler:** Durum, iç notlar (müşteri görmez) ve hazır yanıt şablonları. Şablonda `{ad}` ve `{marka}` otomatik doldurulur; WhatsApp'ta veya e-postada tek tıkla açılır.

- **Dil (TR / EN):** Üst çubuktaki düğmeyle İngilizce metinlere geçilir. İngilizce modda yalnızca çeviri yapılır; boş bırakılan alanlarda İngilizce sitede Türkçe metin görünür.
- **Talepler:** Sitedeki teklif sihirbazından gelen talepler. Durumu (Yeni, Görüşüldü, Teklif verildi, Anlaşıldı, Olmadı) seçin, telefon/WhatsApp/e-postaya tek tıkla ulaşın, CSV olarak indirin. Talepler şifreli saklanır; `AUTH_SECRET` değiştirilirse eski talepler okunamaz.
- **İşler:** Ekle, sil, oklarla sırala. "Ana sayfadaki galeride göster" işaretli olanlar kayan galeride çıkar; tüm işlerin kendi sayfası vardır (`/isler/adres`). Her işe yatay bir panorama görsel (üç kareye bölünür, ~2400×1000 px) ve proje sayfası için istediğiniz kadar görsel yüklenir. Brief, Ne yaptık ve Sonuçlar (`rakam | açıklama`) proje sayfasında bölüm olarak görünür.
- **Blog:** Yeni yazı ekleyin; başlık, adres (otomatik oluşur), tarih, kapak görseli, özet ve yazı. "Yayında" kutusu işaretli değilse yazı taslak olarak kalır ve sitede görünmez. Araç çubuğuyla ara başlık, kalın, link, madde, alıntı ve yazı içi görsel eklenir; sağda canlı önizleme vardır. Yayındaki son 3 yazı ana sayfada "Blogdan" bölümünde de görünür.
- **Metinler:** Ana başlık, büyük cümle, Hakkında bölümü.
- **Hizmetler ve süreç:** Hizmet adları, açıklamaları, etiketleri ve çalışma adımları.
- **İletişim ve teklif:** WhatsApp numarası (boşsa WhatsApp butonu gizlenir), e-posta (teklif bildirimleri de buraya gider), Instagram, LinkedIn, adres, şirket unvanı (KVKK metninde görünür); teklif sihirbazındaki sektör ve bütçe seçenekleri.
- **Blog:** Her yazının dili seçilir; Türkçe yazılar `/blog`, İngilizceler `/en/blog` altında yayınlanır.
- **Müşteriler:** Kayan müşteri şeridi.

Kaydettikten sonra site birkaç saniye içinde güncellenir.

## Notlar
- Panel `noindex` olarak işaretlidir; Google'da görünmez.
- `/kvkk` metni bir taslaktır; yayına almadan önce bir hukukçuya gösterin.
- Proje sayfalarından ana sayfaya geçişte görsel büyüyerek dönüşür (View Transitions; Chrome, Edge ve Safari 18.2+). Diğer tarayıcılarda normal sayfa geçişi olur.
- Site yayına girince Google Search Console'a `alanadi.com/sitemap.xml` adresini ekleyin; blog yazıları daha hızlı bulunur.
- Görsel yükleme sınırı 4 MB'tır (Vercel fonksiyon sınırı nedeniyle); panel görselleri bunun altına otomatik küçültür.
- Talepler, notlar, kullanıcılar ve hareket geçmişi depoda şifreli saklanır. `AUTH_SECRET` değiştirilirse bunlar okunamaz hale gelir; değiştirmeyin.
