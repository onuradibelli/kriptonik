export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  category: string;
  readMinutes: number;
  relatedTool: { href: string; label: string };
  intro: string;
  sections: GuideSection[];
  faqs: { question: string; answer: string }[];
}

export const GUIDES: Guide[] = [
  {
    slug: 'fonlama-orani-nedir',
    title: 'Fonlama Oranı (Funding Rate) Nedir? Nasıl Okunur?',
    description:
      'Kripto vadeli işlemlerdeki fonlama oranı nedir, pozitif ve negatif fonlama ne anlama gelir, 8 saatlik döngü nasıl çalışır ve fonlama arbitrajı nasıl değerlendirilir? Örneklerle sade anlatım.',
    category: 'Türev Piyasası',
    readMinutes: 6,
    relatedTool: { href: '/fonlama-oranlari/', label: 'Canlı Fonlama Oranları Tablosu' },
    intro:
      'Fonlama oranı, kripto vadeli (perpetual) piyasasının nabzıdır. Kalabalığın hangi tarafa sıkıştığını, kaldıraçlı alımın aşırı ısınıp ısınmadığını tek bir sayıyla gösterir. Bu rehberde fonlamanın mantığını, okuma hatalarını ve arbitraj bakışını sade örneklerle ele alıyoruz.',
    sections: [
      {
        heading: 'Fonlama oranı nasıl çalışır?',
        paragraphs: [
          'Perpetual vadeli sözleşmelerin vade tarihi yoktur; spot fiyatla arasındaki farkı kapatmak için borsalar periyodik "fonlama" ödemesi uygular. Çoğu borsada bu döngü 8 saatte birdir.',
          'Oran pozitifse (örn. %0,01) kalabalık long tarafındadır ve longlar shortlara ödeme yapar. Oran negatifse shortlar longlara ödeme yapar; bu genelde aşırı karamsarlığa işaret eder.',
          'Ödeme oranı küçük görünse de etkisi büyüktür: %0,01 oran, yıllıklandırıldığında yaklaşık %11 faize karşılık gelir (0,0001 × 3 × 365). Yüksek kaldıraçla tutulan pozisyonlarda bu maliyet kâr/zararı belirleyebilir.',
        ],
      },
      {
        heading: 'Fonlama oranı hangi sorulara cevap verir?',
        paragraphs: ['Tek başına "al" ya da "sat" sinyali değildir; bağlamla birlikte okunmalıdır:'],
        bullets: [
          'Yükselişte aşırı pozitif fonlama: Trend yorgunluğu ve uzun tasfiye (long squeeze) riski',
          'Düşüşte aşırı negatif fonlama: Panik short baskısı — kısa sıkışma (short squeeze) riski',
          'Dengeli fonlama: Sağlıklı, kaldıraç yükü düşük piyasa',
          'Borsalar arası büyük fark: Arbitraj ilgisini çeken, verimliliği bozulmuş fiyat',
        ],
      },
      {
        heading: 'Fonlama arbitrajı (delta-nötr) mantığı',
        paragraphs: [
          'Aynı varlık için Binance ve Bybit arasında belirgin fonlama farkı oluştuğunda, yüksek fonlama ödeyen tarafta short, diğer borsada eşit büyüklükte long açılarak fiyat riski nötrlenir; kazanç fonlama farkından gelir.',
          'Bu strateji "risksiz" değildir: likidite, borsa kesintisi, transfer süreleri, komisyonlar ve fonlamanın yön değiştirmesi gibi riskler içerir. Hesap makinesi çıktıları brüt tahmindir; net getiriyi komisyon ve fonlama değişkenliği belirler.',
        ],
      },
      {
        heading: 'Sık yapılan okuma hataları',
        paragraphs: ['Fonlamayı yorumlarken şu tuzaklara dikkat edin:'],
        bullets: [
          'Fonlamayı tek başına trend sinyali sanmak — fiyat + açık pozisyon + fonlama birlikte okunmalı',
          'Tarihsel zirve oranların her zaman tersine dönüş sinyali olduğunu varsaymak',
          'APR hesabını komisyon ve slipaj olmadan "garanti kazanç" gibi yorumlamak',
          'Düşük likiditeli coinlerde tek seferlik ani fonlama spike\'larını kalıcı eğilim sanmak',
        ],
      },
    ],
    faqs: [
      {
        question: 'Fonlama oranı ne sıklıkla güncellenir?',
        answer:
          'Ödeme 8 saatte bir gerçekleşir (bazı borsalarda 1 veya 4 saat). Oran ise ödeme anına kadar sürekli değişir; Kriptonik tabloları borsa API\'lerinden canlı takip eder.',
      },
      {
        question: 'Negatif fonlama al sinyali midir?',
        answer:
          'Hayır. Negatif fonlama kalabalığın short tarafında sıkıştığını gösterir; bu, güçlü bir kısa sıkışma potansiyeli yaratır ama trendin yönünü tek başına belirlemez.',
      },
      {
        question: 'Fonlama ödemeleri kimden kime yapılır?',
        answer:
          'Borsaya değil, traderlar arasında yapılır. Pozitif oranda long pozisyon sahipleri short pozisyon sahiplerine, negatif oranda tersi yönde ödeme yapılır.',
      },
    ],
  },
  {
    slug: 'likidasyon-haritasi-nasil-okunur',
    title: 'Likidasyon Isı Haritası Nasıl Okunur?',
    description:
      'Likidasyon ısı haritası neyi gösterir, kutu boyutu ve renkleri nasıl yorumlanır, kaldıraçlı havuzlar fiyatı neden çeker ve harita hangi yanlış anlamalara açıktır? Örnekli rehber.',
    category: 'Türev Piyasası',
    readMinutes: 6,
    relatedTool: { href: '/likidasyon/', label: 'Canlı Likidasyon Isı Haritası' },
    intro:
      'Likidasyon ısı haritası, kaldıraçlı pozisyonların yoğunlaştığı fiyat bölgelerini görselleştirir. TradingView ve CoinGlass ekosisteminde yaygınlaşan bu görünüm, doğru okunduğunda likidite hareketleri hakkında güçlü bağlam verir — yanlış okunduğunda ise yanıltıcıdır.',
    sections: [
      {
        heading: 'Kutular ne anlama gelir?',
        paragraphs: [
          'Her kutu, bir varlığın (ya da borsanın) o zaman diliminde modellenen tasfiye büyüklüğünü temsil eder. Kutu ne kadar büyükse o varlıkta tasfiye hacmi o kadar yoğun modellenmiştir.',
          'Yeşil ağırlık uzun (long) tarafın, kırmızı ağırlık kısa (short) tarafın baskın olduğunu gösterir. Kutunun içindeki yüzde, dengenin hangi tarafta olduğunu sayısallaştırır.',
        ],
      },
      {
        heading: 'Veri nasıl üretilir — dürüstlük notu',
        paragraphs: [
          'Borsalar tasfiye akışını gerçek zamanlı olarak tam olarak yayınlamaz. Bu yüzden Kriptonik haritası, 24 saatlik gerçek işlem hacmi ve fiyat oynaklığı katsayılarıyla modellenmiş bir tahmin sunar; sayfada da "Model" rozetiyle bunu açıkça belirtir.',
          'Yani harita "şu an tam bu fiyattan şu kadar pozisyon silinecek" demez; "oynaklık ve hacme göre tasfiye baskısı nerede yoğun" sorusuna olasılık ağırlıklı bir bakış sunar.',
        ],
      },
      {
        heading: 'Pratik okuma çerçevesi',
        paragraphs: ['Haritayı şöyle okuyabilirsiniz:'],
        bullets: [
          'Tek kutunun aşırı büyüklüğü: O varlıkta tek yönlü kaldıraç birikimi — ters hareket volatiliteyi büyütür',
          'Renk dengesinin ani değişimi: Kalabalığın taraf değiştirdiği anlar; momentum kırılmalarında sık görülür',
          'Borsa görünümü: Kalabalığın hangi borsada yoğunlaştığını gösterir; likidite derinliği farklı borsalarda farklı tepki üretir',
          'Zaman dilimi kıyası: 1 saatlik görünüm anlık baskıyı, 24 saatlik görünüm gün içi birikimi anlatır',
        ],
      },
      {
        heading: 'Yaygın yanlış anlamalar',
        paragraphs: ['Şu hatalar sık görülür:'],
        bullets: [
          'Haritadaki sayıyı gerçek tasfiye verisi sanmak (model tahmini olduğu unutulmamalı)',
          'Büyük kutu = kesin fiyat hedefi sanmak; likidasyon bölgeleri mıknatıs gibi davranabilir ama garantisi yoktur',
          'Stablecoin kutularını tasfiye riski sanmak (Kriptonik modeli stablecoin\'leri zaten hariç tutar)',
        ],
      },
    ],
    faqs: [
      {
        question: 'Likidasyon haritasındaki rakamlar gerçek mi?',
        answer:
          'Borsalar tam tasfiye akışını yayınlamadığı için Kriptonik haritası 24 saatlik hacim ve volatiliteden türetilmiş şeffaf bir model tahminidir. Sayfada hangi verinin model olduğunu rozetlerle belirtiyoruz.',
      },
      {
        question: 'Likidasyon fiyatımı haritadan çıkarabilir miyim?',
        answer:
          'Hayır. Kendi likidasyon fiyatınız giriş fiyatı, kaldıraç ve bakım teminat oranına bağlıdır. Bunu hesaplayıcı aracımızla net şekilde görebilirsiniz.',
      },
    ],
  },
  {
    slug: 'acik-pozisyon-oi-nedir',
    title: 'Açık Pozisyon (Open Interest) Nedir? Fiyatla Nasıl Okunur?',
    description:
      'Open Interest (OI) nedir, hacimden farkı ne, fiyat+OI kombinasyonları ne anlama gelir ve OI radarı nasıl kullanılır? Sade anlatım ve örnekler.',
    category: 'Türev Piyasası',
    readMinutes: 5,
    relatedTool: { href: '/acik-pozisyon/', label: 'Açık Pozisyon (OI) Radarı' },
    intro:
      'Open Interest (OI), henüz kapatılmamış türev kontratların toplam büyüklüğüdür. Piyasada "ne kadar para çalışıyor" sorusunun en doğrudan ölçüsüdür — hacimden temel farkı, tekrar eden işlemleri saymamasıdır.',
    sections: [
      {
        heading: 'Hacim ile farkı ne?',
        paragraphs: [
          '24 saatlik hacim, o süreçte gerçekleşen tüm işlemlerin toplamıdır; aynı pozisyon on kez alınıp satıldığında hacim on kez artar ama OI değişmez.',
          'OI yalnızca yeni pozisyon açıldığında artar, pozisyon kapatıldığında veya likide olduğunda azalır. Bu yüzden OI, piyasanın "yeni para girişi / çıkışı" hakkında hacimden daha net sinyal verir.',
        ],
      },
      {
        heading: 'Fiyat + OI kombinasyonları',
        paragraphs: ['Dört temel kombinasyon klasik yorum çerçevesi verir:'],
        bullets: [
          'Fiyat ↑ + OI ↑: Yeni long girişi baskın — trendin yakıt var; güçlü yükseliş',
          'Fiyat ↑ + OI ↓: Short kapatma kaynaklı yükseliş — itici yeni para yok; trend zayıf olabilir',
          'Fiyat ↓ + OI ↑: Yeni short girişi baskın — düşüş trendinin yakıtı var',
          'Fiyat ↓ + OI ↓: Long kapatma (teslimiyet) kaynaklı düşüş — panik bitmeye yaklaşıyor olabilir',
        ],
      },
      {
        heading: 'OI radarında nelere bakmalı?',
        paragraphs: ['Kriptonik OI radarı, fiyat ve OI değişimini birlikte sınıflandırır:'],
        bullets: [
          'OI artışı + fiyat hareketi aynı yönde güçlüyse: "trend yakıtı" sinyali',
          'OI artarken fiyatın dursun/ters yönlesin: "squeeze" baskısı — ters yönlü volatilite riski',
          'OI\'nın ani düşüşü: Büyük tasfiye ya da kâr realizasyonu — volatilite genelde sakinleşir',
        ],
        },
      {
        heading: 'Dürüstlük notu',
        paragraphs: [
          'Kriptonik\'te OI değerleri canlı borsa verisiyle (Bybit) veya borsalar veri vermediğinde hacim/volatilite katsayılarıyla modellenmiş tahminle gösterilir; hangisinin hangisi olduğunu rozetler açıkça işaretler.',
        ],
      },
    ],
    faqs: [
      {
        question: 'OI yüksek olması alım sinyali midir?',
        answer:
          'Hayır. Yüksek OI, piyasada çok kontrat olduğunu gösterir; yön sinyali vermez. Fiyat hareketiyle birlikte okunduğunda anlamlıdır.',
      },
      {
        question: 'OI hangi aralıklla güncellenir?',
        answer:
          'Borsalar OI verisini gerçek zamanlı veya dakikalık aralıklarla yayınlar. Kriptonik canlı bağlantıda anlık, model modda periyodik günceller.',
      },
    ],
  },
  {
    slug: 'kaldirac-ve-likidasyon-fiyati',
    title: 'Kaldıraç ve Likidasyon Fiyatı Nasıl Hesaplanır?',
    description:
      'Kaldıraçlı işlemlerde likidasyon fiyatı nasıl hesaplanır, izole ve çapraz teminat farkı ne, bakım teminat oranı (MMR) neden önemlidir? Örnek hesaplamalarla rehber.',
    category: 'Risk Yönetimi',
    readMinutes: 5,
    relatedTool: { href: '/hesaplayici/', label: 'Kaldıraç & Likidasyon Hesaplayıcı' },
    intro:
      'Kaldıraç, küçük teminatla büyük pozisyon açmanı sağlar; bedeli ise likidasyonun çok daha yakın olmasıdır. Likidasyon fiyatını önceden bilmek, pozisyon boyutlandırmanın ilk şartıdır.',
    sections: [
      {
        heading: 'Temel formül (yaklaşık)',
        paragraphs: [
          'Basitleştirilmiş uzun (long) pozisyon için: Likidasyon fiyatı ≈ Giriş fiyatı × (1 − 1/kaldıraç + bakım oranı). 10x kaldıraçla 75.000 $\'dan açılan long pozisyonda, bakım oranı ihmal edilirse likidasyon yaklaşık 67.500 $ civarındadır.',
          'Kısa (short) pozisyonda hesap ters yönde çalışır: Likidasyon fiyatı ≈ Giriş fiyatı × (1 + 1/kaldıraç − bakım oranı).',
          'Gerçek hesapta borsanın Bakım Teminat Oranı (MMR) ve fonlama maliyetleri devreye girer; formül yaklaşıktır, kesin değeri borsa paneliniz gösterir.',
        ],
      },
      {
        heading: 'İzole vs çapraz teminat',
        paragraphs: ['Teminat modu, riskin nerede sınırlı olduğunu belirler:'],
        bullets: [
          'İzole (Isolated): Sadece o pozisyonun teminatı riskte. Hata payı düşük deneyler için uygundur',
          'Çapraz (Cross): Hesaptaki bakiye tamamı garantidir — pozisyon daha zor likide olur ama tüm bakiye risk altındadır',
        ],
      },
      {
        heading: 'Pozisyon boyutu için pratik kural',
        paragraphs: [
          'Deneyimli traderların çoğu, tek bir pozisyonun toplam sermayenin %1-2\'sinden fazla zarar vermemesini hedefler. Kaldıracı büyütmek yerine pozisyon boyutunu kontrol etmek, likidasyona mesafeyi asıl koruyan değişkendir.',
          'Likidasyon fiyatı ile giriş fiyatı arasındaki mesafe, volatiliteye göre kıyaslanmalıdır: BTC %5 günlük oynaklıkla hareket ediyorsa, %1 mesafedeki likidasyon neredeyse anında tetiklenir.',
        ],
      },
    ],
    faqs: [
      {
        question: '100x kaldıraçta likidasyon mesafesi ne kadardır?',
        answer:
          'Yaklaşık %1 (bakım oranıyla birlikte biraz daha az). Yani BTC\'de günlük oynaklığın altında bir hareket, pozisyonu anında likide edebilir.',
      },
      {
        question: 'Likidasyon fiyatı neden hesaplayıcıyla uyuşmuyor?',
        answer:
          'Borsalar fonlama ücretleri, bakım teminat katmanları ve teminat bakiyesi değişimlerini de hesaba katar. Hesaplayıcı yaklaşık değer verir; kesin değer borsa panelinizdedir.',
      },
    ],
  },
  {
    slug: 'usdt-try-primi-nedir',
    title: 'USDT/TRY Primi Nedir? Serbest Piyasa Farkı Nasıl Okunur?',
    description:
      'USDT/TRY primi nedir, dolar kurundan neden farklılaşır, yüksek prim ne anlama gelir ve TL karşısında kripto alım satımında primi yönetmek ne işe yarar? Sade rehber.',
    category: 'Kur & Arbitraj',
    readMinutes: 4,
    relatedTool: { href: '/kac-tl/', label: 'Kaç TL? Canlı Çevirici & Prim Takibi' },
    intro:
      'Türkiye\'de kripto fiyatlarını aslında iki kur belirler: global USD fiyatı ve USDT/TRY serbest piyasa kuru. Bu ikisinin farkı — "prim" — yerel piyasada alım satımın gerçek maliyetini gösterir.',
    sections: [
      {
        heading: 'Prim nasıl hesaplanır?',
        paragraphs: [
          'Prim = (USDT/TRY ÷ USD/TRY − 1) × 100. Örneğin dolar 42,00 TL ve USDT 42,80 TL ise prim ≈ %1,9\'dur; yani yerel piyasada USDT dolara göre %1,9 pahalıdır.',
          'Primi yüksekken TL ile USDT almak, global fiyat üzerinden bakıldığında daha pahalıya gelir. Prim düşerken ya da negatifken (iskonto) tablo tersine döner.',
        ],
      },
      {
        heading: 'Prim neden oluşur?',
        paragraphs: ['Başlıca nedenler:'],
        bullets: [
          'Yerel talep/arz dengesi ve yoğun TL çıkışı dönemleri',
          'Banka transferi ve borsa YTL kanallarındaki sıra/limit kısıtları',
          'Sermaye kontrolü beklentileri ve güvenlik talebi',
          'Piyasa stres dönemlerinde artan risk primi',
        ],
      },
      {
        heading: 'Pratik kullanım',
        paragraphs: [
          'Kripto alım-satımında işlem zamanlaması tek başına fiyat değil, prim de belirler: primli dönemde USDT alıp prim gerileyince bozmak, başlı başına bir getiri kalemidir — buna karşılık kur hareketi riski de taşır.',
          'Kriptonik\'in "Kaç TL" aracı, dolar serbest piyasa ve TCMB göstergesini yan yana vererek primi canlı takip eder.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Prim her zaman pozitif mi olur?',
        answer:
          'Hayır. Arz-talebe göre negatife (iskontoya) da düşebilir; tarihte sert satış dönemlerinde USDT/TRY dolara göre ucuza işlem gördüğü dönemler olmuştur.',
      },
      {
        question: 'Hangi kur "gerçek" kurdur?',
        answer:
          'Kripto borsalarında işlem gören fiyat USDT/TRY üzerinden oluşur; TCMB göstergesi resmi referanstır. İkisi arasındaki fark prim olarak adlandırılır.',
      },
    ],
  },
  {
    slug: 'token-unlock-vesting-nedir',
    title: 'Token Unlock (Kilit Açılımı) ve Vesting Nedir?',
    description:
      'Token unlock nedir, cliff ve vesting terimleri ne anlama gelir, kilit açılımı fiyatı nasıl etkiler ve unlock takvimi nasıl okunur? Örneklerle sade rehber.',
    category: 'Tokenomics',
    readMinutes: 5,
    relatedTool: { href: '/token-kilit-acilimlari/', label: 'Token Kilit Açılım Takvimi' },
    intro:
      'Token unlock, ekip/investisyoner/ekosistem paylarının kilit çözülüp piyasaya arz edilebilir hale gelmesidir. Arz tarafındaki bu planlı artış, kısa vadede satış baskısı potansiyeli taşır.',
    sections: [
      {
        heading: 'Temel terimler',
        paragraphs: ['Vesting takvimlerini okumak için üç kavram yeterli:'],
        bullets: [
          'Cliff: Belirli süre hiç açılım olmayan bekleme dönemi; cliff sonunda büyük tek seferlik açılım olabilir',
          'Vesting: Kilit sonrası aylık/çeyreklik dilimlerle gerçekleşen kademeli dağıtım',
          'Circulating supply etkisi: Açılım, dolaşımdaki arzı artırır — FDV ile piyasa değeri farkı buradan doğar',
        ],
      },
      {
        heading: 'Fiyat etkisi nasıl düşünülmeli?',
        paragraphs: [
          'Açılım kendisi otomatik satış demek değildir; ekibin veya fonun tutumuna, açılım büyüklüğünün dolaşan arza oranına ve piyasa ortamına bağlıdır.',
          'Değerlendirme için iki oran kritiktir: açılım miktarı ÷ günlük işlem hacmi ve açılım miktarı ÷ dolaşan arz artışı. Küçük hacimli coinlerde nispeten küçük açılım bile ciddi baskı yaratabilir.',
          'Yüksek risk skoru genelde şunu gösterir: açılım, dolaşan arza göre büyük ve alıcı tarafın emebilmesi zorsa satış baskısı potansiyeli yüksek demektir.',
        ],
      },
      {
        heading: 'Takvimi nasıl kullanmalı?',
        paragraphs: ['Kriptonik takviminde her kayıt için risk skoru ve dağıtım detayı gösterilir:'],
        bullets: [
          'Pozisyonunuz varsa açılım tarihini önceden bilin; planlı risk yönetimi ani sürprizden iyidir',
          'Yeni yatırım düşünenler için büyük cliff açılımına yakın dönemler, daha iyi fiyat keşfi sunabilir',
          'Kaynak verisi için projenin resmi dokümanlarını doğrulayın; vesting planları DAO oylarıyla değişebilir',
        ],
      },
    ],
    faqs: [
      {
        question: 'Unlock kesin fiyat düşüşü mü getirir?',
        answer:
          'Hayır. Açılım arz tarafını artırır; fiyat etkisi açılımın büyüklüğüne, alıcı talebine ve piyasa rejimine bağlıdır. Bazı açılımlar "önce fiyatlanır" etkisiyle etkisiz kalır.',
      },
      {
        question: 'Kriptonik takvim verileri nereden geliyor?',
        answer:
          'Veriler protokol dağıtım dokümanlarından derlenmiş referans verilerdir; DAO oyları veya vesting değişiklikleriyle güncellenebilir. Sayfada veri türü açıkça etiketlenir.',
      },
    ],
  },
  {
    slug: 'kripto-cuzdan-guvenligi',
    title: 'Kripto Cüzdan Güvenliği: Seed'ten Soğuk Cüzdana 10 Altın Kural',
    description:
      'Kripto cüzdan güvenliği nasıl sağlanır? Seed ifadesi saklama, soğuk cüzdan seçimi, phishing korunması ve borsa güvenliği için uygulamalı 10 kural.',
    category: 'Güvenlik',
    readMinutes: 7,
    relatedTool: { href: '/sozluk/seed-phrase-kurtarma-ifadesi/', label: 'Sözlükte: Kurtarma İfadesi' },
    intro:
      'Kriptoda en sık duyulan kayıp hikâyeleri tek bir kökten çıkar: anahtarların yanlış saklanması. Blockchain teknolojisi mükemmel korur — ama yalnızca doğru anahtarı doğru şekilde saklayanları. Bu rehber, deneyim farkı gözetmeksizin uygulanabilir 10 güvenlik kuralını toplar.',
    sections: [
      {
        heading: '1-3: Temel savunma hattı',
        paragraphs: ['İlk üç kural, varlığınızın %90'ını korur:'],
        bullets: [
          'Seed ifadesini asla dijital ortamda saklamayın — fotoğraf, bulut notu, e-posta ve mesaj uygulamaları yasaktır; kağıt veya metal yedek kullanın',
          'Seed'inizi asla kimseyle paylaşmayın — borsa desteği, cüzdan desteği, airdrop doğrulaması isteyen herkes dolandırıcıdır; gerçek kurumlar asla istemez',
          'Borsanızda 2FA'yı authenticator uygulamasıyla kurun — SMS 2FA SIM swap saldırısına açıktır',
        ],
      },
      {
        heading: '4-7: Altyapı ve cihaz disiplini',
        paragraphs: ['Günlük kullanım disiplini uzun vadede fark yaratır:'],
        bullets: [
          'Borsanıza her seferinde yer iminden girin — arama motoru reklamlarındaki sahte borsa siteleri en yaygın phishing yöntemidir',
          'Cüzdan cihazınızda/telefonunuzda kullanmadığınız tarayıcı eklentilerini kaldırın; eklenti izinlerini düzenli gözden geçirin',
          'Kullandığınız akıllı sözleşme izinlerini (approve) dönemsel olarak iptal edin — eski onaylar kalıcı risk demektir',
          'Kripto alım-satım cihazınızı diğer işlemlerinizden (banka, e-posta) ayırın; her uygulamada aynı şifreyi kullanmayın',
        ],
      },
      {
        heading: '8-10: Soğuk cüzdana geçiş',
        paragraphs: [
          'Belirli bir birikim eşiğinin üzerinde (kişisel risk toleransına göre) soğuk cüzdana geçiş standart öneridir. Donanım cüzdanını yalnızca resmi satıcıdan alın — ikinci el ve "indirimli" cihazlar kurcalanmış olabilir. Cihaz pin korumasını açın ve seed yedeğini fiziksel olarak iki farklı lokasyonda saklayın.',
          'Varlık dağıtımını katmanlandırın: günlük işlem için sıcak cüzdan, orta vadeli için borsa, uzun vadeli için soğuk cüzdan. Tek nokta arızası (tek cüzdan, tek borsa, tek anahtar) en yaygın yapısal hatadır.',
          'Yedek planınızı test edin: küçük bir miktarla cüzdanı sıfırdan seed ile geri yükleme provası yapın — kurtarma ifadesinin gerçekten çalıştığını canlı olarak doğrulamadan büyük varlık taşımayın.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Borsada tutmak güvenli mi?',
        answer:
          'İşlem kolaylığı için gereken miktar borsada tutulabilir; ancak "custody" riski her zaman vardır — borsa iflas ederse bakiyeniz kredi alacağına dönüşür. Uzun vadeli birikim için self-custody (kendi cüzdanı) standart öneridir.',
      },
      {
        question: 'Seed ifadem çalırsa ne yapmalıyım?',
        answer:
          'Hemen yeni bir cüzdan oluşturup varlıklarınızı yeni seed'e taşıyın. Eski seed güvenli sayılamaz. Hızlı hareket, saldırganın boşaltmasından önce varlıkları kurtarmanın tek yoludur.',
      },
      {
        question: 'Donanım cüzdanı gerçekten gerekli mi?',
        answer:
          'Küçük miktarlar için şart değildir. Ancak birikim büyüdükçe phishing ve cihaz zararlısı riski, donanım cüzdanının maliyetinden kat kat ağır basar.',
      },
    ],
  },
  {
    slug: 'spot-ve-vadeli-farklari',
    title: 'Spot ve Vadeli İşlem Arasındaki 7 Temel Fark',
    description:
      'Spot ve vadeli (futures/perpetual) işlem arasındaki farklar: sahiplik, kaldıraç, likidasyon riski, fonlama maliyeti, short yapabilme ve risk profili karşılaştırması.',
    category: 'Türev Piyasası',
    readMinutes: 6,
    relatedTool: { href: '/hesaplayici/', label: 'Kaldıraç & Likidasyon Hesaplayıcı' },
    intro:
      'Spot ve vadeli işlem aynı borsada, aynı coin için yapılabilir — ama tamamen iki farklı oyun. Birini anlamadan diğerine geçmek, kriptoTrader hatalarının en yaygın kaynağıdır. Bu rehber yedi temel farkı sade örneklerle açıklar.',
    sections: [
      {
        heading: 'Fark 1-3: Sahiplik, kaldıraç ve likidasyon',
        paragraphs: ['İlk üç fark risk profilini kökten değiştirir:'],
        bullets: [
          'Sahiplik: Spotta varlık sizindir; vadeliye teminat karşılığı kontrattasınız, varlık elinizde değildir',
          'Kaldıraç: Spotta kaldıraç yoktur (marginal ürünler hariç); vadeliye 5x-125x kaldıraç mevcuttur',
          'Likidasyon: Spotta fiyat ne kadar düşerse düşsün varlığınız sizde kalır; vadeliye aleyhte hareket teminatı bitirince pozisyon zorla kapatılır',
        ],
      },
      {
        heading: 'Fark 4-5: Fonlama ve short',
        paragraphs: [
          'Perpetual vadeli pozisyonlarda 8 saatte bir fonlama ödemesi/alımı olur; pozitif fonlamada long pozisyon kira öder gibi çalışır. Spotta böyle bir maliyet yoktur — varlığı ne kadar tutarsanız o kadar tutarsınız.',
          'Short yapmak vadelide doğaldır (teminatla satış); spotta short ancak varlık ödünç alarak yapılır ve erime (borrow) maliyeti taşır. Düşüş dönemlerinde pozisyon almak isteyenler için vadeli, teknik açıdan daha erişilebilirdir.',
        ],
      },
      {
        heading: 'Fark 6-7: Maliyet yapısı ve risk profili',
        paragraphs: [
          'Maliyetler farklı toplanır: spotta spread + işlem ücreti; vadelide bunlara fonlama maliyeti ve daha yüksek taker ücretleri eklenir. Sık işlem yapanlar için toplam maliyet farkı ciddiye alınmalıdır.',
          'Risk profili özeti: spot "sahip olma" oyunu, vadeli "tahmin + kaldıraç" oyunudur. Vadeli işlem deneyim kazanmadan önce spot ile piyasa ritmini öğrenmek, likidasyon matematiğini hesaplayıcılarla test etmek yaygın ve sağlıklı sıralamadır.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Yeni başlayan için hangisi uygundur?',
        answer:
          'Spot işlem, kaldıraç ve likidasyon riski taşımadığı için başlangıç için daha uygundur. Vadeli işlem, kaldıraç matematiği ve fonlama mekanizması öğrenilmeden kullanılmamalıdır.',
      },
      {
        question: 'Vadeli işlemde kaybım teminatın üstüne çıkabilir mi?',
        answer:
          'Genelde hayır — borsalar bakım marjininin altına inince pozisyonu likide eder. Ancak aşırı volatil anlarda ve likidite daralmasında sosyalized loss (zararın kullanıcı havuzuna dağıtılması) gibi uç durumlar tarihte yaşanmıştır.',
      },
    ],
  },
  {
    slug: 'kripto-dolandiriciliklari',
    title: 'Kripto Dolandırıcılık Türleri ve Korunma Yolları',
    description:
      'Kripto dolandırıcılıkları: phishing, rug pull, sahte airdrop, pig butchering, SIM swap ve approve tuzağı — her birinin tanınması ve korunma yöntemleri.',
    category: 'Güvenlik',
    readMinutes: 7,
    relatedTool: { href: '/sozluk/phishing-dolandiricilik/', label: 'Sözlükte: Phishing ve Dolandırıcılık Türleri' },
    intro:
      'Kriptoda işlem geri alınamadığı için dolandırıcılar için ideal ortamdır: bir kez çalınan fon geri gelmez. İyi haber şu ki yaygın dolandırıcılık kalıpları tanınabilir ve birkaç alışkanlıkla büyük ölçüde önlenir. Bu rehber en yaygın tuzakları ve her biri için somut savunmayı toplar.',
    sections: [
      {
        heading: 'En yaygın beş tuzak',
        paragraphs: ['Her birinin imzası vardır — tanımak yarı savunmadır:'],
        bullets: [
          'Phishing: Gerçek borsa/cüzdan sitesinin birebir kopyası; arama reklamlarında veya e-postadaki linkten gelir. Adres çubuğu her zaman kontrol edilir',
          'Sahte destek: Telegram/WhatsApp'ta "destek ekibi" rolü yapan hesaplar seed veya şifre ister — gerçek destek bunları asla istemez',
          'Approve tuzağı: Sahte airdrop/mint siteleri cüzdanınıza token harcama yetkisi (approve) verdirtir; imza sonrası bakiye izinsiz boşaltılır',
          'Pig butchering: Uzun süre güven kuran (genelde sosyal medya/ilişki üzerinden) sonra "yatırım platformuna" yönlendiren organizasyonlar — platformdaki kâr sahtedir, çekim isteyince komisyon isterler',
          'SIM swap: Telefon numaranız ele geçirilerek SMS 2FA ve e-posta sıfırlamaları aşılır',
        ],
      },
      {
        heading: 'Koruma seti',
        paragraphs: ['Savunma katmanları basit ama disiplin ister:'],
        bullets: [
          'Seed ifadesi asla dijital ortamda değil, asla kimseyle paylaşılmaz',
          'Borsa ve cüzdan girişleri yalnızca yer imlerinden; arama motoru reklamlarından asla',
          'Cüzdan imzalarında hangi sözleşmeye hangi yetki verildiğini okumadan imza atılmaz',
          '2FA authenticator uygulamasıyla; SMS 2FA mümkünse kaldırılır',
          'Yüksek getiri "garantisi", aciliyet baskısı ve "kaçırma" anlatısı — üçü birlikte görünse dolandırıcılık varsayılır',
        ],
      },
      {
        heading: 'Zarar gerçekleştiyse',
        paragraphs: [
          'Fonlar zincirden çıktıysa teknik olarak geri getirilemez; bu yüzden "kurtarma ekipleri" de ikinci dalga dolandırıcılıktır. Yapılabilecekler: borsayı derhal bilgilendirmek (giden fonlar borsa adresine ulaştıysa dondurma talebi), diğer cüzdanları/izinleri güvene almak, cihaz temizliği ve Cumhuriyet Savcılığına/CGM'e şikâyet. Hız, hasarı sınırlar.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Destek ekibi benden seed istedi, ne yapmalıyım?',
        answer:
          'Kesinlikle dolandırıcılıktır. Hiçbir gerçek borsa veya cüzdan sağlayıcı seed ifadesi istemez. Hesabınızı derhal güvenceye alın: şifre değiştirin, 2FA'yı kontrol edin, varlıkları yeni cüzdana taşıyın.',
      },
      {
        question: 'Cüzdanım onay verdiğim site tarafından boşaltıldı, geri alabilir miyim?',
        answer:
          'Zincir işlemi geri alınamaz. Öncelik: kalan varlıkları derhal güvenli cüzdana taşıyın (aynı seed'i kullanan tüm adresler risk altındadır), approve izinlerini iptal edin, sonra ihbar sürecini başlatın.',
      },
    ],
  },
  {
    slug: 'temel-vs-teknik-analiz',
    title: 'Kriptoda Temel Analiz ve Teknik Analiz: Ne Zaman Hangisi?',
    description:
      'Kripto analizinde temel analiz ve teknik analiz farkları: tokenomics, on-chain veri, zincir metrikleri ve grafik okuma — hangi araç hangi soruya cevap verir?',
    category: 'Analiz',
    readMinutes: 6,
    relatedTool: { href: '/kripto/bitcoin/', label: 'Örnek: BTC Canlı Terminali' },
    intro:
      '"Ne alsam?" sorusu iki farklı soruyu içerir: "ne değerli?" (temel analiz) ve "ne zaman?" (teknik analiz). İkisi birbirinin alternatifi değil, tamamlayıcısıdır. Bu rehber her birinin kriptoya özgü araçlarını ve sınırlarını açıklar.',
    sections: [
      {
        heading: 'Temel analiz: değer sorusuna cevap',
        paragraphs: ['Kriptoda temel analiz geleneksel finanstan farklı araçlar kullanır:'],
        bullets: [
          'Tokenomics: toplam arz, emisyon planı, FDV/market cap oranı, ekip-investisyoner kilit süreleri',
          'Zincir üstü veri: aktif adres sayısı, gerçek işlem hacmi, uzun vadeli tutucu davranışı, borsa akışları',
          'Ürün gerçekliği: protokol kullanıcısı var mı (TVL, benzersiz cüzdan), GitHub aktivitesi, ekibin teslim geçmişi',
          'Yapısal konum: kategori rekabeti, regülasyon riski, likidite ve borsa listing kalitesi',
        ],
      },
      {
        heading: 'Teknik analiz: zamanlama sorusuna cevap',
        paragraphs: [
          'Teknik analiz, fiyat ve hacim geçmişinden kalıp okuma disiplinidir. Destek/direnç, trend kanalları, hacim teyidi ve volatilite ölçüleri (ATR, bollinger) temel araçlardır. Amaç geleceği bilmek değil, olasılıklı senaryolara göre riski konumlandırmaktır.',
          'Teknik analizin zayıf yanı: kriptoda haber şokları ve likidasyon zincirleri grafik dilini bir saniyede geçersiz kılabilir. Bu yüzden teknik analiz stop-loss ve pozisyon boyutu olmadan tek başına kullanılmaz.',
        ],
      },
      {
        heading: 'Pratik birleşim',
        paragraphs: [
          'Sağlıklı akış: temel analizle bir aday havuzu belirleyin (değerli görünen projeler) → teknik analizle giriş/çıkış zamanlaması yapın → zincir üstü veriyle tezin bozulup bozulmadığını periyodik kontrol edin → risk yönetimi tüm süreci sarar.',
          'Dürüst not: hiçbir analiz yöntemi garantili getirinin yoktur; kripto volatilitesinde pozisyon boyutu kontrolü, analiz kalitesinden bile daha belirleyici bir değişkendir.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Teknik analiz gerçekten çalışıyor mu?',
        answer:
          'Kalıp ve seviyeler istatistiksel eğilim verir, garanti vermez. Etkili kullanımı, risk yönetimiyle (stop, pozisyon boyutu) birleştirmekten geçer.',
      },
      {
        question: 'On-chain veri nereden bakılır?',
        answer:
          'Blok gezginleri (mempool.space gibi) ve zincir analitiği platformları; Kriptonik balina takibi ve OI radarı da zincir üstü/türev verileriyle bağlam sağlar.',
      },
    ],
  },
];
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}