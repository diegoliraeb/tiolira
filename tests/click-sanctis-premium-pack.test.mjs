import test from 'node:test';
import assert from 'node:assert/strict';
import {PREMIUM_PACK_ID,PREMIUM_PACK_II_ID,PREMIUM_PACK_COMBO_ID,premiumPackMembers,premiumPackPrice} from '../lib/click-sanctis-premium-pack.mjs';
import {quoteCart} from '../server/commerce.mjs';
import {discountQuote} from '../server/cart-coupons.mjs';
import {cartSelection,collectionUpsells,addCartOffer} from '../lib/cart-lines.mjs';

const saints=['Nossa Senhora Aparecida','Sagrado Coração de Jesus','Santa Rita de Cássia','Santa Teresinha','Santo Antônio','São Bento','São Francisco de Assis','São Jorge','São José','São Miguel Arcanjo'];
const products=saints.map((saint,index)=>({id:`box-${index}`,name:`Caixa Premium I - ${saint}`,collection:'sanctis',published:true,exclusive:false,access:'paid',subscriberPurchaseOnly:true,priceCents:index===0?990:590,image:'/box.png',filePath:'models/box.3mf'}));
const data={collections:[{id:'sanctis',published:true,free:false,comingSoon:false}],products};
const pack=[{kind:'collection',id:PREMIUM_PACK_ID}];
const secondNames=['Caixa Premium II · Imaculado Coração de Maria','Caixa Premium II · São Gabriel Arcanjo','Caixa Premium II · Santo Expedito','Caixa Premium II · Santa Dulce dos Pobres','Caixa Especial II · São Carlo Acutis','Caixa Especial II · Nossa Senhora de Fátima','Caixa Especial II · Nossa Senhora Desatadora dos Nós','Caixa Especial II · Nossa Senhora de Guadalupe','Caixa Especial II · Jesus Misericordioso','Caixa Especial II · Nossa Senhora das Graças'];
const second=secondNames.map((name,index)=>({id:`special-${index}`,name,collection:'sanctis-accessories',published:true,exclusive:false,access:'paid',subscriberPurchaseOnly:true,priceCents:590,image:'/box-ii.png',filePath:'models/box-ii.3mf'}));
const bothData={collections:[...data.collections,{id:'sanctis-accessories',published:true,free:false,comingSoon:false}],products:[...products,...second]};
const secondPack=[{kind:'collection',id:PREMIUM_PACK_II_ID}];
const comboPack=[{kind:'collection',id:PREMIUM_PACK_COMBO_ID}];

test('Premium pack has exactly ten paid boxes, then stacks the existing subscriber discount',()=>{
 assert.equal(premiumPackMembers(products).length,10);
 assert.equal(premiumPackPrice(products),5670);
 assert.throws(()=>quoteCart(data,pack),{status:403});
 const quote=quoteCart(data,pack,new Set(),true);
 assert.equal(quote.productIds.length,10);
 assert.equal(quote.totalCents,5670);
 assert.equal(discountQuote(quote,'',[],Date.now(),undefined,undefined,true).totalCents,5103);
 assert.equal(quoteCart(data,[{kind:'product',id:'box-0'},...pack],new Set(),true).items.length,1);
 const oneOwned=quoteCart(data,pack,new Set(['box-1']),true);
 assert.equal(oneOwned.productIds.length,9);
 assert.ok(!oneOwned.productIds.includes('box-1'));
 assert.equal(oneOwned.items[0].products.length,9);
 assert.equal(oneOwned.overlap.length,0);
 assert.equal(oneOwned.totalCents,5139);
 assert.equal(discountQuote(oneOwned,'',[],Date.now(),undefined,undefined,true).totalCents,4625);
 const appearedOwned=quoteCart(data,pack,new Set(['box-0']),true);
 assert.equal(appearedOwned.productIds.length,9);
 assert.equal(appearedOwned.totalCents,4779);
 assert.equal(discountQuote(appearedOwned,'',[],Date.now(),undefined,undefined,true).totalCents,4301);
 const nineOwned=quoteCart(data,pack,new Set(products.slice(1).map(p=>p.id)),true);
 assert.deepEqual(nineOwned.productIds,['box-0']);
 assert.equal(discountQuote(nineOwned,'',[],Date.now(),undefined,undefined,true).totalCents,802);
 assert.throws(()=>quoteCart(data,pack,new Set(products.map(p=>p.id)),true),/já possui todas/);
 assert.equal(premiumPackMembers(products.slice(1)).length,0);
 assert.throws(()=>quoteCart({...data,products:products.slice(1)},pack,new Set(),true),/não está disponível/);
});

