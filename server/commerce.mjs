import {downloadIds,isMiniJesus,VIA_SACRA_PRODUCT_ID} from '../lib/mini-jesus.mjs';
import {productPerformance} from './product-performance.mjs';
import {isSubscriptionProduct,canDownloadProduct} from '../lib/subscriber-access.mjs';
import {subscriptionDashboard} from './maker-subscriptions.mjs';
import {makerAsaasPurchaseEvent} from './maker-purchases.mjs';
import {recordPromotionDownload} from './promotion-downloads.mjs';
import {isCourtesyCode} from './brasileirao-courtesy.mjs';
import {complimentaryAccess as collectionAccess} from './print-rewards-access.mjs';
import {memberNatalState,natalReservation} from './natal-promotion.mjs';
import {natalProductAccess} from '../lib/natal-promotion.mjs';
import {countProductSales,soldQuantity} from './product-sales.mjs';
import {validBillingDocument,BILLING_DOCUMENT_ERROR} from '../lib/billing-document.mjs';
import {hasProductFiles,publicPrintProfiles} from '../lib/print-profiles.mjs';
import {cartSchema} from '../lib/cart-schema.mjs';
import {FAMILY_COLLECTION_ID} from '../lib/family-discount.mjs';
import {PREMIUM_PACK_ID,PREMIUM_PACK_II_ID,PREMIUM_PACK_COMBO_ID,PREMIUM_PACK_COMBO_DISCOUNT_PERCENT,premiumPackMembers,premiumPackPrice} from '../lib/click-sanctis-premium-pack.mjs';
import {checkoutFingerprint} from './checkout-fingerprint.mjs';
import {collectionCover} from '../lib/collection-covers.mjs';
import {internationalBuyer,marketCatalog,paypalApprovalUrl} from '../lib/international-pricing.mjs';
import {currentOrderEnvironment} from './payment-environment.mjs';
import {paypalReady} from './paypal.mjs';
import {checkoutPaypal,refreshPaypal,marketCoupons} from './paypal-commerce.mjs';
import {downloadPartners,addPartnerDownload} from './download-history.mjs';
import {sendPurchaseEmail,purchaseEmailConfig} from './purchase-email.mjs';
import {cartCoupons,couponCodeSchema,discountQuote} from './cart-coupons.mjs';
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {getCatalog,readRecord,updateRecord} from './store.mjs';
import {releasedCatalog,isViaSacra} from '../lib/via-sacra-release.mjs';
import {asaas,asaasConfig,invoiceUrl,paymentReturnUrl,paymentsReady} from './asaas.mjs';

