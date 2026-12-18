export const SPONSORSHIP_GOAL_CENTS=15000;
export const SPONSORSHIP_MIN_CENTS=500;

export function sponsorshipCandidates(pollResults,record,environment){
 const suggested=(record?.suggestions||[]).filter(item=>item.status==='approved').map(item=>({id:item.id,name:item.name,votes:0,rank:null,note:'Sugestão da comunidade'}));
 const contributions=(record?.contributions||[]).filter(item=>item.environment===environment&&item.status==='paid');
 const stages=record?.stages||{};
 const names=new Set();
 const rows=[...(pollResults?.results||[]),...suggested].filter(item=>{if(names.has(item.id))return false;names.add(item.id);return true;}).map(item=>{
  const payments=contributions.filter(row=>row.candidateId===item.id).sort((a,b)=>a.paidAt.localeCompare(b.paidAt)||a.id.localeCompare(b.id));
  let raisedCents=0,fundedAt=null;
  for(const payment of payments){raisedCents+=payment.amountCents;if(!fundedAt&&raisedCents>=SPONSORSHIP_GOAL_CENTS)fundedAt=payment.paidAt;}
  return {id:item.id,name:item.name,votes:item.votes||0,rank:item.rank||null,goalCents:SPONSORSHIP_GOAL_CENTS,raisedCents,fundedAt,stage:stages[item.id]||'open'};
 });
 const queue=rows.filter(row=>row.fundedAt&&row.stage!=='done').sort((a,b)=>a.fundedAt.localeCompare(b.fundedAt)||a.name.localeCompare(b.name,'pt-BR'));
 return rows.map(row=>({...row,queuePosition:queue.findIndex(item=>item.id===row.id)+1||null}));
}

export function normalizeSponsorshipName(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]/g,'');}
