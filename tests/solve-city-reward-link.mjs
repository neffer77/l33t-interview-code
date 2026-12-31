import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
/* A judged pass must reach the city economy. The reward engine announced mastery, but the
   city pipeline listens for challenge:solved, which nothing emitted: solving paid credits and
   never granted a concept resource, banked a construction boost or advanced a contract. */
const ctx={window:{},console,setTimeout:()=>0,clearTimeout(){},Date,Math,JSON};ctx.window.window=ctx.window;vm.createContext(ctx);
const run=f=>vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
run('src/core/namespace.js');const C=ctx.window.Codeopolis;
for(const f of['src/progression/concept-resources.js','src/progression/coding-reward-pipeline.js','src/game/reward-engine.js','src/story/narrative.js'])run(f);
const seen=[];const emit=C.events.emit.bind(C.events);C.events.emit=(n,p)=>{seen.push({n,p});return emit(n,p)};
const state={solved:[],history:[],mastery:{},money:0,research:0,xp:0,districtXP:{},hints:0,streak:0,level:1};
C.ConceptResources.install(state);C.CodingRewardPipeline.install(state);
const world={districtTile:()=>({x:3,y:4})},engine=new(C.get('RewardEngine'))(state,world,null);
const challenge={id:'two-sum',title:'Two Sum',pattern:'Hash Map',district:'hash',diff:'Easy'};
function solve({hints=0,fails=0}={}){const before=engine.snapshot(challenge);
  state.hintsByChallenge={...(state.hintsByChallenge||{}),[challenge.id]:(state.hintsByChallenge?.[challenge.id]||0)+hints};
  const m=state.mastery[challenge.id]||{attempts:0,passes:0};m.attempts+=fails+1;m.passes++;state.mastery[challenge.id]=m;
  if(!state.solved.includes(challenge.id))state.solved.push(challenge.id);state.money+=10;state.streak++;
  state.history.unshift({id:challenge.id,passed:true});return engine.resolve(before,challenge)}
