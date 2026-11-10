import { MetadataRoute } from 'next';
import { COINS_DATA, getKacTlItems } from '../lib/data';
import { GUIDES } from '../lib/guides';
import { GLOSSARY } from '../lib/glossary';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://kriptonik.com';
  const now = new Date();

  // 1. Static Hub & Legal Pages
  const staticRoutes: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
    { path: '', priority: 1.0, changeFrequency: 'hourly' },
    { path: 'market-isi-semasi/', priority: 0.95, changeFrequency: 'hourly' },
    { path: 'likidasyon/', priority: 0.95, changeFrequency: 'hourly' },
    { path: 'fonlama-oranlari/', priority: 0.9, changeFrequency: 'hourly' },
    { path: 'acik-pozisyon/', priority: 0.9, changeFrequency: 'hourly' },
    { path: 'etf/', priority: 0.85, changeFrequency: 'hourly' },
    { path: 'performans/', priority: 0.9, changeFrequency: 'hourly' },
    { path: 'kac-tl/', priority: 0.85, changeFrequency: 'hourly' },
    { path: 'balina-takibi/', priority: 0.85, changeFrequency: 'hourly' },
    { path: 'token-kilit-acilimlari/', priority: 0.8, changeFrequency: 'daily' },
    { path: 'hesaplayici/', priority: 0.8, changeFrequency: 'weekly' },
    { path: 'rehber/', priority: 0.8, changeFrequency: 'weekly' },
    { path: 'sozluk/', priority: 0.85, changeFrequency: 'weekly' },
    { path: 'metodoloji/', priority: 0.5, changeFrequency: 'monthly' },
    { path: 'bulten/', priority: 0.8, changeFrequency: 'daily' },
    { path: 'hakkimizda/', priority: 0.5, changeFrequency: 'monthly' },
    { path: 'iletisim/', priority: 0.5, changeFrequency: 'monthly' },
    { path: 'kullanim-kosullari/', priority: 0.4, changeFrequency: 'monthly' },
    { path: 'gizlilik/', priority: 0.4, changeFrequency: 'monthly' },
    { path: 'risk-bildirimi/', priority: 0.4, changeFrequency: 'monthly' },
    { path: 'cerez-politikasi/', priority: 0.4, changeFrequency: 'monthly' }
  ];

  const sitemapEntriesSetup: MetadataRoute.Sitemap = [];
  // Performans coin detay sayfaları
  const PERF_COINS = ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'BNB', 'ADA', 'LINK', 'LTC', 'AVAX', 'TRX', 'DOT', 'BCH', 'NEAR', 'APT', 'ARB', 'OP', 'SUI', 'TON', 'SHIB', 'UNI', 'XLM', 'HBAR', 'FIL', 'ATOM', 'ETC', 'INJ', 'SEI', 'RUNE', 'AAVE', 'TIA', 'ICP', 'GRT', 'ALGO', 'VET', 'SAND', 'MANA', 'AXS', 'GALA', 'CRV', 'LDO', 'MKR', 'DYDX', 'WIF', 'JUP', 'STX', 'KAS', 'PEPE', 'ORDI', 'FLOW'];
  PERF_COINS.forEach((c) => {
    sitemapEntriesSetup.push({
      url: `${baseUrl}/performans/${c}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.8,
    });
  });

  const sitemapEntries: MetadataRoute.Sitemap = [...sitemapEntriesSetup, ...staticRoutes.map((r) => ({
    url: `${baseUrl}/${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority
  }))];

  // 1.5 Guide pages
  GUIDES.forEach((g) => {
    sitemapEntries.push({
      url: `${baseUrl}/rehber/${g.slug}/`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7
    });
  });

  // 1.6 Glossary term pages (yüksek index potansiyeli)
  GLOSSARY.forEach((t) => {
    sitemapEntries.push({
      url: `${baseUrl}/sozluk/${t.slug}/`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7
    });
  });

  // 1.7 Token unlock detail pages (SAMPLE_TOKEN_UNLOCKS slugları)
  const UNLOCK_SLUGS = ['celestia', 'aptos', 'arbitrum', 'sui'];
  UNLOCK_SLUGS.forEach((slug) => {
    sitemapEntries.push({
      url: `${baseUrl}/token-kilit-acilimlari/${slug}/`,
      lastModified: now,
      changeFrequency: 'weekly' as import('next').MetadataRoute.Sitemap[number]['changeFrequency'],
      priority: 0.7
    });
  });

  // 2. Dynamic Coin Terminal Pages — yalnızca ilk 40 likit coin (P1-4: ince içerik riski)
  const INDEXABLE_COINS = COINS_DATA.slice(0, 40);
  INDEXABLE_COINS.forEach((coin) => {
    sitemapEntries.push({
      url: `${baseUrl}/kripto/${coin.slug}/`,
      changeFrequency: 'daily',
      priority: 0.85
    });
  });

  // 3. Dynamic Kaç TL Pages
  const kacTlItems = getKacTlItems();
  kacTlItems.forEach((item) => {
    sitemapEntries.push({
      url: `${baseUrl}/kac-tl/${item.slug}/`,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 0.8
    });
  });

  return sitemapEntries;
}
