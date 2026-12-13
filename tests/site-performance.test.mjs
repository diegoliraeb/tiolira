import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {catalogImageUrl,catalogImageSrcSet} from '../lib/catalog-image.mjs';
import {homeCatalog} from '../lib/home-catalog.mjs';
import {serveCatalogImage} from '../server/media.mjs';

test('catalog images receive responsive image URLs without changing other assets',()=>{
 const image='/api/media?path=images%2Fexample.png';
 assert.equal(catalogImageUrl(image,640),'/api/media?path=images%2Fexample.png&w=640');
 assert.match(catalogImageSrcSet(image),/w=320 320w/);
 assert.equal(catalogImageUrl('/assets/collections/presepio-v4.webp',640),'/assets/collections/presepio-v4.webp');
 assert.equal(catalogImageSrcSet('https://other.example/photo.png'),undefined);
});

test('home catalog omits directory and media details while preserving public products',()=>{
 const catalog={stores:[{id:'one'}],products:[{id:'piece',name:'Peça',gallery:['big.png'],printProfiles:[{id:'a'}],printEstimate:{grams:1},license:'terms'}],collections:[]};
 const result=homeCatalog(catalog);
 assert.deepEqual(result.stores,[]);
 assert.deepEqual(result.products,[{id:'piece',name:'Peça'}]);
 assert.equal(catalog.stores.length,1);
});

test('catalog image service returns a resized WebP and rejects unsupported widths',async()=>{
 const source=await sharp({create:{width:1000,height:800,channels:3,background:'#d28460'}}).png().toBuffer();
 const headers={};let output;
 const response={setHeader(key,value){headers[key]=value},end(bytes){output=bytes}};
 const readBlob=async()=>({stream:new Response(source).body,blob:{contentType:'image/png'}});
 await serveCatalogImage('images/example.png',response,readBlob,{width:'640'});
 const metadata=await sharp(output).metadata();
 assert.equal(headers['Content-Type'],'image/webp');
 assert.equal(metadata.format,'webp');
 assert.equal(metadata.width,640);
 assert.equal(metadata.height,512);
 await assert.rejects(()=>serveCatalogImage('images/example.png',response,readBlob,{width:'4096'}),{status:400});
});
