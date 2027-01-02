import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {Conflict,readRecord,writeRecord} from './store.mjs';
import {yearAfter} from '../lib/maker-license.mjs';

// Keep gifts separate from both commercial licenses and billable module orders.
export const KEYCHAIN_GRANTS='keychains/courtesies.json';
function active(grant,now){
 return !grant.revokedAt&&Date.parse(grant.grantedAt)<=now&&now<Date.parse(grant.validUntil);
}

export async function keychainCourtesyUntil(memberId){
 const record=await readRecord(KEYCHAIN_GRANTS);
 const now=Date.now();
 return record?.data.grants.find(g=>g.memberId===memberId&&active(g,now))?.validUntil;
}

export async function adminKeychainGrants(memberId){
 const record=await readRecord(KEYCHAIN_GRANTS);
 const now=Date.now();
 const grants=(record?.data.grants||[]).filter(g=>g.memberId===memberId)
  .map(g=>({...g,active:active(g,now)})).reverse();
 return {keychainGrants:grants,keychainRevision:record?.etag??null};
}

export async function saveKeychainGrant(admin,input){
 const {memberId,active:enable,revision}=z.object({
  memberId:z.string().uuid(),active:z.boolean(),revision:z.string().max(500).nullable()
 }).strict().parse(input);
 const [record,members]=await Promise.all([readRecord(KEYCHAIN_GRANTS),readRecord('club-members.json')]);
 if(!members?.data.members.some(m=>m.id===memberId))throw Object.assign(Error('Parceiro não encontrado.'),{status:404});
 if((record?.etag??null)!==revision)throw new Conflict();
 const grants=structuredClone(record?.data.grants||[]);
 const now=Date.now(),stamp=new Date(now).toISOString();
 const existing=grants.find(g=>g.memberId===memberId&&active(g,now));
 if(enable){
  if(existing)return {ok:true};
  grants.push({id:randomUUID(),memberId,grantedAt:stamp,validUntil:yearAfter(stamp),grantedBy:admin.email});
 }else{
  if(!existing)return {ok:true};
  existing.revokedAt=stamp;
  existing.revokedBy=admin.email;
 }
 await writeRecord(KEYCHAIN_GRANTS,{grants},revision);
 return {ok:true};
}
