# Kriptonik Likidasyon & Balina Takip Sunucusu (Liquidation Relay)

Bu servis, kripto para borsalarından (Binance, Bybit, Bitget, OKX, Gate, Aster, Hyperliquid, HTX, GMX, dYdX, Lighter) canlı likidasyon verilerini ve EVM zincirlerinden (Ethereum, BNB Chain, Arbitrum) büyük balina transferlerini toplayıp yerel SQLite veri tabanında tutan, Ed25519 ile kriptografik olarak imzalayan bağımsız Linux arka plan servisidir.

---

## ⚡ Yeni Sunucuya Otomatik Kurulum (1 Dakikada)

Yeni bir Ubuntu veya Debian sunucu aldığınızda tek yapmanız gereken sunucuya SSH ile bağlanıp şu komutu çalıştırmaktır:

```bash
curl -sSL https://raw.githubusercontent.com/onuradibelli/kriptonik/main/scripts/deploy-liquidation-server.sh | sudo bash
```

veya repoyu klonladıktan sonra:

```bash
git clone https://github.com/onuradibelli/kriptonik.git
cd kriptonik
sudo bash scripts/deploy-liquidation-server.sh
```

### Betik Neler Yapar?
1. **Node.js 22 LTS** ve **Caddy** web sunucusunu otomatik kurar.
2. Servis dosyalarını `/opt/kriptonik-liquidation/` dizinine yerleştirir.
3. Kriptografik imzalama (`signing.key`) ve token dosyalarını `/etc/kriptonik-liquidation/` altına hazırlar.
4. **systemd** servisini (`kriptonik-liquidation.service`) oluşturur ve arka planda sürekli çalışacak (otomatik yeniden başlama destekli) şekilde devreye alır.
5. Sunucunun dış IP adresini otomatik tespit edip **`IP.sslip.io`** üzerinden anında ücretsiz Let's Encrypt SSL sertifikasını aktif eder.

---

## 🔄 Sunucu Değiştiğinde Yapılacak Tek İşlem

Betik tamamlandığında size yeni bir SSL alan adı verecektir (örneğin: `https://123-45-67-89.sslip.io`).

Kriptonik projenizde yalnızca `src/lib/server-liquidations.ts` dosyasını açıp ORIGIN adresini güncellemeniz yeterlidir:

```typescript
const ORIGIN = 'https://123-45-67-89.sslip.io';
```

Varsayılan Ed25519 imzalama anahtarı korunduğu için **PUBLIC_KEY değiştirmenize gerek yoktur**.

---

## 🛠️ Yararlı Yönetim Komutları

```bash
# Servis loglarını anlık takip etme
journalctl -u kriptonik-liquidation -f

# Servis durumunu kontrol etme
systemctl status kriptonik-liquidation

# Servisi yeniden başlatma
systemctl restart kriptonik-liquidation

# Caddy web sunucusu logları
journalctl -u caddy -f
```
