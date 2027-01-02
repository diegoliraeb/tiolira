import {randomUUID} from 'node:crypto';
import {asaas,asaasConfig,invoiceUrl,paymentsReady} from './asaas.mjs';
import {readRecord,updateRecord} from './store.mjs';
import {validBillingDocument,BILLING_DOCUMENT_ERROR} from '../lib/billing-document.mjs';
import {yearAfter} from '../lib/maker-license.mjs';
import {purchaseValidity} from '../lib/maker-purchases.mjs';

// Independent of commercial purchases, certificates and renewal notifications.
export const KEYCHAIN_ORDERS='keychains/module-orders.json';
export const MODULE_PRICE=1290;
const prefix='tl-keychain:';
const current=row=>row.environment===asaasConfig().environment;
const pending=row=>['creating','review','pending','overdue'].includes(row.status);
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const now=()=>new Date().toISOString();
const own=(data,member)=>data?.orders.filter(r=>current(r)&&r.memberId===member.id)??[];

export async function moduleTerm(member){
 const rows=own((await readRecord(KEYCHAIN_ORDERS))?.data,member);
 const {active,validUntil,lastExpiry}=purchaseValidity(rows);
 const order=rows.find(pending);
 return {active,validUntil:validUntil||lastExpiry,ready:paymentsReady(),documentValid:validBillingDocument(member.cpfCnpj),
  pending:order?{status:order.status,url:invoiceUrl(order.paymentUrl)}:null};
}

async function apply(id,payment){
 await updateRecord(KEYCHAIN_ORDERS,data=>{
  const row=data?.orders.find(r=>current(r)&&r.id===id);
  if(!row||!row.customerId||!/^pay_[\w-]+$/.test(payment?.id)||payment.externalReference!==prefix+id||
   payment.customer!==row.customerId||payment.billingType!==row.billingType||payment.subscription||
   (row.paymentId&&payment.id!==row.paymentId)||data.orders.some(r=>current(r)&&r.id!==id&&r.paymentId===payment.id))
   fail('Cobrança não corresponde ao módulo.');
  const revoked=['REFUNDED','REFUND_REQUESTED','REFUND_IN_PROGRESS','CHARGEBACK_REQUESTED','CHARGEBACK_DISPUTE','AWAITING_CHARGEBACK_REVERSAL'].includes(payment.status)
   ||payment.refunds?.some(refund=>refund.status!=='CANCELLED');
  if(Math.round(Number(payment.value)*100)!==row.totalCents&&!(revoked&&row.paymentId===payment.id))
   fail('Valor diferente da anuidade do módulo.');
  row.checkedAt=now();
  row.paymentId=payment.id;
  row.paymentUrl=invoiceUrl(payment.invoiceUrl);
  if(row.status==='revoked'||revoked||(payment.deleted&&row.status==='paid'))row.status='revoked';
  else if(payment.deleted)row.status='cancelled';
  else if(['CONFIRMED','RECEIVED'].includes(payment.status)){
   if(!row.startsAt){
    const date=payment.clientPaymentDate||payment.paymentDate||payment.confirmedDate;
    const paid=Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(date)?date+'T03:00:00Z':date);
    if(!Number.isFinite(paid))fail('Pagamento sem data confirmada.');
    row.paidAt=new Date(paid).toISOString();
    row.startsAt=row.paidAt;
    row.endsAt=yearAfter(row.startsAt);
   }
   row.status='paid';
  }else if(!['paid','cancelled','failed'].includes(row.status)){
   row.status=['CREDIT_CARD_CAPTURE_REFUSED','REPROVED_BY_RISK_ANALYSIS'].includes(payment.status)?'failed':
    payment.status==='OVERDUE'?'overdue':'pending';
  }
  return data;
 });
}

// A retry after an ambiguous POST only reconciles the original reference.
export async function refreshModuleOrder(member){
 const rows=own((await readRecord(KEYCHAIN_ORDERS))?.data,member);
 const row=rows.find(pending)||rows.findLast(r=>r.status==='paid');
 if(!row?.customerId)return;
 if(row.paymentId)return apply(row.id,await asaas('/payments/'+encodeURIComponent(row.paymentId)));
 const list=await asaas('/payments?externalReference='+encodeURIComponent(prefix+row.id)+'&limit=2');
 if(!Array.isArray(list.data)||list.hasMore||list.data.length>1)fail('Confira a cobrança com o suporte.');
 if(list.data.length)await apply(row.id,list.data[0]);
}

