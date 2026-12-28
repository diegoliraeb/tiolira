import test from 'node:test';
import assert from 'node:assert/strict';
import {sponsorshipCandidates,SPONSORSHIP_GOAL_CENTS,additionalSaints,normalizeSponsorshipName,findExistingSponsorshipWork} from '../lib/sanctis-sponsorship.mjs';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {sponsorshipBoard,proposeSponsorship,adminSponsorships,reviewSponsorshipSuggestion,startSponsorship,sponsorshipPayment,receiveSponsorshipWebhook,setSponsorshipStage} from '../server/sanctis-sponsorship.mjs';
import {updateRecord} from '../server/store.mjs';
import seed from '../data/catalog.json' with {type:'json'};

test('recognizes existing Click Sanctis names with collection suffixes, accents and common aliases',()=>{
 const works=[{name:'Santa Rita de Cássia · Click Sanctis',url:'/pt/produto/santa-rita'},
  {name:'Madre Teresa de Calcutá · Click Sanctis III',url:'/pt/produto/madre-teresa'}];
 assert.equal(findExistingSponsorshipWork('Santa Rita',works)?.url,'/pt/produto/santa-rita');
 assert.equal(findExistingSponsorshipWork('Santa Rita de Cassia',works)?.url,'/pt/produto/santa-rita');
 assert.equal(findExistingSponsorshipWork('Santa Teresa de Calcutá (Madre Teresa)',works)?.url,'/pt/produto/madre-teresa');
 assert.equal(findExistingSponsorshipWork('Santa Luzia',works),undefined);
});

test('already published saints appear in search data and cannot be suggested again',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'tiolira-sponsor-existing-'));
 const previous=process.env.LOCAL_DATA_DIR;process.env.LOCAL_DATA_DIR=directory;
 try{
  const catalog=structuredClone(seed);
  catalog.collections.push({...catalog.collections[0],id:'click-sanctis-test',name:'Click Sanctis',published:true});
  catalog.products.push({...catalog.products[0],id:'saint-test',slug:'santa-rita-de-cassia',name:'Santa Rita de Cássia · Click Sanctis',collection:'click-sanctis-test',published:true});
  await updateRecord('catalog.json',()=>catalog);
  const board=await sponsorshipBoard();
  assert.equal(board.existingWorks.find(item=>item.name.includes('Santa Rita'))?.url,'/pt/produto/santa-rita-de-cassia');
  await assert.rejects(proposeSponsorship({name:'Santa Rita'}),{status:409});
 }finally{if(previous===undefined)delete process.env.LOCAL_DATA_DIR;else process.env.LOCAL_DATA_DIR=previous;await rm(directory,{recursive:true,force:true})}
});

const poll={results:[{id:'luzia',name:'Santa Luzia',votes:24,rank:12},{id:'rafael',name:'São Rafael Arcanjo',votes:23,rank:13}]};
const contribution=(id,candidateId,amountCents,paidAt,status='paid')=>({id,candidateId,amountCents,paidAt,status,environment:'production'});

test('only confirmed support in the current environment advances a saint to the R$ 150 goal',()=>{
 const record={suggestions:[],stages:{},contributions:[contribution('a','luzia',10000,'2026-12-18T12:00:00Z'),contribution('b','luzia',5000,'2026-12-18T12:01:00Z','pending'),contribution('c','luzia',5000,'2026-12-18T12:02:00Z','revoked'),{...contribution('d','luzia',5000,'2026-12-18T12:03:00Z'),environment:'sandbox'}]};
 const luzia=sponsorshipCandidates(poll,record,'production').find(row=>row.id==='luzia');
 assert.equal(luzia.goalCents,SPONSORSHIP_GOAL_CENTS);
 assert.equal(luzia.raisedCents,10000);
 assert.equal(luzia.fundedAt,null);
 assert.equal(luzia.queuePosition,null);
});

test('shows the most supported saints first, preserving the original order for ties',()=>{
 const record={contributions:[contribution('a','rafael',2500,'2026-12-18T12:00:00Z'),contribution('b','luzia',1000,'2026-12-18T12:01:00Z')]};
 const rows=sponsorshipCandidates(poll,record,'production');
 assert.deepEqual(rows.slice(0,2).map(row=>row.id),['rafael','luzia']);
 record.contributions.push(contribution('c','luzia',1500,'2026-12-18T12:02:00Z'));
 assert.deepEqual(sponsorshipCandidates(poll,record,'production').slice(0,2).map(row=>row.id),['luzia','rafael']);
});

