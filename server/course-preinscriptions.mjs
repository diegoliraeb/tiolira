import {createHash,randomUUID} from 'node:crypto';
import {readRecord,updateRecord} from './store.mjs';
import {purchaseEmailConfig} from './purchase-email.mjs';

const key='course-preinscriptions.json';
const invalid=(message)=>{throw Object.assign(new Error(message),{status:400})};
const clean=(value)=>String(value??'').trim().replace(/\s+/g,' ');
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const canSend=()=>!process.env.VERCEL||process.env.VERCEL_ENV==='production';

export function courseWelcomeMessage(name,origin){
 const first=escape(clean(name).split(' ')[0]||'criador');
 const root=new URL(origin).origin;
 const subject='Sua ideia começa aqui ✨ | Modelagem com IA do zero';
 const text=`Olá, ${clean(name).split(' ')[0]||'criador'}!\n\nRecebi sua pré-inscrição no curso Modelagem com IA do zero. Que bom ter você por aqui!\n\nVocê não precisa saber modelar nem usar ferramentas de IA para começar. Vou mostrar as principais ferramentas que uso, ensinar a criar prompts e entregar exemplos prontos para você adaptar. Também vou compartilhar os truques do meu processo.\n\nVamos acompanhar um projeto ao vivo: conceber a ideia, modelar com IA, recortar as partes e preparar a impressão 3D. Quero que você veja como uma criação sai da imaginação e ganha forma.\n\nA primeira turma está planejada para depois do Carnaval. O formato, as datas e o valor ainda serão definidos. Esta pré-inscrição é gratuita e não gera cobrança nem reserva de vaga. Quando tudo estiver pronto, você receberá as informações e decidirá se quer participar.\n\nObrigado por querer criar comigo!\nDiego Lira · Tio Lira\n${root}/pt`;
 const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject}</title></head><body style="margin:0;background:#f7f2e8;color:#29372e;font-family:Arial,Helvetica,sans-serif"><div style="display:none;max-height:0;overflow:hidden">Sua pré-inscrição chegou. Vamos transformar ideias em peças 3D?</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px"><tr><td style="padding:0 6px 22px"><img src="${root}/assets/tl-monogram-3d-icon.png" width="45" height="45" alt="Tio Lira" style="vertical-align:middle;margin-right:10px"><strong style="font-size:25px;vertical-align:middle;letter-spacing:-1px">tio lira</strong></td></tr><tr><td style="background:#344738;color:#fffaf2;padding:35px 30px;border-radius:18px 18px 0 0"><p style="font-size:11px;letter-spacing:2px;font-weight:bold;color:#eab999;margin:0 0 15px">MODELAGEM COM IA DO ZERO</p><h1 style="font-family:Georgia,serif;font-size:38px;line-height:1.08;font-weight:normal;margin:0">A sua ideia pode<br>ganhar forma.</h1></td></tr><tr><td style="background:#fffdf7;border:1px solid #e4d8c6;border-top:0;border-radius:0 0 18px 18px;padding:32px 30px"><p style="font-size:18px;font-weight:bold;margin:0 0 15px">Olá, ${first}!</p><p style="line-height:1.7;color:#526054">Recebi sua pré-inscrição. Que bom ter você aqui! Estou preparando um curso para mostrar, passo a passo, como criar modelos 3D com a ajuda da IA — mesmo para quem nunca modelou.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0e7;border-radius:12px;margin:24px 0"><tr><td style="padding:20px 22px"><p style="margin:0 0 12px;font-weight:bold;color:#344738">O que vamos explorar</p><p style="margin:0;line-height:1.8;color:#526054">✳ Principais ferramentas de criação e modelagem<br>✳ Como escrever prompts, com exemplos prontos<br>✳ Truques e ajustes do meu processo<br>✳ Um projeto ao vivo: conceber, modelar, recortar e imprimir</p></td></tr></table><p style="line-height:1.7;color:#526054">A primeira turma está planejada para depois do Carnaval. Ainda vou definir formato, datas e valor. Quando tudo estiver pronto, envio as informações para você decidir se quer participar.</p><p style="line-height:1.7;color:#526054"><strong>A pré-inscrição é gratuita</strong> e não gera cobrança nem reserva de vaga.</p><p style="margin:27px 0 0;font-family:Georgia,serif;font-size:21px;color:#a75b3c">Obrigado por querer criar comigo!</p><p style="margin:8px 0 0;color:#526054">Diego Lira · Tio Lira</p></td></tr><tr><td align="center" style="padding:24px 12px;color:#778075;font-size:12px;line-height:1.6">Fé, arte e criatividade em 3D.<br><a href="${root}/pt" style="color:#344738">tiolira.com.br</a></td></tr></table></td></tr></table></body></html>`;
 return {subject,html,text};
}

