/**
 * Tanınmış Kripto Borsaları, İhraççılar ve Kurumsal Cüzdanlar Veritabanı
 * Zincir üstü adreslerin anlaşılabilir etiketlere dönüştürülmesini sağlar.
 */

export interface WalletEntity {
  name: string;
  type: 'exchange' | 'issuer' | 'whale' | 'dex' | 'burn' | 'custody';
  badgeColor?: string;
}

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

const KNOWN_WALLETS: Record<string, WalletEntity> = {
  // Sıfır Adres (Mint / Burn)
  [ZERO_ADDRESS]: { name: 'İhraççı / Yakım Havuzu', type: 'burn' },

  // Tether & Circle Hazine
  '0x5754284f345afc66a98fbb0a0afe71e0f007b949': { name: 'Tether Treasury', type: 'issuer' },
  '0xc6cde7c39eb2f0f0095f41570af89efc2c1ea828': { name: 'Tether Reserves', type: 'issuer' },
  '0x55fe002aef02f77364de339a1292923a15844b83': { name: 'Circle Mint', type: 'issuer' },
  '0x0a59649758aa4d66e25f08dd01271e891fe52199': { name: 'Circle Treasury', type: 'issuer' },

  // Binance
  '0x28c6c06298d514db089934071355e5743bf21d60': { name: 'Binance 14', type: 'exchange' },
  '0x21a31ee1afc51d94c2efccaa2092ad1028285549': { name: 'Binance 15', type: 'exchange' },
  '0xdfd5293d8e347dff59e4571427771660d2d47392': { name: 'Binance 16', type: 'exchange' },
  '0xf977814e90da44bfa03b6295a0616a897441acec': { name: 'Binance 8', type: 'exchange' },
  '0xe7804c37c13166ff0b37f5ae0bb07a3aebb6e245': { name: 'Binance 18', type: 'exchange' },
  '0x5a52e96bacdabb82fd05763e25335261b270efcb': { name: 'Binance 7', type: 'exchange' },
  '0x3f5ce5fb79085fe6307988292723b2b07e0c473d': { name: 'Binance 1', type: 'exchange' },
  '0xd551234ae421e3bcba99a0da6d736074f22192ff': { name: 'Binance 2', type: 'exchange' },
  '0x564286362092d8e7936f0549571a803b203aaced': { name: 'Binance 3', type: 'exchange' },
  '0x0681d3db0803f255487fb34b1a11f07140a5a301': { name: 'Binance 4', type: 'exchange' },
  '0xfe9e8709d3215310075d67e3ed32a380ccf451c8': { name: 'Binance 5', type: 'exchange' },
  '0x4e9ce36e442e55ecd9025b9a6e0d88485d628a67': { name: 'Binance 28', type: 'exchange' },
  '0xb6cbe8b123392ef6aa72897bb85bd6515d2e8db7': { name: 'Binance Sıcak Cüzdan', type: 'exchange' },
  '0x8894e0a0c962cb723c1976a4421c95949be2d4e3': { name: 'Binance Yatırma', type: 'exchange' },
  '0x47ac0fb4f2d84898e4d9e7b4dab3c24507a6d503': { name: 'Binance BSC Soğuk', type: 'exchange' },
  '0xf89d7b9c379f55a78707d52bc2c6d4957089764b': { name: 'Binance / Bybit', type: 'exchange' },
  '0x6c96de32cea08842dcc4058c14d3aaad7fa41dee': { name: 'Binance Gateway', type: 'exchange' },

  // Coinbase
  '0x503828976d22510aad0201ac7ec88293211d23da': { name: 'Coinbase 1', type: 'exchange' },
  '0xddfabcdc4d8ffc6d5beaf154f18b778f892a0740': { name: 'Coinbase 2', type: 'exchange' },
  '0x71660c4005ba85c37ccec55d0c4493e66fe775d3': { name: 'Coinbase 3', type: 'exchange' },
  '0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43': { name: 'Coinbase 10', type: 'exchange' },
  '0xb5d85cbf7cb3ee0e56b3bb207d5fc4b82f43f511': { name: 'Coinbase Prime', type: 'custody' },
  '0xd60e90f2cb261e4e6c381c81165e34eeefb7fe8a': { name: 'Coinbase Kurumsal', type: 'custody' },

  // OKX
  '0x6cc5f688a315f3dc28a7781717a9a798a59fda7b': { name: 'OKX 1', type: 'exchange' },
  '0x111ec42732a10e05f2c29925335214069a56e9c5': { name: 'OKX 2', type: 'exchange' },
  '0x236f9f97e0e623724c859f41249cabb401a50564': { name: 'OKX 3', type: 'exchange' },
  '0xa7efae728d2936e78bda97dc267687568dd593f3': { name: 'OKX 4', type: 'exchange' },

  // Bybit
  '0xee5b5b923f707a8b89420559c961b07625c97ea7': { name: 'Bybit Sıcak Cüzdan', type: 'exchange' },
  '0x1db92e2b17541f5319ab4c4b69357d77d70c4033': { name: 'Bybit 3', type: 'exchange' },

  // Kraken
  '0x267be1c1d684f74cb4f69ba20842b3802615243e': { name: 'Kraken 1', type: 'exchange' },
  '0x2910543af39aba0cd09dbb2d50200b3e800a63d2': { name: 'Kraken 2', type: 'exchange' },
  '0x0a0c329b72a472c1c1fdf4d7f8f90bbfa285dc8b': { name: 'Kraken 3', type: 'exchange' },

  // Bitfinex
  '0x876eabf441b2ee5b5b0554fd502a8e0600950cfa': { name: 'Bitfinex 1', type: 'exchange' },
  '0x742d35cc6634c0532925a3b844bc454e4438f44e': { name: 'Bitfinex 2', type: 'exchange' },
  '0x1151314c646ce4e0efd76d1af4760ae66a9fe30f': { name: 'Bitfinex Soğuk', type: 'exchange' },

  // Kurumsal & Saklama
  '0x19df6cfa1972f778c1b6978438f4a7c0623f95ce': { name: 'BitGo Custody', type: 'custody' },
  '0xdbf5e9c5206d0db70a90108bf936da60221dc080': { name: 'Wintermute Trading', type: 'whale' },
  '0x00000000ae347930bd1e7b0f35588b92280f9e75': { name: 'Wintermute 2', type: 'whale' },
  '0x45804880de22913dafe09f4980848ece6ecbaf78': { name: 'Paxos Treasury', type: 'issuer' },
  '0x3ddfa8ec3052539b6c9549f12cea2c295cff5296': { name: 'Justin Sun Cüzdanı', type: 'whale' },
  '0xd8da6bf26964af9d7eed9e03e53415d37aa96045': { name: 'Vitalik Buterin (vitalik.eth)', type: 'whale' },

  // DEX & Köprüler
  '0x3fc91a3afd70395cd496c647d5a6cc9d4b2b7fad': { name: 'Uniswap Universal Router', type: 'dex' },
  '0x7a250d5630b4cf539739df2c5dacb4c659f2488d': { name: 'Uniswap V2 Router', type: 'dex' },
  '0xe592427a0aece92de3edee1f18e0157c05861564': { name: 'Uniswap V3 Router', type: 'dex' },
  '0x87870bca3f3fd6335c3f4ce8392d69350b4fa4e2': { name: 'Aave V3 Pool', type: 'dex' },
  '0xbebc44782c7db0a1a60cb6fe97d0b483032ff1c7': { name: 'Curve 3pool', type: 'dex' },
};

