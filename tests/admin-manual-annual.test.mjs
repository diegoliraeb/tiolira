import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {readRecord,writeRecord,updateRecord} from '../server/store.mjs';
import {activateManualAnnual,searchAnnualMembers} from '../server/admin-member-support.mjs';
import {makerPurchases,refreshMakerPurchase} from '../server/maker-purchases.mjs';
import {subscriptionDashboard,refreshSubscription,annualLicense,subscriptionReport} from '../server/maker-subscriptions.mjs';
import {clubProducts} from '../server/club.mjs';
import {makeSession} from '../server/auth.mjs';
import handler from '../server/handler.mjs';
import seed from '../data/catalog.json' with {type:'json'};

test('admin activates registered members without checkout; audited, idempotent, no provider calls, access and revenue correct',async()=>{
 const saved={...process.env},fetch0=globalThis.fetch,dir=await mkdtemp(join(tmpdir(),'tl-manual-'));
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,ADMIN_SESSION_SECRET:'manual-test-secret-at-least-32-characters',ASAAS_ENVIRONMENT:'sandbox',PAYPAL_ENVIRONMENT:'sandbox'});
 globalThis.fetch=async()=>{throw Error('Unexpected external call')};
 const admin={email:'admin@example.invalid',version:'admin'},members=['José','Client','Pending','Expired'].map(name=>({id:randomUUID(),name,email:name+'@example.invalid',version:randomUUID(),countryCode:'BR'}));
 const product={...seed.products[0],id:'exclusive-model',slug:'exclusive-model',collection:'collection',access:'subscribers',published:true,filePath:'models/test.3mf',url:'',exclusive:false,allowPhysicalSales:false};
 try{
  await writeRecord('admin.json',admin,null);await writeRecord('club-members.json',{members},null);
  await writeRecord('catalog.json',{...seed,products:[product],collections:[{id:'collection',published:true}]},null);
  const cookie='tiolira_admin='+await makeSession(admin.version);
  const call=async(action,body,c=cookie,origin='http://localhost')=>{let status,data;await handler({method:'POST',url:'/api/admin/maker-subscriptions/'+action,headers:{host:'localhost',origin,cookie:c},body,socket:{remoteAddress:'manual-test'}},{setHeader(){},set statusCode(v){status=v},end(v){data=JSON.parse(v)}});return {status,data};};
  for(const action of ['manual-activation','member-search']){assert.equal((await call(action,{},'')).status,401);assert.equal((await call(action,{},cookie,'https://evil.invalid')).status,403);}
  const search=await searchAnnualMembers({query:'jose'});assert.equal(search.members[0].id,members[0].id);assert.equal(search.members[0].version,undefined);
  const input={memberId:members[0].id,requestId:randomUUID(),confirmed:true,kind:'courtesy',reason:'Parceria autorizada de teste',reference:''};
  assert.equal((await call('manual-activation',{...input,confirmed:false})).status,400);
  assert.equal((await call('manual-activation',input)).status,200);
  const repeat=await activateManualAnnual(admin,input);assert.equal(repeat.alreadyApplied,true);
  await assert.rejects(activateManualAnnual(admin,{...input,reason:'Outro motivo de teste'}),/outros dados/);
  await assert.rejects(activateManualAnnual(admin,{...input,requestId:randomUUID()}),/já possui/);
  const dashboard=await refreshSubscription(members[0]);assert.equal(dashboard.active,true);assert.equal(dashboard.recurring,null);assert.equal(dashboard.autoRenew,false);assert.equal(dashboard.purchase,null);
  assert.ok(clubProducts({products:[product],collections:[{id:'collection',published:true}]},new Set(),dashboard.active)[0].downloadUrl);
  const license=await annualLicense(members[0]);assert.equal(license.status,'active');assert.equal(license.validUntil,dashboard.validUntil);assert.equal(license.memberId,members[0].id);
  let report=await subscriptionReport();assert.equal(report.summary.activeSubscribers,1);assert.equal(report.summary.confirmedPurchases,0);assert.equal(report.summary.totalCents,0);assert.equal(report.subscriptions[0].provider,'manual');assert.equal(report.subscriptions[0].history[0].manualActivation.actor,admin.email);
  const external={...input,memberId:members[1].id,requestId:randomUUID(),kind:'external',reason:'PIX recebido na conta bancária',reference:'bank-reference-test-123'};
  await activateManualAnnual(admin,external);report=await subscriptionReport();assert.equal(report.summary.totalCents,4990);assert.equal(report.summary.confirmedPurchases,1);assert.equal(report.summary.activeSubscribers,2);
  await assert.rejects(activateManualAnnual(admin,{...external,memberId:members[3].id,requestId:randomUUID()}),/comprovante/);
  await updateRecord('maker-license-purchases.json',d=>{d.purchases.push({id:randomUUID(),memberId:members[2].id,provider:'asaas',environment:'sandbox',status:'pending'});return d});
  await assert.rejects(activateManualAnnual(admin,{...input,memberId:members[2].id,requestId:randomUUID()}),/em andamento/);
  await updateRecord('maker-license-purchases.json',d=>{const r=d.purchases.find(r=>r.memberId===members[0].id);r.startsAt='2020-01-01T03:00:00Z';r.endsAt='2021-01-01T03:00:00Z';return d});
  assert.equal((await subscriptionDashboard(members[0])).active,false);await assert.rejects(annualLicense(members[0]),/não está ativa/);
  await activateManualAnnual(admin,{...input,requestId:randomUUID()});assert.equal((await subscriptionDashboard(members[0])).active,true);
  const rows=(await readRecord('maker-license-purchases.json')).data.purchases;assert.equal(rows.filter(r=>r.manualActivation).length,3);assert.ok(rows.every(r=>!r.subscriptionId&&!r.paymentId));
 }finally{globalThis.fetch=fetch0;for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);await rm(dir,{recursive:true,force:true});}
});
test('manual activation supersedes only an unapproved PayPal order without capturing it later',async()=>{
 const saved={...process.env},fetch0=globalThis.fetch,dir=await mkdtemp(join(tmpdir(),'tl-manual-paypal-'));
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,PAYPAL_ENVIRONMENT:'sandbox',PAYPAL_CLIENT_ID:'test',PAYPAL_CLIENT_SECRET:'test',PAYPAL_MERCHANT_ID:'merchant-test',PAYPAL_WEBHOOK_ID:'WH-TEST',ASAAS_ENVIRONMENT:'sandbox',SITE_URL:'https://www.tiolira.com.br'});
 const member={id:randomUUID(),name:'Foreign buyer',email:'buyer@example.invalid',countryCode:'US'},orderId='TESTORDER12345',purchaseId=randomUUID(),admin={email:'admin@example.invalid'};
 const row={id:purchaseId,memberId:member.id,provider:'paypal',environment:'sandbox',status:'pending',billingType:'PAYPAL',currency:'USD',totalCents:832,createdAt:new Date().toISOString(),merchantId:'merchant-test',paymentId:orderId,paymentUrl:`https://www.sandbox.paypal.com/checkoutnow?token=${orderId}`};
 const remote={id:orderId,intent:'CAPTURE',status:'PAYER_ACTION_REQUIRED',purchase_units:[{reference_id:purchaseId,custom_id:purchaseId,invoice_id:purchaseId,payee:{merchant_id:'merchant-test'},amount:{currency_code:'USD',value:'8.32'}}]};let captures=0;
 globalThis.fetch=async(url,o={})=>{const u=new URL(url);if(u.pathname==='/v1/oauth2/token')return {ok:true,json:async()=>({access_token:'test-token'})};if(u.pathname.endsWith('/capture')){captures++;throw Error('Must not capture superseded order');}assert.equal(u.pathname,`/v2/checkout/orders/${orderId}`);return {ok:true,json:async()=>structuredClone(remote)};};
 try{await writeRecord('club-members.json',{members:[member]},null);await writeRecord('maker-license-purchases.json',{purchases:[row]},null);
  const input={memberId:member.id,requestId:randomUUID(),confirmed:true,kind:'external',reason:'Pagamento direto recebido no banco',reference:'bank-receipt-123456'};
  remote.status='APPROVED';await assert.rejects(activateManualAnnual(admin,input),/já avançou/);remote.status='PAYER_ACTION_REQUIRED';
  const result=await activateManualAnnual(admin,input);assert.equal(result.active,true);let rows=await makerPurchases(member.id);assert.equal(rows.find(r=>r.id===purchaseId).status,'cancelled');assert.equal(rows.find(r=>r.id===purchaseId).paymentUrl,'');assert.equal(rows.find(r=>r.id===purchaseId).supersededByManual,input.requestId);assert.equal((await subscriptionDashboard(member)).purchase,null);
  remote.status='APPROVED';await refreshMakerPurchase(member,purchaseId);assert.equal(captures,0);rows=await makerPurchases(member.id);assert.equal(rows.find(r=>r.id===purchaseId).status,'review');assert.equal((await subscriptionDashboard(member)).validUntil,result.validUntil);
 }finally{globalThis.fetch=fetch0;for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);await rm(dir,{recursive:true,force:true});}
});
test('admin courtesy can release access when PayPal cannot return order status',async()=>{
 const saved={...process.env},fetch0=globalThis.fetch,dir=await mkdtemp(join(tmpdir(),'tl-manual-paypal-unavailable-'));
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,PAYPAL_ENVIRONMENT:'sandbox',PAYPAL_CLIENT_ID:'test',PAYPAL_CLIENT_SECRET:'test',PAYPAL_MERCHANT_ID:'merchant-test',PAYPAL_WEBHOOK_ID:'WH-TEST',ASAAS_ENVIRONMENT:'sandbox',SITE_URL:'https://www.tiolira.com.br'});
 const member={id:randomUUID(),name:'Kelly',email:'kelly@example.invalid',countryCode:'US'},purchaseId=randomUUID(),admin={email:'admin@example.invalid'};
 const row={id:purchaseId,memberId:member.id,provider:'paypal',environment:'sandbox',status:'pending',billingType:'PAYPAL',currency:'USD',totalCents:832,createdAt:new Date().toISOString(),merchantId:'merchant-test',paymentId:'TESTORDER12345',paymentUrl:'https://www.sandbox.paypal.com/checkoutnow?token=TESTORDER12345'};
 globalThis.fetch=async(url)=>{const u=new URL(url);return u.pathname==='/v1/oauth2/token'?{ok:true,json:async()=>({access_token:'test-token'})}:{ok:false,status:502,json:async()=>({message:'Unavailable'})};};
 try{await writeRecord('club-members.json',{members:[member]},null);await writeRecord('maker-license-purchases.json',{purchases:[row]},null);
  const input={memberId:member.id,requestId:randomUUID(),confirmed:true,kind:'courtesy',reason:'Falha no PayPal; cortesia autorizada'};
  await assert.rejects(activateManualAnnual(admin,{...input,kind:'external',reference:'bank-reference-12345'}),/PayPal não concluiu/);
  const result=await activateManualAnnual(admin,input);assert.equal(result.active,true);const rows=await makerPurchases(member.id);assert.equal(rows.find(r=>r.id===purchaseId).status,'review');assert.equal(rows.find(r=>r.id===purchaseId).paypalVerification,'unavailable');assert.equal(rows.find(r=>r.id===purchaseId).paymentUrl,'');assert.equal(rows.find(r=>r.id===input.requestId).totalCents,0);assert.equal((await subscriptionDashboard(member)).purchase,null);
 }finally{globalThis.fetch=fetch0;for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);await rm(dir,{recursive:true,force:true});}
});