export async function registerCourseInterest(input){
 if(clean(input?.website))return {ok:true};
 const name=clean(input?.name),email=clean(input?.email).toLowerCase(),phone=clean(input?.phone);
 const digits=phone.replace(/\D/g,'');
 if(name.length<2||name.length>100)invalid('Informe seu nome completo.');
 if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))invalid('Informe um e-mail válido.');
 if(digits.length<10||digits.length>15)invalid('Informe seu telefone com DDD.');
 if(input?.consent!==true)invalid('Confirme que podemos entrar em contato sobre o curso.');
 const now=new Date().toISOString();
 const record=await updateRecord(key,current=>{
  const entries=Array.isArray(current?.entries)?current.entries:[];
  const existing=entries.find(item=>item.email===email);
  if(existing){existing.name=name;existing.phone=phone;existing.updatedAt=now;existing.welcome||={status:'pending'};}
  else entries.push({id:randomUUID(),name,email,phone,status:'new',createdAt:now,updatedAt:now,welcome:{status:'pending'}});
  return {entries};
 });
 const entry=record.entries.find(item=>item.email===email);
 if(entry)await sendCourseWelcome(entry.id).catch(()=>{});
 return {ok:true};
}

export async function sendCourseWelcome(id){
 if(!canSend())return false;
 const config=purchaseEmailConfig();if(!config)return false;
 const owner=randomUUID(),now=Date.now();
 const record=await updateRecord(key,current=>{
  const item=current?.entries?.find(entry=>entry.id===id);if(!item)return current;
  const job=item.welcome||={status:'pending'};
  if(job.status==='sent'||job.status==='review'||job.leaseUntil>now)return current;
  if(job.firstAttemptAt&&now-Date.parse(job.firstAttemptAt)>23*3600_000){job.status='review';return current;}
  job.firstAttemptAt||=new Date(now).toISOString();job.leaseUntil=now+60_000;job.owner=owner;job.status='sending';job.attempts=(job.attempts||0)+1;
  job.payload||={from:config.from,to:[item.email],...courseWelcomeMessage(item.name,config.origin)};
  item.welcome=job;return current;
 });
 const item=record?.entries?.find(entry=>entry.id===id),job=item?.welcome;
 if(job?.owner!==owner||job.status!=='sending')return false;
 const suppression=(await readRecord('email-suppressions.json'))?.data?.[createHash('sha256').update(item.email).digest('hex')];
 if(suppression){await updateRecord(key,current=>{const j=current.entries.find(entry=>entry.id===id)?.welcome;if(j?.owner===owner){j.status='cancelled';delete j.leaseUntil;}return current;});return false;}
 try{
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${config.key}`,'Content-Type':'application/json','Idempotency-Key':`course-preinscription/${id}`},body:JSON.stringify(job.payload),signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('E-mail não confirmado.');
  const result=await response.json();if(!result.id)throw Error('E-mail não confirmado.');
  await updateRecord(key,current=>{const j=current.entries.find(entry=>entry.id===id)?.welcome;if(j?.owner===owner){j.status='sent';j.providerId=result.id;j.sentAt=new Date().toISOString();delete j.leaseUntil;}return current;});return true;
 }catch{
  await updateRecord(key,current=>{const j=current.entries.find(entry=>entry.id===id)?.welcome;if(j?.owner===owner&&j.status!=='sent'){j.status='failed';delete j.leaseUntil;}return current;});return false;
 }
}

export async function runCourseWelcomeEmails(){
 if(!canSend()||!purchaseEmailConfig())return {sent:0};
 const entries=(await readRecord(key))?.data?.entries||[];let sent=0;
 for(const item of entries.filter(entry=>['pending','failed','sending'].includes(entry.welcome?.status)&&!(entry.welcome.leaseUntil>Date.now())).slice(0,5))if(await sendCourseWelcome(item.id))sent++;
 return {sent};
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
