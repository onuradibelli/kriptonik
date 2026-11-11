/**
 * Cloudflare Web Analytics (gizlilik dostu, çerezsiz ölçüm).
 *
 * Aktifleştirmek için:
 *  1. Cloudflare Dashboard → Web Analytics → Add a site → kriptonik.com
 *  2. Verilen JS snippet'inden "token" değerini kopyalayın (örn. "abc123def...")
 *  3. Aşağıdaki CF_BEACON_TOKEN sabitine yapıştırıp deploy edin.
 *
 * Token boşsa hiçbir script yüklenmez (site etkilenmez).
 */

export const CF_BEACON_TOKEN = '25af4a6a322645e1a0cf2814df16d8d5';
/** GA4 Measurement ID (G-XXXXXXXXXX) veya Google Tag Manager Container ID (GTM-XXXXXXX). Boşsa yüklenmez. */
export const GA_MEASUREMENT_ID = 'G-DG4W6G7JKK';