test('Choosing one box offers the complete pack and replaces the single box in the cart',()=>{
 const offer={id:PREMIUM_PACK_ID,name:'Pack Caixas Premium',priceCents:5670,productIds:products.map(p=>p.id),premiumPack:true,owned:false,image:'/box.png'};
 const client={products,collections:[offer],subscriberDiscountActive:true};
 const cart=[{kind:'product',id:'box-0'}];
 const upsell=collectionUpsells(client,cart);
 assert.equal(upsell.length,1);
 assert.equal(upsell[0].savingsCents,630);
 const selected=addCartOffer(cart,upsell[0]);
 assert.deepEqual(selected,pack);
 assert.equal(cartSelection(client,selected).total,5103);
});

test('Pack II requires ten published paid boxes and discounts only boxes still missing',()=>{
 assert.equal(premiumPackMembers(bothData.products,PREMIUM_PACK_II_ID).length,10);
 assert.throws(()=>quoteCart(bothData,secondPack),{status:403});
 assert.equal(quoteCart(bothData,secondPack,new Set(),true).totalCents,5310);
 const owned=new Set(['special-0']);
 const quote=quoteCart(bothData,secondPack,owned,true);
 assert.equal(quote.totalCents,4779);
 assert.equal(quote.productIds.length,9);
 assert.equal(quote.overlap.length,0);
 assert.throws(()=>quoteCart({...bothData,products:bothData.products.slice(0,-1)},secondPack,new Set(),true),/não está disponível/);
});

test('Full I owner receives the larger discount on II; combo and both packs charge 15 percent before subscriber discount',()=>{
 const allI=new Set(products.map(p=>p.id));
 const upgrade=quoteCart(bothData,secondPack,allI,true);
 assert.equal(upgrade.totalCents,5015);
 assert.equal(discountQuote(upgrade,'',[],Date.now(),undefined,undefined,true).totalCents,4513);
 const combined=quoteCart(bothData,comboPack,new Set(),true);
 assert.equal(combined.productIds.length,20);
 assert.equal(combined.totalCents,10370);
 assert.equal(discountQuote(combined,'',[],Date.now(),undefined,undefined,true).totalCents,9333);
 assert.equal(quoteCart(bothData,[...pack,...secondPack],new Set(),true).totalCents,10370);
 assert.equal(quoteCart(bothData,[...pack,...secondPack,...comboPack],new Set(),true).items.length,1);
 const oneOwned=quoteCart(bothData,comboPack,new Set(['box-0','special-0']),true);
 assert.equal(oneOwned.productIds.length,18);
 assert.equal(oneOwned.overlap.length,0);
});

test('Client cart shows the same amount as server when two packs are chosen',()=>{
 const firstOffer={id:PREMIUM_PACK_ID,name:'Pack I',priceCents:5670,comboPriceCents:5355,productIds:products.map(p=>p.id),premiumPack:true,owned:false,image:'/box.png'};
 const secondOffer={id:PREMIUM_PACK_II_ID,name:'Pack II',priceCents:5310,comboPriceCents:5015,productIds:second.map(p=>p.id),premiumPack:true,owned:false,image:'/box.png'};
 const comboOffer={id:PREMIUM_PACK_COMBO_ID,kind:'collection',name:'I + II',priceCents:10370,comboPriceCents:10370,productIds:[...firstOffer.productIds,...secondOffer.productIds],premiumPack:true,owned:false,image:'/box.png'};
 const client={products:[...products,...second],collections:[firstOffer,secondOffer,comboOffer],subscriberDiscountActive:true};
 assert.equal(cartSelection(client,[...pack,...secondPack]).total,9333);
 assert.equal(cartSelection(client,comboPack).total,9333);
 assert.deepEqual(addCartOffer([...pack,...secondPack],comboOffer),comboPack);
});
