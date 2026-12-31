import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import seed from '../data/catalog.json' with {type:'json'};
import {VIA_SACRA_PRODUCT_ID,downloadIds} from '../lib/mini-jesus.mjs';
import {filterLibrary} from '../lib/club-library.mjs';
import {productSchema,publicCatalog} from '../server/schema.mjs';
import {clubProducts} from '../server/club.mjs';
import {authorizeProductDownload} from '../server/product-download.mjs';
import {memberAccessIds,memberOwnedIds,quoteCart,quoteCheckout,shop} from '../server/commerce.mjs';
import {writeRecord,updateRecord} from '../server/store.mjs';

const mini={...seed.products[0],id:'mini',slug:'mini-jesus-crucificado',name:'Mini Jesus Crucificado',collection:'fe',access:'paid',subscriberPurchaseOnly:true,includedInSubscription:false,published:true,exclusive:false,allowPhysicalSales:false,priceCents:1090,priceUsdCents:299,url:'',filePath:'models/mini.3mf',printProfiles:[]};
const original={...mini,id:VIA_SACRA_PRODUCT_ID,slug:'jesus-crucificado-via-sacra',name:'Jesus Crucificado',collection:'via',subscriberPurchaseOnly:false,priceCents:5990,filePath:'models/via.3mf'};
const other={...mini,slug:'unrelated',id:'other'};
const data={...seed,collections:[{id:'fe',published:true,free:true},{id:'via',published:true,free:false}],products:[mini,original,other]};
const item=p=>({id:p.id,kind:'product'});
const items=[item(mini)];

test('only the gated Mini can be sold in the free collection, and never alongside its parent',()=>{
 assert.ok(productSchema.parse(mini).subscriberPurchaseOnly);
 assert.ok(!JSON.stringify(publicCatalog(data)).includes('models/mini'));
 assert.throws(()=>quoteCart(data,items),{status:403});
 assert.equal(quoteCart(data,items,new Set(),true).totalCents,1090);
 assert.throws(()=>quoteCart(data,[item(other)],new Set(),true));
 for(const pair of [[item(original),item(mini)],[item(mini),item(original)]])
  assert.throws(()=>quoteCart(data,pair,new Set(),true),{status:409});
 assert.equal(downloadIds(data,new Set(),[original.id]).has(mini.id),false);
});

test('subscription pricing, past and new Via Sacra buyers, chargeback and direct mini purchase',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'mini-jesus-')),env={...process.env};
 t.after(async()=>{process.env=env;await rm(dir,{recursive:true,force:true});});
 for(const k of ['DATABASE_URL','POSTGRES_URL','VERCEL','BLOB_READ_WRITE_TOKEN'])delete process.env[k];
 Object.assign(process.env,{LOCAL_DATA_DIR:dir,ASAAS_ENVIRONMENT:'sandbox',PAYPAL_ENVIRONMENT:'sandbox'});
 const member={id:randomUUID(),countryCode:'BR'},subscriber={id:randomUUID(),countryCode:'BR'};
 const order={id:randomUUID(),memberId:member.id,status:'paid',environment:'sandbox',productIds:[original.id],totalCents:5990,items:[item(original)],createdAt:'2026-12-25T14:00:00Z'};
 await writeRecord('commerce.json',{orders:[order]},null);
 await writeRecord('catalog.json',data,null);
 await writeRecord('maker-subscriptions.json',{subscriptions:[{id:randomUUID(),memberId:subscriber.id,environment:'sandbox',provider:'asaas',status:'active',periods:[{startsAt:new Date(Date.now()-86400000).toISOString(),endsAt:new Date(Date.now()+86400000).toISOString()}]}]},null);
 const get=m=>authorizeProductDownload({member:m,data,productId:mini.id});
 assert.equal((await quoteCheckout(subscriber,{items})).totalCents,981);
 await assert.rejects(()=>get(subscriber),{status:403});
 assert.equal((await get(member)).file.filePath,mini.filePath);
 const bought=await memberOwnedIds(member),owned=await memberAccessIds(member);
 assert.ok(!bought.has(mini.id));
 const result=clubProducts(data,owned,false,new Set(),bought).find(p=>p.id===mini.id);
 assert.ok(result.downloadUrl&&result.viaSacraGift&&!result.canPurchase&&!result.canLicense);
 assert.equal(filterLibrary([result],[],{filter:'purchased'}).length,1);
 assert.throws(()=>quoteCart(data,items,owned,true));
 assert.ok((await shop(member)).products.find(p=>p.id===mini.id).downloadUrl);
 const replace=patch=>updateRecord('commerce.json',()=>({orders:[{...order,...patch}]}));
 for(const patch of [{status:'pending'},{status:'refunded'},{status:'chargeback'},{environment:'production'},{productIds:[other.id]}]){
  await replace(patch);
  await assert.rejects(()=>get(member),{status:403});
 }
 await replace({memberId:subscriber.id,provider:'paypal'});
 assert.equal((await get(subscriber)).file.filePath,mini.filePath);
 await assert.rejects(()=>quoteCheckout(subscriber,{items}),/já possui/);
 await replace({productIds:[mini.id]});
 assert.equal((await get(member)).file.filePath,mini.filePath);
});
