import test from 'node:test';
import assert from 'node:assert/strict';
import {appendCatalogNotifications,catalogNotificationChanges,firstReleases} from '../lib/partner-notification-events.mjs';

const product={id:'abc',name:'Santa Exemplo',collection:'sanctis',published:false,access:'subscribers',filePath:'models/first.3mf',printProfiles:[],image:'/assets/first.jpg'};
const catalog=(item,collection={id:'sanctis',published:true,comingSoon:false})=>({products:[item],collections:[collection]});

test('publishing a completed artwork creates one launch alert; editing its photo does not',()=>{
 const before=catalog(product),after=catalog({...product,published:true});
 assert.deepEqual(catalogNotificationChanges(before,after),[{type:'launch',productId:'abc',name:'Santa Exemplo'}]);
 appendCatalogNotifications(before,after,'2026-12-28T12:00:00-03:00');
 assert.equal(after.partnerNotifications.length,1);
 assert.equal(after.partnerNotifications[0].type,'launch');
 assert.deepEqual(catalogNotificationChanges(after,catalog({...after.products[0],image:'/assets/new.jpg'})),[]);
});

test('replacing a private file or MakerWorld link creates an update, but a draft does not',()=>{
 const first=catalog({...product,published:true});
 assert.deepEqual(catalogNotificationChanges(first,catalog({...first.products[0],filePath:'models/second.3mf'})).map(x=>x.type),['file-update']);
 assert.deepEqual(catalogNotificationChanges(first,catalog({...first.products[0],printProfiles:[{id:'new',filePath:'models/extra.3mf'}]})).map(x=>x.type),['file-update']);
 const maker=catalog({...product,published:true,access:'maker',filePath:'',url:'https://makerworld.com/en/models/1'});
 assert.deepEqual(catalogNotificationChanges(maker,catalog({...maker.products[0],url:'https://makerworld.com/en/models/2'})).map(x=>x.type),['file-update']);
 assert.deepEqual(catalogNotificationChanges(catalog(product),catalog({...product,filePath:'models/second.3mf'})),[]);
});

test('hidden collections and works in preparation stay out of alerts',()=>{
 const ready={...product,published:true};
 assert.deepEqual(catalogNotificationChanges(catalog(product,{id:'sanctis',published:false}),catalog(ready)),[{type:'launch',productId:'abc',name:'Santa Exemplo'}]);
 assert.deepEqual(catalogNotificationChanges(catalog(product),catalog({...ready,access:'soon'})),[]);
 assert.deepEqual(catalogNotificationChanges(catalog(product),catalog({...ready,inHomologation:true})),[]);
 assert.deepEqual(catalogNotificationChanges(catalog(product),catalog(ready,{id:'sanctis',published:true,comingSoon:true})),[]);
 assert.equal(firstReleases.length,4);
 assert.equal(firstReleases.at(-1).name,'São João Paulo II · Click Sanctis III');
});
