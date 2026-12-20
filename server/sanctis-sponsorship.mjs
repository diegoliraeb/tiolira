import {createHash,randomUUID} from 'node:crypto';
import {z} from 'zod';
import {validBillingDocument} from '../lib/billing-document.mjs';
import {POLL_ID,pollResults,validateSuggestion} from '../lib/click-sanctis-poll-3.mjs';
import {SPONSORSHIP_GOAL_CENTS,SPONSORSHIP_MIN_CENTS,sponsorshipCandidates,normalizeSponsorshipName,findExistingSponsorshipWork} from '../lib/sanctis-sponsorship.mjs';
import {asaas,asaasConfig,invoiceUrl,paymentsReady} from './asaas.mjs';
import {getCatalog,readRecord,updateRecord} from './store.mjs';

const KEY='click-sanctis-sponsorship.json';
const POLL_KEY=`polls/${POLL_ID}.json`;
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const state=value=>value||{contributions:[],suggestions:[],stages:{},progress:{}};
const uuid=z.string().uuid();
const sponsorSchema=z.object({requestId:uuid,candidateId:z.string().min(1).max(100),amountCents:z.number().int().min(SPONSORSHIP_MIN_CENTS).max(SPONSORSHIP_GOAL_CENTS),name:z.string().trim().min(2).max(100),email:z.email().max(254),cpfCnpj:z.string().max(30),accepted:z.literal(true)});
const revokedStates=new Set(['REFUNDED','REFUND_REQUESTED','REFUND_IN_PROGRESS','CHARGEBACK_REQUESTED','CHARGEBACK_DISPUTE','AWAITING_CHARGEBACK_REVERSAL']);
const publicPayment=row=>({id:row.id,candidateId:row.candidateId,amountCents:row.amountCents,status:row.status,paymentUrl:row.paymentUrl||null,paidAt:row.paidAt||null});

async function candidates(record){return sponsorshipCandidates(pollResults((await readRecord(POLL_KEY))?.data,null),record,asaasConfig().environment);}
async function existingWorks(){
 const {data}=await getCatalog();
 const collections=new Set(data.collections.filter(item=>item.published&&/^Click Sanctis(?:\s+[IVX]+)?$/i.test(item.name)).map(item=>item.id));
 return data.products.filter(item=>item.published&&collections.has(item.collection)).map(item=>({name:item.name,url:`/pt/produto/${item.slug}`,access:item.access}));
}
export async function sponsorshipBoard(){
 const record=state((await readRecord(KEY))?.data);
 const [rows,works]=await Promise.all([candidates(record),existingWorks()]);
 return {goalCents:SPONSORSHIP_GOAL_CENTS,minCents:SPONSORSHIP_MIN_CENTS,paymentsReady:paymentsReady(),existingWorks:works,candidates:rows.map(item=>({...item,existingWork:findExistingSponsorshipWork(item.name,works)||null}))};
}
export async function proposeSponsorship(input){
 const name=validateSuggestion(input?.name);
 if(!name)fail('Digite o nome do santo ou da devoção.');
 const work=findExistingSponsorshipWork(name,await existingWorks());
 if(work)fail(`Essa obra já existe na coleção: ${work.name}. Veja ${work.url}`,409);
 const existing=await candidates(state((await readRecord(KEY))?.data));
 if(existing.some(item=>normalizeSponsorshipName(item.name)===normalizeSponsorshipName(name)))fail('Esse nome já está na lista.',409);
 await updateRecord(KEY,old=>{
  const data=state(old),key=normalizeSponsorshipName(name);
  if(data.suggestions.some(item=>normalizeSponsorshipName(item.name)===key&&item.status!=='rejected'))fail('Essa sugestão já foi recebida.',409);
  data.suggestions.push({id:`comunidade-${randomUUID()}`,name,status:'pending',createdAt:new Date().toISOString()});return data;
 });
 return {received:true};
}
export async function adminSponsorships(){
 const record=state((await readRecord(KEY))?.data);
 return {...await sponsorshipBoard(),suggestions:record.suggestions,contributions:record.contributions.map(row=>({id:row.id,candidateId:row.candidateId,amountCents:row.amountCents,status:row.status,createdAt:row.createdAt,paidAt:row.paidAt||null,email:row.email}))};
}
export async function reviewSponsorshipSuggestion(input){
 const parsed=z.object({id:z.string().max(100),status:z.enum(['approved','rejected'])}).parse(input);
 const works=parsed.status==='approved'?await existingWorks():[];
 await updateRecord(KEY,old=>{const data=state(old),item=data.suggestions.find(row=>row.id===parsed.id);if(!item)fail('Sugestão não encontrada.',404);if(item.status!=='pending')fail('Sugestão já revisada.',409);if(findExistingSponsorshipWork(item.name,works))fail('Essa obra já existe na coleção. Rejeite a sugestão duplicada.',409);item.status=parsed.status;item.reviewedAt=new Date().toISOString();return data;});
 return adminSponsorships();
}
export async function setSponsorshipStage(input){
 const parsed=z.object({id:z.string().min(1).max(100),stage:z.enum(['open','creating','created','testing','released']),imageUrl:z.string().max(1000).default(''),releaseUrl:z.string().max(1000).default('')}).parse(input);
 const current=await candidates(state((await readRecord(KEY))?.data)),candidate=current.find(row=>row.id===parsed.id);
 if(!candidate)fail('Santo não encontrado.',404);
 if(parsed.stage!=='open'&&!candidate.fundedAt)fail('A meta precisa ser alcançada antes de iniciar a criação.',409);
 const imageUrl=parsed.imageUrl.trim(),releaseUrl=parsed.releaseUrl.trim();
 if(imageUrl){const url=new URL(imageUrl,'https://www.tiolira.com.br');if(!imageUrl.startsWith('/')||imageUrl.startsWith('//')||url.origin!=='https://www.tiolira.com.br'||url.pathname!=='/api/media'||!/^images\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(url.searchParams.get('path')||''))fail('Use uma imagem enviada pelo painel.');}
 if(['created','testing','released'].includes(parsed.stage)&&!imageUrl)fail('Envie a imagem da peça criada antes de avançar.');
 if(releaseUrl){const url=new URL(releaseUrl,'https://www.tiolira.com.br');if(releaseUrl.startsWith('//')||url.protocol!=='https:'||url.username||url.password||(!releaseUrl.startsWith('/')&&!releaseUrl.startsWith('https://')))fail('Informe um link HTTPS válido para a obra.');}
 if(parsed.stage==='released'&&!releaseUrl)fail('Informe o link da obra para marcar como liberada.');
 await updateRecord(KEY,old=>{const data=state(old);data.progress??={};data.progress[parsed.id]={stage:parsed.stage,imageUrl,releaseUrl,updatedAt:new Date().toISOString()};return data;});
 return adminSponsorships();
}

