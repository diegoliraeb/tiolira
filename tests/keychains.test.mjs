import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import handler from '../server/handler.mjs';
import {makeSession} from '../server/auth.mjs';
import {writeRecord} from '../server/store.mjs';
import {KEYCHAIN_ACCESS,KEYCHAIN_IMAGE} from '../server/keychains.mjs';
import {partnerRoute} from '../lib/partner-navigation.mjs';

test('Keychain previews are private and require both the pilot member and the current email',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'keychains-'));
 const saved=process.env;
 process.env={LOCAL_DATA_DIR:dir,ADMIN_SESSION_SECRET:'keychains-test-only-secret-for-fixtures'};
 t.after(async()=>{process.env=saved;await rm(dir,{recursive:true,force:true});});
 assert.equal(partnerRoute('#chaveiros').section,'tio-lira-ia');
 assert.equal(partnerRoute('#plaquinha-expositor').section,'tio-lira-ia');
 const pilot={id:'p',email:'Tester@example.invalid',version:'one'};
 const other={id:'q',email:'other@example.invalid',version:'two'};
 const access={enabled:true,memberId:'p',email:'tester@example.invalid'};
 await writeRecord('club-members.json',{members:[pilot,other]},null);
 const image=Buffer.from('test-image');
 await writeRecord(KEYCHAIN_IMAGE,{webp:image.toString('base64')},null);
 async function call(member,preview=false){
  const cookie=member?'tiolira_club='+await makeSession(member.version,{memberId:member.id}):'';
  const headers={};
  const res={setHeader(k,v){headers[k]=v;},end(bytes){this.data=Buffer.isBuffer(bytes)?bytes:JSON.parse(bytes);}};
  await handler({url:'/api/club/chaveiros'+(preview?'/previa':'')+'?enabled=true&memberId=p',method:'GET',headers:{cookie,host:'localhost'}},res);
  assert.equal(headers['Cache-Control'],'private, no-store');
  return res;
 }
 assert.equal((await call(null,true)).statusCode,401);
 assert.deepEqual((await call(pilot)).data,{enabled:false});
 let revision=await writeRecord(KEYCHAIN_ACCESS,access,null);
 assert.deepEqual((await call(pilot)).data,{enabled:true});
 assert.deepEqual((await call(pilot,true)).data,image);
 assert.deepEqual((await call(other)).data,{enabled:false});
 assert.equal((await call(other,true)).statusCode,403);
 for(const patch of [{memberId:'q'},{email:other.email},{enabled:false}]){
  revision=await writeRecord(KEYCHAIN_ACCESS,{...access,...patch},revision);
  assert.equal((await call(pilot,true)).statusCode,403);
 }
});
