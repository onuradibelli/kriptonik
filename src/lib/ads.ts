/**
 * Reklam Altyapısı
 * ----------------
 * Google AdSense veya başka bir reklam ağına geçtiğinizde buraya ID'leri girin.
 * ID boşken AdSlot bileşenleri HİÇBİR şey render etmez — sayfa temiz kalır,
 * AdSense inceleme ekibi boş "reklam alanı" kutuları görmez.
 *
 * AdSense başvuru akışı:
 *  1. adsense.google.com → Site ekle → kriptonik.com
 *  2. Onay sürecinde siteyi olduğu gibi bırakın (reklam birimi eklemeyin)
 *  3. Onay gelince: ADS_CLIENT = 'ca-pub-XXXXXXXXXXXXXXXX'
 *  4. public/ads.txt dosyasına Google'ın verdiği satırı ekleyin
 *  5. İstediğiniz slotların ID'lerini doldurun — bileşenler otomatik aktifleşir
 *
 * Yerleşim ilkeleri (AdSense politika uyumu için):
 *  - İçerik üstünde kancacı büyük banner yok (policy ihlali riski)
 *  - İçerik içinde en fazla 1-2 slot; "reklam" etiketiyle işaretli
 *  - Navigasyon/CTA butonlarının yanına ve tıklama tuzağına yakın konum yok
 *  - Mobilde içerik yüksekliğini aşan sticky reklam yok
 */

export const ADS_CLIENT = ''; // ör. 'ca-pub-1234567890123456'

export interface AdSlotId {
  /** Ana sayfa — canlı tablo ile likidasyon haritası arası */
  homeMid?: string;
  /** Rehber makaleleri — ikinci bölüm sonrası */
  guideInContent?: string;
  /** Sözlük hub — liste altı */
  glossaryBottom?: string;
  /** Coin terminali — istatistik kartları sonrası */
  coinTerminal?: string;
}

export const AD_SLOTS: AdSlotId = {};
