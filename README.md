# App Screenshot Studio

App Store ve Google Play için mağaza ekran görüntüsü üretir. Ekran
görüntülerini bırak, cihaz çerçevesi ve pazarlama metni ekle, tüm zorunlu
boyutları tek ZIP olarak indir.

Her şey tarayıcıda çalışır — görseller hiçbir sunucuya yüklenmez.

## Desteklenen cihazlar

| Cihaz | Boyutlar | Mağaza |
| --- | --- | --- |
| iPhone 6.9" | 1320×2868, 1290×2796 | App Store |
| iPhone 6.5" | 1284×2778, 1242×2688 | App Store |
| iPad 13" | 2064×2752 | App Store |
| iPad 11" | 1668×2388 | App Store |
| Android telefon | 1080×1920 | Google Play |
| Android tablet 7" | 1080×1920 | Google Play |
| Android tablet 10" | 1600×2560 | Google Play |

Çerçeveler PNG değil, canvas üzerine vektörel çizilir: dynamic island, notch,
punch-hole kamera, yan tuşlar ve metalik gövde gradyanı koddan gelir. Bu yüzden
her çözünürlükte keskindir ve çerçeve rengi anında değişir.

## Çalıştırma

Docker ile (önerilen):

```bash
docker compose up --build
# http://localhost:3000
```

Hot-reload'lu geliştirme:

```bash
docker compose --profile dev up dev
# http://localhost:3001
```

Docker olmadan (Node 20+ gerekir):

```bash
npm install
npm run dev
```

## Kullanım

1. **Telefon görselleri** ve **Tablet görselleri** yuvalarına ekran
   görüntülerini bırak. Telefon ve tablet ekranları farklı en/boy oranındadır;
   aynı görseli iki çerçeveye sokmak birini bozar, bu yüzden yuvalar ayrıdır.
   Dosyalar, o yuvası boş olan ilk slayttan itibaren dağıtılır ve önizleme o
   slayda atlar.
2. Sağ panelin en üstünden bir **şablon** seç.
3. Sol alttan hedef cihazları seç.
4. Sağ panelden metni, tipografiyi, arka planı ve cihaz yerleşimini ayarla.
5. **Tümünü ZIP indir** — her cihaz × her boyut × her slayt için bir dosya.

`Slayt N görselleri` bölümünden aktif slaydın görselini **değiştirebilir** ya da
**kaldırabilirsin**. `İkili` yerleşim açıkken arkadaki cihaz için ayrı bir görsel
yuvası belirir; boş bırakırsan bir sonraki slaydın görseli kullanılır.

`Config indir` / `Config yükle` ile projeyi (görseller dahil) JSON olarak
taşıyabilirsin. Tarayıcı yenilendiğinde metin ve stil korunur; görseller
localStorage kotasını aşacağı için saklanmaz.

## Şablonlar

Şablon; düzeni, renk modunu, tipografi renklerini ve cihaz yerleşimini birlikte
kurar. Font seçimin korunur — font ayrı bir eksendir.

| Şablon | Ne yapar |
| --- | --- |
| Vitrin | Renkler ekran görüntüsünden gelir; cihaz ortada, metin üstte |
| Sade | Açık zemin, koyu metin, gümüş çerçeve |
| Gece | Derin koyu dairesel zemin; metin altta |
| Akış | Renkler ilk slayttan son slayda doğru kayar |
| İkili | İki cihaz: biri düz ve önde, diğeri eğik ve arkada |
| Panorama | Eğik cihaz iki slayta bölünür; arka plan kesintisiz akar |

Kartlardaki küçük resimler `renderPoster` ile, senin görselin ve metninle çizilir
— seçtiğinde ne olacağını gösterir. Şablon stilin tamamını belirler; yarım
uygulanırsa önceki şablonun eğimi ya da panoraması geride kalır. Aşağıdaki
ayarlardan birini elle değiştirdiğinde kart seçimi düşer, kompozisyon korunur.

## Arka plan modları

- **Otomatik** — her slaydın arka planı, o slaydın ekran görüntüsündeki baskın
  renklerden üretilir. Renkler beyaz metnin okunabileceği bir parlaklık
  aralığına çekilir.
