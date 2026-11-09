/**
 * Coin kategorisine göre ilgili sözlük terim sluglarını döner.
 * Bu modül SADECE slug listesi döner — terim detayları sunucu tarafında
 * getTerm() ile çözülür ve client'a prop olarak geçirilir.
 * (glossary.ts'in fs importunu client bundle'a taşımamak için ayrı modül)
 */

/**
 * Coin kategorisine göre ilgili sözlük terimlerini döner.
 * Coin sayfalarında "İlgili Sözlük Terimleri" bölümü olarak gösterilir.
 */
const CATEGORY_MAP: Record<string, string[]> = {
  'Katman 1 (Layer 1)': ['bitcoin', 'blockchain-blok-zinciri', 'proof-of-work', 'proof-of-stake', 'node-dugum', 'fork'],
  'Katman 2 (Layer 2)': ['layer-2', 'bridge-kopru', 'gas-ucreti', 'akilli-sozlesme'],
  'DeFi & Likidite': ['defi', 'dex', 'akilli-sozlesme', 'likidite'],
  'Stabilcoin & Ödeme': ['stablecoin', 'usdt-try-primi-nedir', 'coin-ve-token-farki'],
  'Yapay Zeka (AI) & DePIN': ['token-ve-coin-farki', 'dao', 'akilli-sozlesme'],
  'Meme & Topluluk': ['fomo', 'fud', 'rug-pull', 'dyor'],
  'Web3 & Altyapı': ['dao', 'oracle-kehanet-protokolu', 'node-dugum', 'akilli-sozlesme'],
  'Katman 1 / Ekosistem': ['blockchain-blok-zinciri', 'node-dugum', 'fork'],
};

const SYMBOL_MAP: Record<string, string[]> = {
  'BTC': ['bitcoin', 'mining-madencilik', 'halving', 'proof-of-work'],
  'ETH': ['akilli-sozlesme', 'proof-of-stake', 'staking', 'gas-ucreti'],
  'SOL': ['proof-of-stake', 'staking', 'layer-2'],
  'USDT': ['stablecoin', 'usdt-try-primi-nedir'],
  'USDC': ['stablecoin', 'defi'],
  'BNB': ['cex', 'coin-ve-token-farki'],
  'XRP': ['blockchain-blok-zinciri', 'fork'],
  'DOGE': ['mining-madencilik', 'fomo'],
  'TRX': ['blockchain-blok-zinciri', 'stablecoin'],
};

export function getCoinRelatedGlossarySlugs(
  coinSymbol: string,
  coinCategory?: string
): string[] {
  const slugs = new Set<string>();

  // Sembol bazlı eşleştirme
  const symSlugs = SYMBOL_MAP[coinSymbol.toUpperCase()];
  if (symSlugs) symSlugs.forEach((s) => slugs.add(s));

  // Kategori bazlı eşleştirme
  if (coinCategory) {
    for (const [key, catSlugs] of Object.entries(CATEGORY_MAP)) {
      if (coinCategory.includes(key)) catSlugs.forEach((s) => slugs.add(s));
    }
  }

  // Varsayılan: temel terimler
  if (slugs.size === 0) {
    ['blockchain-blok-zinciri', 'coin-ve-token-farki', 'likidite'].forEach((s) => slugs.add(s));
  }

  return [...slugs].slice(0, 6);
}
