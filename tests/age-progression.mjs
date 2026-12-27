import fs from'node:fs';import vm from'node:vm';import path from'node:path';
const root=process.cwd(),fail=[],ok=(v,m)=>{if(!v)fail.push(m)};const listeners={},events={on(n,f){(listeners[n]||(listeners[n]=[])).push(f)},emit(n,p){for(const f of listeners[n]||[])f(p)}};const C={events};const ctx=vm.createContext({window:{Codeopolis:C},Codeopolis:C,console,Date,Math,Number,Object,Array,Map,Set,JSON,setTimeout:()=>{}});const run=p=>vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),ctx,{filename:p});run('src/progression/concept-resources.js');run('src/progression/concept-mastery.js');run('src/progression/anti-grind.js');run('src/civilization/curriculum-districts.js');run('src/progression/age-progression.js');
const world={placedBuildings:()=>[],buildingLevel:()=>1};const fresh=()=>({eraLevel:1,learningResources:{balances:{},capacity:{},earned:{},history:[]},conceptMastery:{version:1,concepts:{},history:[]}});function setConcepts(state,levels){state.conceptMastery.concepts={};levels.forEach((lvl,i)=>{const def=C.ConceptMastery.LEVELS[lvl];state.conceptMastery.concepts['c'+i]={id:'c'+i,name:'Concept '+i,district:'materials',xp:def.xp,solves:def.solves,firstSolves:def.solves,bestQuality:1,lastSolvedAt:Date.now()}})}function setDistricts(state,ids,earned){const r=C.ConceptResources.ensure(state);for(const id of Object.keys(C.ConceptResources.RESOURCE_DEFS))r.earned[id]=0;for(const id of ids)r.earned[id]=earned}
const progressState = fresh();
const progress = () => C.AgeProgression.townshipProgress(C.AgeProgression.snapshot(progressState,world));
const counts = rows => JSON.stringify(rows.map(({id,have,need}) => [id,have,need]));
ok(counts(progress()) === JSON.stringify([['introduced',0,3],['practicing',0,2],['districts',0,2]]),
   'Town Center should show the real denominator even before any work is done');
setConcepts(progressState,[2,1]);
setDistricts(progressState,['materials'],40);
ok(counts(progress()) === JSON.stringify([['introduced',2,3],['practicing',1,2],['districts',1,2]]),
   'Partial Town Center progress should use mastery tiers and district maturity, not guessed milestones');
setConcepts(progressState,[3,2,1,1]);
setDistricts(progressState,['materials','trade'],40);
const snapshot = C.AgeProgression.snapshot(progressState,world);
const before = JSON.stringify(snapshot);
ok(counts(C.AgeProgression.townshipProgress(snapshot)) ===
   JSON.stringify([['introduced',4,3],['practicing',2,2],['districts',2,2]]),
   'Completed rows remain visible with their actual count, including a surplus');
ok(JSON.stringify(snapshot) === before && snapshot.readiness.ready,
   'The presentation does not alter readiness or spend anything');
ok(C.AgeProgression.advance(progressState,world).ok && progress().length === 0,
   'Only Age I toward Age II gets the Township preview');
ok(fs.readFileSync(path.join(root,'assets/app/town-center-age-two.png')).equals(
   fs.readFileSync(path.join(root,'docs/evidence/2026-12-12-age-two-street-fixtures/390x500-age-two.png'))),
   'Town Center preview uses the verified in-game crop, not an invented rendering');

const practiceState = fresh();
const problem = (id,pattern) => ({id,title:id,pattern,starter:'def solve(): pass',fn:'solve',public:[['()',0]]});
const credited=problem('previous-hash','Hash Map');
const solved=problem('previous-array','Array');
const locked=problem('later-graph','Graph');
const eligible=problem('fresh-stack','Stack');
practiceState.solved=[solved.id];
practiceState.conceptMastery.concepts.hash_map={id:'hash_map',name:'Hash Map',xp:25,solves:2};
const pool=[credited,solved,locked,eligible,problem('another','Queue')];
const choose = (allowed=c=>c!==locked) =>
  C.AgeProgression.townshipPractice(C.AgeProgression.snapshot(practiceState,world),practiceState,pool,allowed);
ok(choose()===eligible,'choose exactly one actually unlocked, unsolved challenge in an uncredited concept');
ok(choose(()=>false)===null,'no unlocks means no optional practice action');
practiceState.r4Construction={neighborhoodJob:{challengeId:'plot-job'}};
ok(choose()===null,'do not replace an exact neighborhood job');
delete practiceState.r4Construction.neighborhoodJob;
practiceState.worldOriginMissions={active:{challengeId:'building-job'}};
ok(choose()===null,'do not replace a world-origin job');
practiceState.worldOriginMissions.active=null;
const immutable=JSON.stringify(practiceState);
ok(choose()===eligible&&JSON.stringify(practiceState)===immutable,'recommending a problem must not grant progress or change the draft');
setConcepts(practiceState,[2,2,1]);
ok(choose()===null,'hide practice once introduced breadth is met even if another criterion is not');

