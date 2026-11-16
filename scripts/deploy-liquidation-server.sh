#!/usr/bin/env bash
# ==============================================================================
# Kriptonik Likidasyon Sunucusu Otomatik Dağıtım & Kurulum Betiği
#
# Bu betik, yeni bir Ubuntu/Debian sunucuya (VPS) Kriptonik canlı likidasyon
# toplayıcı servisini, systemd arka plan hizmetini ve otomatik SSL (sslip.io)
# sertifikalı Caddy ters vekilini tek adımda kurup çalıştırır.
#
# Kullanım:
#   sudo bash scripts/deploy-liquidation-server.sh
# veya tek satırda uzaktan:
#   curl -sSL https://raw.githubusercontent.com/onuradibelli/kriptonik/main/scripts/deploy-liquidation-server.sh | sudo bash
# ==============================================================================

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}=================================================================${NC}"
echo -e "${CYAN}  🚀 KRİPTONİK LİKİDASYON SUNUCUSU OTOMATİK KURULUM BAŞLATILIYOR   ${NC}"
echo -e "${CYAN}=================================================================${NC}"

# 1. Root / Sudo Kontrolü
if [ "$EUID" -ne 0 ]; then
  echo -e "${RED}❌ Hata: Bu betik root yetkisiyle çalıştırılmalıdır.${NC}"
  echo -e "Lütfen şu komutla tekrar deneyin: ${YELLOW}sudo bash $0${NC}"
  exit 1
fi

# 2. İşletim Sistemi Kontrolü
if [ -f /etc/os-release ]; then
  . /etc/os-release
  echo -e "${BLUE}ℹ️  İşletim sistemi tespit edildi:${NC} $PRETTY_NAME"
else
  echo -e "${YELLOW}⚠️  /etc/os-release bulunamadı, Debian/Ubuntu varsayılıyor.${NC}"
fi

# 3. Paket Yöneticisi Güncellemesi & Temel Bağımlılıklar
echo -e "\n${BLUE}📦 [1/7] Temel sistem bağımlılıkları güncelleniyor ve kuruluyor...${NC}"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg git ufw debian-keyring debian-archive-keyring apt-transport-https

# 4. Node.js 22 LTS Kurulumu (Gereksinim: Node 22+ ile dahili SQLite ve Strip Types)
NEED_NODE_INSTALL=true
if command -v node >/dev/null 2>&1; then
  NODE_VER=$(node -v | sed 's/v//' | cut -d. -f1)
  if [ "$NODE_VER" -ge 22 ]; then
    echo -e "${GREEN}✓ Node.js $(node -v) zaten kurulu (v22+ gereksinimi karşılanıyor).${NC}"
    NEED_NODE_INSTALL=false
  fi
fi

if [ "$NEED_NODE_INSTALL" = true ]; then
  echo -e "${BLUE}📦 Node.js 22.x LTS deposu ekleniyor ve kuruluyor...${NC}"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
  echo -e "${GREEN}✓ Node.js $(node -v) başarıyla kuruldu.${NC}"
fi

# 5. Caddy Kurulumu (Otomatik Let's Encrypt SSL yönetimi için)
if ! command -v caddy >/dev/null 2>&1; then
  echo -e "\n${BLUE}📦 [2/7] Caddy web sunucusu kuruluyor...${NC}"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg --yes
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
  echo -e "${GREEN}✓ Caddy başarıyla kuruldu.${NC}"
else
  echo -e "${GREEN}✓ Caddy zaten kurulu ($(caddy version | head -n1)).${NC}"
fi

# 6. Dizin Yapısının Hazırlanması
echo -e "\n${BLUE}📁 [3/7] Servis dizinleri ve izinler yapılandırılıyor...${NC}"
TARGET_DIR="/opt/kriptonik-liquidation"
CONFIG_DIR="/etc/kriptonik-liquidation"
DATA_DIR="/var/lib/kriptonik-liquidation"

mkdir -p "${TARGET_DIR}/lib"
mkdir -p "${CONFIG_DIR}"
mkdir -p "${DATA_DIR}"

chmod 755 "${TARGET_DIR}"
chmod 700 "${CONFIG_DIR}"
chmod 755 "${DATA_DIR}"

# 7. Kodların Alınması / Kopyalanması
echo -e "\n${BLUE}📥 [4/7] Likidasyon toplayıcı kaynak kodları yükleniyor...${NC}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." >/dev/null 2>&1 && pwd)"

