import { SITE_URL } from '../lib/site-url';
import { MetadataRoute } from 'next';
import { COINS_DATA, getKacTlItems } from '../lib/data';
import { GUIDES } from '../lib/guides';
import { GLOSSARY } from '../lib/glossary';
import { PERF_COINS } from '../lib/perf-coins';
import { POPULAR_COMPARISON_PAIRS } from '../lib/comparison-pairs';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_URL;

  // 1. Static Hub & Legal Pages
  // Canlı veri sayfalarında lastModified verilmez (P1-3: Google sahte 'now' tarihini yok sayar).
  const staticRoutes: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
    { path: 'durum/', priority: 0.4, changeFrequency: 'hourly' },
    { path: 'gecmis/', priority: 0.7, changeFrequency: 'daily' },
    { path: '', priority: 1.0, changeFrequency: 'hourly' },
    { path: 'market-isi-semasi/', priority: 0.95, changeFrequency: 'hourly' },
    { path: 'likidasyon/', priority: 0.95, changeFrequency: 'hourly' },
    { path: 'fonlama-oranlari/', priority: 0.9, changeFrequency: 'hourly' },
    { path: 'acik-pozisyon/', priority: 0.9, changeFrequency: 'hourly' },
    { path: 'etf/', priority: 0.85, changeFrequency: 'daily' },
    { path: 'performans/', priority: 0.9, changeFrequency: 'daily' },
    { path: 'kac-tl/', priority: 0.85, changeFrequency: 'hourly' },
    { path: 'balina-takibi/', priority: 0.85, changeFrequency: 'hourly' },
    { path: 'token-kilit-acilimlari/', priority: 0.8, changeFrequency: 'daily' },
    { path: 'hesaplayici/', priority: 0.8, changeFrequency: 'weekly' },
    { path: 'rehber/', priority: 0.8, changeFrequency: 'weekly' },
    { path: 'sozluk/', priority: 0.85, changeFrequency: 'weekly' },
    { path: 'makas/', priority: 0.9, changeFrequency: 'hourly' },
    { path: 'takvim/', priority: 0.85, changeFrequency: 'daily' },
    { path: 'karsilastir/', priority: 0.8, changeFrequency: 'weekly' },
    { path: 'portfoy/', priority: 0.7, changeFrequency: 'weekly' },
    { path: 'karsilastirma/', priority: 0.6, changeFrequency: 'weekly' },
    { path: 'metodoloji/', priority: 0.5, changeFrequency: 'monthly' },
    { path: 'bulten/', priority: 0.9, changeFrequency: 'hourly' },
    { path: 'hakkimizda/', priority: 0.5, changeFrequency: 'monthly' },
    { path: 'iletisim/', priority: 0.5, changeFrequency: 'monthly' },
    { path: 'kullanim-kosullari/', priority: 0.4, changeFrequency: 'monthly' },
    { path: 'gizlilik/', priority: 0.4, changeFrequency: 'monthly' },
    { path: 'risk-bildirimi/', priority: 0.4, changeFrequency: 'monthly' },
    { path: 'cerez-politikasi/', priority: 0.4, changeFrequency: 'monthly' }
  ];

  const sitemapEntries: MetadataRoute.Sitemap = [];

  // Performans coin detay sayfaları (tek kaynak: lib/perf-coins.ts)
  PERF_COINS.forEach((c) => {
    sitemapEntries.push({
      url: `${baseUrl}/performans/${c}/`,
      changeFrequency: 'daily',
      priority: 0.8
    });
  });

  staticRoutes.forEach((r) => {
    sitemapEntries.push({
      url: `${baseUrl}/${r.path}`,
      changeFrequency: r.changeFrequency,
      priority: r.priority
    });
  });

  // 1.5 Guide pages — gerçek updatedAt (P2-4'te içerik alanına eklendi)
  GUIDES.forEach((g) => {
    sitemapEntries.push({
      url: `${baseUrl}/rehber/${g.slug}/`,
      ...(g.updatedAt ? { lastModified: new Date(g.updatedAt) } : {}),
      changeFrequency: 'monthly',
      priority: 0.7
    });
  });

  // 1.6 Glossary term pages
  GLOSSARY.forEach((t) => {
    sitemapEntries.push({
      url: `${baseUrl}/sozluk/${t.slug}/`,
      changeFrequency: 'monthly',
      priority: 0.7
    });
  });

  // 1.7 Popular comparison pairs
  POPULAR_COMPARISON_PAIRS.forEach((pair) => {
    sitemapEntries.push({
      url: `${baseUrl}/karsilastir/${pair}/`,
      changeFrequency: 'daily',
      priority: 0.8
    });
  });

  // Unverified reference calendars remain noindex and outside sitemap.
  // 2. Dynamic Coin Terminal & Derivative Pages — ilk 40 likit coin
  // Coin detay sayfaları canlı fiyat gösterir; statik lastModified verilmez.
  const INDEXABLE_COINS = COINS_DATA.slice(0, 40);
  INDEXABLE_COINS.forEach((coin) => {
    sitemapEntries.push({
      url: `${baseUrl}/kripto/${coin.slug}/`,
      changeFrequency: 'daily',
      priority: 0.85
    });
    // Yüksek arama hacimli türev ve likidasyon sayfaları
    sitemapEntries.push({
      url: `${baseUrl}/likidasyon/${coin.slug}/`,
      changeFrequency: 'hourly',
      priority: 0.8
    });
    sitemapEntries.push({
      url: `${baseUrl}/fonlama-oranlari/${coin.slug}/`,
      changeFrequency: 'hourly',
      priority: 0.8
    });
    sitemapEntries.push({
      url: `${baseUrl}/acik-pozisyon/${coin.slug}/`,
      changeFrequency: 'hourly',
      priority: 0.75
    });
  });

  // 3. Dynamic Kaç TL Pages — fiyatlar istemcide canlı çekilir; lastModified yok.
  const kacTlItems = getKacTlItems();
  kacTlItems.forEach((item) => {
    sitemapEntries.push({
      url: `${baseUrl}/kac-tl/${item.slug}/`,
      changeFrequency: 'daily',
      priority: 0.8
    });
  });

  return sitemapEntries;
}
