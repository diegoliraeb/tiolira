import test from 'node:test';
import assert from 'node:assert/strict';
import {clubProducts} from '../server/club.mjs';
import {authorizeProductDownload} from '../server/product-download.mjs';
import {canPurchaseProduct} from '../server/commerce.mjs';
import {publicCatalog} from '../server/schema.mjs';
import seed from '../data/catalog.json' with {type:'json'};

const collection={...seed.collections[0],id:'team-santas',name:'Noéis de times',published:false,comingSoon:false,free:false,buyersOnlyDownloads:true};
const piece={...seed.products[0],id:'team-santa',slug:'team-santa',collection:collection.id,access:'paid',published:false,exclusive:false,includedInSubscription:true,priceCents:1990,filePath:'models/team-santa.3mf',printProfiles:[],url:''};
const data={...seed,collections:[collection],products:[piece]};
const member={id:'buyer'};

test('retired collection stays hidden from catalog and new checkout',()=>{
 assert.deepEqual(publicCatalog(data).products,[]);
 assert.equal(canPurchaseProduct(piece,data,true),false);
});

test('only a recorded buyer sees and downloads a retired paid file, even after subscription expiry',async()=>{
 assert.deepEqual(clubProducts(data,new Set(),true,new Set()),[]);
 assert.deepEqual(clubProducts(data,new Set([piece.id]),true,new Set()),[]);
 const items=clubProducts(data,new Set([piece.id]),false,new Set(),new Set([piece.id]));
 assert.equal(items.length,1);
 assert.equal(items[0].retiredBuyerDownload,true);
 assert.equal(items[0].canPurchase,false);
 assert.equal(items[0].downloadUrl,`/api/download?id=${piece.id}`);
 assert.equal((await authorizeProductDownload({member,data,productId:piece.id},{hasPurchased:async()=>true,subscription:async()=>({active:false})})).file.filePath,piece.filePath);
 await assert.rejects(()=>authorizeProductDownload({member,data,productId:piece.id},{hasPurchased:async()=>false,subscription:async()=>({active:true})}),{status:403});
});

test('a hidden collection without buyer downloads remains inaccessible',async()=>{
 const hidden={...data,collections:[{...collection,buyersOnlyDownloads:false}]};
 assert.deepEqual(clubProducts(hidden,new Set([piece.id]),false,new Set(),new Set([piece.id])),[]);
 await assert.rejects(()=>authorizeProductDownload({member,data:hidden,productId:piece.id},{hasPurchased:async()=>true}),{status:404});
});
