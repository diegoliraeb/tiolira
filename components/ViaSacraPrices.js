import {viaSacraCopy} from '../lib/via-sacra-release.mjs';

const labels={
 pt:['Preço público','Assinante ativo','Mais de 50% de desconto para assinantes ativos'],
 en:['Standard price','Active subscriber','Over 50% off for active subscribers'],
 es:['Precio público','Suscriptor activo','Más del 50 % de descuento para suscriptores activos'],
 fr:['Prix public','Abonné actif','Plus de 50 % de réduction pour les abonnés actifs']
};

export default function ViaSacraPrices({lang,compact=false}) {
 const [standard,subscriber,savings]=labels[lang]||labels.pt;
 const copy=viaSacraCopy[lang]||viaSacraCopy.pt;
 return <div className={`via-sacra-prices${compact?' compact':''}`} aria-label={copy.offer}>
  <div className="via-sacra-price-standard"><span>{standard}</span><strong>R$ 59,90</strong></div>
  <div className="via-sacra-price-subscriber"><span>{subscriber}</span><strong>R$ 29,90</strong></div>
  {!compact&&<p>{savings}</p>}
 </div>;
}
