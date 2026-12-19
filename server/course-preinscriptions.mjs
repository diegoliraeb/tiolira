import {randomUUID} from 'node:crypto';
import {readRecord,updateRecord} from './store.mjs';

const key='course-preinscriptions.json';
const invalid=(message)=>{throw Object.assign(new Error(message),{status:400})};
const clean=(value)=>String(value??'').trim().replace(/\s+/g,' ');

export async function registerCourseInterest(input){
 if(clean(input?.website))return {ok:true};
 const name=clean(input?.name),email=clean(input?.email).toLowerCase(),phone=clean(input?.phone);
 const digits=phone.replace(/\D/g,'');
 if(name.length<2||name.length>100)invalid('Informe seu nome completo.');
 if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))invalid('Informe um e-mail válido.');
 if(digits.length<10||digits.length>15)invalid('Informe seu telefone com DDD.');
 if(input?.consent!==true)invalid('Confirme que podemos entrar em contato sobre o curso.');
 const now=new Date().toISOString();
 await updateRecord(key,current=>{
  const entries=Array.isArray(current?.entries)?current.entries:[];
  const existing=entries.find(item=>item.email===email);
  if(existing){existing.name=name;existing.phone=phone;existing.updatedAt=now;}
  else entries.push({id:randomUUID(),name,email,phone,status:'new',createdAt:now,updatedAt:now});
  return {entries};
 });
 return {ok:true};
}

export async function courseInterestReport(){
 const record=await readRecord(key);
 return {entries:(record?.data?.entries||[]).slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt))};
}

export async function updateCourseInterest(input){
 const status=clean(input?.status);
 if(!['new','contacted','enrolled','declined'].includes(status))invalid('Situação inválida.');
 const id=clean(input?.id);
 const result=await updateRecord(key,current=>{
  const entries=Array.isArray(current?.entries)?current.entries:[];
  const item=entries.find(row=>row.id===id);
  if(!item)throw Object.assign(new Error('Pré-inscrição não encontrada.'),{status:404});
  item.status=status;item.updatedAt=new Date().toISOString();
  return {entries};
 });
 return {entries:result.entries.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt))};
}