- **Geçişli** — renkler ilk slaydın görselinden son slaydınkine doğru kademeli
  değişir. Mağazada yana kaydırdıkça arka plan yavaşça dönüşür.
- **Manuel** — renkleri kendin seçersin. Hazır gradyanlar ve tek tıkla
  "görselden üret" vardır.

## Cihaz yerleşimi

`Eğim` kaydıracı cihazı döndürür ve aşağıdaki iki moddan bağımsız çalışır.

### İkinci cihaz

Tek slaytta iki cihaz: birincisi düz ve önde, ikincisi eğik ve arkada. Boş
kalan alanı doldurur. İkincinin ekranına sol panelden ayrı bir görsel
koyabilirsin; koymazsan bir sonraki slaydın görseli görünür, böylece aynı
görüntü iki kez tekrarlanmaz. `Aralık` kaydıracı ikisini merkezden simetrik
olarak açar.

### Panorama

Açıkken cihaz slayt çiftleri arasında bölünür: 1. slaytta sağ yarısı, 2.
slaytta sol yarısı görünür. Mağazada yan yana dizilince tek kompozisyon olur.
Arka plan gradyanı da slaytlar boyunca kesintisiz akar.

Her yarıda kendi slaydının ekran görüntüsü görünür — yani tek telefonun içinde
iki farklı ekran. Klasik panorama (aynı ekranın devam etmesi) istiyorsan iki
slayta aynı görseli koy.

Tek sayıda slaytta sonuncusu eşsiz kalır ve ortada çizilir. `Otomatik` renk
modu her slayda ayrı renk verdiği için panoramada sınırlarda kırılma olur;
kesintisiz akış için `Geçişli` veya `Manuel` kullan.

Slaytların mağazadaki gibi yan yana göründüğü film şeridi, önizlemenin altında
durur; panorama ve `Geçişli` renk modu ancak orada anlam kazanır.

## Dosya biçimi

`Otomatik` biçimde App Store PNG, Google Play JPEG alır. Google Play alfa
kanalı olmayan görsel istediği için PNG'yi zorlamak yüklemenin reddedilmesine
yol açabilir.

## Mimari

Önizleme ve export **aynı** render fonksiyonunu çağırır
(`lib/render.ts` → `renderPoster`). Fonksiyon ölçek bağımsızdır: bütün ölçüler
`width` üzerinden türetilir, dolayısıyla 400 px'lik önizleme ile 2064 px'lik
export birebir aynı kompozisyonu verir. Gördüğün şey indirdiğin şeydir.

- `lib/devices.ts` — cihaz spesifikasyonları, çerçeve geometrisi, mağaza boyutları
- `lib/render.ts` — canvas çizim motoru (arka plan, metin sarma, çerçeve, panorama)
- `lib/background.ts` — üç arka plan modunun renk hesabı, palet önbelleği
- `lib/palette.ts` — görüntüden baskın renk çıkarımı
- `lib/templates.ts` — hazır şablonlar; seçili şablon stilden türetilir, ayrı durum tutulmaz
- `lib/export.ts` — ZIP üretimi, biçim seçimi
- `lib/project.ts` — proje durumu, görsel yuvaları, kalıcılık, config içe/dışa aktarma

Fontlar `@fontsource-variable` üzerinden npm'den gelir, Google Fonts'a ağ isteği
yapılmaz. Docker imajı bu yüzden offline derlenir ve Türkçe karakterler
(ğ, ş, ı, İ) latin-ext alt kümesinden sorunsuz yüklenir.

İkonlar Font Awesome'ın SVG çekirdeğinden (`@fortawesome/react-fontawesome`)
gelir — CDN yok, kullanılan ikonlar tek tek import edildiği için bundle'a
yalnızca onlar girer. `app/layout.tsx` içindeki `config.autoAddCss = false`
şarttır: kütüphane kendi `<style>` etiketini çalışma anında eklemeye çalışır ve
kapatılmazsa ikonlar ilk karede dev boyutta görünür.

Tailwind v3 kullanılır; v4'ün lightningcss bağımlılığı 32-bit Windows için
native binary yayınlamıyor ve o ortamlarda derleme kırılıyor.
