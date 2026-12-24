import {allocateDiscount} from './family-discount.mjs';
import {VIA_SACRA_SUBSCRIBER_PRICE_CENTS,isViaSacra} from './via-sacra-release.mjs';
export const SUBSCRIBER_DISCOUNT_PERCENT=10;
export function applySubscriberDiscount(quote,active=false){
 if(active!==true||quote.subscriberDiscount||quote.courtesy||quote.totalCents<=0)return quote;
 const bases=quote.items.map(item=>({...item,priceCents:Math.max(0,item.totalCents??item.priceCents)}));
 const eligible=item=>['product','collection'].includes(item.kind)&&item.priceCents>0;
 const baseCents=bases.filter(eligible).reduce((n,item)=>n+item.priceCents,0);
 const special=item=>item.kind==='product'&&isViaSacra(item);
 const standardCents=Math.round(bases.filter(item=>eligible(item)&&!special(item)).reduce((n,item)=>n+item.priceCents,0)*SUBSCRIBER_DISCOUNT_PERCENT/100);
 const specialCents=bases.reduce((n,item)=>n+(special(item)&&item.priceCents>0?Math.max(0,item.priceCents-(quote.currency==='USD'?Math.round(item.priceCents/2):VIA_SACRA_SUBSCRIBER_PRICE_CENTS)):0),0);
 const discountCents=standardCents+specialCents;
 if(!discountCents)return quote;
 const standardAllocation=allocateDiscount(bases,standardCents,item=>eligible(item)&&!special(item));
 const allocation=bases.map((item,i)=>standardAllocation[i]+(special(item)?Math.max(0,item.priceCents-(quote.currency==='USD'?Math.round(item.priceCents/2):VIA_SACRA_SUBSCRIBER_PRICE_CENTS)):0));
 return {...quote,items:quote.items.map((item,i)=>({...item,subscriberDiscountCents:allocation[i],discountCents:(item.discountCents||0)+allocation[i],totalCents:bases[i].priceCents-allocation[i]})),discountCents:(quote.discountCents||0)+discountCents,totalCents:quote.totalCents-discountCents,subscriberDiscount:{id:specialCents?'active-subscriber-via-sacra-v1':'active-subscriber-10-v1',percent:SUBSCRIBER_DISCOUNT_PERCENT,viaSacraDiscountCents:specialCents,baseCents,discountCents}};
}
export const subscriberDiscountCopy={
 pt:{title:'10% de desconto para assinantes',description:'Assinantes ativos têm 10% de desconto automático em todas as obras pagas e coleções pagas do site. O benefício é aplicado no carrinho sobre o valor restante após ofertas e cupons. Não se aplica à assinatura anual.',label:'Desconto de assinante · 10%'},
 en:{title:'10% off for subscribers',description:'Active subscribers receive an automatic 10% discount on all paid designs and paid collections on the website. Applied in the cart to the remaining amount after offers and coupons. Excludes the annual subscription.',label:'Subscriber discount · 10%'},
 es:{title:'10% de descuento para suscriptores',description:'Los suscriptores activos tienen un 10% de descuento automático en todas las obras y colecciones de pago del sitio. Se aplica en el carrito sobre el importe restante después de ofertas y cupones. No se aplica a la suscripción anual.',label:'Descuento de suscriptor · 10%'},
 fr:{title:'10 % de réduction pour les abonnés',description:'Les abonnés actifs bénéficient automatiquement de 10 % de réduction sur toutes les créations et collections payantes du site. La remise s’applique au panier sur le montant restant après les offres et les codes promotionnels. Hors abonnement annuel.',label:'Réduction abonné · 10 %'}
};