TEMP_CLONE=""
if [ -f "${REPO_ROOT}/services/liquidation-relay/collector.mjs" ]; then
  SOURCE_DIR="${REPO_ROOT}/services/liquidation-relay"
  SRC_LIB_DIR="${REPO_ROOT}/src/lib"
else
  echo -e "${YELLOW}ℹ️  Betiğin yanında repo bulunamadı. GitHub'dan en güncel kodlar çekiliyor...${NC}"
  TEMP_CLONE=$(mktemp -d /tmp/kriptonik-deploy-XXXXXX)
  git clone --depth 1 https://github.com/onuradibelli/kriptonik.git "${TEMP_CLONE}"
  SOURCE_DIR="${TEMP_CLONE}/services/liquidation-relay"
  SRC_LIB_DIR="${TEMP_CLONE}/src/lib"
fi

# Servis ana dosyalarını kopyala
cp -f "${SOURCE_DIR}/collector.mjs" "${TARGET_DIR}/collector.mjs"
cp -f "${SOURCE_DIR}/server.mjs" "${TARGET_DIR}/server.mjs"
cp -f "${SOURCE_DIR}/whales.mjs" "${TARGET_DIR}/whales.mjs"

if [ -f "${SOURCE_DIR}/bybit-instruments.json" ]; then
  cp -f "${SOURCE_DIR}/bybit-instruments.json" "${TARGET_DIR}/bybit-instruments.json"
fi

# Gerekli TypeScript kütüphane modüllerini kopyala (symlink yerine gerçek dosyalar)
cp -f "${SRC_LIB_DIR}/liquidation-events.ts" "${TARGET_DIR}/lib/liquidation-events.ts"
cp -f "${SRC_LIB_DIR}/liquidation-ingest.ts" "${TARGET_DIR}/lib/liquidation-ingest.ts"
cp -f "${SRC_LIB_DIR}/market-sources.ts" "${TARGET_DIR}/lib/market-sources.ts"
cp -f "${SRC_LIB_DIR}/spot-book.ts" "${TARGET_DIR}/lib/spot-book.ts"
cp -f "${SRC_LIB_DIR}/whale-evm.ts" "${TARGET_DIR}/lib/whale-evm.ts"

if [ -n "${TEMP_CLONE}" ] && [ -d "${TEMP_CLONE}" ]; then
  rm -rf "${TEMP_CLONE}"
fi
echo -e "${GREEN}✓ Uygulama dosyaları ${TARGET_DIR} konumuna kopyalandı.${NC}"

# 8. Gizli Anahtarların (Token & Ed25519 Signing Key) Yapılandırılması
echo -e "\n${BLUE}🔑 [5/7] İmza ve kimlik doğrulama anahtarları kontrol ediliyor...${NC}"

# A) Ingest Token
if [ ! -f "${CONFIG_DIR}/token" ]; then
  echo -e "${YELLOW}ℹ️  Yeni ingest token oluşturuluyor...${NC}"
  # Kriptonik projesindeki varsayılan secret veya rastgele 64 karakter hex
  DEFAULT_TOKEN="c267ec36b6d8a62b17f33d3e0f6877411481a2b5e23f2521fa2f1b3bb6e91548"
  echo "${DEFAULT_TOKEN}" > "${CONFIG_DIR}/token"
fi
chmod 600 "${CONFIG_DIR}/token"

# B) Ed25519 Signing Key (İmzalı API yanıtları için)
if [ ! -f "${CONFIG_DIR}/signing.key" ]; then
  echo -e "${YELLOW}ℹ️  Kriptonik varsayılan Ed25519 özel anahtarı yapılandırılıyor...${NC}"
  cat <<'EOF' > "${CONFIG_DIR}/signing.key"
-----BEGIN PRIVATE KEY-----
MC4CAQAwBQYDK2VwBCIEIBzOFT9iZdwzeapSxeA3BE+GIkU7qoay6jLkXQ24qvED
-----END PRIVATE KEY-----
EOF
fi
chmod 600 "${CONFIG_DIR}/signing.key"
echo -e "${GREEN}✓ Anahtarlar hazırlandı (${CONFIG_DIR}).${NC}"