async function applySponsorshipPayment(id,payment,eventId){
 if(typeof payment?.id!=='string'||!/^pay_[\w-]+$/.test(payment.id))fail('Cobrança inválida.',502);
 return updateRecord(KEY,old=>{
  const data=state(old),row=data.contributions.find(item=>item.id===id);
  if(!row)fail('Apoio não encontrado.',404);
  if(row.environment!==asaasConfig().environment||payment.externalReference!==row.id||payment.customer!==row.customerId||(row.paymentId&&payment.id!==row.paymentId))fail('Cobrança não corresponde ao apoio.',409);
  const revoked=revokedStates.has(payment.status)||(payment.refunds||[]).some(item=>item.status!=='CANCELLED');
  if(Math.round(Number(payment.value)*100)!==row.amountCents&&!(revoked&&row.paymentId===payment.id))fail('Valor da cobrança não corresponde ao apoio.',409);
  if(eventId&&row.events?.includes(eventId))return data;
  const next=revoked?'revoked':payment.deleted?'cancelled':['CONFIRMED','RECEIVED'].includes(payment.status)?'paid':payment.status==='OVERDUE'?'overdue':'pending';
  if(row.status==='revoked')row.status='revoked';else if(row.status==='paid'&&['pending','overdue'].includes(next))row.status='paid';else row.status=next;
  row.paymentId=payment.id;row.paymentUrl=invoiceUrl(payment.invoiceUrl);row.updatedAt=new Date().toISOString();
  if(row.status==='paid'&&!row.paidAt)row.paidAt=row.updatedAt;
  if(eventId)row.events=[...(row.events||[]),eventId];return data;
 });
}

