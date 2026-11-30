import test from 'node:test';
import assert from 'node:assert/strict';
import {channelEntries,channelKey,memberSalesChannels,normalizeSalesChannels,salesChannelRows} from '../lib/sales-channels.mjs';

test('two Instagram accounts and store links are canonicalized for exact lookup',()=>{
 const channels=normalizeSalesChannels({instagram:['@TioLira','https://instagram.com/TioLira3D/?utm_source=profile'],shopee:'https://shopee.com.br/shop/123?utm_source=story',mercadoLivre:'https://www.mercadolivre.com.br/perfil/LOJA',other:['https://example.com/store?shop=42']});
 assert.deepEqual(channels.instagram,['https://www.instagram.com/tiolira/','https://www.instagram.com/tiolira3d/']);
 assert.equal(channelKey('@TIOLIRA'),channelEntries(channels)[0].key);
 assert.equal(channelKey('https://www.instagram.com/tiolira/?fbclid=abc'),channelEntries(channels)[0].key);
 assert.equal(channelKey('https://shopee.com.br/shop/123?utm_campaign=sale'),channelEntries(channels)[2].key);
 assert.notEqual(channelKey('https://example.com/store?shop=43'),channelEntries(channels)[4].key);
});

test('invalid and duplicate accounts cannot be claimed',()=>{
 for(const input of [{instagram:['@one','@two','@three']},{instagram:['@same','https://www.instagram.com/SAME/']},{instagram:['https://instagram.com/reel/123']},{shopee:'https://example.com/shop'},{mercadoLivre:'http://mercadolivre.com.br/perfil/loja'},{other:['https://example.com','https://example.com?utm_source=x']}])assert.throws(()=>normalizeSalesChannels(input));
 assert.deepEqual(memberSalesChannels({instagram:'@existing'}).instagram,['https://www.instagram.com/existing/']);
});

test('admin lookup reports subscription validity without treating a lapsed license as active',()=>{
 const members=[{id:'a',name:'Ana',email:'ana@example.com',salesChannels:{instagram:['https://www.instagram.com/ana/']}},{id:'b',name:'Beto',email:'beto@example.com',salesChannels:{shopee:'https://shopee.com.br/shop/12'}}];
 const subscriptions=[{memberId:'a',active:true,validUntil:'2027-01-01T00:00:00Z'},{memberId:'b',active:true,validUntil:'2025-01-01T00:00:00Z'}];
 const rows=salesChannelRows(members,subscriptions,Date.parse('2026-11-30T12:00:00Z'));
 assert.equal(rows.length,2);assert.equal(rows[0].active,true);assert.equal(rows[1].active,false);
 assert.equal(rows[0].email,'ana@example.com');assert.equal(rows[0].key,channelKey('@ana'));
});
