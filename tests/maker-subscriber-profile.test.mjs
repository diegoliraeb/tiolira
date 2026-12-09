import test from 'node:test';
import assert from 'node:assert/strict';
import {productSchema,publicCatalog} from '../server/schema.mjs';
import {clubProducts} from '../server/club.mjs';
import {authorizeProductDownload} from '../server/product-download.mjs';
import seed from '../data/catalog.json' with {type:'json'};

const privateProfile={id:'whole-piece',name:'Peça inteira',layerHeight:0.16,notes:'Sem montagem',filePath:'models/santa-rita-inteira.3mf'};
const product={...seed.products[0],id:'santa-rita-test',slug:'santa-rita-test',collection:'sanctis-test',access:'maker',url:'https://makerworld.com/en/models/123',filePath:'',printProfiles:[privateProfile],exclusive:false,priceCents:0,published:true};
const data={...seed,collections:[{id:'sanctis-test',name:'Click Sanctis',published:true,free:false}],products:[product]};

test('MakerWorld obra aceita exatamente um perfil privado adicional',()=>{
 assert.equal(productSchema.parse(product).printProfiles[0].filePath,privateProfile.filePath);
 assert.equal(productSchema.safeParse({...product,printProfiles:[privateProfile,{...privateProfile,id:'other',filePath:'models/other.3mf'}]}).success,false);
 assert.equal(productSchema.safeParse({...product,filePath:'models/main.3mf'}).success,false);
 assert.equal(productSchema.safeParse({...product,exclusive:true}).success,false);
});

test('catálogo distingue o perfil público e não expõe o arquivo privado',()=>{
 const publicProduct=publicCatalog(data).products[0];
 assert.equal(publicProduct.url,product.url);
 assert.equal(publicProduct.printProfiles.length,1);
 assert.equal(publicProduct.printProfiles[0].subscriberOnly,true);
 assert.equal(publicProduct.printProfiles[0].downloadUrl,undefined);
 assert.equal(JSON.stringify(publicProduct).includes(privateProfile.filePath),false);
 const inactive=clubProducts(data,new Set(),false)[0];
 const active=clubProducts(data,new Set(),true)[0];
 assert.equal(inactive.downloadUrl,product.url);
 assert.equal(inactive.printProfiles[0].downloadUrl,undefined);
 assert.equal(active.downloadUrl,product.url);
 assert.match(active.printProfiles[0].downloadUrl,/profile=whole-piece/);
});

test('download do perfil privado revalida a assinatura e rejeita perfil inválido',async()=>{
 const args={member:{id:'subscriber'},data,productId:product.id,profileId:'whole-piece'};
 let checks=0;
 const subscription=async()=>{checks++;return {active:false}};
 await assert.rejects(()=>authorizeProductDownload(args,{subscription}),{status:403});
 assert.equal(checks,1);
 const active=await authorizeProductDownload(args,{subscription:async()=>({active:true})});
 assert.equal(active.file.filePath,privateProfile.filePath);
 for(const profileId of [undefined,'original','unknown','../whole-piece'])await assert.rejects(()=>authorizeProductDownload({...args,profileId},{subscription:async()=>({active:true})}),{status:404});
});
