# Uğur Mermer: Multilingual Business Website

[![Website](https://img.shields.io/badge/live-mermerugur.com.tr-2ea44f)](https://mermerugur.com.tr)
![Languages](https://img.shields.io/badge/languages-6-blue)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?logo=githubpages&logoColor=white)
![No tracking](https://img.shields.io/badge/cookies%20%26%20tracking-none-lightgrey)

**Production website for an Istanbul gravestone and marble business (est. 1969), built and maintained as a freelance project.** Live at **[mermerugur.com.tr](https://mermerugur.com.tr)**.

## Highlights

- **6 languages**: Turkish, English, German, Russian, Chinese and Arabic with a full right-to-left layout
- **Static site generator from scratch**: a dependency-free Node.js script builds 79 pages from JSON content files; GitHub Actions deploys to GitHub Pages on a custom domain
- **Project gallery**: 121 photos with category filters, a full-screen swipeable viewer and shareable links
- **Lead capture**: WhatsApp inquiry form and a live open/closed indicator based on business hours
- **Technical SEO for search engines and AI assistants**: hreflang, XML sitemap, Schema.org structured data (`LocalBusiness`, `FAQPage`, `Service`), a 24-question FAQ in every language, `llms.txt` and IndexNow
- **Performance**: AVIF/WebP images (hero image cut from 1.5 MB to 60 KB)
- **Security and privacy**: Content Security Policy, no cookies, no tracking
- **Accessibility**: keyboard navigation and screen-reader support
- Refined over **five releases** (see the changelog below)

## How it works

```text
src/i18n/*.json  ─┐
src/site.json     ├──▶ tools/build.mjs ──▶ 79 HTML pages + sitemap + robots + llms.txt
src/gallery.json ─┘                         │
images/  ──▶ tools/images.mjs ──▶ AVIF/WebP  │
                                            ▼
                         GitHub Actions ──▶ GitHub Pages (custom domain)
                                            │
                                            ▼
                         tools/indexnow.mjs ──▶ Bing / Yandex
```

---

> 🇹🇷 The maintainer documentation below is in Turkish: folder structure, common edits, publishing and the release changelog.

# Uğur Mermer – web sitesi

[mermerugur.com.tr](https://mermerugur.com.tr) · 1969'dan beri mezar yapımı, mezar taşı ve mermer işleri (Karacaahmet, Üsküdar).

Site statiktir ve **6 dilde** yayınlanır: Türkçe (kök), İngilizce `/en/`, Arapça `/ar/`, Almanca `/de/`, Rusça `/ru/`, Çince `/zh/`.
Sayfalar `src/` klasöründeki içerikten küçük bir Node betiğiyle üretilir ve GitHub Pages'e otomatik yayınlanır.

---

## Klasör yapısı

| Yol | Ne işe yarar |
| --- | --- |
| `index.html`, `gallery.html`, `services.html`, `contact.html` | Türkçe ana sayfalar (**otomatik üretilir**) |
| `sss.html`, `mezar-fiyatlari.html`, `karacaahmet-mezar-yapimi.html`, `mezar-tasi-yazilari.html` | Türkçe bilgi sayfaları: SSS, fiyat rehberi, Karacaahmet rehberi, mezar taşı yazıları rehberi (**otomatik üretilir**) |
| `mezar-tasi-yapimi.html`, `komple-mezar-yapimi.html`, `mezar-onarimi.html`, `mezar-temizligi.html`, `lahit-yapimi.html`, `hayrat-cesme-yapimi.html` | Hizmet başına ayrı sayfalar (**otomatik üretilir**) |
| `en/`, `ar/`, `de/`, `ru/`, `zh/` | Diğer dillerdeki sayfalar: ana sayfa, galeri, hizmetler, iletişim, SSS (`faq.html`), fiyat ve Karacaahmet rehberleri ve 6 hizmet sayfası (**otomatik üretilir**) |
| `404.html`, `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, `site.webmanifest`, `<IndexNow anahtarı>.txt` | **Otomatik üretilir** |
| `src/i18n/*.json` | Bütün metinler, her dil için ayrı dosya |
| `src/site.json` | Telefon, WhatsApp ve **WhatsApp mesajlarının ilk cümlesi** (`whatsappFirstLine`), adres, konum, çalışma saatleri, harita, dile göre sayfa adresleri (slug), hizmet fotoğrafları, arama motoru doğrulama kodları (`verification`), IndexNow anahtarı, **güncelleme tarihi** (`updated`) |
| `src/gallery.json` | Galeri sırası, kategoriler, ana sayfada öne çıkan işler |
| `src/images.json` | Görsel ölçüleri (`npm run images` yazar, elle düzenlemeyin) |
| `assets/css/site.css` | Tüm stiller |
| `assets/js/site.js` | Menü, dil seçici, galeri, fotoğraf görüntüleyici, WhatsApp formu, harita |
| `assets/img/` | Web için üretilmiş görseller (AVIF + WebP), logo, paylaşım görseli |
| `assets/fonts/` | Yazı tipleri: Commissioner ve Noto Naskh Arabic (SIL OFL lisansı) |
| `images/` | Orijinal fotoğraflar. Kaynak olarak ve eski bağlantılar bozulmasın diye yerinde duruyor |
| `tools/` | `build.mjs` sayfaları, `images.mjs` görselleri üretir; `indexnow.mjs` yayından sonra sayfaları Bing ve Yandex'e bildirir |
| `yayinla.sh` | Klasörün tamamını GitHub'a gönderir: `sh yayinla.sh` (bkz. "Yayınlama") |

> Kökteki ve dil klasörlerindeki `.html` dosyalarını elle düzenlemeyin. Her yayında `src/` klasöründen yeniden üretilirler.

---

## Sık yapılan işler

Bilgisayarınızda [Node.js](https://nodejs.org) (18 veya üstü) kurulu olmalı.

### Bir metni değiştirmek
1. `src/i18n/tr.json` dosyasında metni bulun ve değiştirin (gerekirse diğer dillerde de).
2. `npm run build`
3. `sh yayinla.sh` ile GitHub'a gönderin. Yayın birkaç dakika içinde güncellenir.

> GitHub'ın web arayüzünden yalnızca `src/` içindeki bir JSON dosyasını düzenlemek de yeterlidir: yayın sırasında sayfalar otomatik olarak yeniden üretilir.

### WhatsApp mesajları
Sitedeki **bütün** WhatsApp bağlantıları (üst menü, alt bilgi, mobil çubuk, yeşil düğme, hizmet ve rehber sayfaları, galerideki "Bu modeli sorun", iletişim formu, metin içindeki bağlantılar, yapılandırılmış veri ve `llms.txt`) her dilde aynı cümleyle başlayan bir mesaj açar:

> Merhaba, websitenizden size ulaşıyorum.

Böylece gelen mesajın web sitesinden geldiği hemen anlaşılır. Türkçe sayfalarda mesajın devamı aynı satırda gelir (ör. "… ulaşıyorum. Mezar onarımı hakkında bilgi almak istiyorum."); diğer dillerde ilk satır bu Türkçe cümle, ikinci satır ziyaretçinin dilindeki metindir.
- Cümleyi değiştirmek için `src/site.json` → `whatsappFirstLine`.
- Mesajların devamı her dil dosyasında: `waText` (genel), `services.askText` (hizmete özel), `gallery.lightbox.askText` (galerideki model), `contact.composer` (iletişim formu). Bu metinlere ilk cümleyi yazmayın; otomatik eklenir.
- Metin içinde WhatsApp bağlantısı için `[WhatsApp'tan](@whatsapp)` yazın.
- `assets/js/site.js` ayrıca bir güvenlik ağı içerir: ileride ilk cümlesi unutulmuş bir WhatsApp bağlantısı eklenirse, tıklanınca cümleyi mesajın başına ekler.

### Arama motoru doğrulama (Bing, Yandex, Baidu)
Bing Webmaster Tools, Yandex Webmaster ya da Baidu size `<meta name="…" content="KOD">` biçiminde bir doğrulama etiketi verdiğinde yalnızca `KOD` değerini `src/site.json` → `verification` altındaki ilgili alana (`bing`, `yandex`, `baidu`) yazın ve `npm run build` çalıştırın. Etiket bütün sayfalara eklenir.
Google doğrulaması `googleb79c9e8686ce4cd4.html` dosyasıyla yapılıyor.

### SSS'ye soru eklemek
`src/i18n/tr.json` içinde `faqPage.groups` altındaki ilgili konuya bir satır ekleyin:
```json
{ "id": "kisa-ad", "q": "Soru cümlesi?", "a": "Cevap. İlk cümle soruyu doğrudan cevaplasın." }
```
Cevaplarda `**kalın**`, `[bağlantı](@sayfa)` (ör. `@prices`, `@svc-onarim`, `@faq#izin`) ve normal bağlantılar kullanılabilir.
Sorular sayfada görünür ve yapay zekâ / arama motorları için `FAQPage` olarak işaretlenir.
SSS bütün dillerde vardır: aynı soruyu `en`, `ar`, `de`, `ru` ve `zh` dosyalarına da **aynı `id` ile** ekleyin (dil değiştirince aynı soruya gidilmesi bu `id`lerle sağlanır).

### Bir hizmet sayfasını değiştirmek
Metinler her dilin dosyasında `servicePages` altında, sayfa adresi ve fotoğrafları `src/site.json` → `services` altındadır.
Sayfa adresleri dile göre verilir: `{ "tr": "mezar-tasi-yapimi.html", "de": "grabsteine.html", "*": "headstones.html" }` (`*` = listede adı geçmeyen diller).
Yayındaki bir adresi değiştirmeyin; eski bağlantılar ve arama motoru kayıtları kırılır.
Her bölüm `h` (başlık), `p` (paragraflar), `ul`/`ol` (liste), `table` ve `after` alanlarından oluşur.

### İçeriği güncelledikten sonra
`src/site.json` içindeki `"updated"` tarihini değiştirin. Bu tarih sayfalardaki “Son güncelleme” satırında, site haritasında ve yapılandırılmış veride kullanılır.

### Telefon, adres veya çalışma saatleri değişirse
`src/site.json` dosyasını güncelleyin. Adres ve saatlerin görünen metinleri her dil dosyasında (`address`, `hours`, `facts`) da yer alır.

### Galeriye yeni fotoğraf eklemek
1. Fotoğrafı `images/` klasörüne yeni bir numarayla koyun, örneğin `images/photo130.jpg`.
2. `src/gallery.json` içindeki `items` listesine bir satır ekleyin (listedeki sıra = galerideki sıra):
   ```json
   { "id": 130, "cat": "grave", "mat": "marble" }
   ```
   - `cat`: `grave` (mezar), `headstone` (mezar taşı), `renovation` (önce/sonra), `fountain` (çeşme)
   - `mat`: `marble` (mermer), `granite` (granit), `mixed` (ikisi birlikte)
3. Bir kez `npm install`, ardından `npm run images` ve `npm run build`.

Ana sayfada öne çıkan beş iş `src/gallery.json` içindeki `featured` listesiyle seçilir.
Ziyaretçiler WhatsApp'tan "model 41" gibi numaralarla soru sorabilir; numara fotoğraf dosyasının numarasıdır.

### Bilgisayarda önizleme
```bash
npm run build
python3 -m http.server 8080
```
Ardından tarayıcıda `http://localhost:8080` adresini açın. Dosyalara çift tıklayarak açmak yerine bu yolu kullanın.

### Yayınlama (siteyi GitHub'a göndermek)
Klasörün tamamını tek komutla gönderin. Terminal'de site klasöründeyken:
```bash
sh yayinla.sh
```
Betik GitHub'daki son durumu alır, **neyin değişeceğini listeler** (değişen / yeni / silinecek dosyalar) ve onayınızı ister; "e" yazınca gönderir. Dosya sayısı sınırı yoktur (GitHub web sitesinden yükleme bir seferde en fazla 100 dosya kabul eder; bu yüzden web'den yükleme yerine bunu kullanın). GitHub Desktop gerekmez.

**İlk seferde bir kez (giriş için token):** GitHub artık terminalde normal şifreyi kabul etmez.
1. github.com → sağ üstte profil fotoğrafı → **Settings** → sol menünün en altında **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**.
2. Note: `Mac`, Expiration: istediğiniz süre (ör. *No expiration*), kutulardan **repo** ve **workflow** işaretli olsun → **Generate token** → çıkan `ghp_…` kodunu kopyalayın.
3. `sh yayinla.sh` kullanıcı adı sorunca GitHub kullanıcı adınızı, şifre sorunca bu kodu yapıştırıp Enter'a basın (yapıştırırken ekranda bir şey görünmez, bu normaldir). Mac kodu hatırlar; sonraki gönderimlerde sormaz.

`main` dalına yapılan her push, `.github/workflows/static.yml` ile sayfaları `src/` klasöründen yeniden üretir (`node tools/build.mjs`) ve GitHub Pages'e yayınlar. Yayından sonra `tools/indexnow.mjs` güncel sayfa listesini IndexNow ile Bing, Yandex ve diğer katılımcı arama motorlarına bildirir (başarısız olursa yayın etkilenmez).
İş akışı depoyu olduğu gibi yayınlar; `src/`, `tools/`, `README.md` ve `package.json` arama motorlarına `robots.txt` ile kapatılmıştır.
Depo ayarlarında **Settings → Pages → Source: GitHub Actions** seçili olmalıdır.
`CNAME`, `googleb79c9e8686ce4cd4.html` (Google Search Console doğrulaması) ve kökteki IndexNow anahtar dosyasını (`src/site.json` → `indexNowKey` + `.txt`) silmeyin.

---

## Sürüm 2'de neler değişti

- **Çok dilli SEO:** Her dil için ayrı, taranabilir sayfalar; `hreflang`, canonical, dil başına başlık/açıklama, `sitemap.xml`, `robots.txt`.
- **Yapılandırılmış veri:** İşletme (adres, konum, saatler, kuruluş yılı, hizmetler), sayfa türleri, sık sorulan sorular ve sayfa konumu.
- **Hız:** Görseller AVIF/WebP ve cihaza göre boyutlandırılmış (ana görsel 1,5 MB → 60 KB). Yazı tipleri sitede barındırılıyor, sayfa kayması yok.
- **Tasarım:** Mermer, granit ve yaldızdan alınan renkler. Optima geleneğinde (mezar taşı yazısından doğan) uçları genişleyen harfler. Görsellerde mezar taşı omuzlarını andıran form. Arapça için tam sağdan sola düzen.
- **Galeri:** Kategoriler (mezar, mezar taşı, yenileme, çeşme), tam ekran görüntüleyici (kaydırma ve klavye desteği), paylaşılabilir model bağlantısı (`gallery.html#m41`), "Bu modeli WhatsApp'tan sorun".
- **İletişim:** WhatsApp mesaj formu, "şu an açık/kapalı" bilgisi (İstanbul saatiyle), yol tarifi. Harita tıklanınca yüklenir; o ana kadar Google'a bağlantı kurulmaz.
- **Erişilebilirlik:** Klavye ile kullanım, ekran okuyucu etiketleri, yeterli renk kontrastı, hareket azaltma tercihine uyum.
- **Güvenlik:** İçerik Güvenlik Politikası (CSP). Çerez ya da izleme kodu yok.
- **Temizlik:** Eksik `photo120`, tekrarlanan 7 fotoğraf, kullanılmayan `index.updated.html`, `Styles.updated.css` ve kökteki fotoğraf kopyaları kaldırıldı.

---

## Sürüm 3: AEO / GEO ve metin düzeltmeleri (Aralık 2026)

- **Sade dil:** Süslü ve edebi ifadeler kaldırıldı. Ana başlık “1969'dan beri deneyim”. Metinler 6 dilde güncellendi.
- **Yeni sayfalar:** SSS (23 soru, konulara ayrılmış), 6 ayrı hizmet sayfası, mezar fiyatları rehberi, Karacaahmet'te mezar yapımı rehberi. İngilizce SSS (`en/faq.html`).
- **Cevap odaklı yazım:** Her sayfa ilk cümlede soruyu cevaplar; başlıklar soru cümlesi; tablo ve adım listeleri.
- **Yapılandırılmış veri:** `FAQPage`, hizmet başına `Service`, 3 seviyeli `BreadcrumbList`, işletme için `hasOfferCatalog`, `knowsAbout`, `slogan`, Karacaahmet Mezarlığı için `Cemetery`, sayfalarda `dateModified`.
- **Yapay zekâ botları:** `robots.txt` içinde ChatGPT, Claude, Perplexity, Google, Apple vb. botlara açık izin; işletme özeti için `llms.txt`.
- **Site haritası:** Yeni sayfalar, görsel kayıtları (`image:image`) ve içerik tarihine göre `lastmod`.
- **İç bağlantılar:** Ana sayfa ve hizmetler sayfasında SSS bölümü, hizmet sayfalarında “Diğer hizmetler”, alt bilgide hizmetler sütunu.
- **Yayın:** GitHub Actions artık sayfaları her yayında yeniden üretiyor; kaynak dosyalar yayına çıkmıyor. `.DS_Store` kaldırıldı, `.gitignore` eklendi.

---

## Sürüm 4: çok dilli tamamlama, SEO / AEO / GEO (Aralık 2026)

- **Ana sayfa üst alanı:** Yeni ana başlık “Mezar Yapımı, Bakımı, Onarımı ve Mermer İşlerinde Kaliteli ve Güvenilir Hizmet” (kalın, büyük, açıklamadan yaldız çizgiyle ayrılmış) ve iki paragraflık açıklama; 6 dile çevrildi. Karacaahmet işletmenin merkezi olarak anlatılıyor; “yalnızca Karacaahmet” algısı veren ifadeler kaldırıldı.
- **SSS bütün dillerde:** Arapça, Almanca, Rusça ve Çinceye 24 soruluk SSS eklendi; menüde, alt bilgide, ana sayfa ve hizmetler sayfasında görünüyor. Yeni soru: “Mezar bakımı neleri kapsar?”.
- **Hizmet ve rehber sayfaları bütün dillerde:** 6 hizmet sayfası, mezar fiyatları ve Karacaahmet rehberi İngilizce, Arapça, Almanca, Rusça ve Çince olarak üretiliyor (Almancada Almanca adresler, diğerlerinde İngilizce adresler). Dil değiştirince aynı sayfanın, aynı bölümün karşılığı açılıyor.
- **Tutarlı işletme bilgisi:** Hizmet tanımları bütün dillerde Türkçe metinle aynı içeriğe getirildi; her dilde `summary` (işletme özeti) ve `knowsAbout`.
- **Yapılandırılmış veri:** İşletme `LocalBusiness` + `Organization`, `logo` ve `contactPoint`; hizmet ve rehber sayfalarında sayfanın kendi fotoğrafı ana görsel. `llms.txt` içinde İngilizce özet.
- **Düzeltmeler:** Arapça metinde telefon numarası ve Latin harfli terimlerin yönü; tablet ve küçük dizüstü ekranlarda giriş metninin fotoğraf üzerinde okunurluğu; 404 sayfasına dil bağlantıları; kullanılmayan metin anahtarları ve stil kaldırıldı.
- **Yayın:** GitHub Actions artık sayfaları gerçekten `src/` klasöründen üretiyor ve yalnızca site dosyalarını yayınlıyor (önceki iş akışı depoyu olduğu gibi yayınlıyordu). `.gitignore` eklendi.

---

## Sürüm 5: WhatsApp kaynağı, Türkçe SEO, AEO / GEO (4 Aralık 2026)

- **WhatsApp:** Sitedeki bütün WhatsApp mesajları, 6 dilde ve her sayfada (SSS ve rehberlerdeki metin içi bağlantılar dahil) "Merhaba, websitenizden size ulaşıyorum." cümlesiyle başlıyor. Önceden bazı bağlantılar (fiyat ve Karacaahmet rehberlerindeki, iletişim formu ve galerideki) bu cümle olmadan açılıyordu.
- **Yeni Türkçe rehber:** "Mezar taşı yazıları ve örnekleri" (`mezar-tasi-yazilari.html`): yazı sırası, örnek yazılar tablosu, sık kullanılan dua ve ifadelerin anlamı, şiir/söz, yazı uzunluğu, dikkat edilecekler ve 4 soru. Alt bilgide, SSS bölümlerinde, mezar taşı sayfasında ve site haritasında.
- **Türkçe başlık ve açıklamalar:** "mezar modelleri", "mezar taşı fiyatları", "mezar tamiri", "mezar bakımı", "aile mezarı", "mezar çeşmesi", "Karacaahmet mermerci" gibi aramalar için yeniden yazıldı (ana sayfanın üst bölümü değişmedi).
- **İçerik:** Galeriye mezar modeli türleri (açık, kapalı, yarı kapalı; tek, çift, aile; mermer, granit, karma) 6 dilde; SSS'ye 6 dilde 2 yeni soru ("Açık mezar mı, kapalı mezar mı?", "Mermer ve granit mezar kaç yıl dayanır?"); "Defin sonrası mezar ve mezar taşı ne zaman yapılır?"; Karacaahmet rehberine mermerci/mezarcı bilgisi ve yeni soru.
- **Diğer diller:** Ana sayfa başlıklarına ülke (Türkei / Турция / تركيا / 土耳其), Almanca ve Rusça bakım sayfalarına "Grabpflege" ve "Уход за могилами".
- **Yapılandırılmış veri:** Hizmet ve rehber sayfalarındaki sorular `FAQPage` olarak; işletme ve site için `alternateName` ("Ugur Mermer"); `additionalType`.
- **Etiketler:** Konum (`geo.region`, `geo.position`, `ICBM`), isteğe bağlı Bing / Yandex / Baidu doğrulama etiketleri (`src/site.json` → `verification`).
- **Yapay zekâ ve arama botları:** `llms.txt` artık her dilde kısa özet içeriyor; yeni `llms-full.txt` 6 dilde bütün hizmetleri ve soruları içeriyor. `robots.txt` içine Applebot, CCBot, Bytespider, cohere-ai, YouBot eklendi; kaynak klasörler taramaya kapatıldı.
- **IndexNow:** Anahtar dosyası ve yayın sonrası bildirim (`tools/indexnow.mjs`): Bing (ChatGPT arama ve Copilot da Bing dizinini kullanır) ve Yandex (Rusça aramalar) yeni sayfaları hızlı öğrenir.
- **Yayın:** GitHub Actions sayfaları her yayında `src/` klasöründen yeniden üretiyor. Klasörün tamamını tek komutla göndermek için `yayinla.sh` eklendi.
- **Not (Çince / Baidu):** GitHub, Baidu'nun tarayıcısını engellediği için site GitHub Pages'te durdukça Çin'deki Baidu aramalarında görünmez. Çince sayfalar Google ve Bing (Çin'de de çalışır) üzerinden bulunur.
