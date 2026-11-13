# Kriptonik (kriptonik.com)

> Sıfır Gürültü, Maksimum Sinyal — Canlı Kripto Para Veri, Likidasyon Isı Haritası ve On-Chain Türev Analiz Terminali.

## 12 Kasım 2026 düzeltmesi

Fonlama dönemleri ortak süreye çevrilir; arbitraj yıllık getirisi iki eşit pozisyonun toplam sermayesi üzerinden hesaplanır. Eksik borsa ve eski fiyatlar sıfır veya canlı veri sayılmaz. Kilit açılımlarında doğrulanmamış tarih ve risk skorları kaldırılmış, resmi kaynaklar ve arz etkisi hesaplayıcısı eklenmiştir. PnL, kaldıraç, DCA ve komisyon araçları geçersiz girdileri reddeder. Global piyasa kaynağı CoinGecko → CoinPaprika → CoinLore zincirini ve etiketli son geçerli kayıt önbelleğini kullanır. Ayrıntılar: `TAM-DUZELTME-NOTLARI.md`.

## Mimari

```
GitHub main → GitHub Actions → npm run build (Next.js static export → dist/)
                            → npx wrangler deploy (Cloudflare Worker + Assets + D1)
Kullanıcı → kriptonik.com → Worker (API proxy'leri, D1) + statik HTML (Cloudflare edge)
```

- **Ön yüz**: Next.js 15 App Router, `output: 'export'` (statik HTML), Tailwind, React 19.
- **API katmanı**: `worker.ts` — tek Worker dosyası; borsa API proxy'leri, D1 şeması ve cron işleri.
- **Veri**: canlı fiyat/fonlama/likidasyon tarayıcıda borsa WebSocket + Worker API'lerinden; D1 OKX likidasyon geçmişi ve CMS içerik tutar.
- **İçerik yönetimi**: `/admin` paneli → GitHub OAuth (worker) → `content/` klasörüne commit.

## Komutlar

```bash
npm install          # Bağımlılıklar
npm run dev          # Yerel geliştirme sunucusu
npm run typecheck    # TypeScript tip kontrolü
npm run lint         # ESLint (flat config)
npm test             # Birim testleri (node --test, format vb.)
npm run build        # Üretim derlemesi (static export → dist/)
npx wrangler dev     # Worker + D1 ile yerel tam yığın (npm start yerine önerilir)
npm run deploy       # wrangler deploy (manuel; normal akış GitHub Actions)
```

> `npm start` (`npx serve dist`) statik çıktıyı sunar ama Worker davranışını (API proxy, D1) sunmaz — yerel geliştirmede `npx wrangler dev` kullanın.

## API uçları (Worker)

- `/api/derivatives` — Binance + Bybit + OKX gerçek fonlama; Bybit kapsamlı açık pozisyon
- `/api/likidasyon-durumu` — OKX gerçek 24s likidasyon (D1)
- `/api/etf-flows`, `/api/etf-overview` — SoSoValue ETF akışları
- `/api/kur-tr` — Borsa USDT/TRY fiyatları + günlük USD/TRY göstergesi + prim
- `/api/performance`, `/api/performance-detail` — Bybit klines tabanlı getiri
- `/api/csp-report` — CSP ihlal raporları
- `/api/deploy-done` — deploy durumu (Bearer auth zorunlu)
- `/api/cms/*` — CMS OAuth + içerik

## Secret'lar (Cloudflare Secrets — repoya KOYULMAZ)

`CMS_GITHUB_SECRET`, `SOSO_API_KEY`, `CF_API_TOKEN`, `CF_ZONE_ID`, `CLOUDFLARE_ACCOUNT_ID`, `GA_MEASUREMENT_ID`, `ADS_CLIENT`.

## Gömülebilir Widget'lar (P3-7)

Herhangi bir sayfaya iframe ile gömülebilir; her widget "Kriptonik ile güçlendirilmiştir" geri bağlantısı taşır:

```html
<!-- Korku & Açgözlülük Endeksi -->
<iframe src="https://kriptonik.com/embed/fng" width="280" height="120" style="border:0"></iframe>

<!-- BtcTürk canlı USDT/TRY + kripto dolar primi -->
<iframe src="https://kriptonik.com/embed/usdt-try" width="280" height="130" style="border:0"></iframe>

<!-- 8 saatlik fonlama oranı (sorgu parametresiyle sembol seçin) -->
<iframe src="https://kriptonik.com/embed/funding?symbol=BTCUSDT" width="280" height="150" style="border:0"></iframe>
```

## İçerik

`content/` klasörü: rehberler, sözlük, duyurular, footer bağlantıları, site ayarları, reklam yapılandırması. `/admin` paneli ile düzenlenir; doğrudan JSON dosyası olarak da düzenlenebilir.

## Veri doğruluk politikası

Sitede formülle üretilmiş sahte veri **gösterilmez**; veri kaynağı erişilemezse arayüz "—" ve "Veri alınamadı" durumu gösterir. Model tabanlı tahminler her yerde "Model tahmini" rozetiyle işaretlenir (bkz. `/metodoloji`).

## Lisans

MIT © 2026 Kriptonik

### ETF kapsamı ve anahtar yenileme

SoSoValue anahtarı GitHub Actions → Secrets → `SOSO_API_KEY` altında şifreli saklanır; ana dal yayını Cloudflare Worker `SOSO_ETF_API_KEY` sırrını günceller. Değerleri dosyaya veya Git commit’ine koymayın. API/web kapsamı farkı ve ortak gün hesaplaması için [ETF veri kapsamı](docs/ETF-VERI-KAPSAMI.md) belgesine bakın.
