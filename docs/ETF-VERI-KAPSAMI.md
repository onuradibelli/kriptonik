# ETF veri kapsamı — 13 Kasım 2026

SoSoValue v1 API ile web tablosu aynı kapsamı ve aynı rapor anını sunmuyor.

- Resmî `GET /etfs/summary-history` şeması ve gerçek anahtarlı istekler kontrol edildi. USD değerlerine çarpan uygulanmaz.
- ABD API kapsamı: BTC, ETH, XRP, SOL, LTC, HBAR, DOGE, LINK, AVAX, DOT.
- Web tablosunda ayrıca ZEC, HYPE, BNB, NEAR ve TRX var. HYPE ve ZEC API istekleri geçersiz sembol yanıtı veriyor. Bu varlıklar sitede kaynak bağlantısı ve “API kapsamı dışında” durumuyla gösterilir; sayısal veri veya sıfır akış üretilmez.
- API'nin son kayıt tarihi varlığa göre değişebilir. Son gün boşsa önceki tarih bugünün verisi diye gösterilmez. Null kayıtlar korunur.
- Üst toplamlar 10 API varlığının aynı gün kayıtlarıyla hesaplanır. Varlıklardan birine erişilemezse toplam hesaplanmaz. Tüm kripto ETF piyasası toplamı olarak sunulmaz.
- API yalnızca son bir ayı sunduğu için gecikmiş raporun eksiksiz 30 günlük geçmişi bulunmayabilir. Dönem başlangıç/bitiş tarihleri açıkça gösterilir; üst dönem toplamında varlıkların ortak veri aralığı kullanılır.
- Pozitif/negatif fon akışı tek başına kurumsal alım/satım veya fiyat yönü kanıtı değildir.

## Kota ve güvenlik

Anahtar yalnızca şifreli GitHub Actions sırrı `SOSO_API_KEY` üzerinden Cloudflare Worker `SOSO_ETF_API_KEY` sırrına aktarılır. Önceki `SOSO_API_KEY` değişkeni yalnızca eski kurulumlar için yedek isimdir; yeni şifreli sır önceliklidir. Kaynak dosyalarına, tarayıcıya veya ZIP paketine eklenmez. GitHub CI mevcut Cloudflare yayın erişimini kullanır. `keep_vars: true` diğer Worker sırlarını korur.

Resmî v1 kota: anahtar başına 20 istek/dakika, 100.000 istek/ay. Overview, geçmiş, kaynak durumu ve performans özeti aynı 10 dakikalık D1 önbelleğini paylaşır. D1 yenileme kilidi farklı Worker konumlarının aynı anda toplu istek göndermesini engeller; US/HK birlikte en fazla 13 istek/yenileme yapar. Sağlayıcı hata verirse bir dakika tekrar fırtınası önlenir. Yanıtta kaynak kontrol zamanı korunur; tarayıcı/CDN yanıtları `no-store` kullanır. Anahtar değişince önbellek anahtarı da değişir; sırın kendisi D1'e yazılmaz.

## Resmî kaynaklar

- API kapsamı ve USD alanları: https://sosovalue-1.gitbook.io/sosovalue-api-doc/2.-etf/summary-history
- Kota: https://sosovalue-1.gitbook.io/sosovalue-api-doc/rate-limit
- Web tablosu: https://sosovalue.com/assets/etf/us-crypto-spot
- BTC ayrıntısı: https://sosovalue.com/assets/etf/us-btc-spot

Canlı web sayfasının tamamlanmamış günlük tutarları, API'nin son raporuyla doğrudan karşılaştırılmamalıdır. Örneğin kontrolde BTC API'nin son raporu 11 Kasım iken web sayfası 12 Kasım için henüz tamamlanmamış bir tutar gösteriyordu. Web genel görünümündeki bazı kümülatif/net varlık toplamları, aynı kaynağın varlık ayrıntı sayfasıyla da farklıydı; bu yüzden web tablosu kazınıp kesin veri olarak sunulmadı.
