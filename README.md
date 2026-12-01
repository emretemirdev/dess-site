# Dess Creative & Studio — Web sitesi + Yönetim paneli

## Klasör yapısı

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Site. İçeriği `/api/content`'ten okur; içerik yoksa kendi içindeki varsayılan metinleri kullanır. |
| `admin/index.html` | Yönetim paneli (`siteadresi.com/admin`). |
| `api/login.js` | Panel şifresini kontrol eder, 12 saatlik oturum anahtarı verir. |
| `api/content.js` | İçeriği okur (herkese açık) ve kaydeder (yalnızca giriş yapılmışsa). Son 10 kayıt yedek olarak saklanır. |
| `api/upload.js` | Panelden yüklenen görselleri Vercel Blob'a kaydeder. |
| `api/posts.js` | Blog yazılarını okur ve kaydeder (taslaklar yalnızca panelde görünür). |
| `api/blog.js` | `/blog` ve `/blog/yazi-adresi` sayfalarını sunucuda üretir (Google ve paylaşım önizlemeleri için). |
| `api/sitemap.js` | `/sitemap.xml` — Google için site haritası, yayındaki yazılar dahil. |
| `lib/md.js` | Yazı biçimlendirmesi (hem panel önizlemesi hem blog sayfası kullanır). |
| `content-default.json` | Varsayılan içerik. Panel ilk açılışta bunu temel alır. |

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

### 5. Alan adı
**Settings → Domains** kısmından ajansın alan adını ekleyip DNS kayıtlarını Vercel'in gösterdiği şekilde girin.

## Panelin kullanımı

`siteadresi.com/admin` → şifre → düzenle → **Kaydet** (veya Ctrl/Cmd + S).

- **İşler:** Ekle, sil, oklarla sırala. Her işe yatay bir panorama görsel yüklenir; sitede üç kareye bölünür. En iyi sonuç için yaklaşık 2400×1000 px (12:5) görsel kullanın. Görseller yüklenmeden önce tarayıcıda otomatik küçültülür.
- **Blog:** Yeni yazı ekleyin; başlık, adres (otomatik oluşur), tarih, kapak görseli, özet ve yazı. "Yayında" kutusu işaretli değilse yazı taslak olarak kalır ve sitede görünmez. Araç çubuğuyla ara başlık, kalın, link, madde, alıntı ve yazı içi görsel eklenir; sağda canlı önizleme vardır. Yayındaki son 3 yazı ana sayfada "Blogdan" bölümünde de görünür.
- **Metinler:** Ana başlık, büyük cümle, Hakkında bölümü.
- **Hizmetler ve süreç:** Hizmet adları, açıklamaları, etiketleri ve çalışma adımları.
- **İletişim ve teklif:** WhatsApp numarası (boşsa WhatsApp butonu gizlenir), e-posta, Instagram, LinkedIn, adres; teklif sihirbazındaki sektör ve bütçe seçenekleri.
- **Müşteriler:** Kayan müşteri şeridi.

Kaydettikten sonra site birkaç saniye içinde güncellenir.

## Notlar
- Panel `noindex` olarak işaretlidir; Google'da görünmez.
- Site yayına girince Google Search Console'a `alanadi.com/sitemap.xml` adresini ekleyin; blog yazıları daha hızlı bulunur.
- Görsel yükleme sınırı 4 MB'tır (Vercel fonksiyon sınırı nedeniyle); panel görselleri bunun altına otomatik küçültür.
- Bir kayıt yanlışlıkla bozulursa son 10 sürüm Blob deposunda `content/` klasöründe durur.
