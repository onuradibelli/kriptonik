/**
 * Kriptonik Rehber & Sözlük İçerik Kataloğu
 * Otomatik sosyal medya paylaşımları ve eğitici spotlar için statik veri havuzu.
 */

export interface EduGuideItem {
  type: "guide";
  slug: string;
  title: string;
  description: string;
  category: string;
  readMinutes: number;
  image: string;
  url: string;
}

export interface EduGlossaryItem {
  type: "glossary";
  slug: string;
  term: string;
  en: string;
  category: string;
  shortDef: string;
  example: string | null;
  image: string;
  url: string;
}

export type EduItem = EduGuideItem | EduGlossaryItem;

export const EDU_GUIDES: EduGuideItem[] = [
  {
    "type": "guide",
    "slug": "account-abstraction-erc-4337-nedir",
    "title": "Account Abstraction (ERC-4337) nedir? Akıllı cüzdanların mimarisi",
    "description": "Account Abstraction ve ERC-4337 standardı nedir? UserOperation, Bundler, Paymaster mekanizmaları ve akıllı sözleşme cüzdanlarının çalışma mantığı rehberi.",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/account-abstraction-erc-4337-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/account-abstraction-erc-4337-nedir/"
  },
  {
    "type": "guide",
    "slug": "acik-pozisyon-oi-nedir",
    "title": "Açık pozisyon (OI) nedir? Fiyat ve hacimle nasıl okunur?",
    "description": "Açık pozisyon ile işlem hacmi farkı, USD cinsinden OI ve fiyat ilişkisi. Veri birimleri ve kaynak kapsamıyla açıklanan rehber.",
    "category": "Türev Piyasası",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/acik-pozisyon-oi-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/acik-pozisyon-oi-nedir/"
  },
  {
    "type": "guide",
    "slug": "bitcoin-nedir-nasil-calisir",
    "title": "Bitcoin nedir, nasıl çalışır? İşlem, onay ve ücret rehberi",
    "description": "Bitcoin’in çalışma mantığı, UTXO, madencilik, onay sayısı ve sat/vB transfer ücretleri. Fiyat tahmini içermeyen, kaynaklı başlangıç rehberi.",
    "category": "Temeller",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/bitcoin-nedir-nasil-calisir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/bitcoin-nedir-nasil-calisir/"
  },
  {
    "type": "guide",
    "slug": "blockchain-trilemma-nedir",
    "title": "Blockchain Trilemma nedir? Ölçeklenebilirlik, güvenlik ve merkeziyetsizlik",
    "description": "Blockchain trilemma (üçlem) kavramı nedir? Ağların ölçeklenebilirlik, güvenlik ve merkeziyetsizlik arasındaki dengeyi nasıl kurduğunu inceleyen rehber.",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/blockchain-trilemma-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/blockchain-trilemma-nedir/"
  },
  {
    "type": "guide",
    "slug": "bollinger-bantlari-nedir-sikisma",
    "title": "Bollinger Bantları nedir? Volatilite sıkışması ve standart sapma",
    "description": "Bollinger Bantları nedir ve nasıl çalışır? Standart sapma mantığı, volatilite sıkışması (Bollinger Squeeze) ve bant yürüyüşü okuma rehberi.",
    "category": "Analiz",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/bollinger-bantlari-nedir-sikisma-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/bollinger-bantlari-nedir-sikisma/"
  },
  {
    "type": "guide",
    "slug": "borsa-net-akisi-exchange-netflow",
    "title": "Borsa net giriş/çıkış (Exchange Netflow) verisi nasıl yorumlanır?",
    "description": "Borsa net giriş/çıkış (Exchange Netflow) verisi nasıl hesaplanır ve yorumlanır? Inflow, outflow farkını ve cüzdan etiketleme sınırlarını keşfedin.",
    "category": "Piyasa Verileri",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/borsa-net-akisi-exchange-netflow-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/borsa-net-akisi-exchange-netflow/"
  },
  {
    "type": "guide",
    "slug": "borsa-ve-cuzdan-guvenlik-karsilastirmasi",
    "title": "Borsa ve kişisel cüzdan: Anahtar kontrolü ve güvenlik farkları",
    "description": "Borsada saklama ve kişisel cüzdan arasındaki anahtar kontrolü, kurtarma ve karşı taraf farkları. Ürün sıralaması içermeyen güvenlik rehberi.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/borsa-ve-cuzdan-guvenlik-karsilastirmasi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/borsa-ve-cuzdan-guvenlik-karsilastirmasi/"
  },
  {
    "type": "guide",
    "slug": "borsalar-arasi-transfer-maliyetleri",
    "title": "Borsalar arası transfer maliyeti: Çekim ücreti, ağ ve onaylar",
    "description": "Kripto transferinde çekim ücreti, ağ desteği, memo ve onay sayıları. Toplam maliyetin nasıl oluştuğunu varsayımsal örneklerle öğrenin.",
    "category": "Kur & Arbitraj",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/borsalar-arasi-transfer-maliyetleri-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/borsalar-arasi-transfer-maliyetleri/"
  },
  {
    "type": "guide",
    "slug": "btc-dominansi-nedir",
    "title": "BTC dominansı nedir? Piyasa payı neyi gösterir, neyi göstermez?",
    "description": "Bitcoin dominansının hesaplanması, veri sağlayıcıları arasındaki farklar ve altcoin sezonu yorumunun sınırları. Kaynaklı piyasa verisi rehberi.",
    "category": "Piyasa Döngüsü",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/btc-dominansi-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/btc-dominansi-nedir/"
  },
  {
    "type": "guide",
    "slug": "coklu-zincir-cuzdan-yonetimi",
    "title": "Çoklu zincir cüzdan yönetimi: Adres, ağ ve token farkı",
    "description": "Çoklu zincir cüzdanlarında aynı adres, farklı ağ ve token sözleşmesi ne anlama gelir? Köprü, gas ve yanlış ağ ayrımlarını öğrenin.",
    "category": "Cüzdan & Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/coklu-zincir-cuzdan-yonetimi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/coklu-zincir-cuzdan-yonetimi/"
  },
  {
    "type": "guide",
    "slug": "cross-chain-bridge-kopru-riskleri",
    "title": "Cross-Chain Bridge (zincirler arası köprü) nedir ve riskleri nelerdir?",
    "description": "Cross-chain bridge (zincirler arası köprü) nedir, farklı blokzincirler arasında varlık nasıl taşınır? Köprü mekanizmaları ve güvenlik riskleri.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/cross-chain-bridge-kopru-riskleri-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/cross-chain-bridge-kopru-riskleri/"
  },
  {
    "type": "guide",
    "slug": "cvd-cumulative-volume-delta-nedir",
    "title": "CVD (Kümülatif Hacim Deltası) nedir? Alıcı-satıcı baskısı analizi",
    "description": "CVD (Kümülatif Hacim Deltası) nedir? Piyasa alıcıları ile satıcıları arasındaki agresif emir akışını ölçme, CVD uyumsuzlukları ve absorpsiyon analizi.",
    "category": "Piyasa Verileri",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/cvd-cumulative-volume-delta-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/cvd-cumulative-volume-delta-nedir/"
  },
  {
    "type": "guide",
    "slug": "dao-nedir-merkeziyetsiz-yonetim",
    "title": "DAO (Merkeziyetsiz Otonom Organizasyon) nedir ve oylama nasıl işler?",
    "description": "DAO (Merkeziyetsiz Otonom Organizasyon) nedir? Yönetişim tokenları, zincir üstü ve zincir dışı oylama süreçleri, hazine yönetimi ve riskler.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/dao-nedir-merkeziyetsiz-yonetim-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/dao-nedir-merkeziyetsiz-yonetim/"
  },
  {
    "type": "guide",
    "slug": "delta-notr-strateji-ve-carry-trade",
    "title": "Delta-nötr pozisyon ve fonlama arbitrajı (Carry Trade) mantığı",
    "description": "Delta-nötr strateji ve fonlama arbitrajı (Carry Trade) nasıl çalışır? Spot-vadeli hedge mekanizması, net delta hesabı ve likidasyon risklerini öğrenin.",
    "category": "Türev Piyasası",
    "readMinutes": 6,
    "image": "https://kriptonik.com/rehber-gorseller/delta-notr-strateji-ve-carry-trade-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/delta-notr-strateji-ve-carry-trade/"
  },
  {
    "type": "guide",
    "slug": "destek-ve-direnc-nedir",
    "title": "Destek ve direnç nedir? Teknik seviyelerin sınırları",
    "description": "Destek ve direnç bölgeleri, zaman aralığı ve seçilim yanlılığı. Teknik seviyelerin neyi açıklayabileceği ve neden garanti olmadığı.",
    "category": "Analiz",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/destek-ve-direnc-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/destek-ve-direnc-nedir/"
  },
  {
    "type": "guide",
    "slug": "dex-nedir-amm-likidite-havuzu",
    "title": "Merkeziyetsiz borsa (DEX) ve AMM likidite havuzları nasıl çalışır?",
    "description": "Merkeziyetsiz borsalar (DEX) ve otomatik piyasa yapıcı (AMM) likidite havuzları nasıl çalışır? Sabit çarpım formülü, fiyatlama ve riskler rehberi.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/dex-nedir-amm-likidite-havuzu-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/dex-nedir-amm-likidite-havuzu/"
  },
  {
    "type": "guide",
    "slug": "dolar-stabilize-yontemleri",
    "title": "Kriptoda dolar referansı: Stablecoin, kur ve koruma sınırları",
    "description": "Stablecoin ile dolar referansı, itfa koşulları, TL fiyatı ve fonlama stratejilerinin sınırları. Risksiz koruma iddiası içermeyen rehber.",
    "category": "Kur & Arbitraj",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/dolar-stabilize-yontemleri-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/dolar-stabilize-yontemleri/"
  },
  {
    "type": "guide",
    "slug": "dusting-attack-toz-saldirisi-nedir",
    "title": "Dusting Attack (toz saldırısı) ve adres zehirleme nedir?",
    "description": "Dusting Attack (toz saldırısı) ve adres zehirleme dolandırıcılıkları nasıl çalışır? İşlem geçmişinden kopyala-yapıştır tuzaklarından korunun.",
    "category": "Güvenlik",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/dusting-attack-toz-saldirisi-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/dusting-attack-toz-saldirisi-nedir/"
  },
  {
    "type": "guide",
    "slug": "emir-defteri-order-book-derinlik-analizi",
    "title": "Emir defteri (Order Book) ve piyasa derinliği nasıl okunur?",
    "description": "Emir defteri (Order Book) nedir, nasıl okunur? Alış-satış (bid-ask) makası, piyasa derinliği, kayma riski ve sahte emir duvarları (spoofing) rehberi.",
    "category": "Piyasa Verileri",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/emir-defteri-order-book-derinlik-analizi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/emir-defteri-order-book-derinlik-analizi/"
  },
  {
    "type": "guide",
    "slug": "emisyon-ve-enflasyon-kripto",
    "title": "Kripto emisyonu ve arz enflasyonu: Basım, dolaşım ve net arz",
    "description": "Kripto emisyonu, dolaşımdaki arz, yeni basım ve net arz değişimi. Bitcoin ve Ethereum örnekleriyle token ekonomisinin temel ayrımları.",
    "category": "Tokenomics",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/emisyon-ve-enflasyon-kripto-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/emisyon-ve-enflasyon-kripto/"
  },
  {
    "type": "guide",
    "slug": "ethereum-nedir-akilli-sozlesme-gas",
    "title": "Ethereum nedir? Akıllı sözleşmeler, EVM ve gas mantığı",
    "description": "Ethereum ağı nasıl çalışır? Akıllı sözleşmeler, EVM sanal makinesi, ETH birimi ve EIP-1559 gas ücreti hesaplama mantığını anlatan kapsamlı rehber.",
    "category": "Temeller",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/ethereum-nedir-akilli-sozlesme-gas-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/ethereum-nedir-akilli-sozlesme-gas/"
  },
  {
    "type": "guide",
    "slug": "fdv-ve-piyasa-degeri-mcap-farki",
    "title": "Market Cap (piyasa değeri) ve FDV (tam seyreltilmiş değer) farkı",
    "description": "Market Cap ve FDV (Tam Seyreltilmiş Değer) arasındaki fark nedir? Düşük dolaşım, yüksek FDV tuzaklarını ve kilit açılım risklerini sayısal örnekle öğrenin.",
    "category": "Tokenomics",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/fdv-ve-piyasa-degeri-mcap-farki-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/fdv-ve-piyasa-degeri-mcap-farki/"
  },
  {
    "type": "guide",
    "slug": "fibonacci-duzeltme-seviyeleri-nasil-cizilir",
    "title": "Fibonacci düzeltme seviyeleri nedir? 0.618 oranı nasıl yorumlanır?",
    "description": "Fibonacci düzeltme seviyeleri nasıl çizilir? Kripto grafiklerinde 0.382, 0.5 ve 0.618 altın oran seviyelerinin teknik anlamı ve çizim hataları.",
    "category": "Analiz",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/fibonacci-duzeltme-seviyeleri-nasil-cizilir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/fibonacci-duzeltme-seviyeleri-nasil-cizilir/"
  },
  {
    "type": "guide",
    "slug": "flash-loan-nedir-nasil-calisir",
    "title": "Flash Loan (anlık kredi) nedir? Teminatsız DeFi işlem mantığı",
    "description": "Flash loan (anlık kredi) nedir, teminatsız olarak nasıl çalışır? Atomik blokzincir işlemleri, kullanım alanları ve güvenlik riskleri rehberi.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/flash-loan-nedir-nasil-calisir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/flash-loan-nedir-nasil-calisir/"
  },
  {
    "type": "guide",
    "slug": "fonlama-orani-nedir",
    "title": "Fonlama oranı nedir? Ödeme aralığı ve hesaplama örneği",
    "description": "Fonlama ödemesi nasıl hesaplanır? Ödeme aralığı, nominal büyüklük, yıllıklandırma ve borsalar arası farkların sınırları.",
    "category": "Türev Piyasası",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/fonlama-orani-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/fonlama-orani-nedir/"
  },
  {
    "type": "guide",
    "slug": "gas-ucreti-optimizasyonu",
    "title": "Gas ücreti nedir? İşlem maliyeti ve optimizasyonun sınırları",
    "description": "Gas limiti, baz ücret, öncelik ücreti ve başarısız işlem maliyeti. Ethereum ve L2 ücret karşılaştırmalarını bağlamıyla okuyun.",
    "category": "Teknoloji",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/gas-ucreti-optimizasyonu-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/gas-ucreti-optimizasyonu/"
  },
  {
    "type": "guide",
    "slug": "hacim-analizi-kripto",
    "title": "Kripto hacim analizi: Likidite, fiyat ve veri kalitesi",
    "description": "İşlem hacmi, likidite ve derinlik arasındaki farklar. Veri birimi, kapsam ve teknik göstergelerin sınırlarıyla kripto hacim analizi.",
    "category": "Analiz",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/hacim-analizi-kripto-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/hacim-analizi-kripto/"
  },
  {
    "type": "guide",
    "slug": "halving-nedir-bitcoin-yari-lanma",
    "title": "Bitcoin Halving (yarılanma) nedir? Blok ödülü ve arz takvimi",
    "description": "Bitcoin halving (yarılanma) mekanizması nasıl işler? 210.000 blokluk döngü, blok ödülü düşüşü, 21 milyon arz sınırı ve madencilik ekonomisi rehberi.",
    "category": "Temeller",
    "readMinutes": 4,
    "image": "https://kriptonik.com/rehber-gorseller/halving-nedir-bitcoin-yari-lanma-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/halving-nedir-bitcoin-yari-lanma/"
  },
  {
    "type": "guide",
    "slug": "hareketli-ortalamalar-ema-sma-farki",
    "title": "Hareketli ortalamalar: EMA ve SMA farkı, Golden Cross nedir?",
    "description": "EMA ve SMA farkı nedir? Kripto grafiklerinde hareketli ortalamaların hesaplama mantığı, Golden Cross ve Death Cross kesişimlerinin sınırları.",
    "category": "Analiz",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/hareketli-ortalamalar-ema-sma-farki-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/hareketli-ortalamalar-ema-sma-farki/"
  },
  {
    "type": "guide",
    "slug": "impermanent-loss-gecici-kayip-nedir",
    "title": "Impermanent Loss (geçici kayıp) nedir? Örnek hesaplama rehberi",
    "description": "Impermanent loss (geçici kayıp) nedir, AMM likidite havuzlarında nasıl hesaplanır? Varsayımsal sayısal örnekler ve temel risk yönetimi rehberi.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/impermanent-loss-gecici-kayip-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/impermanent-loss-gecici-kayip-nedir/"
  },
  {
    "type": "guide",
    "slug": "izole-ve-capraz-marjin-farki",
    "title": "İzole (Isolated) ve Çapraz (Cross) marjin arasındaki farklar",
    "description": "İzole marjin ile çapraz marjin arasındaki farklar nelerdir? Teminat paylaşımı, likidasyon riski ve hesap bakiyesi koruma mantığını keşfedin.",
    "category": "Türev Piyasası",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/izole-ve-capraz-marjin-farki-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/izole-ve-capraz-marjin-farki/"
  },
  {
    "type": "guide",
    "slug": "kaldirac-maliyeti-ve-komisyon-etkisi",
    "title": "Kaldıraçlı işlemlerde maker/taker komisyonu ve fonlama maliyeti",
    "description": "Kaldıraçlı işlemlerde komisyon ve fonlama oranı nasıl hesaplanır? Nominal büyüklük üzerinden kesilen maliyetler ve başabaş noktası etkisini öğrenin.",
    "category": "Türev Piyasası",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/kaldirac-maliyeti-ve-komisyon-etkisi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kaldirac-maliyeti-ve-komisyon-etkisi/"
  },
  {
    "type": "guide",
    "slug": "kaldirac-pozisyon-boyutu",
    "title": "Kaldıraçlı işlemde pozisyon boyutu: Nominal riskin matematiği",
    "description": "Pozisyon miktarı, nominal büyüklük ve teminata göre risk nasıl ayrılır? Komisyon, slipaj ve gerçekleşme varsayımlarıyla hesap örneği.",
    "category": "Türev Piyasası",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/kaldirac-pozisyon-boyutu-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kaldirac-pozisyon-boyutu/"
  },
  {
    "type": "guide",
    "slug": "kaldirac-ve-likidasyon-fiyati",
    "title": "Kaldıraç ve likidasyon fiyatı: Yaklaşık hesap ve sınırları",
    "description": "Likidasyon fiyatının yaklaşık hesabı, bakım teminatı, mark fiyatı ve hesap modu. Borsa risk motoruyla basit formülün farkları.",
    "category": "Risk Yönetimi",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/kaldirac-ve-likidasyon-fiyati-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kaldirac-ve-likidasyon-fiyati/"
  },
  {
    "type": "guide",
    "slug": "katman-2-aglari-karsilastirma",
    "title": "Katman 2 ağları: Ücret, güvenlik ve çıkış süresi karşılaştırması",
    "description": "L2 ağlarında rollup, sidechain, veri erişimi, köprü ve çekim süresi farkları. Ücret ve güvenlik karşılaştırması için temel sorular.",
    "category": "Teknoloji",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/katman-2-aglari-karsilastirma-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/katman-2-aglari-karsilastirma/"
  },
  {
    "type": "guide",
    "slug": "korku-ve-acgozluluk-endeksi-nedir",
    "title": "Kripto Korku ve Açgözlülük Endeksi nasıl hesaplanır?",
    "description": "Kripto Korku ve Açgözlülük Endeksi (Fear and Greed Index) nedir? 0-100 skalası, hesaplama bileşenleri, piyasa duyarlılığı ve sınırları rehberi.",
    "category": "Piyasa Döngüsü",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/korku-ve-acgozluluk-endeksi-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/korku-ve-acgozluluk-endeksi-nedir/"
  },
  {
    "type": "guide",
    "slug": "kripto-cuzdan-guvenligi",
    "title": "Kripto cüzdan güvenliği: Seed, imza ve harcama izinleri",
    "description": "Seed, özel anahtar, uygulama şifresi ve token harcama izinleri. Cüzdan güvenliğinin katmanlarını ve korumaların sınırlarını öğrenin.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/kripto-cuzdan-guvenligi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kripto-cuzdan-guvenligi/"
  },
  {
    "type": "guide",
    "slug": "kripto-dolandiriciliklari",
    "title": "Kripto dolandırıcılıkları: Sahte destek, airdrop ve getiri iddiaları",
    "description": "Sahte destek, token taklidi, zararlı izin ve garantili getiri iddiaları. Kripto dolandırıcılıklarını doğrulama kaynaklarıyla inceleyin.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/kripto-dolandiriciliklari-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kripto-dolandiriciliklari/"
  },
  {
    "type": "guide",
    "slug": "kripto-dongu-psikolojisi",
    "title": "Kripto döngü psikolojisi: FOMO, sürü davranışı ve veri yanlılığı",
    "description": "FOMO, sürü davranışı, geriye bakış ve seçilmiş sosyal medya örnekleri. Döngü şemalarının fiyat tahmini yapmadığını açıklayan rehber.",
    "category": "Piyasa Döngüsü",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/kripto-dongu-psikolojisi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kripto-dongu-psikolojisi/"
  },
  {
    "type": "guide",
    "slug": "kripto-hesap-guvenligi-2fa-rehberi",
    "title": "Kripto hesap güvenliği: 2FA türleri, kurtarma ve sınırları",
    "description": "SMS, doğrulama uygulaması, güvenlik anahtarı ve kurtarma kodları. 2FA ile cüzdan anahtarı güvenliğinin farkını öğrenin.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/kripto-hesap-guvenligi-2fa-rehberi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kripto-hesap-guvenligi-2fa-rehberi/"
  },
  {
    "type": "guide",
    "slug": "kripto-korelasyon-sp500-dxy-iliskisi",
    "title": "Bitcoin ile DXY, altın ve S&P 500 korelasyonu nasıl okunur?",
    "description": "Bitcoin ile DXY (Dolar Endeksi), S&P 500 ve altın arasındaki korelasyon katsayısı nasıl yorumlanır? Makroekonomik likidite ve rejim değişimlerini öğrenin.",
    "category": "Piyasa Verileri",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/kripto-korelasyon-sp500-dxy-iliskisi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kripto-korelasyon-sp500-dxy-iliskisi/"
  },
  {
    "type": "guide",
    "slug": "kripto-opsiyon-call-put-nedir",
    "title": "Kripto opsiyon işlemleri nedir? Call, Put, vade ve teminat mantığı",
    "description": "Kripto opsiyon sözleşmeleri nasıl çalışır? Call (alım) ve Put (satım) opsiyonları, kullanım fiyatı, prim maliyeti ve vade yapısını öğrenin.",
    "category": "Türev Piyasası",
    "readMinutes": 6,
    "image": "https://kriptonik.com/rehber-gorseller/kripto-opsiyon-call-put-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/kripto-opsiyon-call-put-nedir/"
  },
  {
    "type": "guide",
    "slug": "likidasyon-haritasi-nasil-okunur",
    "title": "Likidasyon haritası nasıl okunur? Kayıt ile tahmin farkı",
    "description": "Gerçekleşmiş tasfiye kayıtları ile tahmini likidasyon seviyeleri farklıdır. Kriptonik ekranının veri kapsamını ve sınırlarını öğrenin.",
    "category": "Türev Piyasası",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/likidasyon-haritasi-nasil-okunur-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/likidasyon-haritasi-nasil-okunur/"
  },
  {
    "type": "guide",
    "slug": "likidite-havuzu-stop-avi-sweeps",
    "title": "Likidite alımı (Liquidity Sweep) ve stop avı mekanizması nedir?",
    "description": "Likidite alımı (Liquidity Sweep) ve stop avı nedir? Kripto piyasalarında destek-direnç kırılımlarında fitil hareketleri ve piyasa mikro yapısı analizi.",
    "category": "Analiz",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/likidite-havuzu-stop-avi-sweeps-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/likidite-havuzu-stop-avi-sweeps/"
  },
  {
    "type": "guide",
    "slug": "limit-piyasa-ve-stop-emir-farklari",
    "title": "Limit, piyasa (Market) ve stop-limit emir türleri farkları",
    "description": "Limit, piyasa (market) ve stop-limit emir türleri nasıl çalışır? Kayma (slippage), maker/taker komisyon farkı ve emir defteri mantığını öğrenin.",
    "category": "Risk Yönetimi",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/limit-piyasa-ve-stop-emir-farklari-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/limit-piyasa-ve-stop-emir-farklari/"
  },
  {
    "type": "guide",
    "slug": "long-short-pozisyon-nedir",
    "title": "Long ve short pozisyon nedir? İşleyişi ve riskleri",
    "description": "Long ve short pozisyonların mantığı, teminat, fonlama ve zarar yapısı. Fiyat yönü önerisi içermeyen türev piyasası rehberi.",
    "category": "Türev Piyasası",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/long-short-pozisyon-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/long-short-pozisyon-nedir/"
  },
  {
    "type": "guide",
    "slug": "macd-indikatoru-nasil-okunur",
    "title": "MACD indikatörü nasıl okunur? Sinyal çizgisi ve histogram",
    "description": "MACD indikatörü nasıl okunur? Kripto grafiklerinde MACD çizgisi, sinyal çizgisi kesişimleri, sıfır hattı ve histogram çubuklarının anlamı.",
    "category": "Analiz",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/macd-indikatoru-nasil-okunur-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/macd-indikatoru-nasil-okunur/"
  },
  {
    "type": "guide",
    "slug": "marjin-cagrisi-ve-likidasyon-farki",
    "title": "Marjin çağrısı ve likidasyon farkı: Teminat ve otomatik kapanış",
    "description": "Marjin çağrısı ile otomatik tasfiye farkı; başlangıç ve bakım teminatı, bildirim koşulları ve tasfiye sonrası bakiyenin sınırları.",
    "category": "Türev Piyasası",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/marjin-cagrisi-ve-likidasyon-farki-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/marjin-cagrisi-ve-likidasyon-farki/"
  },
  {
    "type": "guide",
    "slug": "mark-price-gosterge-fiyati-nedir",
    "title": "Gösterge fiyatı (Mark Price) nedir? Neden son fiyattan farklıdır?",
    "description": "Gösterge fiyatı (Mark Price) nasıl hesaplanır? Son işlem fiyatından (Last Price) farkı, haksız likidasyon önleme mekanizması ve PnL etkisi.",
    "category": "Türev Piyasası",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/mark-price-gosterge-fiyati-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/mark-price-gosterge-fiyati-nedir/"
  },
  {
    "type": "guide",
    "slug": "mempool-nedir-bekleyen-islemler",
    "title": "Mempool nedir? Bekleyen işlemler ve RBF (ücret artırma) mantığı",
    "description": "Bitcoin ve blokzincir mempool nedir? Bekleyen işlemlerin bloklara seçilme sırası, sat/vB ücret piyasası ve RBF (Replace-by-Fee) mekanizmasını öğrenin.",
    "category": "Temeller",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/mempool-nedir-bekleyen-islemler-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/mempool-nedir-bekleyen-islemler/"
  },
  {
    "type": "guide",
    "slug": "mev-nedir-sandvic-saldirisi",
    "title": "MEV nedir? Front-running ve sandviç işlemleri nasıl çalışır?",
    "description": "MEV (Azami Çıkarılabilir Değer) nedir? Mempool yapısı, front-running, arbitraj ve sandviç saldırılarının teknik mantığını ve korunma yollarını anlatan rehber.",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/mev-nedir-sandvic-saldirisi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/mev-nedir-sandvic-saldirisi/"
  },
  {
    "type": "guide",
    "slug": "mobil-cuzdan-guvenligi",
    "title": "Mobil cüzdan güvenliği: Cihaz, imza ve yedek katmanları",
    "description": "Telefonda cüzdan kullanırken cihaz kilidi, uygulama kaynağı, adres doğrulama ve yedek ayrımı. Kaynaklı mobil güvenlik rehberi.",
    "category": "Cüzdan & Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/mobil-cuzdan-guvenligi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/mobil-cuzdan-guvenligi/"
  },
  {
    "type": "guide",
    "slug": "modular-blockchain-nedir-celestia-da",
    "title": "Modüler blockchain nedir? Veri erişilebilirliği (DA) katmanı",
    "description": "Modüler blockchain mimarisi nedir? Yürütme, mutabakat, uzlaşma ve Celestia gibi veri erişilebilirliği (DA) katmanlarının rolünü açıklayan teknik rehber.",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/modular-blockchain-nedir-celestia-da-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/modular-blockchain-nedir-celestia-da/"
  },
  {
    "type": "guide",
    "slug": "multisig-coklu-imza-cuzdani-nedir",
    "title": "Multisig (çoklu imzalı) cüzdan nedir? Kurumsal ve bireysel koruma",
    "description": "Multisig (çoklu imzalı) cüzdan nedir, M-of-N yapısı nasıl çalışır? Tek hata noktasını ortadan kaldıran kurumsal ve bireysel cüzdan güvenliği rehberi.",
    "category": "Cüzdan & Güvenlik",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/multisig-coklu-imza-cuzdani-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/multisig-coklu-imza-cuzdani-nedir/"
  },
  {
    "type": "guide",
    "slug": "mvrv-z-score-ve-nupl-nedir",
    "title": "MVRV ve NUPL nedir? Zincir üstü gerçekleşmiş değer metrikleri",
    "description": "MVRV, MVRV Z-Score ve NUPL metrikleri nasıl hesaplanır? Zincir üstü gerçekleşmiş değer (Realized Cap) ile piyasa döngülerini ve risk sınırlarını öğrenin.",
    "category": "Piyasa Verileri",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/mvrv-z-score-ve-nupl-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/mvrv-z-score-ve-nupl-nedir/"
  },
  {
    "type": "guide",
    "slug": "oco-emri-ve-trailing-stop-nedir",
    "title": "OCO emri ve Trailing Stop (takip eden zarar durdur) nasıl çalışır?",
    "description": "OCO (biri diğerini iptal eden) emir ve Trailing Stop nasıl kullanılır? Otomatik kâr alma, zarar durdurma ve geri çekilme yüzdesi hesabını öğrenin.",
    "category": "Risk Yönetimi",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/oco-emri-ve-trailing-stop-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/oco-emri-ve-trailing-stop-nedir/"
  },
  {
    "type": "guide",
    "slug": "on-chain-analiz-nedir",
    "title": "On-chain analiz nedir? Adres, transfer ve etiketlerin sınırları",
    "description": "Aktif adres, büyük transfer, UTXO ve borsa etiketleri nasıl yorumlanır? Zincir üstü verinin gösterdiği ve göstermediği bilgiler.",
    "category": "Analiz",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/on-chain-analiz-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/on-chain-analiz-nedir/"
  },
  {
    "type": "guide",
    "slug": "optimistic-rollup-ve-fraud-proof",
    "title": "Optimistic Rollup nedir? İtiraz süresi ve çalışma mantığı",
    "description": "Optimistic Rollup teknolojisi nasıl çalışır? Sahtekarlık kanıtı (fraud proof), 7 günlük itiraz penceresi, sequencer rolü ve çekim dinamikleri rehberi.",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/optimistic-rollup-ve-fraud-proof-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/optimistic-rollup-ve-fraud-proof/"
  },
  {
    "type": "guide",
    "slug": "oracle-nedir-chainlink-veri-akisi",
    "title": "Blockchain Oracle nedir? Zincir dışı fiyat verisi nasıl doğrulanır?",
    "description": "Blockchain oracle (veri kahini) nedir, Chainlink gibi merkeziyetsiz oracle ağları zincir dışı fiyat verisini blokzincire nasıl güvenli biçimde taşır?",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/oracle-nedir-chainlink-veri-akisi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/oracle-nedir-chainlink-veri-akisi/"
  },
  {
    "type": "guide",
    "slug": "passphrase-25-kelime-nedir",
    "title": "Seed phrase’e eklenen 25. kelime (Passphrase) nedir ve nasıl korur?",
    "description": "BIP39 Passphrase (25. kelime) nedir, nasıl çalışır? Fiziksel seed hırsızlığına karşı gizli cüzdan koruması ve unutma riskine karşı kritik kuralları öğrenin.",
    "category": "Cüzdan & Güvenlik",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/passphrase-25-kelime-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/passphrase-25-kelime-nedir/"
  },
  {
    "type": "guide",
    "slug": "proof-of-reserves-rezerv-kaniti",
    "title": "Proof of Reserves nedir? Rezerv kanıtı neyi kanıtlamaz?",
    "description": "Rezerv kanıtı, Merkle dahil edilme kontrolü, yükümlülükler ve finansal denetim farkı. PoR raporlarını kapsamıyla değerlendirme rehberi.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/proof-of-reserves-rezerv-kaniti-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/proof-of-reserves-rezerv-kaniti/"
  },
  {
    "type": "guide",
    "slug": "proof-of-work-ve-proof-of-stake-farki",
    "title": "Proof of Work (PoW) ve Proof of Stake (PoS) arasındaki farklar",
    "description": "Proof of Work (PoW) ve Proof of Stake (PoS) mutabakat mekanizmalarının enerji kullanımı, güvenlik modeli, doğrulayıcı yapısı ve temel farkları rehberi.",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/proof-of-work-ve-proof-of-stake-farki-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/proof-of-work-ve-proof-of-stake-farki/"
  },
  {
    "type": "guide",
    "slug": "risk-odul-orani-ve-pozisyon-yonetimi",
    "title": "Risk/Ödül oranı (R:R) ve kazanma oranı matematiği",
    "description": "Risk/Ödül oranı (R:R) nasıl hesaplanır? Kazanma oranı (win rate) ile beklenti değeri (expectancy) arasındaki matematiksel ilişkiyi ve R birimini öğrenin.",
    "category": "Risk Yönetimi",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/risk-odul-orani-ve-pozisyon-yonetimi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/risk-odul-orani-ve-pozisyon-yonetimi/"
  },
  {
    "type": "guide",
    "slug": "rsi-indikatoru-nedir-uyumsuzluk",
    "title": "RSI indikatörü nedir? Aşırı alım, satım ve uyumsuzluk okuma",
    "description": "RSI indikatörü nedir, nasıl hesaplanır? Kripto grafiklerinde aşırı alım-satım bölgeleri, 50 orta çizgisi ve pozitif/negatif uyumsuzluk okuma rehberi.",
    "category": "Analiz",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/rsi-indikatoru-nedir-uyumsuzluk-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/rsi-indikatoru-nedir-uyumsuzluk/"
  },
  {
    "type": "guide",
    "slug": "rwa-real-world-assets-tokenizasyon",
    "title": "RWA (Gerçek Dünya Varlıkları) tokenizasyonu nedir?",
    "description": "RWA (Gerçek Dünya Varlıkları) tokenizasyonu nedir? Devlet tahvilleri, emtia ve gayrimenkullerin blokzincire aktarılma süreci ve temel riskleri.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/rwa-real-world-assets-tokenizasyon-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/rwa-real-world-assets-tokenizasyon/"
  },
  {
    "type": "guide",
    "slug": "seed-yedekleme-yontemleri",
    "title": "Seed yedekleme yöntemleri: Standart, malzeme ve ek parola",
    "description": "Seed yedeğinin biçimi, fiziksel ve dijital kopya riskleri, ek parola ve PIN farkları. Resmî standartlarla kurtarma kavramları.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/seed-yedekleme-yontemleri-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/seed-yedekleme-yontemleri/"
  },
  {
    "type": "guide",
    "slug": "sim-swap-saldirisi",
    "title": "SIM swap nedir? Telefon numarası ve SMS 2FA riskleri",
    "description": "SIM swap nasıl çalışır? Telefon numarasının ele geçirilmesi, SMS doğrulama ve cüzdan anahtarı arasındaki risk zincirini öğrenin.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/sim-swap-saldirisi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/sim-swap-saldirisi/"
  },
  {
    "type": "guide",
    "slug": "slipaj-spread-fiyat-etkisi",
    "title": "Slipaj, spread ve fiyat etkisi nedir? İşlem maliyetlerinin farkı",
    "description": "Slipaj toleransı, alış-satış farkı ve fiyat etkisi örneklerle açıklanıyor. Kripto işlem maliyetlerini doğru ayırmak için kaynaklı rehber.",
    "category": "Piyasa Verileri",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/slipaj-spread-fiyat-etkisi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/slipaj-spread-fiyat-etkisi/"
  },
  {
    "type": "guide",
    "slug": "slippage-ve-fiyat-etkisi-defi",
    "title": "DeFi havuzlarında slippage (kayma) ve fiyat etkisi nasıl yönetilir?",
    "description": "DeFi takaslarında slippage (kayma) ve fiyat etkisi (price impact) arasındaki fark nedir? Kayma toleransı ayarlama ve MEV koruma yöntemleri rehberi.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/slippage-ve-fiyat-etkisi-defi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/slippage-ve-fiyat-etkisi-defi/"
  },
  {
    "type": "guide",
    "slug": "soguk-cuzdan-kurulum-adimlari",
    "title": "Soğuk cüzdan kurulumu: Yedek, anahtar ve işlem doğrulama",
    "description": "Soğuk cüzdan kurulumunda yeni yedek, PIN, alım adresi ve imza kontrolü. Donanım cihazının çözdüğü ve çözmediği riskler.",
    "category": "Cüzdan & Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/soguk-cuzdan-kurulum-adimlari-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/soguk-cuzdan-kurulum-adimlari/"
  },
  {
    "type": "guide",
    "slug": "solana-nedir-proof-of-history",
    "title": "Solana nedir? Proof of History ve yüksek hızlı ağ mimarisi",
    "description": "Solana ağının Proof of History (PoH) saat mekanizması, Sealevel paralel işlem motoru, işlem ücretleri ve yüksek hızlı mimarisi hakkında teknik rehber.",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/solana-nedir-proof-of-history-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/solana-nedir-proof-of-history/"
  },
  {
    "type": "guide",
    "slug": "spot-bitcoin-etf-nedir",
    "title": "Spot Bitcoin ETF nedir? Fon akışı, hacim ve BTC sahipliği farkı",
    "description": "Spot Bitcoin ETF ve ETP yapısı, doğrudan BTC sahipliği, fon akışı ile hacim farkı. Resmî kaynaklarla açıklanan temel kavramlar.",
    "category": "Piyasa Verileri",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/spot-bitcoin-etf-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/spot-bitcoin-etf-nedir/"
  },
  {
    "type": "guide",
    "slug": "spot-ve-vadeli-farklari",
    "title": "Spot ve vadeli işlem farkları: Sahiplik, teminat ve fonlama",
    "description": "Spotta sahiplik ile vadeli sözleşme farkı; saklama, teminat, tasfiye, vade, fonlama ve işlem maliyeti başlıklarıyla karşılaştırma.",
    "category": "Türev Piyasası",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/spot-ve-vadeli-farklari-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/spot-ve-vadeli-farklari/"
  },
  {
    "type": "guide",
    "slug": "spot-ve-vadeli-fiyat-makasi-basis",
    "title": "Vadeli ve spot fiyat farkı (Basis / Contango) nasıl yorumlanır?",
    "description": "Vadeli ve spot fiyat farkı (Basis), Contango ve Backwardation nedir? Yıllıklandırılmış baz getirisi hesaplama ve piyasa algısı okumalarını öğrenin.",
    "category": "Türev Piyasası",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/spot-ve-vadeli-fiyat-makasi-basis-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/spot-ve-vadeli-fiyat-makasi-basis/"
  },
  {
    "type": "guide",
    "slug": "stablecoin-dominansi-usdt-d-nedir",
    "title": "Stablecoin dominansı (USDT.D) nedir? Piyasa likiditesiyle ilişkisi",
    "description": "Stablecoin dominansı (USDT.D) nedir ve nasıl hesaplanır? Kripto piyasasında nakitte bekleme eğilimi, risk iştahı ve ters korelasyon sınırlarını öğrenin.",
    "category": "Piyasa Verileri",
    "readMinutes": 4,
    "image": "https://kriptonik.com/rehber-gorseller/stablecoin-dominansi-usdt-d-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/stablecoin-dominansi-usdt-d-nedir/"
  },
  {
    "type": "guide",
    "slug": "stablecoin-usdt-usdc-farki",
    "title": "Stablecoin nedir? USDT ve USDC farkları nasıl karşılaştırılır?",
    "description": "USDT ve USDC’nin rezerv, itfa, ağ ve depeg farkları. Stablecoin raporlarını ve risklerini nesnel biçimde okumak için kaynaklı rehber.",
    "category": "Temeller",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/stablecoin-usdt-usdc-farki-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/stablecoin-usdt-usdc-farki/"
  },
  {
    "type": "guide",
    "slug": "staking-likit-staking-restaking",
    "title": "Staking, likit staking ve restaking nedir? Farklar ve riskler",
    "description": "Staking ödülleri, LST, restaking, slashing ve çekim süreleri nasıl çalışır? Sabit getiri iddiası içermeyen karşılaştırmalı rehber.",
    "category": "Temeller",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/staking-likit-staking-restaking-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/staking-likit-staking-restaking/"
  },
  {
    "type": "guide",
    "slug": "temel-vs-teknik-analiz",
    "title": "Temel ve teknik analiz farkı: Veri, varsayım ve yorum",
    "description": "Temel ve teknik analizin kullandığı veri, varsayım ve yorumlar. Kaynak kalitesi ile geçmiş sonuçların sınırlarını açıklayan rehber.",
    "category": "Analiz",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/temel-vs-teknik-analiz-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/temel-vs-teknik-analiz/"
  },
  {
    "type": "guide",
    "slug": "token-approve-revoke-izinleri",
    "title": "Token approve ve revoke nedir? Cüzdan izinleri nasıl çalışır?",
    "description": "Token harcama izni, sınırsız approve, revoke ve cüzdan bağlantısı farkı. Gazsız imzalar ve izin iptalinin sınırları için kaynaklı rehber.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/token-approve-revoke-izinleri-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/token-approve-revoke-izinleri/"
  },
  {
    "type": "guide",
    "slug": "token-burn-yakma-nedir",
    "title": "Token burn nedir? Yakım, net arz ve fiyat ilişkisi",
    "description": "Token yakımı nasıl uygulanır? Ethereum baz ücret yakımı, net arz ve dolaşım farkları. Yakımın neden fiyat garantisi olmadığını öğrenin.",
    "category": "Tokenomics",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/token-burn-yakma-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/token-burn-yakma-nedir/"
  },
  {
    "type": "guide",
    "slug": "token-unlock-vesting-nedir",
    "title": "Token unlock ve vesting nedir? Takvim, dolaşım ve arz farkı",
    "description": "Vesting, cliff, doğrusal hak ediş ve token unlock farkları. Kilit açılımını toplam arz ve dolaşımla doğru karşılaştırma rehberi.",
    "category": "Tokenomics",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/token-unlock-vesting-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/token-unlock-vesting-nedir/"
  },
  {
    "type": "guide",
    "slug": "tokenomics-dagilim-cliff-vesting",
    "title": "Bir projenin tokenomics yapısı nasıl incelenir? Cliff ve dağılım",
    "description": "Tokenomics incelemesi nasıl yapılır? Arz dağılımı, cliff süresi, lineer vesting takvimi ve fayda (utility) mekanizmalarını adım adım analiz edin.",
    "category": "Tokenomics",
    "readMinutes": 6,
    "image": "https://kriptonik.com/rehber-gorseller/tokenomics-dagilim-cliff-vesting-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/tokenomics-dagilim-cliff-vesting/"
  },
  {
    "type": "guide",
    "slug": "turkiye-kripto-duzenlemeleri-spk-masak",
    "title": "Türkiye’de kripto varlık düzenlemeleri: SPK lisanslama ve MASAK kuralları",
    "description": "Türkiye’de kripto varlık düzenlemeleri nasıl işliyor? 7518 sayılı Kanun, SPK KVHS lisanslama şartları, MASAK Kimlik Doğrulama ve Travel Rule kuralları.",
    "category": "Mevzuat & Kur",
    "readMinutes": 6,
    "image": "https://kriptonik.com/rehber-gorseller/turkiye-kripto-duzenlemeleri-spk-masak-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/turkiye-kripto-duzenlemeleri-spk-masak/"
  },
  {
    "type": "guide",
    "slug": "usdt-try-primi-nedir",
    "title": "USDT/TRY primi nedir? Referans kur ve hesaplama örneği",
    "description": "USDT/TRY primi nasıl hesaplanır? Referans döviz kuru, USDT/USD, zaman farkı ve toplam işlem maliyetinin etkileri.",
    "category": "Kur & Arbitraj",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/usdt-try-primi-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/usdt-try-primi-nedir/"
  },
  {
    "type": "guide",
    "slug": "vwap-indikatoru-nedir-kurumsal-fiyat",
    "title": "VWAP (Hacim Ağırlıklı Ortalama Fiyat) nedir ve nasıl yorumlanır?",
    "description": "VWAP (Hacim Ağırlıklı Ortalama Fiyat) nedir, nasıl hesaplanır? Kurumsal alım algoritmaları, Anchored VWAP ve standart sapma bantları rehberi.",
    "category": "Analiz",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/vwap-indikatoru-nedir-kurumsal-fiyat-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/vwap-indikatoru-nedir-kurumsal-fiyat/"
  },
  {
    "type": "guide",
    "slug": "wrapped-token-wbtc-weth-nedir",
    "title": "Wrapped Token (WBTC, WETH) nedir? Neden kullanılır ve riskleri nelerdir?",
    "description": "Wrapped token (WBTC, WETH) nedir, neden kullanılır? Saklama teminatlı ve akıllı sözleşme tabanlı sarılmış tokenların çalışma mantığı ve riskleri.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/wrapped-token-wbtc-weth-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/wrapped-token-wbtc-weth-nedir/"
  },
  {
    "type": "guide",
    "slug": "yanlis-ag-kripto-transferi",
    "title": "Yanlış ağda kripto transferi: Ne zaman kurtarma mümkün olabilir?",
    "description": "Yanlış ağ, yanlış adres ve eksik memo farkı; kişisel cüzdan ile borsaya gönderimde kurtarma sınırları ve doğrulama adımları.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/yanlis-ag-kripto-transferi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/yanlis-ag-kripto-transferi/"
  },
  {
    "type": "guide",
    "slug": "yield-farming-ve-apr-apy-farki",
    "title": "Yield Farming nedir? APR ve APY arasındaki bileşik getiri farkı",
    "description": "Yield farming nedir, DeFi protokollerinde getiri nereden gelir? APR ve APY arasındaki bileşik getiri farkı, varsayımsal hesaplama ve riskler.",
    "category": "DeFi & Web3",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/yield-farming-ve-apr-apy-farki-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/yield-farming-ve-apr-apy-farki/"
  },
  {
    "type": "guide",
    "slug": "zero-knowledge-zk-rollups-nedir",
    "title": "Zero-Knowledge (ZK) kanıtları ve ZK-Rollup teknolojisi nedir?",
    "description": "Zero-Knowledge (sıfır bilgi) kanıtları ve ZK-Rollup mimarisi nasıl çalışır? Geçerlilik kanıtları, ZK-SNARK/STARK farkları ve ölçekleme mantığı rehberi.",
    "category": "Teknoloji",
    "readMinutes": 5,
    "image": "https://kriptonik.com/rehber-gorseller/zero-knowledge-zk-rollups-nedir-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/zero-knowledge-zk-rollups-nedir/"
  }
];

