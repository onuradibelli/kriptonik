# Veri kaynakları ve kapsam — 13 Kasım 2026

## Likidasyon

Önceki sunucu toplaması iki dakikada beş saniyelik Binance/Bybit örnekleri alıyordu. Yeni `LiquidationCollector` Durable Object, kamu WebSocket bağlantılarını açık tutar, kalp atışları gönderir ve kopan bağlantıları yeniden açar. Olaylar gerçekleşme zamanlarıyla ortak D1 tablosuna yazılır. Sağlayıcı/ürün/olay kimliği aynı kaydın tekrar eklenmesini önler. Eski toplama tabloları yeni toplamla birleştirilmez.

| Kaynak | Entegrasyon | Kamu verisinin sınırı |
|---|---|---|
| Binance USDⓈ-M / COIN-M | Sürekli forceOrder akışı; COIN-M sözleşme tutarı exchangeInfo ile doğrulanır | Her sembol için 1 saniyelik son olay örneği; sunucu IP erişimi ayrıca izlenir |
| Bybit linear / inverse | Aktif tüm enstrümanlar; allLiquidation abonelikleri | Inverse büyüklük USD kontrat adedidir; fiyatla yeniden çarpılmaz |
| OKX SWAP / FUTURES | Sürekli liquidation-orders + dönüşümlü REST son kayıtları | REST için underlying zorunlu; sözleşme çarpanı doğrulanamayan satır sayılmaz |
| Gate USDT | Tüm aktif sözleşmeler; futures.public_liquidates | Boyut × quanto_multiplier × fiyat; sözleşme bilgisi zorunlu |
| Bitget USDT / USDC | Sürekli liquidation kanalı + sayfalı tarihsel kayıt | WebSocket saniye/parite/yön başına en büyük kaydı gönderebilir; REST'te gecikme ve sayfa sınırı var |
| HTX USDT | Aktif sözleşmeler dönüşümlü v3 son kayıtları | Eski v1 uç noktası kapalı; doğrulanan v3 GET kullanılır. Son kayıt limiti geçerli |
| Aster | Sürekli tüm piyasa forceOrder akışı | Sembol başına 1 saniyelik son olay örneği |
| dYdX | Tüm perpetual marketlerde v4_trades; sadece LIQUIDATION/LIQUIDATED türleri | Normal işlemler tasfiye olarak sayılmaz; ilk abonelik geçmişi atlanır |
| GMX | Arbitrum, Avalanche, MegaETH on-chain indexer | OrderExecuted + orderType 7; USD 30 ondalık birimden çevrilir; sembol resmî token/market eşleşmesiyle çözülür |
| Hyperliquid | İncelendi; genel toplama eklenmedi | Resmî liquidation/userEvents akışı kullanıcı adresine bağlı; normal trades akışı tasfiye bayrağı sağlamıyor. Tüm piyasa için node/arşiv veya doğrulanmış veri servisi gerekir |
| Drift / Lighter / Aevo / KuCoin Futures / MEXC Futures / BingX / Phemex / Deribit / Kraken Futures / BitMEX | İnceleme kapsamı; doğrulanmamış kaynak toplamda kullanılmaz | Bu sürümde ürün birimi, genel erişim veya olay yönü doğrulaması tamamlanmayan akışlara adaptör eklenmedi |

Tam piyasa toplamı veya CoinGlass ile birebir eşitlik iddia edilmez. Yeni sürekli kayıt kapsamının 24 saati doldurması gerekir; sağlayıcı örneklemesi ve bağlantı boşlukları olabilir. Kamu geçmişi olmayan dönemlere sayı üretilmez. Güncel kaynak durumları `/api/liquidation-sources` üzerinden görülebilir.

Resmî belgeler:
- https://developers.binance.com/en/docs/derivatives/usds-margined-futures/websocket-market-streams/All-Market-Liquidation-Order-Streams
- https://bybit-exchange.github.io/docs/v5/websocket/public/all-liquidation
- https://www.okx.com/docs-v5/en/
- https://www.gate.com/docs/developers/futures/ws/en/
- https://www.bitget.com/docs/catalog/market/derivatives
- https://www.bitget.com/docs/uta/websocket/public/Liquidation-Channel
- https://huobiapi.github.io/docs/usdt_swap/v1/en/
- https://docs.asterdex.com/for-developers/aster-api/api-documentation
- https://docs.dydx.xyz/indexer-client/websockets
- https://docs.gmx.io/docs/api/graphql/
- https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket/subscriptions

## ETF

Tarihsel v1 API 11 Kasım raporunu döndürürken resmî herkese açık SoSoValue sayfasının sunucuda oluşturulan tablosu 12 Kasım raporunu içeriyordu. `/api/etf-overview` artık bu yayımlanmış tabloyu beş dakika önbellekle alır; tarih/şema/15 varlık doğrulamasından geçmezse tarihsel API yedeğine döner. Bekleyen raporlar tamamlandı olarak etiketlenmez. API anahtarı tarayıcıya gönderilmez.

## Spot ve coin kataloğu

Binance, Bybit, OKX, Gate, KuCoin, Bitget, MEXC; Binance TR, Bybit TR, OKX TR, BtcTürk ve Paribu. Yalnızca sağlayıcının döndürdüğü gerçek spot pariteler listelenir. TRY fiyatı, başka borsanın USDT fiyatından türetilmez. Hatalı/boş kotasyonlar sıfır sayılmaz.

Katalog 500 varlık içerir. Yeni varlıklar CoinGecko kimliği, benzersiz sembol, aktif spot kotasyonu, likidite ve referans fiyat tutarlılığıyla süzülür. Mevcut sayfa adresleri korunur. Yenileme: `node --experimental-strip-types scripts/expand-coin-catalog.mjs`.
