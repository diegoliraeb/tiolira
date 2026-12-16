import {candidates as previousCandidates} from './click-sanctis-poll.mjs';
export const POLL_CLOSED=true;
export const POLL_CLOSED_ON='2026-12-16';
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
].map(([id,name])=>({id,name,note:'Nova opção'}));
export const candidates=[...previousCandidates.filter(c=>!selectedInPart2.has(c.id)),...newIdeas];
const keyOf=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]/g,'');
const knownAliases=new Map([
 ['santana','Sant’Ana'],['santaana','Sant’Ana'],['saopio','São Pio de Pietrelcina'],
 ['padrepio','São Pio de Pietrelcina'],['freigalvao','Santo Antônio de Sant’Anna Galvão']
]);
const smallWords=new Set(['a','as','o','os','de','da','das','do','dos','e','em']);
const spelling=new Map([['joao','João'],['jose','José'],['antonio','Antônio'],['sebastiao','Sebastião'],['cecilia','Cecília'],['lucia','Lúcia'],['fatima','Fátima'],['conceicao','Conceição'],['coracao','Coração'],['rosario','Rosário'],['terezinha','Teresinha'],['perpetuo','Perpétuo']]);
const alreadyMade=new Set(['Nossa Senhora Aparecida','São Francisco','São Francisco de Assis','Sagrado Coração','Sagrado Coração de Jesus','São Miguel Arcanjo','Santa Teresinha','Santa Teresinha do Menino Jesus','São José','São Jorge','Santo Antônio','Santa Rita','Santa Rita de Cássia','São Bento',...previousCandidates.filter(c=>selectedInPart2.has(c.id)).map(c=>c.name)].map(keyOf));
export function validateSuggestion(value){
 if(value==null||value==='')return '';
 if(typeof value!=='string')throw Object.assign(Error('Sugestão inválida.'),{status:400});
 const raw=value.normalize('NFC').replace(/\s+/g,' ').trim();
 if(!raw)return '';
 if(raw.length>65||raw.length<5||!/^([\p{L}]+[\p{L}\s’'\-.]*)$/u.test(raw))throw Object.assign(Error('Digite o nome de um santo ou devoção em até 65 caracteres.'),{status:400});
 const alias=knownAliases.get(keyOf(raw));if(alias)return alias;
 const words=raw.toLocaleLowerCase('pt-BR').split(' ');
 const display=words.map((word,i)=>i>0&&smallWords.has(word)?word:spelling.get(keyOf(word))||word.replace(/^\p{L}/u,c=>c.toLocaleUpperCase('pt-BR'))).join(' ').replace(/^Sao\b/u,'São');
 if(!/^(São|Santa|Santo|Sant[’']|Nossa Senhora|Jesus|Bom Jesus|Beato|Beata|Padre|Frei|Imaculado Coração|Menino Jesus)\b/u.test(display))throw Object.assign(Error('Comece pelo nome do santo ou da devoção. Ex.: Santa Ana.'),{status:400});
 if(/\b(?:palavrao|xingamento)\b/i.test(keyOf(display)))throw Object.assign(Error('Confira o nome sugerido.'),{status:400});
 return display;
}
function allCandidates(state){return [...candidates,...(state?.suggestedCandidates||[])];}
export function addBallot(state,voter,choices,suggestion='',now=new Date().toISOString()){
 const ballots=state?.ballots||{};if(ballots[voter])return state;
 const current=allCandidates(state),known=new Map(current.map(c=>[keyOf(c.name),c]));
 if(!Array.isArray(choices)||new Set(choices).size!==choices.length||choices.some(id=>!current.some(c=>c.id===id)))throw Object.assign(Error('Escolha nomes diferentes da lista.'),{status:400});
 const proposed=validateSuggestion(suggestion);
 let suggestedCandidates=state?.suggestedCandidates||[];
 let suggestionId='';
 if(proposed){
  const key=keyOf(proposed);
  if(alreadyMade.has(key))throw Object.assign(Error('Essa obra já faz parte do Click Sanctis. Escolha outra sugestão.'),{status:400});
  const existing=known.get(key);
  if(existing)suggestionId=existing.id;
  else{
   if(suggestedCandidates.length>=150)throw Object.assign(Error('As sugestões estão temporariamente completas. Escolha um nome da lista.'),{status:400});
   suggestionId='sug-'+key;
   suggestedCandidates=[...suggestedCandidates,{id:suggestionId,name:proposed,note:'Sugestão da comunidade'}];
  }
 }
 const selected=[...choices,...(suggestionId?[suggestionId]:[])];
 if(selected.length<1||selected.length>MAX_CHOICES||new Set(selected).size!==selected.length)throw Object.assign(Error('Escolha de 1 a 5 nomes diferentes, contando a sugestão.'),{status:400});
 return {ballots:{...ballots,[voter]:{choices:selected.sort(),at:now}},suggestedCandidates};
}
export function pollResults(state,voter){
 const list=allCandidates(state),ballots=Object.values(state?.ballots||{}),counts=Object.fromEntries(list.map(c=>[c.id,0]));
 for(const b of ballots)for(const id of b.choices)if(id in counts)counts[id]++;
 const sorted=list.map(c=>({...c,votes:counts[c.id]})).sort((a,b)=>b.votes-a.votes||a.name.localeCompare(b.name,'pt-BR'));
 const rows=sorted.map(c=>({...c,rank:c.votes?1+sorted.filter(other=>other.votes>c.votes).length:null}));
 const cutoff=rows[9]?.votes||0;
 return {closed:POLL_CLOSED,closedOn:POLL_CLOSED_ON,pollId:POLL_ID,totalVoters:ballots.length,totalVotes:Object.values(counts).reduce((a,b)=>a+b,0),candidates:list,results:rows,selected:state?.ballots?.[voter]?.choices||[],cutoffTie:cutoff>0&&rows[10]?.votes===cutoff,updatedAt:new Date().toISOString()};
}