const KEY='commerce.json';
export const purchaseLicenseTerms='Autorizada a impressão e venda das peças físicas desta obra pelo parceiro identificado, enquanto esta compra estiver válida. Licença pessoal e intransferível. Não autoriza revender, compartilhar ou redistribuir os arquivos digitais.';
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const id=z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/);
const state=old=>old||{orders:[],downloads:{},recentDownloads:[]};
const paid=o=>o.status==='paid'&&currentOrderEnvironment(o);
export const isPaidProduct=p=>p.access==='paid'||Number(p.priceCents)>0;
export const canPurchaseProduct=(p,data,annual=false)=>{data=releasedCatalog(data);p=data.products.find(x=>x.id===p.id)||p;return Boolean((!p.subscriberPurchaseOnly||annual)&&p.published&&!p.exclusive&&p.access==='paid'&&hasProductFiles(p)&&p.priceCents>0&&data.collections.some(c=>c.id===p.collection&&c.published&&(!c.free||isMiniJesus(p))&&!c.comingSoon));};
const premiumPackIds=new Set([PREMIUM_PACK_ID,PREMIUM_PACK_II_ID,PREMIUM_PACK_COMBO_ID]);
const premiumPackName=id=>id===PREMIUM_PACK_ID?'Pack Caixas Premium · Click Sanctis I':id===PREMIUM_PACK_II_ID?'Pack Caixas Premium · Click Sanctis II':'Coleção completa de caixas · Click Sanctis I + II';
export function assertCollectionsReleased(data,selections){
 data=releasedCatalog(data);
 const preparing=new Set(data.collections.filter(c=>c.comingSoon).map(c=>c.id));
 if(selections.some(item=>item.kind==='collection'&&premiumPackIds.has(item.id)?premiumPackMembers(data.products,item.id).some(p=>preparing.has(p.collection)):preparing.has(item.kind==='collection'?item.id:data.products.find(p=>p.id===item.id)?.collection)))fail('Esta coleção está em preparação. As compras estarão disponíveis após o lançamento.',409);
}
export function ownedIds(orders,memberId){const current=orders.filter(currentOrderEnvironment);return new Set(current.filter(o=>o.memberId===memberId&&paid(o)).flatMap(o=>o.productIds.filter(id=>natalProductAccess(o,id,current))));}
export function assertSubscriberPurchases(data,selections,annual=false){
 if(annual)return;
 if(selections.some(s=>s.kind==='collection'&&premiumPackIds.has(s.id)))fail('O pack Premium é exclusivo para assinantes. Ative sua assinatura para comprar.',403);
 const restricted=data.products.filter(p=>p.subscriberPurchaseOnly);
 if(selections.some(s=>restricted.some(p=>s.kind==='collection'?p.collection===s.id&&p.published:p.id===s.id)))fail('Esta obra é paga e exclusiva para assinantes. Ative sua assinatura para comprar.',403);
}
export function quoteCart(data,input,owned=new Set(),annual=false){
 data=releasedCatalog(data);
 const requested=cartSchema.parse(input),selections=requested.some(s=>s.kind==='collection'&&s.id===PREMIUM_PACK_COMBO_ID)?requested.filter(s=>s.kind!=='collection'||![PREMIUM_PACK_ID,PREMIUM_PACK_II_ID].includes(s.id)):requested,seen=new Set(),included=new Set(),items=[];
 const buyingBothPacks=selections.some(s=>s.kind==='collection'&&s.id===PREMIUM_PACK_ID)&&selections.some(s=>s.kind==='collection'&&s.id===PREMIUM_PACK_II_ID);
 const otherPackOwned=id=>premiumPackMembers(data.products,id).length===10&&premiumPackMembers(data.products,id).every(p=>owned.has(p.id));
 assertCollectionsReleased(data,selections);
 assertSubscriberPurchases(data,selections,annual);
 // A collection supersedes its individual pieces in the same basket.
 for(const selection of [...selections].sort((a,b)=>Number(b.kind==='collection')-Number(a.kind==='collection'))){
  const key=selection.kind+':'+selection.id;if(seen.has(key))continue;seen.add(key);
  if(selection.kind==='collection'){
   if(selection.quantity!==1)fail('A coleção completa permite apenas uma unidade por compra.');
   if(premiumPackIds.has(selection.id)){
    const products=premiumPackMembers(data.products,selection.id),required=selection.id===PREMIUM_PACK_COMBO_ID?20:10;
    if(products.length!==required||products.some(p=>!p.subscriberPurchaseOnly||!canPurchaseProduct(p,data,annual)))fail('O pack Premium ainda não está disponível para compra.');
    const remaining=products.filter(p=>!owned.has(p.id));
    if(!remaining.length)fail('Você já possui todas as caixinhas Premium.');
    const partnerPack=selection.id===PREMIUM_PACK_ID?PREMIUM_PACK_II_ID:PREMIUM_PACK_ID;
    const combo=selection.id===PREMIUM_PACK_COMBO_ID||buyingBothPacks||otherPackOwned(partnerPack);
    remaining.forEach(p=>included.add(p.id));items.push({kind:'collection',id:selection.id,name:premiumPackName(selection.id),priceCents:premiumPackPrice(remaining,combo?PREMIUM_PACK_COMBO_DISCOUNT_PERCENT:undefined),products:remaining.map(p=>({id:p.id,name:p.name}))});
    continue;
   }
   const c=data.collections.find(c=>c.id===selection.id&&c.published&&!c.free&&!c.comingSoon&&c.priceCents>0);
   const products=data.products.filter(p=>p.collection===selection.id&&p.published);
   if(!c||!products.length||products.some(p=>!canPurchaseProduct(p,data,annual)))fail('A coleção ainda não está disponível para compra.');
   if(products.every(p=>owned.has(p.id)))fail('Você já possui esta coleção.');
   products.forEach(p=>included.add(p.id));items.push({kind:'collection',id:c.id,name:c.name,priceCents:c.priceCents,products:products.map(p=>({id:p.id,name:p.name}))});
  }else{
   if(included.has(selection.id))continue;
   const p=data.products.find(p=>p.id===selection.id);
   if(!p||!canPurchaseProduct(p,data,annual))fail('Uma peça do carrinho ainda não está disponível.');
   if(owned.has(p.id))fail('Você já possui uma das peças. Remova-a do carrinho.');
   if(selection.quantity!==1&&p.collection!==FAMILY_COLLECTION_ID)fail('Esta peça permite apenas uma unidade por compra.');
   included.add(p.id);items.push({kind:'product',id:p.id,slug:p.slug,name:p.name,collection:p.collection,quantity:selection.quantity,unitPriceCents:p.priceCents,priceCents:p.priceCents*selection.quantity,products:[{id:p.id,slug:p.slug,name:p.name}]});
  }
 }
 if(included.has(VIA_SACRA_PRODUCT_ID)&&data.products.some(p=>isMiniJesus(p)&&included.has(p.id)))
  fail('O Mini Jesus Crucificado já vem de presente com a Via Sacra. Retire o Mini do carrinho para continuar.',409);
 items.sort((a,b)=>(a.kind+a.id).localeCompare(b.kind+b.id));
 const totalCents=items.reduce((n,i)=>n+i.priceCents,0);
 if(!Number.isSafeInteger(totalCents)||totalCents<=0||totalCents>10_000_000)fail('Valor de compra inválido.');
 return {items,totalCents,productIds:[...included].sort(),overlap:[...included].filter(x=>owned.has(x))};
}
export function safeOrder(o,orders){return {provider:o.provider||'asaas',currency:o.currency||'BRL',id:o.id,createdAt:o.createdAt,status:o.status,totalCents:o.totalCents,subtotalCents:o.subtotalCents??o.totalCents,discountCents:o.discountCents||0,coupon:o.coupon||null,couponDiscountCents:o.couponDiscountCents??(o.coupon?o.discountCents:0),promotion:o.promotion||null,natalPromotion:o.natalPromotion||null,subscriberDiscount:o.subscriberDiscount||null,items:o.items,productIds:o.productIds,billingType:o.billingType,paymentUrl:o.provider==='paypal'?paypalApprovalUrl(o.paymentUrl,o.environment):invoiceUrl(o.paymentUrl),paidAt:o.paidAt||null,dueDate:o.dueDate||null,licenses:paid(o)?(o.licenses||[]).filter(l=>!orders||natalProductAccess(o,l.productId,orders.filter(currentOrderEnvironment))).map(l=>({code:l.code,productId:l.productId,downloadUrl:`/api/club/licenses/download?code=${encodeURIComponent(l.code)}`})):[]};}
export async function shop(member){
 const [{data:baseData},record]=await Promise.all([getCatalog(),readRecord(KEY)]),currency=internationalBuyer(member)?'USD':'BRL',data=marketCatalog(releasedCatalog(baseData),currency),orders=state(record?.data).orders,granted=await collectionAccess(member,baseData),owned=downloadIds(data,ownedIds(orders,member.id),granted.productIds);
 const annual=(await subscriptionDashboard(member)).active;
 const products=data.products.filter(p=>canPurchaseProduct(p,data,annual)||owned.has(p.id)&&p.published&&!p.exclusive&&['site','paid','subscribers'].includes(p.access)&&hasProductFiles(p)&&data.collections.some(c=>c.id===p.collection&&c.published)).map(p=>({id:p.id,slug:p.slug,name:p.name,translations:p.translations,image:p.image,collection:p.collection,priceCents:p.priceCents,subscriberPurchaseOnly:Boolean(p.subscriberPurchaseOnly),includedInSubscription:isSubscriptionProduct(p),subscriptionAccess:isSubscriptionProduct(p)&&annual&&!owned.has(p.id),owned:owned.has(p.id),printProfiles:publicPrintProfiles(p,canDownloadProduct(p,{owned:owned.has(p.id),annual})),downloadUrl:canDownloadProduct(p,{owned:owned.has(p.id),annual})?`/api/download?id=${encodeURIComponent(p.id)}`:null}));
 const collections=data.collections.filter(c=>c.published&&!c.free&&!c.comingSoon&&c.priceCents>0).flatMap(c=>{const members=data.products.filter(p=>p.collection===c.id&&p.published);return members.length&&members.every(p=>canPurchaseProduct(p,data,annual))?[{id:c.id,name:c.name,translations:c.translations,image:collectionCover(c),priceCents:c.priceCents,productIds:members.map(p=>p.id),owned:members.every(p=>owned.has(p.id))}]:[]});
 for(const packId of premiumPackIds){
  const premium=premiumPackMembers(data.products,packId),required=packId===PREMIUM_PACK_COMBO_ID?20:10;
  if(!annual||premium.length!==required||premium.some(p=>!p.subscriberPurchaseOnly||!canPurchaseProduct(p,data,annual)))continue;
  if(packId===PREMIUM_PACK_COMBO_ID&&[PREMIUM_PACK_ID,PREMIUM_PACK_II_ID].some(id=>premiumPackMembers(data.products,id).every(p=>owned.has(p.id))))continue;
  const remaining=premium.filter(p=>!owned.has(p.id));if(!remaining.length)continue;
  const otherId=packId===PREMIUM_PACK_ID?PREMIUM_PACK_II_ID:PREMIUM_PACK_ID;
  const ownsOther=packId!==PREMIUM_PACK_COMBO_ID&&premiumPackMembers(data.products,otherId).length===10&&premiumPackMembers(data.products,otherId).every(p=>owned.has(p.id));
  const discountPercent=packId===PREMIUM_PACK_COMBO_ID||ownsOther?PREMIUM_PACK_COMBO_DISCOUNT_PERCENT:10;
  collections.push({id:packId,name:premiumPackName(packId),collection:premium[0].collection,image:premium[0].image,priceCents:premiumPackPrice(remaining,discountPercent),comboPriceCents:premiumPackPrice(remaining,PREMIUM_PACK_COMBO_DISCOUNT_PERCENT),discountPercent,productIds:remaining.map(p=>p.id),alreadyOwnedCount:premium.length-remaining.length,owned:false,subscriberPurchaseOnly:true,premiumPack:true});
 }
 return {products,collections,subscriberDiscountActive:annual,natalCampaign:memberNatalState(orders,member.id,baseData),orders:orders.filter(o=>o.memberId===member.id&&currentOrderEnvironment(o)).map(o=>safeOrder(o,orders)).reverse(),currency,paymentProvider:currency==='USD'?'paypal':'asaas',paymentsReady:currency==='USD'?paypalReady():paymentsReady()};
}
export async function memberOwnedIds(member){return ownedIds(state((await readRecord(KEY))?.data).orders,member.id);}
export async function purchaseAccess(member,productId){return (await memberOwnedIds(member)).has(productId);}
export async function memberAccessIds(member,catalog){
 const data=catalog||(await getCatalog()).data;
 const [purchased,granted]=await Promise.all([memberOwnedIds(member),collectionAccess(member,data)]);
 return downloadIds(data,purchased,granted.productIds);
}
export async function memberHasAccess(member,productId,data){return (await memberAccessIds(member,data)).has(productId);}
export async function memberLicenses(member){const [purchased,granted]=await Promise.all([purchaseLicenses(member),collectionAccess(member)]);const paid=new Set(purchased.filter(l=>l.status==='active').map(l=>l.productId));return [...purchased,...granted.licenses.filter(l=>!paid.has(l.productId))];}
export async function quoteCheckout(member,input){
 const [{data},coupons,owned,record,subscription]=await Promise.all([getCatalog(),cartCoupons(),memberAccessIds(member),readRecord(KEY),subscriptionDashboard(member)]);
 const currency=internationalBuyer(member)?'USD':'BRL';return {...discountQuote({...quoteCart(marketCatalog(releasedCatalog(data),currency),input.items,owned,subscription.active),currency},input.couponCode,marketCoupons(coupons.coupons,currency),Date.now(),memberNatalState(state(record?.data).orders,member.id,data),{campaign:record?.data?.brasileiraoCourtesy,orders:state(record?.data).orders,memberId:member.id},subscription.active),currency};
}
async function claimNatalOffer(member,input){
 const parsed=z.object({items:cartSchema,requestId:z.string().uuid(),couponCode:couponCodeSchema.default(''),expectedTotalCents:z.literal(0),lang:z.enum(['pt','en','es','fr']).default('pt')}).parse(input);
 const {data}=await getCatalog(),granted=await collectionAccess(member,data),annual=(await subscriptionDashboard(member)).active,currency=internationalBuyer(member)?'USD':'BRL',environment=asaasConfig().environment;
 assertCollectionsReleased(data,parsed.items);
 assertSubscriberPurchases(data,parsed.items,annual);
 let result;
 const updated=await updateRecord(KEY,old=>{
  const s=state(old),existing=s.orders.find(o=>o.memberId===member.id&&o.provider==='promotion'&&o.environment===environment&&o.requestId===parsed.requestId);
  if(existing){
   assertSubscriberPurchases(data,existing.productIds.map(id=>({kind:'product',id})),annual);
   if(existing.courtesy&&(existing.coupon?.code!==parsed.couponCode||JSON.stringify(existing.productIds)!==JSON.stringify(parsed.items.map(i=>i.id).sort())))fail('Este pedido de cortesia já foi utilizado para outra seleção.',409);
   result=existing.id;return s;
  }
  if(!isCourtesyCode(parsed.couponCode))natalReservation(s.orders,member.id,data,parsed,'promotion',environment);
  const quote=discountQuote({...quoteCart(marketCatalog(releasedCatalog(data),currency),parsed.items,downloadIds(data,ownedIds(s.orders,member.id),granted.productIds),annual),currency},parsed.couponCode,[],Date.now(),memberNatalState(s.orders,member.id,data),{campaign:s.brasileiraoCourtesy,orders:s.orders,memberId:member.id},annual);
  if(quote.totalCents!==0||(!quote.courtesy&&(!quote.natalPromotion||quote.natalPromotion.percent!==100)))fail('Sua oferta mudou. Atualize o carrinho para conferir o benefício disponível.',409);
  const issuedAt=new Date().toISOString(),orderId=randomUUID();result=orderId;
  const o={id:orderId,requestId:parsed.requestId,memberId:member.id,memberName:member.name,memberEmail:member.email,createdAt:issuedAt,paidAt:issuedAt,status:'paid',provider:'promotion',currency,environment,billingType:'PROMOTION',lang:parsed.lang,...quote};
  o.licenses=o.items.flatMap(i=>i.products).filter(p=>!isViaSacra(data.products.find(item=>item.id===p.id))).map(p=>({code:`TL-COMPRA-${randomUUID().toUpperCase()}`,orderId,memberId:member.id,partnerName:member.name,productId:p.id,productName:p.name,issuedAt,terms:purchaseLicenseTerms,source:'purchase'}));
  s.orders.push(o);return s;
 });
 return safeOrder(updated.orders.find(o=>o.id===result),updated.orders);
}
export async function checkout(member,input){
 if(input?.expectedTotalCents===0)return claimNatalOffer(member,input);
 if(internationalBuyer(member))return checkoutPaypal(member,input);
 if(!paymentsReady())fail('Os pagamentos ainda não estão configurados.',503);
 const cpfCnpj=String(member.cpfCnpj||'').replace(/\D/g,'');
 if(!validBillingDocument(cpfCnpj))throw Object.assign(Error(BILLING_DOCUMENT_ERROR),{status:400,code:'BILLING_DOCUMENT_INVALID',uncertain:false});
 const parsed=z.object({items:cartSchema,requestId:z.string().uuid(),billingType:z.enum(['PIX','BOLETO','CREDIT_CARD']),couponCode:couponCodeSchema.default(''),expectedTotalCents:z.number().int().positive().optional(),acceptOverlap:z.boolean().default(false),lang:z.enum(['pt','en','es','fr']).default('pt')}).parse(input);
 const {data}=await getCatalog(),environment=asaasConfig().environment,coupons=await cartCoupons(),granted=await collectionAccess(member,data),annual=(await subscriptionDashboard(member)).active;
 assertCollectionsReleased(data,parsed.items);
 assertSubscriberPurchases(data,parsed.items,annual);
 const orderId=randomUUID();let chosenId;
 await updateRecord(KEY,old=>{
  const s=state(old),existing=s.orders.find(o=>o.memberId===member.id&&o.provider!=='paypal'&&o.environment===environment&&o.requestId===parsed.requestId);
  if(existing){assertSubscriberPurchases(data,existing.productIds.map(id=>({kind:'product',id})),annual);chosenId=existing.id;return s;}
  const reserved=natalReservation(s.orders,member.id,data,parsed,'asaas',environment);if(reserved){chosenId=reserved.id;return s;}
  const quote=discountQuote(quoteCart(data,parsed.items,downloadIds(data,ownedIds(s.orders,member.id),granted.productIds),annual),parsed.couponCode,coupons.coupons,Date.now(),memberNatalState(s.orders,member.id,data),{campaign:s.brasileiraoCourtesy,orders:s.orders,memberId:member.id},annual);
  if(quote.totalCents===0)fail('Confirme o resgate gratuito no carrinho.',409);
  if((parsed.couponCode||quote.promotion||quote.natalPromotion||parsed.expectedTotalCents!==undefined)&&parsed.expectedTotalCents!==quote.totalCents)fail('O desconto mudou. Confira o total atualizado antes de pagar.',409);
  if(quote.overlap.length&&!parsed.acceptOverlap)fail('Você já possui parte da coleção. Confirme a compra pelo valor integral, sem abatimento.',409);
  const fingerprint=checkoutFingerprint(quote);
  const pending=s.orders.find(o=>o.memberId===member.id&&o.provider!=='paypal'&&o.environment===environment&&o.fingerprint===fingerprint&&['creating','pending','overdue','review'].includes(o.status));
  if(pending){chosenId=pending.id;return s;}
  chosenId=orderId;s.orders.push({id:orderId,requestId:parsed.requestId,memberId:member.id,memberName:member.name,memberEmail:member.email,createdAt:new Date().toISOString(),status:'creating',provider:'asaas',currency:'BRL',environment,billingType:parsed.billingType,lang:parsed.lang,paymentReturnUrl:parsed.billingType==='CREDIT_CARD'?paymentReturnUrl(orderId,parsed.lang):'',fingerprint,...quote});return s;
 });
 if(chosenId!==orderId){const existing=state((await readRecord(KEY))?.data).orders.find(o=>o.id===chosenId);return existing.billingType==='CREDIT_CARD'&&['pending','overdue'].includes(existing.status)?(await paymentDetails(member,chosenId)).order:safeOrder(existing);}
 let paymentAttempted=false;
 try{
  const ref=`tiolira:${member.id}`,customers=await asaas(`/customers?externalReference=${encodeURIComponent(ref)}&limit=100`);
  let customer=customers.data?.find(c=>c.externalReference===ref&&String(c.cpfCnpj).replace(/\D/g,'')===cpfCnpj);
  if(!customer)customer=await asaas('/customers',{method:'POST',body:{name:member.name,email:member.email,cpfCnpj,externalReference:ref,notificationDisabled:true}});
  if(!customer.id)fail('Cadastro de pagamento indisponível.',502);
  const s=await updateRecord(KEY,old=>{old.orders.find(o=>o.id===orderId).customerId=customer.id;return old;});
  const order=s.orders.find(o=>o.id===orderId),dueDate=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
  // Persist the intent before the single POST. Ambiguous results are reconciled by reference, never blindly retried.
  paymentAttempted=true;
  const returnUrl=order.paymentReturnUrl;
  const payment=await asaas('/payments',{method:'POST',body:{customer:customer.id,billingType:parsed.billingType,value:order.totalCents/100,dueDate,externalReference:orderId,description:`Tio Lira — ${order.items.map(i=>i.name).join(', ')}`.slice(0,500),...(returnUrl?{callback:{successUrl:returnUrl,autoRedirect:true}}:{})}});
  await applyPayment(orderId,payment);
 }catch(e){
  if(!paymentAttempted||e.uncertain===false)await updateRecord(KEY,old=>{const o=old.orders.find(o=>o.id===orderId);if(o.status==='creating')o.status='failed';return old;});
  throw e;
 }
 // A mail outage must never turn a successful payment into a checkout error.
 await sendPurchaseEmail(orderId).catch(()=>{});
 return safeOrder(state((await readRecord(KEY))?.data).orders.find(o=>o.id===orderId));
}
export async function applyPayment(orderId,payment,eventId){
 if(typeof payment?.id!=='string'||!/^pay_[\w-]+$/.test(payment.id))fail('Cobrança inválida.',502);
 return updateRecord(KEY,old=>{
  const s=state(old),o=s.orders.find(o=>o.id===orderId);if(!o)fail('Pedido não encontrado.',404);
  if(o.provider==='paypal'||o.environment!==asaasConfig().environment||payment.externalReference!==o.id||payment.customer!==o.customerId||(o.paymentId&&payment.id!==o.paymentId))fail('Cobrança não corresponde ao pedido.',409);
  const revoked=['REFUNDED','REFUND_REQUESTED','REFUND_IN_PROGRESS','CHARGEBACK_REQUESTED','CHARGEBACK_DISPUTE','AWAITING_CHARGEBACK_REVERSAL'].includes(payment.status)||(payment.refunds||[]).some(r=>r.status!=='CANCELLED');
  // A refund may change the remaining value. Revoke an already bound payment even then;
  // every new payment or grant still requires the original full amount.
  const cents=Math.round(Number(payment.value)*100);if(cents!==o.totalCents&&!(revoked&&o.paymentId===payment.id))fail('Valor da cobrança não corresponde ao pedido.',409);
  if(eventId&&o.events?.includes(eventId))return s;
  let next=revoked?'revoked':payment.deleted?'cancelled':['CONFIRMED','RECEIVED'].includes(payment.status)?'paid':['REPROVED_BY_RISK_ANALYSIS','CREDIT_CARD_CAPTURE_REFUSED'].includes(payment.status)?'failed':payment.status==='AWAITING_RISK_ANALYSIS'?'review':payment.status==='OVERDUE'?'overdue':'pending';
  // Revocation is sticky; delayed pre-payment events cannot remove a paid entitlement.
  if(o.status==='revoked')next='revoked';else if(o.status==='paid'&&['pending','overdue'].includes(next))next='paid';
  const firstApproval=next==='paid'&&o.status!=='paid'&&!o.paidAt;
  o.status=next;o.paymentId=payment.id;o.paymentUrl=invoiceUrl(payment.invoiceUrl);o.updatedAt=new Date().toISOString();o.dueDate=payment.dueDate||o.dueDate;
  if(next==='paid'){
   if(!o.paidAt)o.paidAt=o.updatedAt;
   if(firstApproval)o.purchaseEmail={status:'pending',createdAt:o.paidAt};
   // Licenses and entitlements commit atomically with the verified payment.
   if(!o.licenses)o.licenses=o.items.flatMap(i=>i.products).filter(p=>!isViaSacra(p)).map(p=>({code:`TL-COMPRA-${randomUUID().toUpperCase()}`,orderId:o.id,memberId:o.memberId,partnerName:o.memberName,productId:p.id,productName:p.name,issuedAt:o.paidAt,terms:purchaseLicenseTerms,source:'purchase'}));
  }
  if(eventId)o.events=[...(o.events||[]),eventId];return s;
 });
}
export async function refreshOrder(member,orderId){
 const o=state((await readRecord(KEY))?.data).orders.find(o=>o.id===orderId&&o.memberId===member.id);if(!o)fail('Pedido não encontrado.',404);
 if(o.provider==='promotion'){if(!currentOrderEnvironment(o))fail('Pedido de outro ambiente.',409);return safeOrder(o,state((await readRecord(KEY))?.data).orders);}
 if(o.provider==='paypal')return refreshPaypal(member,orderId);
 if(o.environment!==asaasConfig().environment)fail('Pedido de outro ambiente.',409);
 let payment;
 if(o.paymentId)payment=await asaas(`/payments/${encodeURIComponent(o.paymentId)}`);
 else{const result=await asaas(`/payments?externalReference=${encodeURIComponent(o.id)}&limit=100`);if(result.data?.length>1)fail('Mais de uma cobrança encontrada. Contate o suporte.',409);payment=result.data?.[0];}
 if(payment)await applyPayment(o.id,payment);
 await sendPurchaseEmail(o.id).catch(()=>{});
 return safeOrder(state((await readRecord(KEY))?.data).orders.find(x=>x.id===o.id));
}
export function assertWebhook(req){
 const expected=process.env.ASAAS_WEBHOOK_TOKEN,received=req.headers['asaas-access-token'];
 if(typeof expected!=='string'||expected.length<32||typeof received!=='string')fail('Webhook não autorizado.',401);
 const a=Buffer.from(expected),b=Buffer.from(received);if(a.length!==b.length||!timingSafeEqual(a,b))fail('Webhook não autorizado.',401);
}
export async function receiveWebhook(input,{emailRequired=false}={}){
 const notify=id=>sendPurchaseEmail(id).catch(e=>{if(emailRequired)throw e;});
 const event=z.object({id:z.string().min(1).max(300),event:z.string().max(100),payment:z.object({id:z.string().regex(/^pay_[\w-]+$/),externalReference:z.string().optional()}).passthrough()}).parse(input);
 if(await makerAsaasPurchaseEvent(event))return;
 const orders=state((await readRecord(KEY))?.data).orders,o=orders.find(o=>o.paymentId===event.payment.id||o.id===event.payment.externalReference);
 if(!o||o.provider==='paypal'||o.environment!==asaasConfig().environment)return;
 if(o.events?.includes(event.id)){await notify(o.id);return;}
 const payment=await asaas(`/payments/${encodeURIComponent(event.payment.id)}`);
 await applyPayment(o.id,payment,event.id);
 // Only the separate email webhook retries mail failures; the payment queue stays healthy.
 await notify(o.id);
}
export async function recordDownload(member,product){
 const event={productId:product.id,productName:product.name,memberId:member.id,memberName:member.name,at:new Date().toISOString()};
 await updateRecord(KEY,old=>{
  const s=state(old);recordPromotionDownload(s,event);s.downloadPartners=downloadPartners(s);
  addPartnerDownload(s.downloadPartners,event);
  s.downloads[product.id]=(s.downloads[product.id]||0)+1;
  s.recentDownloads=[event,...s.recentDownloads].slice(0,500);return s;
 });
}
export async function downloadPartnersReport(productId){
 id.parse(productId);
 const [record,catalog,membersRecord]=await Promise.all([readRecord(KEY),getCatalog(),readRecord('club-members.json')]);
 const s=state(record?.data),product=catalog.data.products.find(p=>p.id===productId);
 if(!product&&!Object.hasOwn(s.downloads,productId))fail('Obra não encontrada.',404);
 const members=new Map((membersRecord?.data?.members||[]).map(member=>[member.id,member]));
 const partners=downloadPartners(s).filter(p=>p.productId===productId).map(p=>{
  const member=members.get(p.memberId);
  return {memberId:p.memberId,memberName:member?.name||p.memberName||'Parceiro sem nome',memberEmail:member?.email||'',downloads:p.downloads,firstAt:p.firstAt,lastAt:p.lastAt};
 }).sort((a,b)=>b.lastAt.localeCompare(a.lastAt)||a.memberName.localeCompare(b.memberName,'pt-BR'));
 const totalDownloads=s.downloads[productId]||0,identifiedDownloads=partners.reduce((total,p)=>total+p.downloads,0);
 return {productId,totalDownloads,identifiedDownloads,unattributedDownloads:Math.max(0,totalDownloads-identifiedDownloads),partners};
}
export async function productSalesSummary(){
 return {products:countProductSales((await readRecord(KEY))?.data?.orders||[])};
}
export async function salesReport(){
 const s=state((await readRecord(KEY))?.data),{data}=await getCatalog(),products=productPerformance(data,s);
 return {purchaseEmailReady:Boolean(purchaseEmailConfig()),paymentsReady:paymentsReady(),environment:asaasConfig().environment,paypalReady:paypalReady(),totalUsdCents:s.orders.filter(o=>paid(o)&&o.currency==='USD').reduce((n,o)=>n+o.totalCents,0),totalCents:s.orders.filter(o=>paid(o)&&o.currency!=='USD').reduce((n,o)=>n+o.totalCents,0),paidOrders:s.orders.filter(paid).length,products,generatedAt:new Date().toISOString(),orders:s.orders.filter(currentOrderEnvironment).map(o=>({...safeOrder(o),memberName:o.memberName,memberEmail:o.memberEmail,purchaseEmailStatus:o.purchaseEmail?.status||null,purchaseEmailSentAt:o.purchaseEmail?.sentAt||null})).reverse(),recentDownloads:s.recentDownloads};
}