export const EDU_GLOSSARY: EduGlossaryItem[] = [
  {
    "type": "glossary",
    "slug": "airdrop",
    "term": "Airdrop",
    "en": "Airdrop",
    "category": "Temeller",
    "shortDef": "Projelerin tokenlarını ücretsiz dağıtması; genelde erken kullanıcıları ödüllendirmek veya pazarlama için yapılır.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/airdrop/opengraph-image",
    "url": "https://kriptonik.com/sozluk/airdrop/"
  },
  {
    "type": "glossary",
    "slug": "akilli-sozlesme",
    "term": "Akıllı Sözleşme",
    "en": "Smart Contract",
    "category": "Teknoloji",
    "shortDef": "Koşullar sağlandığında kendiliğinden çalışan, blok zincirine yazılmış program.",
    "example": "Uniswap sözleşmesi: siz USDC gönderir, sözleşme otomatik olarak ETH gönderir — arada şirket, çalışma saati veya güven gerekmez.",
    "image": "https://kriptonik.com/sozluk/akilli-sozlesme/opengraph-image",
    "url": "https://kriptonik.com/sozluk/akilli-sozlesme/"
  },
  {
    "type": "glossary",
    "slug": "altcoin",
    "term": "Altcoin",
    "en": "Altcoin (Alternative Coin)",
    "category": "Temeller",
    "shortDef": "Bitcoin dışındaki tüm kripto paraların genel adı; \"alternatif coin\" ifadesinden gelir.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/altcoin/opengraph-image",
    "url": "https://kriptonik.com/sozluk/altcoin/"
  },
  {
    "type": "glossary",
    "slug": "amm-otomatik-piyasa-yapici",
    "term": "AMM (Otomatik Piyasa Yapıcı)",
    "en": "Automated Market Maker",
    "category": "Teknoloji",
    "shortDef": "AMM, alıcı ve satıcıları geleneksel emir defteri yerine matematiksel fiyatlandırma formülleri ve likidite havuzları üzerinden eşleştiren merkeziyetsiz borsa mekanizmasıdır.",
    "example": "Bir kullanıcı AMM tabanlı bir merkeziyetsiz borsada A tokenı verip B tokenı aldığında, havuzdaki B tokenı azaldığı için bir sonraki alıcı için B'nin fiyatı otomatik olarak artar.",
    "image": "https://kriptonik.com/sozluk/amm-otomatik-piyasa-yapici/opengraph-image",
    "url": "https://kriptonik.com/sozluk/amm-otomatik-piyasa-yapici/"
  },
  {
    "type": "glossary",
    "slug": "arbitraj",
    "term": "Arbitraj",
    "en": "Arbitrage",
    "category": "Piyasa & İşlem",
    "shortDef": "Aynı varlığın farklı piyasalardaki fiyat farkından risksiz benzeri getiri sağlama; kriptoda borsa arası ve fonlama arbitrajı yaygın.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/arbitraj/opengraph-image",
    "url": "https://kriptonik.com/sozluk/arbitraj/"
  },
  {
    "type": "glossary",
    "slug": "ath-atl",
    "term": "ATH ve ATL",
    "en": "All-Time High / All-Time Low",
    "category": "Piyasa & İşlem",
    "shortDef": "Tüm zamanların en yüksek (ATH) ve en düşük (ATL) fiyat seviyeleri.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/ath-atl/opengraph-image",
    "url": "https://kriptonik.com/sozluk/ath-atl/"
  },
  {
    "type": "glossary",
    "slug": "balina",
    "term": "Balina",
    "en": "Whale",
    "category": "Piyasa & İşlem",
    "shortDef": "Piyasayı tek başına oynatabilecek büyüklükte varlık tutan büyük cüzdanlar/kurumlar.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/balina/opengraph-image",
    "url": "https://kriptonik.com/sozluk/balina/"
  },
  {
    "type": "glossary",
    "slug": "bitcoin",
    "term": "Bitcoin",
    "en": "Bitcoin (BTC)",
    "category": "Temeller",
    "shortDef": "2009'da Satoshi Nakamoto takma adlı kişi/ekip tarafından geliştirilen, merkezi otoritesi olmayan ilk kripto para ve blok zinciri ağı.",
    "example": "1 BTC, 100 milyon Satoshi'ye bölünür. Yani 0,00000001 BTC = 1 Satoshi — Bitcoin'in en küçük birimidir.",
    "image": "https://kriptonik.com/sozluk/bitcoin/opengraph-image",
    "url": "https://kriptonik.com/sozluk/bitcoin/"
  },
  {
    "type": "glossary",
    "slug": "blockchain-blok-zinciri",
    "term": "Blok Zinciri",
    "en": "Blockchain",
    "category": "Temeller",
    "shortDef": "İşlemlerin kriptografik olarak birbirine bağlanmış, dağıtık ve değiştirilemez \"bloklar\" halinde tutulduğu dijital kayıt teknolojisi.",
    "example": "Bir banka hesap dökümünü değiştirebilirse kayıt geçersizleşir; blok zincirinde ise değiştirilecek blok sonrasındaki TÜM blokların yeniden hesaplanması ve ağ çoğunluğunun kabulü gerekir — pratikte imkânsız maliyet.",
    "image": "https://kriptonik.com/sozluk/blockchain-blok-zinciri/opengraph-image",
    "url": "https://kriptonik.com/sozluk/blockchain-blok-zinciri/"
  },
  {
    "type": "glossary",
    "slug": "bridge-kopru",
    "term": "Bridge (Köprü)",
    "en": "Bridge",
    "category": "Teknoloji",
    "shortDef": "Varlıkları bir blok zincirinden diğerine taşıyan protokoller; tarihte en büyük hack hedeflerinden.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/bridge-kopru/opengraph-image",
    "url": "https://kriptonik.com/sozluk/bridge-kopru/"
  },
  {
    "type": "glossary",
    "slug": "bull-ve-bear-piyasasi",
    "term": "Boğa ve Ayı Piyasası",
    "en": "Bull / Bear Market",
    "category": "Topluluk & Kültür",
    "shortDef": "Boğa (bull) piyasası yükseliş rejimi, ayı (bear) piyasası düşüş rejimi; kriptoda döngüler sert geçer.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/bull-ve-bear-piyasasi/opengraph-image",
    "url": "https://kriptonik.com/sozluk/bull-ve-bear-piyasasi/"
  },
  {
    "type": "glossary",
    "slug": "cex",
    "term": "CEX",
    "en": "Centralized Exchange",
    "category": "Teknoloji",
    "shortDef": "Binance, Bybit, BtcTurk gibi aracı borsalar; varlık custody'si borsadadır.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/cex/opengraph-image",
    "url": "https://kriptonik.com/sozluk/cex/"
  },
  {
    "type": "glossary",
    "slug": "coin-ve-token-farki",
    "term": "Coin ve Token Farkı",
    "en": "Coin vs Token",
    "category": "Temeller",
    "shortDef": "Coin kendi blok zincirine sahipken (BTC, ETH), token mevcut bir zincirin üzerine inşa edilir (USDT-ERC20, UNI).",
    "example": "USDT gönderirken alıcının adresi TRC-20 ise ve siz ERC-20 ağını seçerseniz, fonlar alıcının beklediği ağa ulaşmaz — geri alınamaz.",
    "image": "https://kriptonik.com/sozluk/coin-ve-token-farki/opengraph-image",
    "url": "https://kriptonik.com/sozluk/coin-ve-token-farki/"
  },
  {
    "type": "glossary",
    "slug": "dao",
    "term": "DAO",
    "en": "Decentralized Autonomous Organization",
    "category": "Teknoloji",
    "shortDef": "Kuralları akıllı sözleşmeyle yazılı, kararların token sahiplerinin oyuyla alındığı merkeziyetsiz örgüt.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/dao/opengraph-image",
    "url": "https://kriptonik.com/sozluk/dao/"
  },
  {
    "type": "glossary",
    "slug": "dca",
    "term": "DCA",
    "en": "Dollar Cost Averaging",
    "category": "Piyasa & İşlem",
    "shortDef": "Zamanlamaya çalışmadan, düzenli aralıklarla sabit tutarla alım yapma stratejisi.",
    "example": "Ayda 100$: 1. ay 50$/birim → 2 birim; 2. ay 25$/birim → 4 birim. Toplam 200$ ile 6 birim → ortalama 33,3$ (iki fiyatın basit ortalaması 37,5$ değil).",
    "image": "https://kriptonik.com/sozluk/dca/opengraph-image",
    "url": "https://kriptonik.com/sozluk/dca/"
  },
  {
    "type": "glossary",
    "slug": "defi",
    "term": "DeFi",
    "en": "Decentralized Finance",
    "category": "Teknoloji",
    "shortDef": "Bankasız finans: akıllı sözleşmelerle çalışan borç verme, takas ve türev protokollerinin toplamı.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/defi/opengraph-image",
    "url": "https://kriptonik.com/sozluk/defi/"
  },
  {
    "type": "glossary",
    "slug": "dex",
    "term": "DEX",
    "en": "Decentralized Exchange",
    "category": "Teknoloji",
    "shortDef": "Merkeziyetsiz borsa: varlıkları cüzdanınızda tutarak akıllı sözleşmeyle takas ettiğiniz platform (Uniswap vb.).",
    "example": null,
    "image": "https://kriptonik.com/sozluk/dex/opengraph-image",
    "url": "https://kriptonik.com/sozluk/dex/"
  },
  {
    "type": "glossary",
    "slug": "dusting-attack",
    "term": "Dusting Attack (Toz Saldırısı)",
    "en": "Dusting Attack",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Kötü niyetli kişilerin kullanıcı cüzdanlarına çok küçük miktarlarda kripto para (toz) göndererek işlem geçmişini takip etmeyi veya oltalama tuzağına çekmeyi amaçladığı saldırı türüdür.",
    "example": "Cüzdanınızda aniden beliren ve adında 'Ödülünü Talep Et' şeklinde bir internet adresi yazan 0.0001 değerindeki bilinmeyen bir token'ı takas etmeye çalışmak, dusting attack tuzağına düşmenize neden olabilir.",
    "image": "https://kriptonik.com/sozluk/dusting-attack/opengraph-image",
    "url": "https://kriptonik.com/sozluk/dusting-attack/"
  },
  {
    "type": "glossary",
    "slug": "dyor",
    "term": "DYOR",
    "en": "Do Your Own Research",
    "category": "Topluluk & Kültür",
    "shortDef": "Kendi araştırmanı kendin yap: hiçbir tavsiyeyi doğrulamadan işlem temeli yapmama ilkesi.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/dyor/opengraph-image",
    "url": "https://kriptonik.com/sozluk/dyor/"
  },
  {
    "type": "glossary",
    "slug": "emir-defteri",
    "term": "Emir Defteri",
    "en": "Order Book",
    "category": "Piyasa & İşlem",
    "shortDef": "Aktif alım (bid) ve satım (ask) emirlerinin fiyat-miktar listesi; piyasanın derinlik fotoğrafı.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/emir-defteri/opengraph-image",
    "url": "https://kriptonik.com/sozluk/emir-defteri/"
  },
  {
    "type": "glossary",
    "slug": "fdv",
    "term": "FDV",
    "en": "Fully Diluted Valuation",
    "category": "Piyasa & İşlem",
    "shortDef": "Tüm tokenlar (kilitli dahil) piyasada olsaydı hesaplanacak toplam değer.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/fdv/opengraph-image",
    "url": "https://kriptonik.com/sozluk/fdv/"
  },
  {
    "type": "glossary",
    "slug": "flash-loan",
    "term": "Flash Loan (Anlık Kredi)",
    "en": "Flash Loan",
    "category": "Teknoloji",
    "shortDef": "Flash loan, herhangi bir teminat göstermeden alınan ve aynı blok zinciri işlemi içinde faiziyle birlikte geri ödenmesi gereken teminatsız DeFi kredisidir.",
    "example": "Bir geliştirici flash loan ile aldığı 1 milyon USDC'yi tek bir işlem içinde A borsasında ucuz olan bir tokenı alıp B borsasında satarak arbitraj yapar, ardından krediyi geri ödeyip kârını cüzdanında tutar.",
    "image": "https://kriptonik.com/sozluk/flash-loan/opengraph-image",
    "url": "https://kriptonik.com/sozluk/flash-loan/"
  },
  {
    "type": "glossary",
    "slug": "fomo",
    "term": "FOMO",
    "en": "Fear of Missing Out",
    "category": "Topluluk & Kültür",
    "shortDef": "Kaçırma korkusu: hızlı yükselen varlığa plansız atlama dürtüsü; en pahalı duygusal hatadır.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/fomo/opengraph-image",
    "url": "https://kriptonik.com/sozluk/fomo/"
  },
  {
    "type": "glossary",
    "slug": "fork",
    "term": "Fork (Çatallanma)",
    "en": "Fork (Soft/Hard Fork)",
    "category": "Temeller",
    "shortDef": "Blok zinciri protokolünde yapılan değişiklik; kurallara uyumlu (soft) veya zinciri ikiye bölen (hard) olabilir.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/fork/opengraph-image",
    "url": "https://kriptonik.com/sozluk/fork/"
  },
  {
    "type": "glossary",
    "slug": "fud",
    "term": "FUD",
    "en": "Fear, Uncertainty, Doubt",
    "category": "Topluluk & Kültür",
    "shortDef": "Korku-şüphe-panik yayma: doğrulanmamış olumsuz haberlerle fiyat baskılama; bazen gerçek, bazen manipülasyon.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/fud/opengraph-image",
    "url": "https://kriptonik.com/sozluk/fud/"
  },
  {
    "type": "glossary",
    "slug": "funding-rate",
    "term": "Fonlama Oranı",
    "en": "Funding Rate",
    "category": "Piyasa & İşlem",
    "shortDef": "Perpetual vadeli fiyatını spota sabitlemek için long/short arasında 8 saatte bir ödenen periyodik ödeme.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/funding-rate/opengraph-image",
    "url": "https://kriptonik.com/sozluk/funding-rate/"
  },
  {
    "type": "glossary",
    "slug": "gas-ucreti",
    "term": "Gas Ücreti",
    "en": "Gas Fee",
    "category": "Teknoloji",
    "shortDef": "Blok zincirinde işlem yapmanın maliyeti; ağ yoğunluğuna göre artıp azalır.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/gas-ucreti/opengraph-image",
    "url": "https://kriptonik.com/sozluk/gas-ucreti/"
  },
  {
    "type": "glossary",
    "slug": "gwei",
    "term": "Gwei",
    "en": "Gwei",
    "category": "Temeller",
    "shortDef": "Ethereum ağında işlem ücretlerini (gas) ifade etmek için kullanılan ve bir Ether'in milyarda birine eşit olan ölçü birimidir.",
    "example": "Ethereum ağında yoğunluğun az olduğu bir saatte basit bir transfer için gas fiyatı 15 Gwei seviyesindeyken, popüler bir NFT basımı sırasında bu değer 120 Gwei'nin üzerine çıkabilir.",
    "image": "https://kriptonik.com/sozluk/gwei/opengraph-image",
    "url": "https://kriptonik.com/sozluk/gwei/"
  },
  {
    "type": "glossary",
    "slug": "halving",
    "term": "Halving",
    "en": "Bitcoin Halving",
    "category": "Temeller",
    "shortDef": "Bitcoin'de blok ödülünün yaklaşık her 4 yılda bir (210.000 blokta bir) yarıya inmesi; arz enflasyonunu azaltır.",
    "example": "Nisan 2024 halving'i ile blok ödülü 6,25 BTC'den 3,125 BTC'ye indi — yeni BTC üretimi günde ~900'den ~450 adede düştü.",
    "image": "https://kriptonik.com/sozluk/halving/opengraph-image",
    "url": "https://kriptonik.com/sozluk/halving/"
  },
  {
    "type": "glossary",
    "slug": "hodl",
    "term": "HODL",
    "en": "HODL (Hold)",
    "category": "Topluluk & Kültür",
    "shortDef": "Satmadan tutma kültürü; 2013'te bir forum yazım hatasından doğan kripto jargonu.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/hodl/opengraph-image",
    "url": "https://kriptonik.com/sozluk/hodl/"
  },
  {
    "type": "glossary",
    "slug": "iki-adimli-dogrulama-2fa",
    "term": "2FA (İki Adımlı Doğrulama)",
    "en": "Two-Factor Authentication",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Şifre dışında ikinci bir doğrulama katmanı; borsa hesapları için en temel savunma hattı.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/iki-adimli-dogrulama-2fa/opengraph-image",
    "url": "https://kriptonik.com/sozluk/iki-adimli-dogrulama-2fa/"
  },
  {
    "type": "glossary",
    "slug": "impermanent-loss",
    "term": "Impermanent Loss (Geçici Kayıp)",
    "en": "Impermanent Loss",
    "category": "Piyasa & İşlem",
    "shortDef": "Impermanent Loss, bir likidite havuzuna yatırılan varlıkların fiyat oranlarındaki değişim nedeniyle, bu varlıkları sadece cüzdanda tutmaya kıyasla ortaya çıkan değer farkıdır.",
    "example": "Havuzdaki iki varlıktan birinin fiyatı diğerine göre iki katına çıktığında, likidite sağlayıcının havuzdaki toplam portföy değeri aynı varlıkları cüzdanda tuttuğu senaryoya göre yaklaşık %5,7 daha düşük kalabilir.",
    "image": "https://kriptonik.com/sozluk/impermanent-loss/opengraph-image",
    "url": "https://kriptonik.com/sozluk/impermanent-loss/"
  },
  {
    "type": "glossary",
    "slug": "izole-ve-capraz-marjin",
    "term": "İzole ve Çapraz Marjin",
    "en": "Isolated vs Cross Margin",
    "category": "Piyasa & İşlem",
    "shortDef": "Kaldıraçlı işlemlerde teminatın yalnızca tek bir pozisyona mı yoksa hesaptaki tüm bakiyeye mi bağlanacağını belirleyen iki farklı risk yönetimi modudur.",
    "example": "Hesabında 1.000 USDT bulunan bir kullanıcı 100 USDT ile izole marjin pozisyonu açtığında likidasyon halinde en fazla 100 USDT kaybeder; çapraz marjinde ise tüm 1.000 USDT teminat olarak risk altındadır.",
    "image": "https://kriptonik.com/sozluk/izole-ve-capraz-marjin/opengraph-image",
    "url": "https://kriptonik.com/sozluk/izole-ve-capraz-marjin/"
  },
  {
    "type": "glossary",
    "slug": "kaldirac",
    "term": "Kaldıraç",
    "en": "Leverage",
    "category": "Piyasa & İşlem",
    "shortDef": "Teminatın katlarıyla pozisyon açma; kazancı da zararı da orantılı büyütür.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/kaldirac/opengraph-image",
    "url": "https://kriptonik.com/sozluk/kaldirac/"
  },
  {
    "type": "glossary",
    "slug": "kripto-cuzdani",
    "term": "Kripto Cüzdanı",
    "en": "Crypto Wallet",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Kripto varlıklarınızın anahtarlarını saklayan araç; cüzdan aslında parayı değil, paranıza erişimi sağlayan anahtarları tutar.",
    "example": "Borsada tuttuğunuz BTC borsanın anahtarlarıyla zincirde durur; borsa iflas ederse kredi alacağınız haline gelir (FTX örneği). Kendi cüzdanınıza çektiğiniz BTC ise tamamen sizin kontrolünüzdedir.",
    "image": "https://kriptonik.com/sozluk/kripto-cuzdani/opengraph-image",
    "url": "https://kriptonik.com/sozluk/kripto-cuzdani/"
  },
  {
    "type": "glossary",
    "slug": "layer-2",
    "term": "Layer 2",
    "en": "Layer 2 (L2)",
    "category": "Teknoloji",
    "shortDef": "Ana zincirin (Layer 1) üstünde çalışan, daha hızlı ve ucuz işlem sağlayan yan ağlar; Arbitrum, Base, Optimism gibi.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/layer-2/opengraph-image",
    "url": "https://kriptonik.com/sozluk/layer-2/"
  },
  {
    "type": "glossary",
    "slug": "likidasyon",
    "term": "Likidasyon",
    "en": "Liquidation",
    "category": "Piyasa & İşlem",
    "shortDef": "Teminatın bakım oranının altına düşmesiyle pozisyonun borsa tarafından zorla kapatılması.",
    "example": "10x kaldıraçla 50.000$'dan BTC long: likidasyon ~45.500$ civarı (MMR dahil). Fiyat tek 5 dakikalık mumda 45.000$'a sarkarsa pozisyon kapanır — ertesi gün 60.000$ olsa bile fark etmez.",
    "image": "https://kriptonik.com/sozluk/likidasyon/opengraph-image",
    "url": "https://kriptonik.com/sozluk/likidasyon/"
  },
  {
    "type": "glossary",
    "slug": "likidite-havuzu",
    "term": "Likidite Havuzu",
    "en": "Liquidity Pool",
    "category": "Piyasa & İşlem",
    "shortDef": "Likidite havuzu, merkeziyetsiz finans protokollerinde alım satım, borç verme ve diğer işlemlerin kesintisiz yürütülmesi için akıllı sözleşmelerde kilitlenen kripto varlık rezervidir.",
    "example": "Bir yatırımcı eşit değerde ETH ve USDC'yi bir likidite havuzuna yatırdığında, diğer kullanıcıların bu çiftte yaptığı takas işlemlerinin ücretlerinden pay almaya başlar.",
    "image": "https://kriptonik.com/sozluk/likidite-havuzu/opengraph-image",
    "url": "https://kriptonik.com/sozluk/likidite-havuzu/"
  },
  {
    "type": "glossary",
    "slug": "likidite",
    "term": "Likidite",
    "en": "Liquidity",
    "category": "Piyasa & İşlem",
    "shortDef": "Varlığı fiyatını oynatmadan hızla alıp satabilme kolaylığı; kriptoda en kritik kalite ölçütlerinden.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/likidite/opengraph-image",
    "url": "https://kriptonik.com/sozluk/likidite/"
  },
  {
    "type": "glossary",
    "slug": "likit-staking-liquid-staking",
    "term": "Likit Staking (LST)",
    "en": "Liquid Staking",
    "category": "Teknoloji",
    "shortDef": "Likit staking, hisse kanıtı (PoS) ağlarında kilitlenen varlıkların karşılığında kullanıcıya likit bir temsilci token (LST) verilmesini sağlayan mekanizmadır.",
    "example": "Bir kullanıcı 10 ETH'yi likit staking protokolüne yatırdığında karşılığında 10 adet temsilci LST alır ve bu tokenı başka bir DeFi protokolünde teminat olarak değerlendirebilir.",
    "image": "https://kriptonik.com/sozluk/likit-staking-liquid-staking/opengraph-image",
    "url": "https://kriptonik.com/sozluk/likit-staking-liquid-staking/"
  },
  {
    "type": "glossary",
    "slug": "limit-emri",
    "term": "Limit Emri",
    "en": "Limit Order",
    "category": "Piyasa & İşlem",
    "shortDef": "Belirlediğiniz fiyattan veya daha iyiden gerçekleşme garantili emir; gerçekleşme zamanı garanti değil.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/limit-emri/opengraph-image",
    "url": "https://kriptonik.com/sozluk/limit-emri/"
  },
  {
    "type": "glossary",
    "slug": "long-ve-short",
    "term": "Long ve Short Pozisyon",
    "en": "Long and Short Positions",
    "category": "Piyasa & İşlem",
    "shortDef": "Fiyatın yükseleceği beklentisiyle açılan alım yönlü işleme Long, fiyatın düşeceği beklentisiyle açılan satış yönlü işleme ise Short pozisyon denir.",
    "example": "ETH fiyatının 3.000 dolardan 3.300 dolara çıkacağını düşünen bir trader Long pozisyon açarken, 3.000 dolardan 2.700 dolara gerileyeceğini öngören bir trader Short pozisyon açar.",
    "image": "https://kriptonik.com/sozluk/long-ve-short/opengraph-image",
    "url": "https://kriptonik.com/sozluk/long-ve-short/"
  },
  {
    "type": "glossary",
    "slug": "marjin",
    "term": "Marjin (Teminat)",
    "en": "Margin",
    "category": "Piyasa & İşlem",
    "shortDef": "Kaldıraçlı pozisyon için borsaya yatırdığınız teminat; izole ve çapraz modda davranışı farklıdır.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/marjin/opengraph-image",
    "url": "https://kriptonik.com/sozluk/marjin/"
  },
  {
    "type": "glossary",
    "slug": "mark-price",
    "term": "Gösterge Fiyatı (Mark Price)",
    "en": "Mark Price",
    "category": "Piyasa & İşlem",
    "shortDef": "Vadeli işlem borsalarında pozisyonların gerçekleşmemiş kâr-zararını ve likidasyon seviyesini hesaplamak için kullanılan referans adil fiyattır.",
    "example": "Bir borsada son işlem fiyatı anlık bir satışla 58.500 dolara düşse bile, küresel spot endeksine dayanan Mark Price 59.800 dolarda kalırsa likidasyon fiyatı 59.000 dolar olan pozisyon kapanmaz.",
    "image": "https://kriptonik.com/sozluk/mark-price/opengraph-image",
    "url": "https://kriptonik.com/sozluk/mark-price/"
  },
  {
    "type": "glossary",
    "slug": "market-cap-piyasa-degeri",
    "term": "Piyasa Değeri (Market Cap)",
    "en": "Market Capitalization",
    "category": "Piyasa & İşlem",
    "shortDef": "Dolaşımdaki arz × güncel fiyat; projenin toplam piyasa büyüklüğünün standart ölçüsü.",
    "example": "Coin A: fiyat 0,50$, arz 10 milyar → market cap 5 milyar$. Coin B: fiyat 500$, arz 1 milyon → market cap 500 milyon$. A, B'den \"pahalı\" değildir; daha büyük ve daha olgun bir projedir.",
    "image": "https://kriptonik.com/sozluk/market-cap-piyasa-degeri/opengraph-image",
    "url": "https://kriptonik.com/sozluk/market-cap-piyasa-degeri/"
  },
  {
    "type": "glossary",
    "slug": "market-emri",
    "term": "Market Emri",
    "en": "Market Order",
    "category": "Piyasa & İşlem",
    "shortDef": "Anlık en iyi fiyatla anında gerçekleşen emir; hız garantili, fiyat garanti değil.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/market-emri/opengraph-image",
    "url": "https://kriptonik.com/sozluk/market-emri/"
  },
  {
    "type": "glossary",
    "slug": "mempool",
    "term": "Mempool",
    "en": "Mempool",
    "category": "Teknoloji",
    "shortDef": "Mempool (Memory Pool), kullanıcılar tarafından ağa gönderilen ancak henüz bir bloğa dahil edilmemiş bekleyen işlemlerin tutulduğu düğüm (node) belleğidir.",
    "example": "Yoğun bir NFT basımı sırasında ağa binlerce talep geldiğinde işlemler mempool'da birikir ve daha yüksek gas ücreti belirleyen kullanıcıların işlemleri bir sonraki bloğa daha hızlı girer.",
    "image": "https://kriptonik.com/sozluk/mempool/opengraph-image",
    "url": "https://kriptonik.com/sozluk/mempool/"
  },
  {
    "type": "glossary",
    "slug": "mev",
    "term": "MEV (Maksimal Çıkarılabilir Değer)",
    "en": "Maximal Extractable Value",
    "category": "Teknoloji",
    "shortDef": "MEV, blok üreticilerinin veya doğrulayıcıların bir blok içindeki işlemleri ekleme, çıkarma ya da sırasını değiştirme yoluyla elde edebileceği maksimum ek değeri ifade eder.",
    "example": "Bir kullanıcının merkeziyetsiz borsada yüksek tutarlı bir alım emri gönderdiğini gören bir bot, daha yüksek gas ücreti ödeyerek kendi alımını öne, satışını ise hemen arkasına yerleştirip fiyat farkından kazanç sağlayabilir.",
    "image": "https://kriptonik.com/sozluk/mev/opengraph-image",
    "url": "https://kriptonik.com/sozluk/mev/"
  },
  {
    "type": "glossary",
    "slug": "mining-madencilik",
    "term": "Madencilik",
    "en": "Mining",
    "category": "Temeller",
    "shortDef": "Proof of Work ağlarında işlem doğrulama karşılığında yeni coin kazma süreci; yoğun hesaplama gücü gerektirir.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/mining-madencilik/opengraph-image",
    "url": "https://kriptonik.com/sozluk/mining-madencilik/"
  },
  {
    "type": "glossary",
    "slug": "multisig",
    "term": "Multisig (Çoklu İmza)",
    "en": "Multi-Signature",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Bir işlemin gerçekleşmesi için birden fazla özel anahtarın imzasını gerektiren cüzdan yapısı.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/multisig/opengraph-image",
    "url": "https://kriptonik.com/sozluk/multisig/"
  },
  {
    "type": "glossary",
    "slug": "nft",
    "term": "NFT",
    "en": "Non-Fungible Token",
    "category": "Teknoloji",
    "shortDef": "Her biri benzersiz, değiştirilemez token; dijital sanat, koleksiyon ve varlık temsili için kullanılır.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/nft/opengraph-image",
    "url": "https://kriptonik.com/sozluk/nft/"
  },
  {
    "type": "glossary",
    "slug": "node-dugum",
    "term": "Node (Düğüm)",
    "en": "Node",
    "category": "Teknoloji",
    "shortDef": "Blok zincirinin tam kopyasını çalıştıran bilgisayar; ağın omurgası.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/node-dugum/opengraph-image",
    "url": "https://kriptonik.com/sozluk/node-dugum/"
  },
  {
    "type": "glossary",
    "slug": "open-interest",
    "term": "Açık Pozisyon (OI)",
    "en": "Open Interest",
    "category": "Piyasa & İşlem",
    "shortDef": "Henüz kapatılmamış türev kontratların toplam büyüklüğü; piyasadaki \"çalışan para\"nın ölçüsü.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/open-interest/opengraph-image",
    "url": "https://kriptonik.com/sozluk/open-interest/"
  },
  {
    "type": "glossary",
    "slug": "opsiyon",
    "term": "Opsiyon",
    "en": "Options",
    "category": "Piyasa & İşlem",
    "shortDef": "Belirli fiyattan alma (call) veya satma (put) HAKKI veren ama zorunluluğu olmayan türev sözleşme.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/opsiyon/opengraph-image",
    "url": "https://kriptonik.com/sozluk/opsiyon/"
  },
  {
    "type": "glossary",
    "slug": "oracle-kehanet-protokolu",
    "term": "Oracle (Kehanet Protokolü)",
    "en": "Oracle (Chainlink vb.)",
    "category": "Teknoloji",
    "shortDef": "Blok dışı (off-chain) gerçek verileri — fiyat, hava durumu vb. — akıllı sözleşmelere taşıyan servisler.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/oracle-kehanet-protokolu/opengraph-image",
    "url": "https://kriptonik.com/sozluk/oracle-kehanet-protokolu/"
  },
  {
    "type": "glossary",
    "slug": "passphrase",
    "term": "Passphrase (25. Kelime)",
    "en": "Passphrase",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Standart 12 veya 24 kelimelik kurtarma ifadesine eklenen ve tamamen farklı, gizli bir cüzdan türetilmesini sağlayan isteğe bağlı ek güvenlik parolasıdır.",
    "example": "Bir kullanıcı, 24 kelimelik kurtarma ifadesiyle açılan ana cüzdanında düşük bir bakiye tutarken, aynı ifadeye eklediği gizli passphrase ile açılan ikinci cüzdanda ana birikimlerini saklayabilir.",
    "image": "https://kriptonik.com/sozluk/passphrase/opengraph-image",
    "url": "https://kriptonik.com/sozluk/passphrase/"
  },
  {
    "type": "glossary",
    "slug": "phishing-dolandiricilik",
    "term": "Phishing ve Dolandırıcılık Türleri",
    "en": "Phishing & Scams",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Sahte siteler, sahte destek, approve tuzağı ve rug pull gibi yaygın kripto dolandırıcılık biçimleri.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/phishing-dolandiricilik/opengraph-image",
    "url": "https://kriptonik.com/sozluk/phishing-dolandiricilik/"
  },
  {
    "type": "glossary",
    "slug": "private-key-ozel-anahtar",
    "term": "Özel Anahtar",
    "en": "Private Key",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Varlıklarınıza erişimi sağlayan gizli kriptografik anahtar; asla kimseyle paylaşılmaz.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/private-key-ozel-anahtar/opengraph-image",
    "url": "https://kriptonik.com/sozluk/private-key-ozel-anahtar/"
  },
  {
    "type": "glossary",
    "slug": "proof-of-stake",
    "term": "Proof of Stake",
    "en": "PoS",
    "category": "Teknoloji",
    "shortDef": "Ağ güvenliğini hesaplama gücü yerine, kilitli (stake edilmiş) varlık değeriyle sağlayan konsensus.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/proof-of-stake/opengraph-image",
    "url": "https://kriptonik.com/sozluk/proof-of-stake/"
  },
  {
    "type": "glossary",
    "slug": "proof-of-work",
    "term": "Proof of Work",
    "en": "PoW",
    "category": "Teknoloji",
    "shortDef": "Ağ güvenliğini hesaplama gücüyle (hash) sağlayan konsensus mekanizması; Bitcoin'in modeli.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/proof-of-work/opengraph-image",
    "url": "https://kriptonik.com/sozluk/proof-of-work/"
  },
  {
    "type": "glossary",
    "slug": "public-key-acik-anahtar",
    "term": "Açık Anahtar ve Adres",
    "en": "Public Key & Address",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Özel anahtarınızdan matematiksel olarak türetilen, herkesin görebildiği ve size para gönderilecek adres.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/public-key-acik-anahtar/opengraph-image",
    "url": "https://kriptonik.com/sozluk/public-key-acik-anahtar/"
  },
  {
    "type": "glossary",
    "slug": "restaking",
    "term": "Restaking",
    "en": "Restaking",
    "category": "Teknoloji",
    "shortDef": "Restaking, bir blok zinciri ağında halihazırda stake edilmiş varlıkların veya likit staking tokenlarının başka protokol ve hizmetlerin güvenliğini sağlamak amacıyla yeniden kullanılmasıdır.",
    "example": "Ana ağda stake edilmiş varlıklarını temsil eden LST'sini bir restaking protokolüne bağlayan bir kullanıcı, hem ana ağdan hem de güvence altına aldığı yan veri katmanından ek ödül kazanabilir.",
    "image": "https://kriptonik.com/sozluk/restaking/opengraph-image",
    "url": "https://kriptonik.com/sozluk/restaking/"
  },
  {
    "type": "glossary",
    "slug": "rollup",
    "term": "Rollup",
    "en": "Rollup",
    "category": "Teknoloji",
    "shortDef": "Rollup, işlemleri ana blok zinciri (Katman-1) dışında yürüterek toplu hale getiren ve özet verileri ya da geçerlilik kanıtlarını ana zincire kaydeden bir Katman-2 ölçekleme çözümüdür.",
    "example": "Ana ağda yüksek işlem ücreti ödemek istemeyen bir kullanıcı, varlıklarını bir rollup ağına taşıyarak yüzlerce diğer işlemle birlikte paketlenen kendi transferini çok daha düşük maliyetle gerçekleştirebilir.",
    "image": "https://kriptonik.com/sozluk/rollup/opengraph-image",
    "url": "https://kriptonik.com/sozluk/rollup/"
  },
  {
    "type": "glossary",
    "slug": "rug-pull",
    "term": "Rug Pull",
    "en": "Rug Pull",
    "category": "Topluluk & Kültür",
    "shortDef": "Geliştiricilerin likiditeyi çekip kaybolması; \"yoldaşından halı çekme\" dolandırıcılığı.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/rug-pull/opengraph-image",
    "url": "https://kriptonik.com/sozluk/rug-pull/"
  },
  {
    "type": "glossary",
    "slug": "rwa-gercek-dunya-varliklari",
    "term": "RWA (Gerçek Dünya Varlıkları)",
    "en": "Real World Assets",
    "category": "Temeller",
    "shortDef": "Gayrimenkul, devlet tahvili, emtia veya fatura gibi geleneksel fiziksel ve finansal varlıkların blokzincir üzerinde tokenlaştırılmış halleridir.",
    "example": "Bir varlık yönetim şirketinin ABD Hazine tahvillerini temel alarak her biri 1 dolara sabitlenmiş ve zincir üzerinde getiri dağıtan bir token ihraç etmesi RWA uygulamasına örnektir.",
    "image": "https://kriptonik.com/sozluk/rwa-gercek-dunya-varliklari/opengraph-image",
    "url": "https://kriptonik.com/sozluk/rwa-gercek-dunya-varliklari/"
  },
  {
    "type": "glossary",
    "slug": "satoshi",
    "term": "Satoshi (SAT)",
    "en": "Satoshi",
    "category": "Temeller",
    "shortDef": "Satoshi (SAT), Bitcoin'in bölünebilen en küçük birimidir ve 1 Bitcoin yüz milyon (100.000.000) satoshiye eşittir.",
    "example": "Bir kullanıcının cüzdanında 0,0005 BTC bulunuyorsa bu miktar 50.000 satoshiye (SAT) karşılık gelir.",
    "image": "https://kriptonik.com/sozluk/satoshi/opengraph-image",
    "url": "https://kriptonik.com/sozluk/satoshi/"
  },
  {
    "type": "glossary",
    "slug": "seed-phrase-kurtarma-ifadesi",
    "term": "Kurtarma İfadesi (Seed Phrase)",
    "en": "Seed Phrase / Recovery Phrase",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Cüzdanınızdaki tüm özel anahtarları üreten 12 veya 24 kelimelik ana yedek; asıl varlık budur.",
    "example": "12 kelime = 2048^12 olasılık (~132 bit entropi). Yani kaba kuvvetle tahmin etmek, evrenin yaşından kat kat uzun sürer — bu yüzden seed güvenli, tahmini imkânsızdır.",
    "image": "https://kriptonik.com/sozluk/seed-phrase-kurtarma-ifadesi/opengraph-image",
    "url": "https://kriptonik.com/sozluk/seed-phrase-kurtarma-ifadesi/"
  },
  {
    "type": "glossary",
    "slug": "sicak-cuzdan",
    "term": "Sıcak Cüzdan",
    "en": "Hot Wallet",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "İnternete bağlı cüzdan; pratik ama saldırıya açık yüzeyi büyüktür.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/sicak-cuzdan/opengraph-image",
    "url": "https://kriptonik.com/sozluk/sicak-cuzdan/"
  },
  {
    "type": "glossary",
    "slug": "slippage-kayma",
    "term": "Slippage (Fiyat Kayması)",
    "en": "Slippage",
    "category": "Piyasa & İşlem",
    "shortDef": "Slippage, bir alım veya satım emrinin gönderildiği anda beklenen fiyat ile işlemin gerçekleştiği nihai fiyat arasındaki farktır.",
    "example": "100 birimlik fiyat beklenen bir takas işleminde %1 kayma toleransı ayarlandığında, işlem gerçekleşirken fiyat 101 birimin üzerine çıkarsa akıllı sözleşme takası iptal eder.",
    "image": "https://kriptonik.com/sozluk/slippage-kayma/opengraph-image",
    "url": "https://kriptonik.com/sozluk/slippage-kayma/"
  },
  {
    "type": "glossary",
    "slug": "soguk-cuzdan",
    "term": "Soğuk Cüzdan",
    "en": "Cold Wallet / Hardware Wallet",
    "category": "Cüzdan & Güvenlik",
    "shortDef": "Özel anahtarları internete hiç bağlı olmayan (offline) cihazda tutan cüzdan; uzun vadeli saklamanın altın standardı.",
    "example": "Borsada 10.000$ tutmak yerine: günlük kullanım 500$ sıcak cüzdanda, kalan 9.500$ soğuk cüzdanda — borsa iflası, phishing ve cihaz virüsüne karşı ayrı savunma hattı olur.",
    "image": "https://kriptonik.com/sozluk/soguk-cuzdan/opengraph-image",
    "url": "https://kriptonik.com/sozluk/soguk-cuzdan/"
  },
  {
    "type": "glossary",
    "slug": "spot-etf",
    "term": "Spot ETF",
    "en": "Spot Exchange-Traded Fund",
    "category": "Piyasa & İşlem",
    "shortDef": "Dayanak kripto varlığı doğrudan rezervinde tutarak fiyatını birebir takip eden ve geleneksel borsalarda hisse senedi gibi alınıp satılabilen borsa yatırım fonudur.",
    "example": "Bir yatırımcı, geleneksel aracı kurum hesabından Bitcoin Spot ETF hissesi satın aldığında, fon yöneticisi bu tutara karşılık gelen miktarda gerçek Bitcoin'i saklama kasasında tutar.",
    "image": "https://kriptonik.com/sozluk/spot-etf/opengraph-image",
    "url": "https://kriptonik.com/sozluk/spot-etf/"
  },
  {
    "type": "glossary",
    "slug": "spot-islem",
    "term": "Spot İşlem",
    "en": "Spot Trading",
    "category": "Piyasa & İşlem",
    "shortDef": "Varlığın anlık fiyat üzerinden anında alınıp satıldığı, sahipliğin doğrudan geçtiği işlem türü.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/spot-islem/opengraph-image",
    "url": "https://kriptonik.com/sozluk/spot-islem/"
  },
  {
    "type": "glossary",
    "slug": "spread",
    "term": "Spread (Fark)",
    "en": "Bid-Ask Spread",
    "category": "Piyasa & İşlem",
    "shortDef": "En iyi alış ve en iyi satış fiyatı arasındaki fark; işlem maliyetinin görünmez bileşeni.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/spread/opengraph-image",
    "url": "https://kriptonik.com/sozluk/spread/"
  },
  {
    "type": "glossary",
    "slug": "stablecoin",
    "term": "Stablecoin",
    "en": "Stablecoin",
    "category": "Temeller",
    "shortDef": "Değerini bir referans varlığa (genelde ABD doları) sabitlemeye çalışan kripto para; USDT, USDC gibi.",
    "example": "USDT/TRY primi yüksekken (örn. %2) global fiyattan daha pahalıya USDT alırsınız — bu yüzden Türkiye'de USDT/TRY kuru kadar prim de takip edilir.",
    "image": "https://kriptonik.com/sozluk/stablecoin/opengraph-image",
    "url": "https://kriptonik.com/sozluk/stablecoin/"
  },
  {
    "type": "glossary",
    "slug": "staking",
    "term": "Staking",
    "en": "Staking",
    "category": "Teknoloji",
    "shortDef": "PoS ağlarında varlığınızı kilitleyip ağ güvenliğine katkı karşılığında getiri kazanma.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/staking/opengraph-image",
    "url": "https://kriptonik.com/sozluk/staking/"
  },
  {
    "type": "glossary",
    "slug": "stop-loss",
    "term": "Stop-Loss",
    "en": "Stop Loss",
    "category": "Piyasa & İşlem",
    "shortDef": "Zararın önceden belirlenen seviyede otomatik kesilmesini sağlayan emir; risk yönetiminin temel taşı.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/stop-loss/opengraph-image",
    "url": "https://kriptonik.com/sozluk/stop-loss/"
  },
  {
    "type": "glossary",
    "slug": "take-profit",
    "term": "Take-Profit",
    "en": "Take Profit",
    "category": "Piyasa & İşlem",
    "shortDef": "Kârın önceden belirlenen seviyede otomatik alınmasını sağlayan emir.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/take-profit/opengraph-image",
    "url": "https://kriptonik.com/sozluk/take-profit/"
  },
  {
    "type": "glossary",
    "slug": "token-burn-yakma",
    "term": "Token Burn (Token Yakma)",
    "en": "Token Burn",
    "category": "Temeller",
    "shortDef": "Belirli miktarda kripto varlığın özel anahtarı bulunmayan, erişilemez bir cüzdan adresine gönderilerek dolaşımdan kalıcı olarak çıkarılması işlemidir.",
    "example": "Bir merkeziyetsiz borsa, elde ettiği işlem komisyonlarının %10'u ile piyasadan kendi token'ını geri alıp her çeyrek sonunda yakım adresine gönderebilir.",
    "image": "https://kriptonik.com/sozluk/token-burn-yakma/opengraph-image",
    "url": "https://kriptonik.com/sozluk/token-burn-yakma/"
  },
  {
    "type": "glossary",
    "slug": "tokenomics",
    "term": "Tokenomics (Token Ekonomisi)",
    "en": "Tokenomics",
    "category": "Temeller",
    "shortDef": "Bir kripto varlığın arz yapısını, dağıtım modelini, kullanım alanlarını ve teşvik mekanizmalarını inceleyen ekonomik tasarım bütünüdür.",
    "example": "Toplam arzı 100 milyon adetle sınırlandırılmış bir protokol token'ının %40'ının topluluk ödüllerine, %20'sinin ekibe ve %40'ının ekosistem hazinesine ayrılması bir tokenomics planıdır.",
    "image": "https://kriptonik.com/sozluk/tokenomics/opengraph-image",
    "url": "https://kriptonik.com/sozluk/tokenomics/"
  },
  {
    "type": "glossary",
    "slug": "utxo",
    "term": "UTXO (Harcanmamış İşlem Çıktısı)",
    "en": "Unspent Transaction Output",
    "category": "Teknoloji",
    "shortDef": "UTXO, Bitcoin gibi blok zincirlerinde bir işlemden geriye kalan ve gelecekteki yeni işlemlerde girdi olarak harcanabilecek dijital varlık parçasını ifade eder.",
    "example": "Cüzdanında 0,8 BTC değerinde tek bir UTXO bulunan bir kullanıcı 0,3 BTC gönderdiğinde, işlem 0,3 BTC'lik yeni bir UTXO'yu alıcıya aktarırken kalan tutarı (işlem ücreti düşüldükten sonra) para üstü UTXO'su olarak kendi cüzdanına döndürür.",
    "image": "https://kriptonik.com/sozluk/utxo/opengraph-image",
    "url": "https://kriptonik.com/sozluk/utxo/"
  },
  {
    "type": "glossary",
    "slug": "vadeli-islem-futures",
    "term": "Vadeli İşlem (Futures)",
    "en": "Futures / Perpetual",
    "category": "Piyasa & İşlem",
    "shortDef": "Varlığın bugünkü fiyat üzerinden gelecekte alım-satımını garanti eden türev sözleşme; kriptoda \"perpetual\" süresiz versiyon yaygın.",
    "example": "BTC'ye 10x kaldıraçla 1.000$ long: etkin pozisyon 10.000$. Fiyat %10 yükselirse %100 kâr; %10 düşerse teminat likide olur. Kaldıraç iki tarafı da büyütür.",
    "image": "https://kriptonik.com/sozluk/vadeli-islem-futures/opengraph-image",
    "url": "https://kriptonik.com/sozluk/vadeli-islem-futures/"
  },
  {
    "type": "glossary",
    "slug": "vesting-ve-cliff",
    "term": "Vesting ve Cliff",
    "en": "Token Vesting & Cliff",
    "category": "Piyasa & İşlem",
    "shortDef": "Proje ekibine, danışmanlara veya erken dönem yatırımcılara ayrılan token'ların belirli bir takvime göre kademeli olarak serbest bırakılmasını düzenleyen kilit mekanizmalarıdır.",
    "example": "Bir geliştiriciye 1 yıl cliff ve ardından 3 yıl aylık lineer vesting ile 48.000 token tahsis edilirse, ilk 12 ay boyunca hiç token alamaz; 12. ayın sonunda 12.000 token açılır ve kalan 36 ay boyunca her ay 1.000 token serbest kalır.",
    "image": "https://kriptonik.com/sozluk/vesting-ve-cliff/opengraph-image",
    "url": "https://kriptonik.com/sozluk/vesting-ve-cliff/"
  },
  {
    "type": "glossary",
    "slug": "volatilite",
    "term": "Volatilite",
    "en": "Volatility",
    "category": "Piyasa & İşlem",
    "shortDef": "Fiyatın belirli süre içinde ne kadar geniş salındığının ölçüsü; kriptonun hem cazibesi hem riskidir.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/volatilite/opengraph-image",
    "url": "https://kriptonik.com/sozluk/volatilite/"
  },
  {
    "type": "glossary",
    "slug": "whitepaper",
    "term": "Whitepaper",
    "en": "Whitepaper",
    "category": "Temeller",
    "shortDef": "Projeyi tanıtan teknik doküman; amaç, mimari, tokenomics ve yol haritası burada açıklanır.",
    "example": null,
    "image": "https://kriptonik.com/sozluk/whitepaper/opengraph-image",
    "url": "https://kriptonik.com/sozluk/whitepaper/"
  },
  {
    "type": "glossary",
    "slug": "wrapped-token",
    "term": "Wrapped Token (Sarılmış Token)",
    "en": "Wrapped Token",
    "category": "Teknoloji",
    "shortDef": "Bir blokzincire ait yerel kripto varlığın başka bir blokzincir ağında veya farklı bir token standardında kullanılabilmesi için birebir teminatla oluşturulan karşılığıdır.",
    "example": "Elindeki 1 BTC'yi Ethereum tabanlı bir DeFi protokolünde kullanmak isteyen bir kullanıcı, köprü veya saklama mekanizması üzerinden 1 WBTC elde ederek işlem yapabilir.",
    "image": "https://kriptonik.com/sozluk/wrapped-token/opengraph-image",
    "url": "https://kriptonik.com/sozluk/wrapped-token/"
  },
  {
    "type": "glossary",
    "slug": "zero-knowledge-zk",
    "term": "Zero-Knowledge (Sıfır Bilgi Kanıtı)",
    "en": "Zero-Knowledge Proof (ZK)",
    "category": "Teknoloji",
    "shortDef": "Zero-Knowledge kanıtı, bir tarafın elindeki bilginin kendisini açıklamadan o bilginin doğruluğunu karşı tarafa matematiksel olarak kanıtlayabilmesini sağlayan kriptografik yöntemdir.",
    "example": "Bir kullanıcı cüzdan bakiyesinin tam miktarını paylaşmadan, yalnızca belirli bir işlemin gerektirdiği asgari bakiyeye sahip olduğunu matematiksel bir ZK kanıtıyla doğrulayabilir.",
    "image": "https://kriptonik.com/sozluk/zero-knowledge-zk/opengraph-image",
    "url": "https://kriptonik.com/sozluk/zero-knowledge-zk/"
  }
];

export const ALL_EDU_ITEMS: EduItem[] = [...EDU_GUIDES, ...EDU_GLOSSARY];