test('the first completed goal gets priority, including approved community suggestions',()=>{
 const record={suggestions:[{id:'comunidade-1',name:'Santa Ana',status:'approved'},{id:'comunidade-2',name:'Outra',status:'pending'}],stages:{rafael:'creating'},contributions:[contribution('a','rafael',15000,'2026-12-18T12:00:00Z'),contribution('b','luzia',15000,'2026-12-18T12:01:00Z'),contribution('c','comunidade-1',15000,'2026-12-18T12:02:00Z')]};
 const rows=sponsorshipCandidates(poll,record,'production');
 assert.equal(rows.length,60);
 assert.deepEqual(['luzia','rafael','comunidade-1'].map(id=>rows.find(row=>row.id===id).queuePosition),[2,1,3]);
 assert.equal(rows.find(row=>row.id==='rafael').stage,'creating');
 record.stages.rafael='done';
 assert.deepEqual(['luzia','rafael','comunidade-1'].map(id=>sponsorshipCandidates(poll,record,'production').find(row=>row.id===id).queuePosition),[1,null,2]);
});

test('funded saints stay visible through creation, testing and release with image and link',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'tiolira-sponsor-stages-'));
 const previous=process.env.LOCAL_DATA_DIR;process.env.LOCAL_DATA_DIR=directory;
 try{
  const candidate=(await sponsorshipBoard()).candidates[0],id=candidate.id;
  await updateRecord('click-sanctis-sponsorship.json',()=>({contributions:[{...contribution('a',id,15000,'2026-12-18T12:00:00Z'),environment:'sandbox'}],suggestions:[],stages:{}}));
  await setSponsorshipStage({id,stage:'creating'});
  assert.equal((await sponsorshipBoard()).candidates.find(row=>row.id===id).stage,'creating');
  await assert.rejects(setSponsorshipStage({id,stage:'created'}),{message:/imagem/});
  const imageUrl='/api/media?path=images%2Fsaint.webp';
  await setSponsorshipStage({id,stage:'created',imageUrl});
  await setSponsorshipStage({id,stage:'testing',imageUrl});
  await assert.rejects(setSponsorshipStage({id,stage:'released',imageUrl}),{message:/link/});
  const releaseUrl='https://www.tiolira.com.br/pt/obras/santo';
  await setSponsorshipStage({id,stage:'released',imageUrl,releaseUrl});
  const released=(await sponsorshipBoard()).candidates.find(row=>row.id===id);
  assert.equal(released.stage,'released');assert.equal(released.imageUrl,imageUrl);assert.equal(released.releaseUrl,releaseUrl);assert.equal(released.queuePosition,null);
  assert.equal((await sponsorshipBoard()).candidates.some(row=>row.id===id),true);
 }finally{if(previous===undefined)delete process.env.LOCAL_DATA_DIR;else process.env.LOCAL_DATA_DIR=previous;await rm(directory,{recursive:true,force:true})}
});

test('an unfunded saint can advance manually without changing confirmed support or queue position',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'tiolira-sponsor-preview-'));
 const previous=process.env.LOCAL_DATA_DIR;process.env.LOCAL_DATA_DIR=directory;
 try{
  const candidate=(await sponsorshipBoard()).candidates[0],id=candidate.id;
  const imageUrl='/api/media?path=images%2Fpreview.webp';
  await setSponsorshipStage({id,stage:'open',imageUrl});
  const preview=(await sponsorshipBoard()).candidates.find(row=>row.id===id);
  assert.equal(preview.imageUrl,imageUrl);
  assert.equal(preview.stage,'open');
  assert.equal(preview.fundedAt,null);
  assert.equal(preview.raisedCents,0);
  await setSponsorshipStage({id,stage:'creating',imageUrl});
  await setSponsorshipStage({id,stage:'created',imageUrl});
  await setSponsorshipStage({id,stage:'testing',imageUrl});
  const testing=(await sponsorshipBoard()).candidates.find(row=>row.id===id);
  assert.equal(testing.stage,'testing');
  assert.equal(testing.fundedAt,null);
  assert.equal(testing.raisedCents,0);
  assert.equal(testing.queuePosition,null);
 }finally{if(previous===undefined)delete process.env.LOCAL_DATA_DIR;else process.env.LOCAL_DATA_DIR=previous;await rm(directory,{recursive:true,force:true})}
});

test('excludes the chosen Part III saints and adds 57 distinct candidates',()=>{
 assert.equal(additionalSaints.length,57);
 assert.equal(new Set(additionalSaints.map(normalizeSponsorshipName)).size,57);
 const rows=sponsorshipCandidates(poll,null,'production');
 assert.equal(rows.length,59);
 assert.ok(rows.some(row=>row.name==='Santa Teresa de Calcutá (Madre Teresa)'));
 assert.ok(rows.some(row=>row.name==='Santa Luzia'));
 const withWinners=sponsorshipCandidates({results:[...poll.results,{id:'winner',name:'São Pedro',votes:36,rank:4},{id:'tie',name:'Nossa Senhora das Dores',votes:25,rank:10}]},null,'production');
 assert.equal(withWinners.length,59);
 assert.ok(!withWinners.some(row=>row.id==='winner'||row.id==='tie'));
});

