import test from 'node:test';
import assert from 'node:assert/strict';
import {sponsorshipCandidates,SPONSORSHIP_GOAL_CENTS,additionalSaints,normalizeSponsorshipName} from '../lib/sanctis-sponsorship.mjs';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {sponsorshipBoard,proposeSponsorship,adminSponsorships,reviewSponsorshipSuggestion} from '../server/sanctis-sponsorship.mjs';

const poll={results:[{id:'luzia',name:'Santa Luzia',votes:24,rank:12},{id:'rafael',name:'São Rafael Arcanjo',votes:23,rank:13}]};
const contribution=(id,candidateId,amountCents,paidAt,status='paid')=>({id,candidateId,amountCents,paidAt,status,environment:'production'});

test('only confirmed support in the current environment advances a saint to the R$ 150 goal',()=>{
 const record={suggestions:[],stages:{},contributions:[contribution('a','luzia',10000,'2026-12-18T12:00:00Z'),contribution('b','luzia',5000,'2026-12-18T12:01:00Z','pending'),contribution('c','luzia',5000,'2026-12-18T12:02:00Z','revoked'),{...contribution('d','luzia',5000,'2026-12-18T12:03:00Z'),environment:'sandbox'}]};
 const luzia=sponsorshipCandidates(poll,record,'production').find(row=>row.id==='luzia');
 assert.equal(luzia.goalCents,SPONSORSHIP_GOAL_CENTS);
 assert.equal(luzia.raisedCents,10000);
 assert.equal(luzia.fundedAt,null);
 assert.equal(luzia.queuePosition,null);
});

test('the first completed goal gets priority, including approved community suggestions',()=>{
 const record={suggestions:[{id:'comunidade-1',name:'Santa Ana',status:'approved'},{id:'comunidade-2',name:'Outra',status:'pending'}],stages:{rafael:'creating'},contributions:[contribution('a','rafael',15000,'2026-12-18T12:00:00Z'),contribution('b','luzia',15000,'2026-12-18T12:01:00Z'),contribution('c','comunidade-1',15000,'2026-12-18T12:02:00Z')]};
 const rows=sponsorshipCandidates(poll,record,'production');
 assert.equal(rows.length,59);
 assert.deepEqual(['luzia','rafael','comunidade-1'].map(id=>rows.find(row=>row.id===id).queuePosition),[2,1,3]);
 assert.equal(rows.find(row=>row.id==='rafael').stage,'creating');
 record.stages.rafael='done';
 assert.deepEqual(['luzia','rafael','comunidade-1'].map(id=>sponsorshipCandidates(poll,record,'production').find(row=>row.id===id).queuePosition),[1,null,2]);
});

test('excludes the chosen Part III saints and adds 56 distinct candidates',()=>{
 assert.equal(additionalSaints.length,56);
 assert.equal(new Set(additionalSaints.map(normalizeSponsorshipName)).size,56);
 const rows=sponsorshipCandidates(poll,null,'production');
 assert.equal(rows.length,58);
 assert.ok(rows.some(row=>row.name==='Santa Teresa de Calcutá (Madre Teresa)'));
 assert.ok(rows.some(row=>row.name==='Santa Luzia'));
 const withWinners=sponsorshipCandidates({results:[...poll.results,{id:'winner',name:'São Pedro',votes:36,rank:4},{id:'tie',name:'Nossa Senhora das Dores',votes:25,rank:10}]},null,'production');
 assert.equal(withWinners.length,58);
 assert.ok(!withWinners.some(row=>row.id==='winner'||row.id==='tie'));
});

test('new suggestions stay private until the creator approves them',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'tiolira-sponsorship-'));
 process.env.LOCAL_DATA_DIR=directory;
 try{
  const before=await sponsorshipBoard();
  assert.ok(before.candidates.length>20);
  assert.equal(before.paymentsReady,false);
  await proposeSponsorship({name:'Santa Rita Nova'});
  assert.equal((await sponsorshipBoard()).candidates.some(item=>item.name==='Santa Rita Nova'),false);
  const pending=(await adminSponsorships()).suggestions[0];
  assert.equal(pending.status,'pending');
  await reviewSponsorshipSuggestion({id:pending.id,status:'approved'});
  assert.equal((await sponsorshipBoard()).candidates.some(item=>item.name==='Santa Rita Nova'),true);
  await assert.rejects(proposeSponsorship({name:'Santa Rita Nova'}),{status:409});
 }finally{delete process.env.LOCAL_DATA_DIR;await rm(directory,{recursive:true,force:true});}
});
