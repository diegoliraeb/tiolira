import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {POLL_ID,pollResults,validateSuggestion} from '../lib/click-sanctis-poll-3.mjs';
import {SPONSORSHIP_GOAL_CENTS,SPONSORSHIP_MIN_CENTS,sponsorshipCandidates,normalizeSponsorshipName} from '../lib/sanctis-sponsorship.mjs';
import {readRecord,updateRecord} from './store.mjs';

const KEY='click-sanctis-sponsorship.json';
const POLL_KEY=`polls/${POLL_ID}.json`;
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const state=value=>value||{contributions:[],suggestions:[],stages:{}};

async function candidates(record){return sponsorshipCandidates(pollResults((await readRecord(POLL_KEY))?.data,null),record,process.env.ASAAS_ENVIRONMENT||'sandbox');}
export async function sponsorshipBoard(){
 const record=state((await readRecord(KEY))?.data);
 return {goalCents:SPONSORSHIP_GOAL_CENTS,minCents:SPONSORSHIP_MIN_CENTS,paymentsReady:false,candidates:await candidates(record)};
}
export async function proposeSponsorship(input){
 const name=validateSuggestion(input?.name);
 if(!name)fail('Digite o nome do santo ou da devoção.');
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
 return {...await sponsorshipBoard(),suggestions:record.suggestions};
}
export async function reviewSponsorshipSuggestion(input){
 const parsed=z.object({id:z.string().max(100),status:z.enum(['approved','rejected'])}).parse(input);
 await updateRecord(KEY,old=>{const data=state(old),item=data.suggestions.find(row=>row.id===parsed.id);if(!item)fail('Sugestão não encontrada.',404);if(item.status!=='pending')fail('Sugestão já revisada.',409);item.status=parsed.status;item.reviewedAt=new Date().toISOString();return data;});
 return adminSponsorships();
}
export async function setSponsorshipStage(input){
 const parsed=z.object({id:z.string().max(100),stage:z.enum(['open','creating','done'])}).parse(input);
 const current=await candidates(state((await readRecord(KEY))?.data)),candidate=current.find(row=>row.id===parsed.id);
 if(!candidate)fail('Santo não encontrado.',404);
 if(parsed.stage!=='open'&&!candidate.fundedAt)fail('A meta precisa ser alcançada antes de iniciar a criação.',409);
 await updateRecord(KEY,old=>{const data=state(old);data.stages[parsed.id]=parsed.stage;return data;});
 return adminSponsorships();
}
