export const SPONSORSHIP_GOAL_CENTS=15000;
export const SPONSORSHIP_MIN_CENTS=500;
export const additionalSaints=[
 'Santa Teresa de Calcutá (Madre Teresa)',
 'São João Evangelista','São Mateus','São Marcos','São Lucas','Santo André',
 'São Tiago Maior','São Tiago Menor','São Filipe Apóstolo','São Bartolomeu',
 'São Simão Apóstolo','São Matias','São Tomé Apóstolo','São Lourenço',
 'Santo Estêvão','São Cosme','São Damião','São Brás','São Nicolau',
 'São Valentim','São Camilo de Lellis','São Vicente de Paulo',
 'São João Maria Vianney','São Domingos de Gusmão','São Inácio de Loyola',
 'São Francisco de Sales','São Francisco de Paula','São Martinho de Tours',
 'São Patrício','São Charbel','São José Operário','Santa Helena',
 'Santa Verônica','Santa Brígida da Suécia','Santa Joana d’Arc',
 'Santa Teresa de Jesus dos Andes','Santa Gemma Galgani',
 'Santa Gianna Beretta Molla','Santa Teresa Benedita da Cruz',
 'Santa Isabel de Portugal','Santa Isabel da Hungria','Santa Zélia Martin',
 'São Luís Martin','Nossa Senhora das Mercês','Nossa Senhora da Piedade',
 'São Jerônimo','São Gregório Magno','Santo Agostinho','Santo Ambrósio',
 'São Tomás More','São João XXIII','São Paulo VI',
 'Santa Catarina de Alexandria','Santa Hildegarda de Bingen',
 'Santa Escolástica','Santa Inês','Santa Perpétua'
];

export function sponsorshipCandidates(pollResults,record,environment){
 const extras=additionalSaints.map(name=>({id:`extra-${normalizeSponsorshipName(name)}`,name,votes:0,rank:null}));
 const suggested=(record?.suggestions||[]).filter(item=>item.status==='approved').map(item=>({id:item.id,name:item.name,votes:0,rank:null,note:'Sugestão da comunidade'}));
 const contributions=(record?.contributions||[]).filter(item=>item.environment===environment&&item.status==='paid');
 const stages=record?.stages||{};
 const progress=record?.progress||{};
 const names=new Set();
 const rows=[...(pollResults?.results||[]).filter(item=>!item.rank||item.rank>10),...extras,...suggested].filter(item=>{const key=normalizeSponsorshipName(item.name);if(names.has(key))return false;names.add(key);return true;}).map(item=>{
  const payments=contributions.filter(row=>row.candidateId===item.id).sort((a,b)=>a.paidAt.localeCompare(b.paidAt)||a.id.localeCompare(b.id));
  let raisedCents=0,fundedAt=null;
  for(const payment of payments){raisedCents+=payment.amountCents;if(!fundedAt&&raisedCents>=SPONSORSHIP_GOAL_CENTS)fundedAt=payment.paidAt;}
  const detail=progress[item.id]||{},legacy=stages[item.id]||'open';
  return {id:item.id,name:item.name,votes:item.votes||0,rank:item.rank||null,goalCents:SPONSORSHIP_GOAL_CENTS,raisedCents,fundedAt,stage:detail.stage||(legacy==='done'?'released':legacy),imageUrl:detail.imageUrl||'',releaseUrl:detail.releaseUrl||''};
 });
 const queue=rows.filter(row=>row.fundedAt&&row.stage!=='released').sort((a,b)=>a.fundedAt.localeCompare(b.fundedAt)||a.name.localeCompare(b.name,'pt-BR'));
 return rows.map(row=>({...row,queuePosition:queue.findIndex(item=>item.id===row.id)+1||null})).sort((a,b)=>
  Number(b.stage==='released')-Number(a.stage==='released')||
  b.raisedCents-a.raisedCents||
  Number(Boolean(b.imageUrl))-Number(Boolean(a.imageUrl))||
  (a.rank??Infinity)-(b.rank??Infinity)||
  a.name.localeCompare(b.name,'pt-BR')
 );
}

export function normalizeSponsorshipName(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]/g,'');}

const existingNameAliases=new Map([
 ['santarita','santaritadecassia'],
 ['madreteresa','madreteresadecalcuta'],
 ['santateresadecalcuta','madreteresadecalcuta'],
 ['sagradocoracao','sagradocoracaodejesus'],
 ['saofrancisco','saofranciscodeassis'],
 ['santadulce','santadulcedospobres'],
 ['saopio','saopiodepietrelcina'],
 ['nossasenhoradeaparecida','nossasenhoraaparecida'],
]);
export function sponsorshipWorkKey(value){
 const name=String(value||'').split(/\s*[·|-]\s*Click Sanctis\b/i)[0].replace(/\s*\([^)]*\)\s*$/,'');
 const key=normalizeSponsorshipName(name);
 return existingNameAliases.get(key)||key;
}
export function findExistingSponsorshipWork(name,works){
 const key=sponsorshipWorkKey(name);
 return key?works.find(work=>sponsorshipWorkKey(work.name)===key):undefined;
}