export async function createModuleOrder(member,input){
 if(!paymentsReady())fail('Pagamentos indisponíveis.',503);
 if(input.consent!==true||input.priceCents!==MODULE_PRICE||!['PIX','CREDIT_CARD'].includes(input.billingType))
  fail('Confirme o valor e a forma de pagamento do módulo.',400);
 if(!validBillingDocument(member.cpfCnpj))fail(BILLING_DOCUMENT_ERROR,400);
 const site=new URL(process.env.SITE_URL);
 if(site.protocol!=='https:'||site.username||site.password)fail('Endereço indisponível.',503);
 const id=randomUUID(),createdAt=now(),billingType=input.billingType;
 const claim=await updateRecord(KEYCHAIN_ORDERS,data=>{
  data??={orders:[]};
  const rows=own(data,member);
  if(purchaseValidity(rows).active)fail('O módulo já está ativo.');
  if(!rows.some(pending))data.orders.push({id,memberId:member.id,name:member.name,email:member.email,
   environment:asaasConfig().environment,totalCents:MODULE_PRICE,billingType,createdAt,consentedAt:createdAt,status:'creating'});
  return data;
 });
 if(!claim.orders.some(r=>r.id===id))return;
 let attempted=false;
 try{
  const ref='tiolira:'+member.id,cpfCnpj=String(member.cpfCnpj).replace(/\D/g,'');
  const list=await asaas('/customers?externalReference='+encodeURIComponent(ref)+'&limit=100');
  let customer=list.data?.find(c=>c.externalReference===ref&&String(c.cpfCnpj).replace(/\D/g,'')===cpfCnpj);
  if(!customer)customer=await asaas('/customers',{method:'POST',body:{name:member.name,email:member.email,
   externalReference:ref,cpfCnpj,notificationDisabled:true}});
  if(!customer?.id)fail('Cadastro de pagamento indisponível.',502);
  await updateRecord(KEYCHAIN_ORDERS,data=>{data.orders.find(r=>r.id===id).customerId=customer.id;return data;});
  attempted=true;
  const lang=['pt','en','es','fr'].includes(input.lang)?input.lang:'pt';
  const payment=await asaas('/payments',{method:'POST',body:{customer:customer.id,billingType,value:MODULE_PRICE/100,
   description:'Tio Lira — Gerador de chaveiros Click Sanctis por 12 meses',externalReference:prefix+id,
   dueDate:new Date().toLocaleDateString('en-CA',{timeZone:'America/Maceio'}),
   callback:{successUrl:site.origin+'/'+lang+'/clube#chaveiros',autoRedirect:true}}});
  await apply(id,payment);
 }catch(error){
  await updateRecord(KEYCHAIN_ORDERS,data=>{
   const row=data.orders.find(r=>r.id===id);
   if(row.status==='creating')row.status=!attempted||error.uncertain===false?'failed':'review';
   return data;
  });
  throw error;
 }
}

export async function moduleWebhook(event){
 const p=event.payment;
 if(!/^pay_[\w-]+$/.test(p?.id))return false;
 if(p.externalReference&&!String(p.externalReference).startsWith(prefix))return false;
 const row=(await readRecord(KEYCHAIN_ORDERS))?.data.orders.find(r=>current(r)&&
  (r.paymentId===p.id||prefix+r.id===p.externalReference));
 if(!row)return false;
 if(row.paymentId&&p.id!==row.paymentId)fail('Identificador da cobrança inválido.');
 // Fetch the canonical payment even on retries and out-of-order events.
 const payment=await asaas('/payments/'+encodeURIComponent(p.id));
 if(payment.id!==p.id)fail('Cobrança não confirmada.');
 await apply(row.id,payment);
 return true;
}

export async function moduleReport(){
 const rows=(await readRecord(KEYCHAIN_ORDERS))?.data.orders.filter(current)??[];
 return rows.map(({id,memberId,name,email,status,startsAt,endsAt,createdAt,totalCents})=>({
  id,memberId,name,email,startsAt,endsAt,createdAt,totalCents,
  status:status==='paid'&&Date.parse(endsAt)<=Date.now()?'expired':status
 })).reverse();
}
