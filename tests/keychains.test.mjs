import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync,inflateRawSync} from 'node:zlib';
import {keychainLayout,keychains} from '../lib/keychain-layout.mjs';
import {KEYCHAIN_LIBRARY} from '../server/keychain-3mf.mjs';
import {Writable} from 'node:stream';
import {inspectLocal3mf} from '../lib/three-mf-trace.mjs';
import {lookupTrace} from '../server/download-traces.mjs';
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
 async function call(member,preview=false,body){
  const cookie=member?'tiolira_club='+await makeSession(member.version,{memberId:member.id}):'';
  const headers={};
  const chunks=[];
  const res=new Writable({write(chunk,enc,done){chunks.push(chunk);done();}});
  res.setHeader=(k,v)=>{headers[k]=v;};
  const suffix=typeof preview==='string'?preview:preview?'/previa':'';
  await handler({url:'/api/club/chaveiros'+suffix+'?enabled=true&memberId=p',method:body?'POST':'GET',body,headers:{cookie,host:'localhost',origin:'http://localhost'}},res);
  res.data=headers['Content-Type']?.includes('json')?JSON.parse(Buffer.concat(chunks)):Buffer.concat(chunks);
  res.headers=headers;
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
 const valid={name:'Á',saint:'aparecida'};
 for(const member of [null,other]){
  const status=member?403:401;
  assert.equal((await call(member,'/moldes')).statusCode,status);
  assert.equal((await call(member,'/3mf',valid)).statusCode,status);
 }
 assert.equal((await call(pilot,'/moldes')).statusCode,503);
 const mesh={v:[[0,0,0],[1,0,0],[0,1,0],[0,0,1]],t:[[0,2,1],[0,1,3],[1,2,3],[0,3,2]]};
 const glyphs={'Á':{w:.8,b:0,t:1.3,d:'M0 0Z',mesh}};
 const library={settings:{},glyphs};
 for(const {id} of keychains)library[id]={render:'test',parts:Array(4).fill(mesh)};
 await writeRecord(KEYCHAIN_LIBRARY,{gzip:gzipSync(JSON.stringify(library)).toString('base64')},null);
 const preview=(await call(pilot,'/moldes')).data;
 assert.equal(preview.glyphs['Á'].mesh,undefined);
 assert.equal(preview.renders.jesus,'test');
 for(const patch of [{name:'Á'.repeat(11)},{name:'<img>'},{name:''},{saint:'other'},{name:123}]){
  assert.equal((await call(pilot,'/3mf',{...valid,...patch})).statusCode,400);
 }
 const file=await call(pilot,'/3mf',valid);
 assert.equal(file.headers['Content-Type'],'model/3mf');
 assert.match(file.headers['Content-Disposition'],/aparecida-A\.3mf/);
 const blank=await call(pilot,'/3mf',{saint:'aparecida',blank:true,memberId:'q',name:'Ignored'});
 assert.match(blank.headers['Content-Disposition'],/aparecida-sem-nome.3mf/);
 const duplicate=await call(pilot,'/3mf',valid);
 const ids=new Set();
 for(const download of [file,blank,duplicate]){
  const trace=await inspectLocal3mf(new Blob([download.data]));
  assert.equal(trace.id,download.headers['X-TioLira-Download-Code']);
  ids.add(trace.id);
  const record=await lookupTrace({trace});
  assert.equal(record.deliveryStatus,'streamed');
  assert.equal(record.member.id,pilot.id);
  assert.equal(record.product.id,'keychain-aparecida');
  assert.equal(record.profile.id,download===blank?'blank':'named');
 }
 assert.equal(ids.size,3);
 function unzip(bytes){
 const entries={};
 for(let pos=0;bytes.readUInt32LE(pos)===0x04034b50;){
  const start=pos+30+bytes.readUInt16LE(pos+26),end=start+bytes.readUInt32LE(pos+18);
  entries[bytes.toString('utf8',pos+30,start)]=inflateRawSync(bytes.subarray(start,end)).toString();
  pos=end;
 }
 return entries;
 }
 const unmarkedName=unzip(blank.data);
 assert.doesNotMatch(JSON.stringify(unmarkedName),/Ignored|Nome - |@example.invalid/);
 assert.equal(unmarkedName['3D/3dmodel.model'].match(/<component /g).length,4);
 const entries=unzip(file.data);
 const settings=JSON.parse(entries['Metadata/project_settings.config']);
 assert.equal(settings.ironing_type,'top');
 assert.deepEqual(settings.filament_colour,keychains[0].colors);
 assert.match(entries['3D/3dmodel.model'],/z="4.2"/);
 assert.deepEqual([...entries['Metadata/model_settings.config'].matchAll(/key="extruder" value="(\d+)"/g)].map(m=>m[1]),['1','1','2','3','4','2']);
 for(const patch of [{memberId:'q'},{email:other.email},{enabled:false}]){
  revision=await writeRecord(KEYCHAIN_ACCESS,{...access,...patch},revision);
  assert.equal((await call(pilot,true)).statusCode,403);
  assert.equal((await call(pilot,'/3mf',valid)).statusCode,403);
  assert.equal((await call(pilot,'/moldes')).statusCode,403);
 }
});

test('The name plate limits characters and physical width without truncating names',()=>{
 const g={w:.5,b:0,t:1};
 const font={i:g,Á:g,W:{...g,w:1.1}};
 for(const model of keychains){
  const layout=input=>keychainLayout(model,input,font);
  assert.equal(layout('  A\u0301   iiiiiiii ').letters.length,9);
  assert.ok(layout('iiiiiiiiii').size>=4);
  assert.equal(layout('iiii iii ii').error,'limit');
  assert.equal(layout('WWWWWWWWWW').error,'long');
  assert.equal(layout('i♥').error,'glyph');
  assert.equal(layout(' ').error,'empty');
 }
});
