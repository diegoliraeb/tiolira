import test from 'node:test';
import assert from 'node:assert/strict';
import {candidates,validateSuggestion,addBallot,pollResults} from '../lib/click-sanctis-poll-3.mjs';
test('part 3 has the thirty names left from the earlier poll and ten fresh options',()=>{
 assert.equal(candidates.length,40);
 assert.equal(new Set(candidates.map(c=>c.id)).size,40);
 assert.ok(candidates.some(c=>c.name==='Sant’Ana'));
 assert.ok(!candidates.some(c=>c.name==='Nossa Senhora de Fátima'));
});
test('community suggestion enters the ballot immediately and receives later votes',()=>{
 const first=addBallot(null,'first',['santana'],'sao joao de Deus');
 const one=pollResults(first,'first');
 const newSaint=one.candidates.find(c=>c.id==='sug-saojoaodedeus');
 assert.equal(newSaint.name,'São João de Deus');
 assert.equal(newSaint.note,'Sugestão da comunidade');
 assert.equal(one.totalVotes,2);
 const second=addBallot(first,'second',[newSaint.id]);
 const two=pollResults(second,'second');
 assert.equal(two.results.find(c=>c.id===newSaint.id).votes,2);
 assert.equal(two.candidates.filter(c=>c.id===newSaint.id).length,1);
 assert.equal(addBallot(second,'first',['rosario'],'Santa Outra'),second);
});
test('existing saint suggestion reuses its candidate and spelling',()=>{
 const state=addBallot(null,'first',[],'Santa Ana');
 const result=pollResults(state,'first');
 assert.deepEqual(result.selected,['santana']);
 assert.equal(result.candidates.length,40);
 assert.equal(validateSuggestion('sao joao de Deus'),'São João de Deus');
});
test('reject more than five, duplicate, already created or malformed names',()=>{
 assert.throws(()=>addBallot(null,'a',candidates.slice(0,5).map(c=>c.id),'Santa Nova'),{status:400});
 assert.throws(()=>addBallot(null,'a',['santana'],'Santa Ana'),{status:400});
 assert.throws(()=>addBallot(null,'a',[],'Nossa Senhora de Fátima'),{status:400});
 assert.throws(()=>addBallot(null,'a',[],'São <script>'),{status:400});
 assert.throws(()=>addBallot(null,'a',[],'um nome qualquer'),{status:400});
});
