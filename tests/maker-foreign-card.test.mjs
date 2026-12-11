import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startMakerPurchase,applyMakerAsaas,makerPurchases,purchaseDashboard,PURCHASE_KEY,refreshMakerPurchase} from '../server/maker-purchases.mjs';
import {MAKER_VERSION} from '../lib/maker-license.mjs';
import {writeRecord} from '../server/store.mjs';

test('foreign card is gated, billed once in BRL and grants access only after confirmation',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'tl-foreign-card-')),saved={...process.env},originalFetch=globalThis.fetch;
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,ASAAS_ENVIRONMENT:'sandbox',ASAAS_API_KEY:'test-only',ASAAS_WEBHOOK_TOKEN:'test-token-32-characters-long-value',SITE_URL:'https://www.tiolira.com.br'});
 const member={id:'foreign-card-buyer',countryCode:'US',name:'Foreign Buyer',email:'foreign@example.invalid'},input={provider:'asaas',consent:true,termsVersion:MAKER_VERSION,lang:'en'};
 let payment,created=0;
 globalThis.fetch=async(url,options={})=>{
  const path=new URL(url).pathname;let body;
  if(path==='/v3/customers'&&options.method!=='POST')body={data:[]};
  else if(path==='/v3/customers'&&options.method==='POST'){
   const request=JSON.parse(options.body);assert.equal(request.foreignCustomer,true);assert.equal('cpfCnpj' in request,false);body={id:'cus_foreign',foreignCustomer:true};
  }else if(path==='/v3/payments'&&options.method==='POST'){
   created++;const request=JSON.parse(options.body);assert.equal(request.billingType,'CREDIT_CARD');assert.equal(request.value,49.9);assert.equal(request.customer,'cus_foreign');assert.equal(request.externalReference.startsWith('tl-maker-purchase:'),true);
   payment={id:'pay_foreign',customer:'cus_foreign',externalReference:request.externalReference,billingType:'CREDIT_CARD',value:49.9,status:'PENDING',invoiceUrl:'https://sandbox.asaas.com/i/foreign'};body=payment;
  }else throw Error(`Unexpected ${path}`);
  return {ok:true,status:200,json:async()=>structuredClone(body)};
 };
 try{
  await assert.rejects(()=>startMakerPurchase(member,input),/Cartão internacional ainda não está disponível/);
  process.env.ASAAS_FOREIGN_CARD_ENABLED='true';
  assert.equal((await purchaseDashboard(member)).foreignCard.totalCents,4990);
  const dashboard=await startMakerPurchase(member,input);assert.equal(created,1);assert.equal(dashboard.active,false);assert.equal(dashboard.purchase.paymentUrl,payment.invoiceUrl);
  const row=(await makerPurchases(member.id))[0];assert.equal(row.annual,undefined);
  await applyMakerAsaas(row.id,{...payment,status:'CONFIRMED'});const paid=await purchaseDashboard(member);assert.equal(paid.active,true);
  await applyMakerAsaas(row.id,{...payment,status:'CONFIRMED'});assert.equal((await purchaseDashboard(member)).validUntil,paid.validUntil);
 }finally{globalThis.fetch=originalFetch;for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);await rm(dir,{recursive:true,force:true});}
});

test('switching from an unapproved PayPal order suppresses its later capture',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'tl-foreign-switch-')),saved={...process.env},originalFetch=globalThis.fetch;
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,ASAAS_ENVIRONMENT:'sandbox',ASAAS_API_KEY:'test-only',ASAAS_WEBHOOK_TOKEN:'test-token-32-characters-long-value',ASAAS_FOREIGN_CARD_ENABLED:'true',PAYPAL_ENVIRONMENT:'sandbox',PAYPAL_CLIENT_ID:'test',PAYPAL_CLIENT_SECRET:'test',PAYPAL_MERCHANT_ID:'merchant-test',PAYPAL_WEBHOOK_ID:'WH-TEST',SITE_URL:'https://www.tiolira.com.br'});
 const member={id:'foreign-switch',countryCode:'US',name:'Foreign Buyer',email:'foreign@example.invalid'},old={id:'old-paypal',memberId:'foreign-switch',name:'Foreign Buyer',email:'foreign@example.invalid',provider:'paypal',environment:'sandbox',currency:'USD',totalCents:832,billingType:'PAYPAL',status:'pending',paymentId:'TESTORDER12345',paymentUrl:'https://www.sandbox.paypal.com/checkoutnow?token=TESTORDER12345',merchantId:'merchant-test',createdAt:new Date().toISOString()};
 let remote={id:'TESTORDER12345',intent:'CAPTURE',status:'PAYER_ACTION_REQUIRED',purchase_units:[{custom_id:old.id,reference_id:old.id,invoice_id:old.id,payee:{merchant_id:'merchant-test'},amount:{currency_code:'USD',value:'8.32'}}]};
 let captures=0;
 globalThis.fetch=async(url,options={})=>{
  const path=new URL(url).pathname;let body;
  if(path==='/v1/oauth2/token')body={access_token:'test-token',expires_in:60};
  else if(path==='/v2/checkout/orders/TESTORDER12345')body=remote;
  else if(path==='/v2/checkout/orders/TESTORDER12345/capture'){captures++;throw Error('Old order must not be captured')}
  else if(path==='/v3/customers'&&options.method!=='POST')body={data:[]};
  else if(path==='/v3/customers'&&options.method==='POST')body={id:'cus_foreign',foreignCustomer:true};
  else if(path==='/v3/payments'&&options.method==='POST'){const request=JSON.parse(options.body);body={id:'pay_new',customer:'cus_foreign',externalReference:request.externalReference,billingType:'CREDIT_CARD',value:49.9,status:'PENDING',invoiceUrl:'https://sandbox.asaas.com/i/new'};}
  else throw Error(`Unexpected ${path}`);
  return {ok:true,status:200,json:async()=>structuredClone(body)};
 };
 try{
  await writeRecord(PURCHASE_KEY,{purchases:[old]},null);
  await startMakerPurchase(member,{provider:'asaas',consent:true,termsVersion:MAKER_VERSION,lang:'en'});
  const rows=await makerPurchases(member.id);assert.equal(rows.length,2);assert.equal(rows[0].status,'cancelled');assert.equal(rows[0].supersededByCheckout,rows[1].id);
  remote={...remote,status:'APPROVED'};await refreshMakerPurchase(member,old.id);assert.equal(captures,0);assert.equal((await makerPurchases(member.id))[0].status,'review');
 }finally{globalThis.fetch=originalFetch;for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);await rm(dir,{recursive:true,force:true});}
});
