import test from 'node:test';
import assert from 'node:assert/strict';
import {releasedCatalog,VIA_SACRA_RELEASE_AT,isViaSacra} from '../lib/via-sacra-release.mjs';
import {applySubscriberDiscount} from '../lib/subscriber-discount.mjs';
import {commercialEntitlement,commercialPolicy} from '../lib/maker-license.mjs';

const item={id:'crucifix',slug:'jesus-crucificado-via-sacra',collection:'via-sacra',published:true,access:'soon',priceCents:0,filePath:'models/crucifix.3mf'};
const data={products:[item],collections:[{id:'via-sacra',published:true,comingSoon:true}]};

test('Via Sacra opens precisely at 00:01 Maceió time',()=>{
 assert.equal(releasedCatalog(data,VIA_SACRA_RELEASE_AT-1).products[0].access,'soon');
 const open=releasedCatalog(data,VIA_SACRA_RELEASE_AT);
 assert.equal(open.products[0].access,'paid');
 assert.equal(open.products[0].priceCents,5990);
 assert.equal(open.collections[0].comingSoon,false);
 assert.equal(data.products[0].access,'soon');
});

test('subscriber pays R$ 29.90, public pays R$ 59.90',()=>{
 const product={...item,kind:'product',priceCents:5990,totalCents:5990};
 const quote={items:[product],totalCents:5990,discountCents:0,currency:'BRL'};
 assert.equal(applySubscriberDiscount(quote,false).totalCents,5990);
 const member=applySubscriberDiscount(quote,true);
 assert.equal(member.totalCents,2990);
 assert.equal(member.subscriberDiscount.discountCents,3000);
 assert.equal(member.items[0].totalCents,2990);
});

test('file purchase alone does not grant physical sales of Via Sacra',()=>{
 assert.equal(isViaSacra(item),true);
 assert.equal(commercialPolicy(item,data.collections),'annual');
 assert.equal(commercialEntitlement(item,{owned:true,annual:false,collections:data.collections}),null);
 assert.equal(commercialEntitlement(item,{owned:true,annual:true,collections:data.collections}),'annual');
});
