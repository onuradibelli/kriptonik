'use client';
import {useLiveDerivatives} from '../../../lib/useLiveDerivatives';
import FundingVenueCards from '../../../components/FundingVenueCards';
export default function FundingCardsLive({binanceSymbol}:{binanceSymbol:string}){const {data,updatedAt,error}=useLiveDerivatives(60000,binanceSymbol);return <div>{error&&<p role="status" className="mb-3 text-sm">Bu paritenin fonlama verisi alınamadı.</p>}<FundingVenueCards item={data[binanceSymbol.toUpperCase()]} symbol={binanceSymbol.replace(/USDT$/,'')} updatedAt={updatedAt}/></div>}