const remaining=fresh();
const first=problem('two-sum','Hash Map'), second=problem('stack-check','Stack');
const sameConcept=problem('different-hash-job','Hash Map'), lateHash=problem('locked-hash','Hash Map');
const unhelpful=problem('new-tree','Tree');
remaining.solved=[first.id,second.id];
remaining.conceptMastery.concepts={
  hash_map:{id:'hash_map',name:'Hash Map',xp:19,solves:1},
  stack:{id:'stack',name:'Stack',xp:13,solves:1},
  one_pass:{id:'one_pass',name:'One Pass',xp:11,solves:1}
};
setDistricts(remaining,['materials'],40);
const nextGate=(pool,allow=()=>true)=>C.AgeProgression.townshipNextGate?.(C.AgeProgression.snapshot(remaining,world),remaining,pool,allow);
const matches=(x,kind,id)=>x?.kind===kind&&(!id||x.challenge?.id===id);
ok(matches(nextGate([lateHash,unhelpful,first,second,sameConcept],c=>c!==lateHash),'practicing',sameConcept.id),
  'after 3/3, prefer a fresh unlocked challenge that builds an introduced concept');
ok(matches(nextGate([unhelpful,second,first]),'practicing',first.id),'use a still-creditable replay closest to Practicing');
const now=Date.now();
remaining.antiGrind={recent:Array.from({length:3},()=>({id:'two_sum',concept:'hash_map',at:now}))};
ok(matches(nextGate([unhelpful,first,second]),'practicing',second.id),'never recommend a progression-blocked replay');
ok(matches(nextGate([first,unhelpful]),'districts'),'with no eligible concept job, name the real district alternative');
ok(nextGate([first,unhelpful])?.district?.maturity?.level<2,'district fallback targets one still below Level 2');
remaining.r4Construction={neighborhoodJob:{challengeId:'park'}};
ok(nextGate([sameConcept])===null,'do not displace an active city job');
delete remaining.r4Construction;
remaining.worldOriginMissions={active:{challengeId:'repair'}};
ok(nextGate([sameConcept])===null,'do not displace an active origin job');
remaining.worldOriginMissions.active=null;
const stateBefore=JSON.stringify(remaining);
ok(matches(nextGate([second]),'practicing',second.id)&&JSON.stringify(remaining)===stateBefore,'recommendation does not touch a draft, credit or replay history');
const readOnlyStatus=C.AgeProgression.snapshot(remaining,world);
const sourceHistory=remaining.ageProgression.history;
ok(matches(C.AgeProgression.townshipNextGate(readOnlyStatus,remaining,[second],()=>true),'practicing',second.id)
  &&remaining.ageProgression.history===sourceHistory,'preview must not normalize shared save records');
setDistricts(remaining,['materials','trade'],40);
ok(matches(nextGate([first,unhelpful]),'review'),'when only Practicing remains, offer a truthful review fallback');
remaining.conceptMastery.concepts.hash_map.xp=25;remaining.conceptMastery.concepts.hash_map.solves=2;
remaining.conceptMastery.concepts.stack.xp=25;remaining.conceptMastery.concepts.stack.solves=2;
ok(nextGate([sameConcept])===null,'when Age II is ready, show no competing recommendation');
setDistricts(remaining,['materials'],40);
C.ConceptResources.ensure(remaining).earned.trade=35;
const freshSet={...problem('fresh-set','Hash Set'),district:'hash'};
const lockedTrade={...problem('locked-trade','Hash Map'),district:'hash'};
const unrelated={...problem('fresh-array','Array'),district:'arrays'};
const districtState=JSON.stringify(remaining);
const districtOffer=nextGate([lockedTrade,first,unrelated,freshSet],c=>c!==lockedTrade);
ok(districtOffer?.kind==='districts'&&districtOffer.district.id==='trade'&&districtOffer.points===5
  &&districtOffer.districtChallenge?.id===freshSet.id,
  'nearest district offers an actually unlocked novel job earning its resource, not another retained answer');
ok(!nextGate([lockedTrade,first,unrelated],c=>c!==lockedTrade)?.districtChallenge,
  'without a novel eligible job, keep district inspection rather than promising a payout');
ok(JSON.stringify(remaining)===districtState,'district suggestion never grants credit or changes save');


