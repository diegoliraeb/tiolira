import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {readRecord,writeRecord,updateRecord} from '../server/store.mjs';
import {mergeDuplicateMember} from '../server/admin-member-support.mjs';
import {subscriptionReport} from '../server/maker-subscriptions.mjs';

test('confirmed duplicate accounts keep the subscribed member ID, correct password and one matching store',async()=>{
 const saved={...process.env},dir=await mkdtemp(join(tmpdir(),'tl-member-merge-'));
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,ASAAS_ENVIRONMENT:'sandbox',PAYPAL_ENVIRONMENT:'sandbox'});
 const source={id:randomUUID(),name:'Oficina 3D',email:'vetdanilosouza@mail.com',whatsapp:'19999156262',hash:'old-password-hash',version:randomUUID()};
 const duplicate={id:randomUUID(),name:'Oficina 3D',email:'vetdanilosouza@gmail.com',whatsapp:'19999156262',hash:'gmail-password-hash',version:randomUUID()};
 const purchase={id:randomUUID(),memberId:source.id,name:source.name,email:source.email,provider:'manual',environment:'sandbox',status:'paid',billingType:'Cortesia',currency:'BRL',totalCents:0,startsAt:'2026-12-08T12:00:00Z',endsAt:'2027-12-08T12:00:00Z',createdAt:'2026-12-08T12:00:00Z',paidAt:'2026-12-08T12:00:00Z'};
 try{
  await writeRecord('club-members.json',{members:[source,duplicate]},null);
  const store={name:source.name,email:duplicate.email,whatsapp:source.whatsapp,instagram:'https://www.instagram.com/oficina3d/',status:'approved',productIds:[]};
  await writeRecord('catalog.json',{stores:[{...store,id:source.id,createdAt:'2026-12-08T10:00:00Z'},{...store,id:duplicate.id,createdAt:'2026-12-08T11:00:00Z'}],products:[],collections:[],settings:{}},null);
  await writeRecord('maker-license-purchases.json',{purchases:[purchase]},null);
  const input={sourceMemberId:source.id,duplicateMemberId:duplicate.id,requestId:randomUUID(),confirmed:true};
  await assert.rejects(mergeDuplicateMember({email:'admin@example.com'},{...input,confirmed:false}));
  const result=await mergeDuplicateMember({email:'admin@example.com'},input);
  assert.equal(result.member.id,source.id);assert.equal(result.member.email,duplicate.email);
  const members=(await readRecord('club-members.json')).data;
  assert.equal(members.members.length,1);assert.equal(members.members[0].id,source.id);assert.equal(members.members[0].hash,duplicate.hash);
  assert.equal(members.accountMerges.length,1);assert.equal((await mergeDuplicateMember({email:'admin@example.com'},input)).alreadyApplied,true);
  const stores=(await readRecord('catalog.json')).data.stores;
  assert.equal(stores.length,1);assert.equal(stores[0].id,source.id);assert.equal(stores[0].instagram,store.instagram);
  const report=await subscriptionReport();assert.equal(report.subscriptions[0].email,duplicate.email);assert.equal(report.subscriptions[0].memberId,source.id);assert.equal(report.subscriptions[0].active,true);
  assert.equal((await readRecord('maker-license-purchases.json')).data.purchases[0].memberId,source.id);
 }finally{for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);await rm(dir,{recursive:true,force:true});}
});

test('different store profiles block a merge without deleting either account',async()=>{
 const saved={...process.env},dir=await mkdtemp(join(tmpdir(),'tl-member-merge-stores-'));
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,ASAAS_ENVIRONMENT:'sandbox',PAYPAL_ENVIRONMENT:'sandbox'});
 const source={id:randomUUID(),name:'Mislene',email:'mislene@hormail.com',hash:'old',version:randomUUID()};
 const duplicate={id:randomUUID(),name:'Mislene',email:'mislene@hotmail.com',hash:'new',version:randomUUID()};
 try{
  await writeRecord('club-members.json',{members:[source,duplicate]},null);
  await writeRecord('catalog.json',{stores:[{id:source.id,email:duplicate.email,name:'Mislene',instagram:'first'},{id:duplicate.id,email:duplicate.email,name:'Mislene',instagram:'different'}]},null);
  await writeRecord('maker-license-purchases.json',{purchases:[{id:randomUUID(),memberId:source.id,provider:'manual',environment:'sandbox',status:'paid',startsAt:'2026-12-08T12:00:00Z',endsAt:'2027-12-08T12:00:00Z'}]},null);
  await assert.rejects(mergeDuplicateMember({email:'admin@example.com'},{sourceMemberId:source.id,duplicateMemberId:duplicate.id,requestId:randomUUID(),confirmed:true}),/dados diferentes/);
  assert.equal((await readRecord('club-members.json')).data.members.length,2);
  assert.equal((await readRecord('catalog.json')).data.stores.length,2);
 }finally{for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);await rm(dir,{recursive:true,force:true});}
});

test('duplicate with its own purchase cannot be removed',async()=>{
 const saved={...process.env},dir=await mkdtemp(join(tmpdir(),'tl-member-merge-block-'));
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,ASAAS_ENVIRONMENT:'sandbox',PAYPAL_ENVIRONMENT:'sandbox'});
 const source={id:randomUUID(),name:'Oficina 3D',email:'old@example.com',hash:'old',version:randomUUID()};
 const duplicate={id:randomUUID(),name:'Oficina 3D',email:'new@example.com',hash:'new',version:randomUUID()};
 try{
  await writeRecord('club-members.json',{members:[source,duplicate]},null);
  await writeRecord('catalog.json',{stores:[{id:source.id,email:duplicate.email}],products:[],collections:[],settings:{}},null);
  await writeRecord('maker-license-purchases.json',{purchases:[{id:randomUUID(),memberId:source.id,provider:'manual',environment:'sandbox',status:'paid',startsAt:'2026-12-08T12:00:00Z',endsAt:'2027-12-08T12:00:00Z'}]},null);
  await writeRecord('commerce.json',{orders:[{id:randomUUID(),memberId:duplicate.id}]},null);
  await assert.rejects(mergeDuplicateMember({email:'admin@example.com'},{sourceMemberId:source.id,duplicateMemberId:duplicate.id,requestId:randomUUID(),confirmed:true}),/histórico financeiro/);
  assert.equal((await readRecord('club-members.json')).data.members.length,2);
 }finally{for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved);await rm(dir,{recursive:true,force:true});}
});
