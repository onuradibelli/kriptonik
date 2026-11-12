# Kriptonik — tam düzeltme notları

12 Kasım 2026. Bu paket önceki makale, başlıklı filigranlı görsel ve API güncellemelerini içerir.

## Düzeltilen davranışlar

- Fonlama: her borsanın gerçek ödeme dönemi ortak süreye çevrilir. İki geçerli borsa yeterlidir; eksik veri sıfır sayılmaz. Hedge yıllık getirisi iki eşit pozisyonun toplam sermayesi üzerinden hesaplanır. Coin terminali, detay kartları ve tablolar aynı hesap kurallarını kullanır.
- Hesaplayıcılar: giriş/çıkış gerçek işlem tutarlarından komisyon; miktar ağırlıklı DCA; bakım marjıyla izole likidasyon tahmini; likidasyonu aşan senaryoda yanıltıcı kâr sonucu yerine uyarı; sıfır, negatif, eksik ve taşan girdilerde doğrulama.
- Veri: canlı fiyat yerine eski statik fiyatın kullanılması kaldırıldı. Eksik fiyat, getiri, tasfiye ve fonlama değerleri sıfır yerine boş durum gösterir. Gerçek kaynak, ölçüm zamanı, referans ve eski kayıt ayrımları iyileştirildi.
- Global piyasa: CoinGecko → CoinPaprika → CoinLore yedek zinciri; doğrulanmış şema/zaman, istek birleştirme, son geçerli verinin D1 önbelleği. Yedek kayıt eski veri olarak açıkça etiketlenir.
- Borsa erişimi: Binance resmi public market-data alan adı ve bağımsız Bybit yedeği; izlenen paritelerle sınırlı REST/WS işlemleri. Genel türev çağrıları birleştirilerek gereksiz yük azaltıldı.
- Piyasa tablosu: gerçek veriye göre sıralama, fonlamada görünen değerle aynı yıllık oranı sıralama, klavye erişimi ve arama/sayfalama düzeltmeleri.
- Aylık performans: başarılı yanıt beş dakika önbelleğe alınır, aynı istekler birleştirilir ve geçici hatada en fazla bir tekrar yapılır. Önbellek anahtarı eski sürüm kayıtlarından ayrıdır; canlı veri istekleri tarayıcının eski HTTP önbelleğini kullanmaz. Veri zamanı korunur; sağlayıcı hız sınırı tekrar zorlanmaz ve hata yanıtı veri olarak önbelleğe alınmaz.
- Geçmiş: yenile düğmesi gerçekten veri alır; grafik zaman ekseni gerçek kayıt zamanlarını kullanır; CSV ham değerleri de içerir. Likidasyon geçmişindeki 48 saatlik kapsam düzeltildi.
- İçerik doğruluğu: doğrulanmamış token açılım tarihleri ve satış baskısı skorları kaldırıldı; arz etkisi hesaplayıcısı ve resmi proje kaynakları eklendi. Bilinmeyen değerlerden otomatik yön/sermaye akışı yorumu üretilmez.
- Coin terminali: tahmini BtcTürk fiyat satırı kaldırıldı; mevcutsa gerçek yerel kotasyon kullanılır. TradingView borsa seçimi kaynakla eşleşir.
- Bülten ve balina radarı: eski sabit fiyatlar kaldırıldı; işlem çıktısı/net transfer ayrımı açıklığa kavuşturuldu; yenileme ve hata durumları düzeltildi.
- İletişim: Turnstile yükleme ve ikinci mesajda doğrulamanın yeniden kurulması düzeltildi. Sunucu token/hostname doğrulaması korunur. Gerçek mesaj gönderilmeden başarı ve ret yolları mock testlerle sınandı.
- Görünüm: tema/tercihler eşzamanlanır, bozuk kayıtlar güvenli varsayılanlara döner; portföy eksik fiyatla yanlış toplam sunmaz. Mobil taşma, başlıklar, bağlantılar, görsel alt metinleri ve SEO alanları tarandı.
- Sembol uyumluluğu: tek harfli ve Unicode borsa pariteleri tüm doğrulayıcılarda desteklenir. Yayımlanan bütün pariteler toplu API testine dahildir. Günlük veri yenileme izlenen sembol listesini de günceller; doğrulanmamış token açılım örnekleri ve uydurma eksik fiyat/hacim/arz değerleri üretmez.
- İlk açılış: ana içerik için yükleme sınırı eklendi; reklam betiği belge hazır olduktan sonra yüklenir. Üretimdeki aralıklı hydration hatası giderildi.
- Yayın: PR doğrulaması canlıya dağıtım yapmaz; yalnızca main push dağıtımı tetikler. Cloudflare keep_vars korunur; mevcut gizli anahtarlar pakete alınmaz.

## Çalıştırma

Node.js 22 veya üstü. `npm ci`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. Tam API/D1 davranışı için derlemeden sonra `npx --no-install wrangler dev --port 8142`. Next geliştirme sunucusu tek başına Worker API sağlamaz. `.env.example` örnektir; gerçek anahtarları kaynak koda yazmayın.

## Kaynak depo ve CMS

CMS GitHub main dalına yazar ve workflow tekrar yayınlar. Manuel Cloudflare yayınının kalıcı olması için bu kaynakların depoya da aktarılması gerekir. GitHub bağlantısı olmadan deponun güncellendiği varsayılmamalıdır. ZIP gizli anahtar, node_modules ve yerel D1/veritabanı içermez. Canlı D1 korunur; global önbellek tablosu ilk kullanımda eklenir.

## Doğrulama sınırları

API sağlayıcıları erişim ve oran sınırlarını değiştirebilir; test anındaki sonuçlar kesintisizlik garantisi değildir. Likidasyon hesapları eğitim amaçlı yaklaşık değerlerdir; borsanın risk kademeleri ve ücretleri ayrıca geçerlidir. Turnstile için CAPTCHA aşılmadı ve gerçek kullanıcı mesajı gönderilmedi. Yönetici hesabında içerik yayımlama/silme işlemi test amacıyla yapılmadı.
