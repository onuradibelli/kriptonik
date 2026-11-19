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
    "slug": "yanlis-ag-kripto-transferi",
    "title": "Yanlış ağda kripto transferi: Ne zaman kurtarma mümkün olabilir?",
    "description": "Yanlış ağ, yanlış adres ve eksik memo farkı; kişisel cüzdan ile borsaya gönderimde kurtarma sınırları ve doğrulama adımları.",
    "category": "Güvenlik",
    "readMinutes": 2,
    "image": "https://kriptonik.com/rehber-gorseller/yanlis-ag-kripto-transferi-sosyal-v2.png",
    "url": "https://kriptonik.com/rehber/yanlis-ag-kripto-transferi/"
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
  }
];

export const ALL_EDU_ITEMS: EduItem[] = [...EDU_GUIDES, ...EDU_GLOSSARY];
