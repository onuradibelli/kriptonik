import {buildPageMetadata} from '../../lib/seo';
import StatusPanel from '../../components/StatusPanel';
export const metadata=buildPageMetadata({title:'Veri Kaynaklarının Durumu | Kriptonik',description:'Kriptonik veri sağlayıcılarının erişim durumu, güncelleme zamanı ve kapsam sınırları.',path:'/durum/'});
export default function Page(){return <div className="space-y-5"><h1 className="text-3xl font-bold">Veri durumu ve kapsam</h1><p>API yanıt zamanı ile piyasa verisinin gerçek zamanı farklı olabilir. Eksik kaynaklar sıfır değer anlamına gelmez.</p><StatusPanel/></div>}