export async function purchaseLicenses(member){
 const orders=state((await readRecord(KEY))?.data).orders;
 const current=orders.filter(currentOrderEnvironment);
 return current.filter(o=>o.memberId===member.id).flatMap(o=>(o.licenses||[]).map(l=>({...l,status:paid(o)&&natalProductAccess(o,l.productId,current)?'active':'suspended'})));
}
export async function paymentDetails(member,orderId){
 const order=await refreshOrder(member,orderId);
 if(order.provider==='paypal'||!['pending','overdue'].includes(order.status))return {order};
 const o=state((await readRecord(KEY))?.data).orders.find(o=>o.id===order.id);
 if(!o.paymentId)return {order};
 if(o.billingType==='CREDIT_CARD'){
  const returnUrl=paymentReturnUrl(o.id,o.lang||'pt');
  if(returnUrl&&o.paymentReturnUrl!==returnUrl){
   // Upgrade only this existing invoice's navigation; never create or re-charge it.
   const payment=await asaas(`/payments/${encodeURIComponent(o.paymentId)}`,{method:'PUT',body:{callback:{successUrl:returnUrl,autoRedirect:true}}});
   await applyPayment(o.id,payment);
   const updated=await updateRecord(KEY,old=>{old.orders.find(item=>item.id===o.id).paymentReturnUrl=returnUrl;return old;});
   return {order:safeOrder(updated.orders.find(item=>item.id===o.id))};
  }
 }
 if(o.billingType==='PIX'){
  const pix=await asaas(`/payments/${encodeURIComponent(o.paymentId)}/pixQrCode`);
  return {order,pix:{encodedImage:typeof pix.encodedImage==='string'&&/^[A-Za-z0-9+/=]+$/.test(pix.encodedImage)&&pix.encodedImage.length<1000000?pix.encodedImage:'',payload:String(pix.payload||'').slice(0,10000),expirationDate:pix.expirationDate}};
 }
 if(o.billingType==='BOLETO'){
  const boleto=await asaas(`/payments/${encodeURIComponent(o.paymentId)}/identificationField`);
  return {order,boleto:{identificationField:String(boleto.identificationField||'').slice(0,200)}};
 }
 return {order};
}

export async function downloadablePurchaseLicense(member,code){
 const license=(await memberLicenses(member)).find(l=>l.code===code&&l.status==='active');
 if(!license)fail('Licença não disponível. Confira suas compras e liberações em Minhas licenças.',404);
 return license;
}
