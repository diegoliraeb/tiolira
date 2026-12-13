import test from 'node:test';
import assert from 'node:assert/strict';
import {sitemapEntries,productMetadata,productSchema,collectionMetadata,collectionBundleSchema,collectionSlug,jsonLd,SITE_ORIGIN,SITE_SHARE_IMAGE,SITE_SLOGAN,homeMetadata,homeSchema,pageMetadata,seoCopy,promotionMetadata,PROMOTION_SHARE_IMAGE} from '../lib/seo.mjs';
const family={id:'de1d16c4-5306-4f91-8696-fa0d512a5dbf',name:'Esculturas Sagrada Família',description:'Esculturas autorais.',image:'/assets/collections/sagrada-familia-v3.webp',published:true};
const piece={id:'test-nazare',slug:'sagrada-familia-caminho-de-nazare',name:'Escultura Sagrada Família - Caminho de Nazaré',description:'Maria e José caminham com Jesus.',image:'/api/media?path=images%2Ftest.png',gallery:[],hasFile:true,access:'paid',priceCents:1290,collection:family.id,published:true,translations:{en:{name:'Holy Family — Path of Nazareth',description:'Mary and Joseph walk with Jesus.'}}};
test('sitemap covers every public product and language while excluding private, draft and empty content',()=>{
 const catalog={collections:[family,{id:'empty',published:true},{id:'hidden',published:false}],products:[piece,{...piece,id:'draft',slug:'draft',published:false},{...piece,id:'hidden-piece',slug:'hidden-piece',collection:'hidden'}]};
 const entries=sitemapEntries(catalog);assert.equal(entries.length,24);assert.equal(new Set(entries.map(e=>e.url)).size,24);
 for(const lang of ['pt','en','es','fr']){const entry=entries.find(e=>e.url===`${SITE_ORIGIN}/${lang}/produto/${piece.slug}`);assert.ok(entry);assert.equal(Object.keys(entry.alternates.languages).length,5);assert.equal(entry.alternates.languages['x-default'],`${SITE_ORIGIN}/pt/produto/${piece.slug}`);assert.deepEqual(entry.images,[`${SITE_ORIGIN}/api/media?path=images%2Ftest.png`]);assert.equal(entry.lastModified,undefined);}
 assert.ok(entries.every(e=>!/(draft|hidden|empty|clube|admin|download|lembretes)/.test(e.url)));
});
test('canonical and translated metadata share the exact sitemap URL and preserve distinctive product names',()=>{
 for(const lang of ['pt','en','es','fr']){const meta=productMetadata(piece,lang);assert.equal(meta.alternates.canonical,`${SITE_ORIGIN}/${lang}/produto/${piece.slug}`);assert.equal(meta.openGraph.url,meta.alternates.canonical);assert.equal(meta.robots.index,true);assert.ok(meta.description.length<=180);assert.equal(meta.twitter.images[0],`${SITE_ORIGIN}/api/media?path=images%2Ftest.png`);}
 assert.match(productMetadata(piece,'pt').title,/Sagrada Família 3D - Caminho de Nazaré/);assert.match(productMetadata(piece,'en').title,/Holy Family/);
 assert.equal(collectionSlug(family),'sagrada-familia-3d');assert.equal(collectionMetadata(family,'pt',0).robots.index,false);assert.equal(collectionMetadata(family,'pt',1).robots.index,true);
});
test('product structured data uses actual visible prices and never fabricates ratings or external offers',()=>{
 const paid=productSchema(piece,'pt',family);assert.equal(paid.offers.price,'12.90');assert.equal(paid.offers.priceCurrency,'BRL');assert.equal(paid.aggregateRating,undefined);assert.equal(paid.review,undefined);assert.match(paid.description,/Arquivo digital/);
 assert.equal(productSchema({...piece,access:'site'},'pt',family).offers.price,'0.00');
 for(const changed of [{access:'soon'},{access:'maker',url:'https://makerworld.com/model'},{access:'members'},{hasFile:false}])assert.equal(productSchema({...piece,...changed},'pt',family).offers,undefined);
});
test('JSON-LD escapes HTML termination so catalog text cannot inject scripts',()=>{const raw={name:'</script><script>alert(1)</script>',description:'A & B'};const result=jsonLd(raw);assert.ok(!result.includes('<'));assert.deepEqual(JSON.parse(result),raw);});
test('NFL offers match the visible 14.99 individual and 199 complete pack, with daily BRL values',()=>{
 const collection={id:'nfl-santas',name:'Gameday Santas',priceCents:100543,priceUsdCents:19900,published:true,image:'/assets/nfl.jpg'};
 const products=Array.from({length:32},(_,i)=>({...piece,id:`team-${i}`,collection:'nfl-santas',priceUsdCents:1499,priceCents:7574}));
 assert.equal(productSchema(products[0],'en',collection).offers.price,'14.99');
 assert.equal(productSchema(products[0],'pt',collection).offers.price,'75.74');
 assert.equal(collectionBundleSchema(collection,products,'en').offers.price,'199.00');
 assert.equal(collectionBundleSchema(collection,products,'pt').offers.price,'1005.43');
 assert.equal(collectionBundleSchema(collection,products,'en').offers.priceCurrency,'USD');
 assert.equal(collectionBundleSchema(collection,products,'es'),null);
 assert.equal(collectionBundleSchema(collection,products.slice(1),'en'),null);
 assert.equal(collectionBundleSchema(collection,products.map((p,i)=>i? p:{...p,hasFile:false}),'en'),null);
 assert.equal(collectionBundleSchema({...collection,comingSoon:true},products,'en'),null);
 assert.equal(productSchema({...products[0],priceUsdCents:undefined},'en',collection).offers,undefined);
 assert.equal(productSchema({...products[0],priceUsdCents:undefined,access:'site'},'en',collection).offers.price,'0.00');
 assert.match(collectionMetadata(collection,'en',32).title,/NFL Santa Claus 3D/);
 assert.ok(collectionMetadata(collection,'en',32).description.length<=180);
});
test('all four home languages and general pages share the institutional image, not a collection cover',()=>{
 for(const lang of ['pt','en','es','fr']){
  for(const metadata of [homeMetadata(lang),pageMetadata({lang,path:'/colecoes',title:seoCopy[lang].collections,description:seoCopy[lang].collectionIntro}),pageMetadata({lang,path:'/calculadora',title:seoCopy[lang].calculatorTitle,description:seoCopy[lang].calculatorDescription})]){
   assert.equal(metadata.openGraph.images.length,1);
   assert.deepEqual({...metadata.openGraph.images[0],alt:undefined},{url:SITE_ORIGIN+SITE_SHARE_IMAGE,alt:undefined,width:1200,height:630,type:'image/jpeg'});
   assert.ok(metadata.openGraph.images[0].alt.includes('Tio Lira'));
   assert.deepEqual(metadata.twitter.images,[SITE_ORIGIN+SITE_SHARE_IMAGE]);
   assert.equal(metadata.openGraph.url,metadata.alternates.canonical);
  }
  assert.ok(homeMetadata(lang).description.length<=160);
 }
});
test('specific artwork and collection shares retain their own images with brand fallback only when missing',()=>{
 assert.equal(productMetadata(piece,'pt').openGraph.images[0].url,SITE_ORIGIN+piece.image);
 assert.equal(collectionMetadata(family,'pt',1).openGraph.images[0].url,SITE_ORIGIN+family.image);
 assert.equal(productMetadata({...piece,image:''},'pt').openGraph.images[0].url,SITE_ORIGIN+SITE_SHARE_IMAGE);
 assert.equal(productMetadata(piece,'pt').openGraph.images[0].width,undefined);
});
test('institutional structured data and sitemap use the same published sharing asset',()=>{
 const graph=homeSchema('pt')['@graph'];
 assert.equal(graph.find(x=>x['@type']==='Organization').slogan,SITE_SLOGAN);
 assert.equal(graph.find(x=>x['@type']==='WebPage').primaryImageOfPage.url,SITE_ORIGIN+SITE_SHARE_IMAGE);
 assert.deepEqual(sitemapEntries({collections:[],products:[]}).find(x=>x.url===SITE_ORIGIN+'/pt').images,[SITE_ORIGIN+SITE_SHARE_IMAGE]);
});

test('expired promotion retains its share card but is excluded from search',()=>{
 const metadata=promotionMetadata('pt');
 assert.equal(metadata.alternates.canonical,SITE_ORIGIN+'/pt/promocao');
 assert.equal(metadata.openGraph.url,metadata.alternates.canonical);
 assert.equal(metadata.openGraph.images[0].url,SITE_ORIGIN+PROMOTION_SHARE_IMAGE);
 assert.equal(metadata.openGraph.images[0].width,1200);
 assert.equal(metadata.openGraph.images[0].height,630);
 assert.equal(metadata.openGraph.images[0].type,'image/jpeg');
 assert.equal(metadata.twitter.card,'summary_large_image');
 assert.equal(metadata.twitter.images[0].url,metadata.openGraph.images[0].url);
 assert.match(metadata.description,/modelo digital/);
 assert.match(metadata.description,/30\/11\/2026/);
 assert.ok(metadata.description.length<=160);
 assert.equal(metadata.robots.index,false);
 assert.equal(sitemapEntries({collections:[],products:[]}).find(x=>x.url===metadata.alternates.canonical),undefined);
});
