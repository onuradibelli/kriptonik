import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Kriptonik Günlük Piyasa Kokpiti';

export default async function OgImage() {
  let btcPrice = 64750;
  let btcChange = 0.52;
  let ethPrice = 1818;
  let ethChange = 1.34;
  let solPrice = 71.4;
  let solChange = 1.15;
  let usdTry = 50.37;
  let usdtTry = 50.67;
  let fngValue = 10;
  let fngLabel = 'Aşırı Korku';
  let liqTotal = '$190.5M';

  try {
    const res = await fetch('https://api.bybit.com/v5/market/tickers?category=spot', {
      signal: AbortSignal.timeout(3500)
    });
    if (res.ok) {
      const j = await res.json();
      const list = j.result?.list || [];
      for (const item of list) {
        const p = parseFloat(item.lastPrice);
        const c = parseFloat(item.price24hPcnt) * 100;
        if (item.symbol === 'BTCUSDT' && p > 0) { btcPrice = p; btcChange = c; }
        if (item.symbol === 'ETHUSDT' && p > 0) { ethPrice = p; ethChange = c; }
        if (item.symbol === 'SOLUSDT' && p > 0) { solPrice = p; solChange = c; }
      }
    }
  } catch {}

  const fmtUsd = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 2 : 1 })}`;
  const sign = (n: number) => (n >= 0 ? '+' : '');

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#070A12',
          padding: '48px 56px',
          fontFamily: 'sans-serif',
          position: 'relative'
        }}
      >
        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: '#0E1726',
                border: '2px solid #00F0FF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <div
                style={{
                  width: 18,
                  height: 18,
                  transform: 'rotate(45deg)',
                  backgroundColor: '#00E699'
                }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ color: '#FFFFFF', fontSize: 30, fontWeight: 900, letterSpacing: '0.05em' }}>
                KRİPTONİK
              </span>
              <span style={{ color: '#4E6182', fontSize: 13, fontWeight: 600, letterSpacing: '0.08em' }}>
                KRİPTO VERİ &amp; ANALİTİK TERMİNALİ
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#0B1C30',
              border: '1.5px solid #00F0FF',
              borderRadius: 999,
              padding: '8px 20px'
            }}
          >
            <div style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: '#00E699' }} />
            <span style={{ color: '#00F0FF', fontSize: 15, fontWeight: 700, letterSpacing: '0.06em' }}>
              GÜNLÜK PİYASA KOKPİTİ
            </span>
          </div>
        </div>

        {/* 3 Main Crypto Cards */}
        <div style={{ display: 'flex', gap: 20, width: '100%' }}>
          {/* BTC */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#0C121E',
              border: '1.5px solid #1A263D',
              borderRadius: 20,
              padding: '24px 26px',
              gap: 8
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#F7931A', fontSize: 18, fontWeight: 800 }}>BITCOIN</span>
              <span style={{ color: '#627D98', fontSize: 14, fontWeight: 700 }}>BTC</span>
            </div>
            <span style={{ color: '#FFFFFF', fontSize: 38, fontWeight: 900 }}>
              {fmtUsd(btcPrice)}
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                color: btcChange >= 0 ? '#00E699' : '#FF3B56',
                fontSize: 16,
                fontWeight: 700
              }}
            >
              <span>{btcChange >= 0 ? '▲' : '▼'}</span>
              <span>{sign(btcChange)}{btcChange.toFixed(2)}% (24s)</span>
            </div>
          </div>

          {/* ETH */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#0C121E',
              border: '1.5px solid #1A263D',
              borderRadius: 20,
              padding: '24px 26px',
              gap: 8
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#627EEA', fontSize: 18, fontWeight: 800 }}>ETHEREUM</span>
              <span style={{ color: '#627D98', fontSize: 14, fontWeight: 700 }}>ETH</span>
            </div>
            <span style={{ color: '#FFFFFF', fontSize: 38, fontWeight: 900 }}>
              {fmtUsd(ethPrice)}
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                color: ethChange >= 0 ? '#00E699' : '#FF3B56',
                fontSize: 16,
                fontWeight: 700
              }}
            >
              <span>{ethChange >= 0 ? '▲' : '▼'}</span>
              <span>{sign(ethChange)}{ethChange.toFixed(2)}% (24s)</span>
            </div>
          </div>

          {/* SOL */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#0C121E',
              border: '1.5px solid #1A263D',
              borderRadius: 20,
              padding: '24px 26px',
              gap: 8
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#14F195', fontSize: 18, fontWeight: 800 }}>SOLANA</span>
              <span style={{ color: '#627D98', fontSize: 14, fontWeight: 700 }}>SOL</span>
            </div>
            <span style={{ color: '#FFFFFF', fontSize: 38, fontWeight: 900 }}>
              {fmtUsd(solPrice)}
            </span>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                color: solChange >= 0 ? '#00E699' : '#FF3B56',
                fontSize: 16,
                fontWeight: 700
              }}
            >
              <span>{solChange >= 0 ? '▲' : '▼'}</span>
              <span>{sign(solChange)}{solChange.toFixed(2)}% (24s)</span>
            </div>
          </div>
        </div>

        {/* 4 Bottom Macro Metrics */}
        <div style={{ display: 'flex', gap: 16, width: '100%' }}>
          {/* USD/TRY */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#0A0F1A',
              border: '1px solid #162032',
              borderRadius: 16,
              padding: '16px 20px',
              gap: 4
            }}
          >
            <span style={{ color: '#4E6182', fontSize: 12, fontWeight: 700 }}>RESMÎ DOLAR (USD/TRY)</span>
            <span style={{ color: '#FFFFFF', fontSize: 22, fontWeight: 800 }}>₺{usdTry.toFixed(2)}</span>
            <span style={{ color: '#00E699', fontSize: 11, fontWeight: 600 }}>TCMB Gösterge Kuru</span>
          </div>

          {/* USDT/TRY */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#0A0F1A',
              border: '1px solid #162032',
              borderRadius: 16,
              padding: '16px 20px',
              gap: 4
            }}
          >
            <span style={{ color: '#4E6182', fontSize: 12, fontWeight: 700 }}>KRİPTO DOLAR (USDT/TRY)</span>
            <span style={{ color: '#26A17B', fontSize: 22, fontWeight: 800 }}>₺{usdtTry.toFixed(2)}</span>
            <span style={{ color: '#627D98', fontSize: 11, fontWeight: 600 }}>Spot TR Piyasası</span>
          </div>

          {/* Liquidations */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#0A0F1A',
              border: '1px solid #162032',
              borderRadius: 16,
              padding: '16px 20px',
              gap: 4
            }}
          >
            <span style={{ color: '#4E6182', fontSize: 12, fontWeight: 700 }}>24S TOPLAM LİKİDASYON</span>
            <span style={{ color: '#FFB800', fontSize: 22, fontWeight: 800 }}>{liqTotal}</span>
            <span style={{ color: '#627D98', fontSize: 11, fontWeight: 600 }}>Türev Borsalar Toplamı</span>
          </div>

          {/* Sentiment */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#0A0F1A',
              border: '1px solid #162032',
              borderRadius: 16,
              padding: '16px 20px',
              gap: 4
            }}
          >
            <span style={{ color: '#4E6182', fontSize: 12, fontWeight: 700 }}>PİYASA DUYARLILIĞI</span>
            <span style={{ color: '#FF3B56', fontSize: 22, fontWeight: 800 }}>{fngValue}/100</span>
            <span style={{ color: '#FF3B56', fontSize: 11, fontWeight: 600 }}>{fngLabel}</span>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #141C2B',
            paddingTop: 16,
            width: '100%'
          }}
        >
          <span style={{ color: '#4E6182', fontSize: 15, fontWeight: 600 }}>
            Canlı Likidasyon Haritası · Balina Radarı · Fonlama Oranları · ETF Girişleri
          </span>
          <span style={{ color: '#00F0FF', fontSize: 16, fontWeight: 700 }}>
            kriptonik.com
          </span>
        </div>
      </div>
    ),
    size
  );
}
