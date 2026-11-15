import type {CoinData} from './types';
export type MapMetric='MARKET_CAP'|'VOLUME'|'CHANGE';
export type MapCoin=CoinData&{effectivePrice:number;effectiveChange:number};
export function mapMetricValue(c:MapCoin,metric:MapMetric){const n=metric==='CHANGE'?Math.abs(c.effectiveChange):metric==='VOLUME'?c.volume24hUsd:c.marketCapUsd;return Number.isFinite(n)&&n>=0?n:0}
export function mapMetricLabel(metric:MapMetric){return metric==='CHANGE'?'24s değişim':metric==='VOLUME'?'24s hacim':'Piyasa değeri'}
export function mapMetricDisplay(c:MapCoin,metric:MapMetric){if(metric==='CHANGE')return `${c.effectiveChange>=0?'+':''}${c.effectiveChange.toFixed(2)}%`;const n=mapMetricValue(c,metric);if(!(n>0))return '—';if(n>=1e12)return `$${(n/1e12).toFixed(2)}T`;if(n>=1e9)return `$${(n/1e9).toFixed(2)}B`;if(n>=1e6)return `$${(n/1e6).toFixed(2)}M`;if(n>=1e3)return `$${(n/1e3).toFixed(1)}K`;return `$${n.toFixed(2)}`}