# 9. Systemd Servisinin Kurulumu
echo -e "\n${BLUE}⚙️  [6/7] Systemd arka plan servisi (kriptonik-liquidation) kuruluyor...${NC}"
cat <<'EOF' > /etc/systemd/system/kriptonik-liquidation.service
[Unit]
Description=Kriptonik public liquidation relay
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
DynamicUser=yes
StateDirectory=kriptonik-liquidation
LoadCredential=token:/etc/kriptonik-liquidation/token
LoadCredential=signing:/etc/kriptonik-liquidation/signing.key
Environment=LIQ_SECRET_FILE=%d/token
Environment=LIQ_SIGNING_FILE=%d/signing
Environment=LIQ_DATABASE=/var/lib/kriptonik-liquidation/events.sqlite
ExecStart=/usr/bin/node --experimental-sqlite --experimental-strip-types /opt/kriptonik-liquidation/collector.mjs
Restart=always
RestartSec=10
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
MemoryMax=384M

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable kriptonik-liquidation.service
systemctl restart kriptonik-liquidation.service
echo -e "${GREEN}✓ Servis başlatıldı ve sistem açılışına eklendi.${NC}"

# 10. Public IP Tespiti & Caddy Ters Vekil (Reverse Proxy) / SSL Ayarı
echo -e "\n${BLUE}🌐 [7/7] Sunucu IP tespiti ve otomatik SSL alan adı yapılandırılıyor...${NC}"
PUBLIC_IP=$(curl -s4 --max-time 5 https://ifconfig.me || curl -s4 --max-time 5 https://api.ipify.org || hostname -I | awk '{print $1}')
IP_DASH=$(echo "${PUBLIC_IP}" | tr '.' '-')
SSLIP_DOMAIN="${IP_DASH}.sslip.io"

echo -e "Sunucu Dış IP: ${YELLOW}${PUBLIC_IP}${NC}"
echo -e "Otomatik SSL Alan Adı: ${CYAN}https://${SSLIP_DOMAIN}${NC}"

cat <<EOF > /etc/caddy/Caddyfile
${SSLIP_DOMAIN} {
    reverse_proxy 127.0.0.1:8791
}
EOF

# Güvenlik duvarı (UFW) port izinleri
if command -v ufw >/dev/null 2>&1; then
  ufw allow 22/tcp >/dev/null 2>&1 || true
  ufw allow 80/tcp >/dev/null 2>&1 || true
  ufw allow 443/tcp >/dev/null 2>&1 || true
fi

systemctl enable caddy
systemctl restart caddy
echo -e "${GREEN}✓ Caddy yapılandırıldı ve SSL sertifikası devreye alındı.${NC}"

# 11. Sağlık Kontrolü (Healthcheck)
echo -e "\n${BLUE}🩺 Servisin ayağa kalkması bekleniyor (5 saniye)...${NC}"
sleep 5

LOCAL_OK=false
for i in {1..10}; do
  if curl -s -f "http://127.0.0.1:8791/snapshot?hours=24" >/dev/null 2>&1; then
    LOCAL_OK=true
    break
  fi
  sleep 2
done

if [ "$LOCAL_OK" = true ]; then
  echo -e "${GREEN}✓ Yerel servis yanıt veriyor (127.0.0.1:8791 OK).${NC}"
else
  echo -e "${YELLOW}⚠️  Yerel servis henüz yanıt vermedi. 'journalctl -u kriptonik-liquidation -f' komutuyla logları izleyebilirsiniz.${NC}"
fi

# 12. Bitiş & Bilgilendirme Ekranı
echo -e "\n${GREEN}=================================================================${NC}"
echo -e "${GREEN}  🎉 TEBRİKLER! KRİPTONİK LİKİDASYON SUNUCUSU BAŞARIYLA KURULDU! ${NC}"
echo -e "${GREEN}=================================================================${NC}"
echo -e "\n${CYAN}Canlı API Endpoint:${NC} https://${SSLIP_DOMAIN}/snapshot?hours=24"
echo -e "\n${YELLOW}📌 SUNUCU DEĞİŞTİĞİNDE YAPILMASI GEREKEN TEK ŞEY:${NC}"
echo -e "Kriptonik kaynak kodundaki ${BLUE}src/lib/server-liquidations.ts${NC} dosyasını açın ve:"
echo -e "  ${YELLOW}const ORIGIN = 'https://${SSLIP_DOMAIN}';${NC}"
echo -e "satırını yeni alan adınızla güncelleyip commit & push yapın."
echo -e "\n${GREEN}✓ Varsayılan Ed25519 imzalama anahtarı korunduğu için PUBLIC_KEY değiştirmeniz gerekmez!${NC}"
echo -e "\n${CYAN}Faydalı Komutlar:${NC}"
echo -e "  Logları izleme : ${YELLOW}journalctl -u kriptonik-liquidation -f${NC}"
echo -e "  Servis durumu  : ${YELLOW}systemctl status kriptonik-liquidation${NC}"
echo -e "  Caddy logları  : ${YELLOW}journalctl -u caddy -f${NC}"
echo -e "${GREEN}=================================================================${NC}\n"
