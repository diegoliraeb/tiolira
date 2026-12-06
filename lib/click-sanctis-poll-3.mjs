import {candidates as previousCandidates} from './click-sanctis-poll.mjs';
export const POLL_ID='click-sanctis-parte-3';
export const POLL_PATH='/pt/enquete-click-sanctis-3';
export const MAX_CHOICES=5;
const selectedInPart2=new Set(['fatima','gracas','guadalupe','carlo-acutis','imaculado-coracao','jesus-misericordioso','gabriel','desatadora','dulce','expedito']);
const newIdeas=[
 ['rosario','Nossa Senhora do Rosário'],
 ['maria-madalena','Santa Maria Madalena'],
 ['catarina-sena','Santa Catarina de Sena'],
 ['joao-bosco','São João Bosco'],
 ['anchieta','São José de Anchieta'],
 ['maximiliano-kolbe','São Maximiliano Kolbe'],
 ['bernadete','Santa Bernadete'],
 ['filomena','Santa Filomena'],
 ['martinho-porres','São Martinho de Porres'],
 ['tomas-aquino','São Tomás de Aquino']
].map(([id,name])=>({id,name,note:'Nova sugestão'}));
export const candidates=[...previousCandidates.filter(c=>!selectedInPart2.has(c.id)),...newIdeas];
const candidateIds=new Set(candidates.map(c=>c.id));
export function validateChoices(choices){
 if(!Array.isArray(choices)||choices.length<1||choices.length>MAX_CHOICES||new Set(choices).size!==choices.length||choices.some(id=>!candidateIds.has(id)))throw Object.assign(Error('Escolha de 1 a 5 nomes diferentes da lista.'),{status:400});
 return [...choices].sort();
}
export function validateSuggestion(value){
 if(value==null||value==='')return '';
 if(typeof value!=='string')throw Object.assign(Error('Sugestão inválida.'),{status:400});
 const cleaned=value.replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
 if(cleaned.length>100)throw Object.assign(Error('A sugestão deve ter até 100 caracteres.'),{status:400});
 return cleaned;
}
export function addBallot(state,voter,choices,suggestion='',now=new Date().toISOString()){
 const valid=validateChoices(choices),cleaned=validateSuggestion(suggestion),ballots=state?.ballots||{};
 if(ballots[voter])return state;
 return {ballots:{...ballots,[voter]:{choices:valid,suggestion:cleaned,at:now}}};
}
export function pollResults(state,voter){
 const ballots=Object.values(state?.ballots||{}),counts=Object.fromEntries(candidates.map(c=>[c.id,0]));
 for(const b of ballots)for(const id of b.choices)if(id in counts)counts[id]++;
 const sorted=candidates.map(c=>({...c,votes:counts[c.id]})).sort((a,b)=>b.votes-a.votes||a.name.localeCompare(b.name,'pt-BR'));
 const rows=sorted.map(c=>({...c,rank:c.votes?1+sorted.filter(other=>other.votes>c.votes).length:null}));
 const cutoff=rows[9]?.votes||0;
 return {closed:false,pollId:POLL_ID,totalVoters:ballots.length,totalVotes:Object.values(counts).reduce((a,b)=>a+b,0),results:rows,selected:state?.ballots?.[voter]?.choices||[],cutoffTie:cutoff>0&&rows[10]?.votes===cutoff,updatedAt:new Date().toISOString()};
}