test('new suggestions stay private until the creator approves them',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'tiolira-sponsorship-'));
 process.env.LOCAL_DATA_DIR=directory;
 try{
  const before=await sponsorshipBoard();
  assert.ok(before.candidates.length>20);
  assert.equal(before.paymentsReady,false);
  await proposeSponsorship({name:'Santa Rita Nova'});
  assert.equal((await sponsorshipBoard()).candidates.some(item=>item.name==='Santa Rita Nova'),false);
  const pending=(await adminSponsorships()).suggestions[0];
  assert.equal(pending.status,'pending');
  await reviewSponsorshipSuggestion({id:pending.id,status:'approved'});
  assert.equal((await sponsorshipBoard()).candidates.some(item=>item.name==='Santa Rita Nova'),true);
  await assert.rejects(proposeSponsorship({name:'Santa Rita Nova'}),{status:409});
 }finally{delete process.env.LOCAL_DATA_DIR;await rm(directory,{recursive:true,force:true});}
});

test('creates a one-time Pix and counts support only after provider confirmation',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'tiolira-sponsor-pix-'));
 const original={fetch:globalThis.fetch,local:process.env.LOCAL_DATA_DIR,key:process.env.ASAAS_API_KEY,token:process.env.ASAAS_WEBHOOK_TOKEN,environment:process.env.ASAAS_ENVIRONMENT};
 process.env.LOCAL_DATA_DIR=directory;process.env.ASAAS_API_KEY='test-key';process.env.ASAAS_WEBHOOK_TOKEN='x'.repeat(32);process.env.ASAAS_ENVIRONMENT='sandbox';
 const calls=[];let confirmed=false;
 const payment={id:'pay_test123',customer:'cus_test123',externalReference:'',value:12.5,status:'PENDING',invoiceUrl:'https://www.asaas.com/i/test'};
 globalThis.fetch=async(url,options={})=>{
  const path=new URL(url).pathname,body=options.body?JSON.parse(options.body):null;calls.push({path,method:options.method||'GET',body});
  let result;
  if(path==='/v3/customers'&&options.method==='POST')result={id:'cus_test123'};
  else if(path==='/v3/customers')result={data:[]};
  else if(path==='/v3/payments'&&options.method==='POST'){assert.equal(body.billingType,'PIX');assert.equal(body.value,12.5);assert.equal(body.customer,'cus_test123');payment.externalReference=body.externalReference;result={...payment};}
  else if(path==='/v3/payments/pay_test123')result={...payment,status:confirmed?'CONFIRMED':'PENDING'};
  else if(path==='/v3/payments/pay_test123/pixQrCode')result={payload:'000201PIXTEST',encodedImage:'aGVsbG8=',expirationDate:'2026-12-21'};
  else throw Error(`Unexpected Asaas request ${path}`);
  return new Response(JSON.stringify(result),{status:200,headers:{'Content-Type':'application/json'}});
 };
 try{
  const candidate=(await sponsorshipBoard()).candidates[0],requestId='38375d7e-946a-4ed5-90ea-f869c18aef65';
  const started=await startSponsorship({requestId,candidateId:candidate.id,amountCents:1250,name:'Teste de Apoio',email:'teste@example.com',cpfCnpj:'52998224725',accepted:true});
  assert.equal(started.status,'pending');
  assert.equal((await sponsorshipPayment(started.id)).pix.payload,'000201PIXTEST');
  assert.equal((await sponsorshipBoard()).candidates.find(row=>row.id===candidate.id).raisedCents,0);
  confirmed=true;
  assert.equal(await receiveSponsorshipWebhook({id:'evt_1',payment:{id:payment.id,externalReference:started.id}}),true);
  assert.equal((await sponsorshipBoard()).candidates.find(row=>row.id===candidate.id).raisedCents,1250);
  await receiveSponsorshipWebhook({id:'evt_1',payment:{id:payment.id,externalReference:started.id}});
  assert.equal((await sponsorshipBoard()).candidates.find(row=>row.id===candidate.id).raisedCents,1250);
  assert.equal(calls.filter(call=>call.path==='/v3/payments'&&call.method==='POST').length,1);
  assert.ok(!calls.some(call=>call.path.includes('/subscriptions')));
  assert.equal((await adminSponsorships()).contributions[0].status,'paid');
 }finally{
  globalThis.fetch=original.fetch;
  for(const [key,value] of [['LOCAL_DATA_DIR',original.local],['ASAAS_API_KEY',original.key],['ASAAS_WEBHOOK_TOKEN',original.token],['ASAAS_ENVIRONMENT',original.environment]])if(value===undefined)delete process.env[key];else process.env[key]=value;
  await rm(directory,{recursive:true,force:true});
 }
});