// Tanınmış Bitcoin Cüzdanları
const KNOWN_BTC_WALLETS: Record<string, WalletEntity> = {
  '34xp4vRoCGJym3xR7yCVPFHoCNxv4Twseo': { name: 'Binance Soğuk Cüzdan', type: 'exchange' },
  'bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h': { name: 'Binance Sıcak Cüzdan', type: 'exchange' },
  '39884E3j6KZj82fkMm8SnpqmUEW1wqcrUa': { name: 'Binance 2', type: 'exchange' },
  'bc1qgdjqv0av3q56jvd82tkdjpy7gdp9ut8tlqmgrpmv24sq90ecnvqqjwvw97': { name: 'Bitfinex Soğuk Cüzdan', type: 'exchange' },
  'bc1qa5wkgaew2dkv56kfvj49j0av5nml45x9ek9hz6': { name: 'Coinbase Prime Soğuk', type: 'custody' },
  '1P5ZEDWTKTFGxQjZphgWPQUpe554WKDfHQ': { name: 'Mega Bitcoin Balinası #3', type: 'whale' },
  '1FzWLkAahxuvgptCMDUsq6v9Dbvqhi8Vcq': { name: 'Mt.Gox Kayyumu', type: 'whale' },
};

export function resolveWalletEntity(
  address: string | undefined | null,
  chain: string = 'Ethereum'
): { name: string; type: WalletEntity['type'] | 'unknown'; isKnown: boolean } {
  if (!address) {
    return { name: 'Bilinmeyen Cüzdan', type: 'unknown', isKnown: false };
  }

  const clean = address.trim().toLowerCase();

  if (chain === 'Bitcoin' || !clean.startsWith('0x')) {
    const btcMatch = KNOWN_BTC_WALLETS[address.trim()];
    if (btcMatch) {
      return { name: btcMatch.name, type: btcMatch.type, isKnown: true };
    }
    return { name: 'Bilinmeyen Cüzdan', type: 'unknown', isKnown: false };
  }

  // EVM
  const match = KNOWN_WALLETS[clean];
  if (match) {
    return { name: match.name, type: match.type, isKnown: true };
  }

  // Sıfır adres kontrolü
  if (clean === ZERO_ADDRESS || clean === '0x' + '0'.repeat(40)) {
    return { name: 'Hazine / Yakım Adresi', type: 'burn', isKnown: true };
  }

  return { name: 'Bilinmeyen Cüzdan', type: 'unknown', isKnown: false };
}