// Later age UI uses the same exact gate data, including rows which are already satisfied.
const later=fresh(),AP=C.AgeProgression;
ok(typeof AP.laterProgress==='function','later Town Center should expose all real requirement counts');
if(AP.laterProgress){
  for(const target of [3,4,5,6]){
    later.eraLevel=target-1;later.ageProgression={level:target-1,history:[]};
    setConcepts(later,[5,4,3,2]);setDistricts(later,['materials','trade'],120);
    const view=AP.snapshot(later,world),original=JSON.stringify(view),rows=AP.laterProgress(view);
    const req=view.readiness.requirements, expected=[];
    for(const key of ['introduced','practicing','competent','proficient','mastered'])if(req[key])expected.push([key,view.readiness.mastery[key],req[key]]);
    if(req.districtCount)expected.push(['districts',view.readiness.districts.count,req.districtCount]);
    for(const [id,need] of Object.entries(req.requiredDistricts||{}))expected.push(['district:'+id,view.readiness.districts.summary[id].maturity.level,need]);
    ok(counts(rows)===JSON.stringify(expected),'Age '+target+' must retain all exact gate rows');
    ok(rows.filter(r=>r.have<r.need).length===view.readiness.missing.length,'Age '+target+' row completion must equal authoritative missing');
    ok(JSON.stringify(view)===original,'reading progress never mutates the readiness snapshot');
    setConcepts(later,[5,5,5,5,5,5,5,5]);setDistricts(later,['materials','trade','research','compute','infrastructure','stability'],260);
    const ready=AP.snapshot(later,world),done=AP.laterProgress(ready);
    ok(ready.readiness.ready && done.every(r=>r.have>=r.need) && done.some(r=>r.have>r.need),'Age '+target+' complete/surplus counts remain visible');
  }
  later.eraLevel=1;later.ageProgression={level:1,history:[]};
  ok(AP.laterProgress(AP.snapshot(later,world)).length===0,'Age II special card remains separate');
  later.eraLevel=6;later.ageProgression={level:6,history:[]};
  ok(AP.laterProgress(AP.snapshot(later,world)).length===0,'Frontier terminal state has no next progress card');
}

let state=fresh();ok(C.AgeProgression.current(state).level===1,'new saves should begin in Age I');let r=C.AgeProgression.readiness(state,world,2);ok(!r.ready,'Age II should require demonstrated learning');setConcepts(state,[2,2,1]);setDistricts(state,['materials','trade'],40);r=C.AgeProgression.readiness(state,world,2);ok(r.ready,'Age II should unlock with three introduced, two practicing, and two level-2 districts');let a=C.AgeProgression.advance(state,world);ok(a.ok&&state.eraLevel===2&&state.ageProgression.level===2,'advancing should synchronize eraLevel and persistent age state');
setConcepts(state,[3,3,2,2,2]);setDistricts(state,['materials','trade','research'],40);ok(C.AgeProgression.readiness(state,world,3).ready,'Age III should unlock from algorithm-learning breadth');ok(C.AgeProgression.advance(state,world).ok,'Age III should advance one step');ok(!C.AgeProgression.advance(state,world).ok,'Age IV should not be skippable without its systems requirements');
setConcepts(state,[4,3,3,3,2,2]);setDistricts(state,['materials','trade','research'],120);let rr=C.ConceptResources.ensure(state);rr.earned.infrastructure=40;rr.earned.stability=40;ok(C.AgeProgression.readiness(state,world,4).ready,'Age IV should require competent breadth, proficiency, mature districts, and systems/reliability foundations');ok(C.AgeProgression.advance(state,world).ok,'Age IV should advance');
setConcepts(state,[5,4,4,3,3,3,2]);setDistricts(state,['materials','trade','research','compute'],120);rr=C.ConceptResources.ensure(state);rr.earned.infrastructure=120;rr.earned.stability=40;ok(C.AgeProgression.readiness(state,world,5).ready,'Age V should require six competent concepts, three proficient, one mastered, and four mature districts');ok(C.AgeProgression.advance(state,world).ok,'Age V should advance');
setConcepts(state,[5,5,5,4,4,4,3]);setDistricts(state,['materials','trade','research','compute','infrastructure','stability'],120);ok(C.AgeProgression.readiness(state,world,6).ready,'Age VI should require six proficient concepts, three mastered, and all six mature districts');ok(C.AgeProgression.advance(state,world).ok&&state.eraLevel===6,'Frontier Engineer should be the sixth and final age');ok(C.AgeProgression.snapshot(state,world).maxed,'Age VI should report max progression');const saved=JSON.parse(JSON.stringify(state)),restored=C.AgeProgression.ensure(saved);ok(restored.level===6&&saved.eraLevel===6&&restored.history.length===5,'age and advancement history should survive save/reload');if(fail.length){console.error('AGE PROGRESSION FAILED');for(const f of fail)console.error(' - '+f);process.exit(1)}console.log('Age progression passed: mastery breadth/depth, district maturity, one-step advancement, era synchronization, Frontier cap, and persistence verified.');
