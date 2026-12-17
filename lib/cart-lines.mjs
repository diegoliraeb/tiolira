import {applySubscriberDiscount} from './subscriber-discount.mjs';
import {applyFamilyDiscount,cartQuantity,familyEligible} from './family-discount.mjs';
import {applyNatalPromotion} from './natal-promotion.mjs';
import {PREMIUM_PACK_ID,PREMIUM_PACK_II_ID,PREMIUM_PACK_COMBO_ID} from './click-sanctis-premium-pack.mjs';
export function cartSelection(data,cart){
 const offers=data?[...collectionOffers(data),...data.products.map(x=>({...x,kind:'product',productIds:[x.id]}))]:[];
 const seen=new Set(),selected=[];
 for(const item of cart){
  const key=item?.kind+':'+item?.id,offer=offers.find(x=>x.id===item?.id&&x.kind===item?.kind&&!x.owned);
  if(offer&&!seen.has(key)){seen.add(key);const quantity=familyEligible(offer)?cartQuantity(item):1;selected.push({...offer,quantity,unitPriceCents:offer.priceCents,priceCents:offer.priceCents*quantity});}
 }
 const buyingBoth=selected.some(x=>x.id===PREMIUM_PACK_ID&&x.kind==='collection')&&selected.some(x=>x.id===PREMIUM_PACK_II_ID&&x.kind==='collection');
 if(buyingBoth)for(const item of selected){if([PREMIUM_PACK_ID,PREMIUM_PACK_II_ID].includes(item.id)&&Number.isInteger(item.comboPriceCents)){item.priceCents=item.comboPriceCents;item.unitPriceCents=item.comboPriceCents;}}
 const selectedCollections=selected.filter(x=>x.kind==='collection');
 const lines=selected.filter(x=>x.kind==='collection'||!selectedCollections.some(c=>c.productIds.includes(x.id)));
 const quote=applySubscriberDiscount(applyNatalPromotion(applyFamilyDiscount({items:lines}),data?.natalCampaign),data?.subscriberDiscountActive);
 return {subscriberDiscount:quote.subscriberDiscount,offers,selected,selectedCollections,lines:quote.items,total:quote.totalCents,subtotal:quote.subtotalCents,promotion:quote.promotion,natalPromotion:quote.natalPromotion,discountCents:quote.discountCents};
}

export function collectionOffers(data){
 if(!data)return [];
 return data.collections.map(collection=>{
  const pieces=collection.productIds.map(id=>data.products.find(p=>p.id===id));
  const individualTotalCents=pieces.every(p=>p&&Number.isInteger(p.priceCents))?pieces.reduce((sum,p)=>sum+p.priceCents,0):0;
  return {...collection,kind:'collection',individualTotalCents,savingsCents:Math.max(0,individualTotalCents-collection.priceCents)};
 });
}

export function addCartOffer(cart,item){
 return [...cart.filter(x=>!(x.kind===item.kind&&x.id===item.id)&&!(item.kind==='collection'&&x.kind==='product'&&item.productIds.includes(x.id))&&!(item.id===PREMIUM_PACK_COMBO_ID&&x.kind==='collection'&&[PREMIUM_PACK_ID,PREMIUM_PACK_II_ID].includes(x.id))&&!([PREMIUM_PACK_ID,PREMIUM_PACK_II_ID].includes(item.id)&&x.kind==='collection'&&x.id===PREMIUM_PACK_COMBO_ID)),{id:item.id,kind:item.kind}];
}

export function collectionUpsells(data,cart){
 const {lines}=cartSelection(data,cart);
 const chosenPacks=lines.filter(x=>x.kind==='collection'&&[PREMIUM_PACK_ID,PREMIUM_PACK_II_ID].includes(x.id));
 return collectionOffers(data).filter(c=>!c.owned&&c.savingsCents>0&&!lines.some(x=>x.kind==='collection'&&x.id===c.id)&&(lines.some(x=>x.kind==='product'&&c.productIds.includes(x.id))||c.id===PREMIUM_PACK_COMBO_ID&&chosenPacks.length===1));
}