export async function startSponsorship(input){
 const parsed=sponsorSchema.parse(input),cpfCnpj=parsed.cpfCnpj.replace(/\D/g,'');
 if(!validBillingDocument(cpfCnpj))fail('CPF ou CNPJ inválido. Confira os números para gerar o Pix.');
 if(!paymentsReady())fail('O Pix está temporariamente indisponível.',503);
 const environment=asaasConfig().environment,poll=pollResults((await readRecord(POLL_KEY))?.data,null),works=await existingWorks();
 const id=randomUUID();let chosenId;
 await updateRecord(KEY,old=>{
  const data=state(old),existing=data.contributions.find(row=>row.requestId===parsed.requestId&&row.environment===environment);
  if(existing){if(existing.candidateId!==parsed.candidateId||existing.amountCents!==parsed.amountCents)fail('Este pedido já foi usado para outro apoio.',409);chosenId=existing.id;return data;}
  const candidate=sponsorshipCandidates(poll,data,environment).find(row=>row.id===parsed.candidateId);
  if(!candidate)fail('Santo não encontrado.',404);
  if(findExistingSponsorshipWork(candidate.name,works))fail('Essa obra já existe na coleção. Não é necessário apoiá-la novamente.',409);
  if(candidate.fundedAt||candidate.stage!=='open')fail('Essa meta já foi alcançada. Escolha outro santo.',409);
  chosenId=id;data.contributions.push({id,requestId:parsed.requestId,candidateId:parsed.candidateId,amountCents:parsed.amountCents,name:parsed.name,email:parsed.email,environment,status:'creating',createdAt:new Date().toISOString()});return data;
 });
 if(chosenId!==id)return publicPayment(state((await readRecord(KEY))?.data).contributions.find(row=>row.id===chosenId));
 let paymentAttempted=false;
 try{
  const ref='tiolira-sponsor:'+createHash('sha256').update(parsed.email.toLowerCase()+':'+cpfCnpj).digest('hex').slice(0,32);
  const customers=await asaas(`/customers?externalReference=${encodeURIComponent(ref)}&limit=100`);
  let customer=customers.data?.find(row=>row.externalReference===ref&&String(row.cpfCnpj||'').replace(/\D/g,'')===cpfCnpj);
  if(!customer)customer=await asaas('/customers',{method:'POST',body:{name:parsed.name,email:parsed.email,cpfCnpj,externalReference:ref,notificationDisabled:true}});
  if(!customer.id)fail('Cadastro de pagamento indisponível.',502);
  await updateRecord(KEY,old=>{old.contributions.find(row=>row.id===id).customerId=customer.id;return old;});
  const dueDate=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
  paymentAttempted=true;
  // One-off PIX payment: no /subscriptions call and no recurring cycle.
  const payment=await asaas('/payments',{method:'POST',body:{customer:customer.id,billingType:'PIX',value:parsed.amountCents/100,dueDate,externalReference:id,description:`Apoio Click Sanctis · ${sponsorshipCandidates(poll,state((await readRecord(KEY))?.data),environment).find(row=>row.id===parsed.candidateId)?.name||'Criação'}`.slice(0,500)}});
  await applySponsorshipPayment(id,payment);
 }catch(error){
  if(!paymentAttempted||error.uncertain===false)await updateRecord(KEY,old=>{const row=old.contributions.find(item=>item.id===id);if(row.status==='creating')row.status='failed';return old;});
  throw error;
 }
 return publicPayment(state((await readRecord(KEY))?.data).contributions.find(row=>row.id===id));
}

export async function sponsorshipPayment(id){
 uuid.parse(id);
 let row=state((await readRecord(KEY))?.data).contributions.find(item=>item.id===id&&item.environment===asaasConfig().environment);
 if(!row)fail('Apoio não encontrado.',404);
 if(['creating','pending','overdue'].includes(row.status)){
  const response=row.paymentId?{data:[await asaas(`/payments/${encodeURIComponent(row.paymentId)}`)]}:await asaas(`/payments?externalReference=${encodeURIComponent(row.id)}&limit=100`);
  if(response.data?.length>1)fail('Mais de uma cobrança encontrada. Contate o suporte.',409);
  if(response.data?.[0]){await applySponsorshipPayment(id,response.data[0]);row=state((await readRecord(KEY))?.data).contributions.find(item=>item.id===id);}
 }
 const result=publicPayment(row);
 if(row.paymentId&&['pending','overdue'].includes(row.status)){
  const pix=await asaas(`/payments/${encodeURIComponent(row.paymentId)}/pixQrCode`);
  result.pix={payload:String(pix.payload||'').slice(0,10000),encodedImage:typeof pix.encodedImage==='string'&&/^[A-Za-z0-9+/=]+$/.test(pix.encodedImage)&&pix.encodedImage.length<1000000?pix.encodedImage:'',expirationDate:pix.expirationDate};
 }
 return result;
}

export async function receiveSponsorshipWebhook(event){
 const paymentId=event?.payment?.id,reference=event?.payment?.externalReference;
 if(typeof paymentId!=='string'||!/^pay_[\w-]+$/.test(paymentId))return false;
 const row=state((await readRecord(KEY))?.data).contributions.find(item=>item.environment===asaasConfig().environment&&(item.paymentId===paymentId||item.id===reference));
 if(!row)return false;
 if(row.events?.includes(event.id))return true;
 await applySponsorshipPayment(row.id,await asaas(`/payments/${encodeURIComponent(paymentId)}`),event.id);
 return true;
}