solve({hints:2,fails:1});
const solved=seen.find(e=>e.n==='challenge:solved');
assert.ok(solved,'a judged pass emits challenge:solved for the city economy');
assert.equal(solved.p.challenge.id,'two-sum');assert.equal(solved.p.correct,true);assert.equal(solved.p.firstSolve,true);
assert.equal(solved.p.hintsUsed,2,'hints taken on this challenge count against its reward');assert.equal(solved.p.attempts,2,'failed submissions before the pass count as attempts');
const rewarded=seen.find(e=>e.n==='coding:rewarded');assert.ok(rewarded,'the reward pipeline runs on a real solve');
assert.ok(rewarded.p.granted>0,'a first solve grants concept resources');
assert.ok(Object.values(state.learningResources.balances).some(v=>v>0),'the grant lands in the city resource balances');
assert.equal(state.codingRewards.solves,1);
seen.length=0;solve();const again=seen.find(e=>e.n==='challenge:solved');
assert.equal(again.p.firstSolve,false,'a re-solve is reported as a review');assert.equal(again.p.hintsUsed,0,'old hints are not charged twice');assert.equal(again.p.attempts,1);
// Use a real reward event for each mode, choosing a deterministic bonus roll so
// the secondary breakthrough sentence cannot contradict the mentor receipt.
const bonusId=Array.from({length:100},(_,i)=>'receipt-'+i).find(id=>C.util.hash(id+':1:1')%1000<195);
assert.ok(bonusId,'test must exercise a first-solve breakthrough');
const bonusChallenge={...challenge,id:bonusId};
function receipt(assisted, approachAssisted=false){
  const player={solved:[],history:[],mastery:{},money:0,research:0,level:1};
  const rewards=new(C.get('RewardEngine'))(player,world,null);
  const mentor=new(C.get('NarrativeSystem'))(player,{bestForDistrict:()=>({id:'marcus',name:'Marcus'})});
  const before=rewards.snapshot(bonusChallenge);
  player.solved.push(bonusId);
  player.history.unshift({id:bonusId,passed:true,assemblyAssisted:assisted,approachAssisted});
  const first=rewards.resolve(before,bonusChallenge);
  mentor.onMastery(first);
  const firstCopy=mentor.data.active.text;
  assert.equal(first.assisted,assisted);
  assert.ok(first.breakthrough,'real reward engine must produce the breakthrough');
  const replayBefore=rewards.snapshot(bonusChallenge);
  player.history.unshift({id:bonusId,passed:true,assemblyAssisted:assisted,approachAssisted});
  mentor.onMastery(rewards.resolve(replayBefore,bonusChallenge));
  return {first,firstCopy,replayCopy:mentor.data.active.text,money:player.money,research:player.research};
}
const assisted=receipt(true),typed=receipt(false),coached=receipt(false,true),both=receipt(true,true);
assert.match(assisted.firstCopy,/passed with help from code pieces/i);
assert.match(assisted.replayCopy,/passed with help from code pieces/i);
assert.doesNotMatch(assisted.firstCopy+' '+assisted.replayCopy,/toolkit|durable skill/i);
assert.match(assisted.first.breakthrough.text,/bonus research from this assisted solve/i);
assert.match(typed.firstCopy,/Your Python passed the tests/);
assert.doesNotMatch(typed.firstCopy,/part of your toolkit|mastered/);
assert.match(typed.replayCopy,/Good review/);
assert.match(typed.first.breakthrough.text,/bonus research from this solve/);
assert.doesNotMatch(typed.first.breakthrough.text,/mastered/);
assert.equal(assisted.first.breakthrough.researchBonus,typed.first.breakthrough.researchBonus);
assert.equal(assisted.research,typed.research);
assert.match(coached.firstCopy,/passed with approach coaching/i);
assert.match(coached.replayCopy,/passed with approach coaching/i);
assert.doesNotMatch(coached.firstCopy+' '+coached.replayCopy,/toolkit|durable skill/i);
assert.match(coached.first.breakthrough.text,/bonus research from this coached solve/i);
assert.match(both.firstCopy,/help from code pieces/i);
assert.match(both.first.breakthrough.text,/bonus research from this assisted solve/i);
assert.equal(coached.first.assisted,false,'presentation does not turn coaching into Assemble');
assert.equal(coached.first.breakthrough.researchBonus,typed.first.breakthrough.researchBonus);
assert.equal(coached.research,typed.research);
console.log('Assisted receipts credit passing Python, preserve payouts and do not claim independent skill: OK');
// The reward UI must only get the Campaign completion produced by this
// very judge event, never a receipt from a prior pass on the same challenge.
for(const need of [{kind:'infrastructure',service:'power'},{kind:'supply',supplyState:'disconnected'},{kind:'upgrade',fromLevel:1}]){
const completed={challengeId:challenge.id,need,origin:{id:'house',x:2,y:4,placedAt:17}};
state.interviewCityCampaign={lastCompleted:{...completed}};
assert.equal(solve().campaignCompletion,undefined,'a replay must not advertise a previous Campaign receipt');
const stop=C.events.on('challenge:solved', e=>{
  if(e.challenge.id===challenge.id)state.interviewCityCampaign.lastCompleted=completed;
});
assert.equal(solve().campaignCompletion,completed,'new Campaign completion belongs in the same foreground reward event');
stop();
assert.equal(solve().campaignCompletion,undefined,'the same exact Campaign receipt is not awarded twice');
}
console.log('Solve to city reward link: ok');

// Canonical coin receipt transports exact direct base and daily components;
// wallet drift and incidental event listeners are not that direct grant.
const coinPlayer={solved:[],history:[],mastery:{},money:0,research:0,level:1};
const coinChallenge={id:'coin-proof',title:'Coin proof',district:'hash',diff:'Easy',money:80};
const coinEngine=new(C.get('RewardEngine'))(coinPlayer,world,null),priorCoin=coinEngine.snapshot(coinChallenge);
coinPlayer.solved.push(coinChallenge.id);coinPlayer.money=83.5;coinPlayer.history.unshift({id:coinChallenge.id,passed:true});
seen.length=0;ctx.window.state=coinPlayer;
coinEngine.resolve(priorCoin,coinChallenge,{coinPayout:{base:80,daily:0,total:80}});
const directEvent=seen.find(e=>e.n==='challenge:solved').p;
assert.equal(directEvent.coinPayout.total,80);
assert.equal(seen.find(e=>e.n==='coding:rewarded').p.coinPayout.total,80);
const previousCoin=coinEngine.snapshot(coinChallenge);coinPlayer.history.unshift({id:coinChallenge.id,passed:true});
seen.length=0;coinPlayer.money+=150;
coinEngine.resolve(previousCoin,coinChallenge,{coinPayout:{base:0,daily:150,total:150}});
assert.equal(seen.find(e=>e.n==='coding:rewarded').p.coinPayout.daily,150);
