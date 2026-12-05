import test from 'node:test';
import assert from 'node:assert/strict';
import {PREMIUM_PACK_ID,premiumPackMembers,premiumPackPrice} from '../lib/click-sanctis-premium-pack.mjs';
import {quoteCart} from '../server/commerce.mjs';
import {discountQuote} from '../server/cart-coupons.mjs';
import {cartSelection,collectionUpsells,addCartOffer} from '../lib/cart-lines.mjs';

const saints=['Nossa Senhora Aparecida','Sagrado Coração de Jesus','Santa Rita de Cássia','Santa Teresinha','Santo Antônio','São Bento','São Francisco de Assis','São Jorge','São José','São Miguel Arcanjo'];
const products=saints.map((saint,index)=>({id:`box-${index}`,name:`Caixa Premium I - ${saint}`,collection:'sanctis',published:true,exclusive:false,access:'paid',subscriberPurchaseOnly:true,priceCents:index===0?990:590,image:'/box.png',filePath:'models/box.3mf'}));
const data={collections:[{id:'sanctis',published:true,free:false,comingSoon:false}],products};
const pack=[{kind:'collection',id:PREMIUM_PACK_ID}];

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
