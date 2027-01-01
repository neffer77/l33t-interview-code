import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const emitted=[];
const challenge={id:'graph-repair',title:'Network Repair',pattern:'graph',district:'graphs'};
const locked={id:'valid-palindrome',title:'Valid Palindrome',pattern:'two_pointers',district:'twoPointers'};
const other={id:'other',title:'Ordinary Job',pattern:'stack',district:'stack'};
const tasks=[challenge,locked,other];
let selections=0,saves=0;
const C={
  events:{on(){},emit:(name,payload)=>emitted.push([name,payload])},
  AdaptiveChallengeSelector:{ranked:()=>[{challenge}],startChallenge:id=>id===challenge.id},
  LearningCityLoop:{challengeConcepts:c=>[c.pattern,c.district]},
  PopulationSimulation:{summary:()=>({population:44,jobDemand:10})},
  CitySupplyRuntime:{summary:()=>({shortage:0,disconnected:0,budget:0,running:2,rows:[1,2],budget:{net:0}})},
  WorldOriginMissions:{begin(){},completion(){}},
  game:null
};
const ctx={window:{Codeopolis:C,state:null},Date,console,setTimeout,clearTimeout,
  CHALLENGES:tasks,unlocked:c=>c!==locked,selectChallenge:id=>{selections++;if(tasks.some(c=>c.id===id&&c!==locked))ctx.window.state.current=id},
  persist:()=>{saves++}};ctx.window.window=ctx.window;vm.createContext(ctx);
vm.runInContext(fs.readFileSync('src/civilization/world-origin-missions.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('src/civilization/city-crisis-system.js','utf8'),ctx);
const R=C.CityCrisisSystem;
assert.equal(Object.keys(R.DEFINITIONS).length,5);
assert.equal(R.severityFor(50),1);assert.equal(R.severityFor(70),2);assert.equal(R.severityFor(90),3);

class World{
  constructor(state){this.state=state;this.rows=[
    {x:0,y:0,id:'solar',def:{name:'Solar Array'}},
    {x:1,y:0,id:'house',def:{name:'Housing Block'}},
    {x:2,y:0,id:'transit',def:{name:'Graph Transit Hub'}},
    {x:3,y:0,id:'lab',def:{name:'DP Research Lab'}}
  ];}
  placedBuildings(){return this.rows}
  roadTiles(){return[{x:0,y:1},{x:1,y:1}]}
  infrastructureNetwork(){return{powerRatio:.35,poweredBuildings:1,buildings:this.rows.map(b=>({x:b.x,y:b.y}))}}
  operationsSummary(){return{outages:0,degraded:0,maintenance:0}}
  citySupplySummary(){return{shortage:0,disconnected:0,budget:0,running:2,rows:[1,2],budget:{net:0}}}
  infrastructureStatus(x,y){return{powerConnected:x===0,powerRatio:.35,roadConnected:true}}
  buildingOperationStatus(){return{status:'healthy'}}
  buildingSupplyStatus(){return{state:'running',hasRecipe:true,recipe:{moneyCost:1}}}
  serviceProfile(x){return{powerDemand:x!==0?5:0,powerSupply:x===0?10:0,housingCapacity:10,workerDemand:5}}
  buildingEffects(){return{population:10,energy:10,happiness:10,moneyRate:4,researchRate:3}}
  anchorFor(x,y){return{x,y}}
  buildingDef(id){return{id,name:id,district:id==='transit'?'graphs':'core'}}
  select(x,y){this.selected={x,y}}
}
const state={money:100,current:'other',population:44,solved:['kept'],mastery:{graph:3},interviewReadiness:{score:71},tech:['graph_traversal']};ctx.window.state=state;const world=new World(state);
const p=R.pressure(state,world);assert.ok(p.scores.grid_cascade>=R.DEFINITIONS.grid_cascade.threshold);assert.equal(p.ranked[0].id,'grid_cascade');
let scan=R.scan(state,world,1000000);assert.equal(scan.active,null);scan=R.scan(state,world,1020000);assert.equal(scan.triggered,true);assert.equal(scan.active.type,'grid_cascade');assert.equal(scan.active.challengeId,challenge.id);assert.ok(scan.active.affected.length>0);
const beforeLearning=JSON.stringify({solved:state.solved,mastery:state.mastery,interviewReadiness:state.interviewReadiness,tech:state.tech});
assert.equal(R.install(state,world),true);const affected=scan.active.affected[0],status=world.buildingCrisisStatus(affected.x,affected.y);assert.ok(status.multiplier<1);const fx=world.buildingEffects(affected.x,affected.y);assert.ok(fx.energy<10);const started=R.startResolution(state,world);assert.equal(started.ok,true);assert.equal(started.challenge.id,challenge.id);
const wrong=R.resolve(state,world,{normalized:{challenge:{id:'other'},correct:true},progressionEligible:true});assert.equal(wrong,null);const record=R.resolve(state,world,{normalized:{challenge:{id:challenge.id},correct:true,source:'judge'},progressionEligible:true});assert.equal(record.status,'resolved');assert.equal(R.summary(state,world).active,null);assert.equal(JSON.stringify({solved:state.solved,mastery:state.mastery,interviewReadiness:state.interviewReadiness,tech:state.tech}),beforeLearning);
assert.ok(emitted.some(([e])=>e==='city-crisis:triggered'));assert.ok(emitted.some(([e])=>e==='city-crisis:resolved'));

// A stored ranked suggestion can be locked by the actual Code prerequisite.
const fresh={money:1000,current:other.id,solved:[challenge.id],attempts:{[challenge.id]:'my original draft'}};
ctx.window.state=fresh;
const freshWorld=new World(fresh);
C.AdaptiveChallengeSelector.ranked=()=>[{challenge:locked},{challenge:other},{challenge}];
let crisis=R.trigger(fresh,freshWorld,'supply_breakdown',90,2000000);
assert.equal(crisis.challengeId,challenge.id,'ranked locked candidate must not become the mission');
fresh.current=challenge.id;
assert.equal(R.resolve(fresh,freshWorld,{normalized:{challenge,correct:true,source:'judge'},progressionEligible:true}),null,'ordinary solve of the suggested problem before start is not a response');
fresh.current=other.id;
crisis.challengeId=locked.id; // old save from earlier versions
crisis.respondingAt=2000010;
C.WorldOriginMissions.begin(fresh,{kind:'crisis',id:crisis.origin.id,name:crisis.origin.name,
  title:crisis.icon+' '+crisis.title,challengeId:locked.id},crisis.origin.id);
assert.equal(C.WorldOriginMissions.missionCard(fresh),null,'legacy mismatched banner is hidden');
assert.equal(R.resolve(fresh,freshWorld,{normalized:{challenge:{id:locked.id},correct:true,source:'judge'},progressionEligible:true}),null);
const opened=R.startResolution(fresh,freshWorld);
assert.equal(opened.ok,true);assert.equal(opened.challenge.id,challenge.id);assert.equal(fresh.current,challenge.id);
assert.equal(fresh.attempts[challenge.id],'my original draft');
assert.equal(fresh.worldOriginMissions.active.source,'crisis');assert.equal(fresh.worldOriginMissions.active.crisisId,crisis.id);
assert.equal(C.WorldOriginMissions.missionCard(fresh).objective,challenge.title);
assert.match(C.WorldOriginMissions.missionCard(fresh).impact,/crisis/i);
assert.ok(saves>0,'response persisted');
fresh.current=other.id;
assert.equal(C.WorldOriginMissions.missionCard(fresh),null,'no crisis label on other challenge');
assert.equal(R.resolve(fresh,freshWorld,{normalized:{challenge:{id:other.id},correct:true,source:'judge'},progressionEligible:true}),null);
assert.equal(R.startResolution(fresh,freshWorld).ok,true);
assert.equal(C.WorldOriginMissions.completion(fresh,{challengeId:challenge.id,progress:1}),null,'generic learning event must not consume the crisis');
assert.equal(C.WorldOriginMissions.trainingStarted(fresh,{challenge:other}),null,'unrelated training cannot rebind crisis');
assert.equal(R.resolve(fresh,freshWorld,{normalized:{challenge:challenge,correct:true,source:'judge',assisted:true},progressionEligible:true}),null);
assert.equal(R.resolve(fresh,freshWorld,{normalized:{challenge:challenge,correct:true,source:'judge'},progressionEligible:false}),null);
assert.equal(R.resolve(fresh,freshWorld,{normalized:{correct:true,source:'judge'},progressionEligible:true}),null,'missing challenge is not a match');
assert.equal(R.stabilize(fresh,freshWorld).crisis.severity,2);
assert.equal(R.stabilize(fresh,freshWorld).crisis.severity,1);
const money=fresh.money,escalation=crisis.lastEscalatedAt;
assert.equal(R.stabilize(fresh,freshWorld).ok,false,'minimum severity must not charge');
assert.equal(fresh.money,money);assert.equal(crisis.lastEscalatedAt,escalation);
const cold=JSON.parse(JSON.stringify(fresh));ctx.window.state=cold;
const coldWorld=new World(cold);
const result=R.resolve(cold,coldWorld,{normalized:{challenge,correct:true,source:'judge'},progressionEligible:true});
assert.equal(result.id,crisis.id);assert.equal(cold.worldOriginMissions.active,null);
assert.equal(cold.worldOriginMissions.history.at(-1).crisisId,crisis.id);
assert.equal(R.resolve(cold,coldWorld,{normalized:{challenge,correct:true,source:'judge'},progressionEligible:true}),null);
assert.equal(cold.cityCrises.history.length,1);
const receipt=R.lastResolution(cold);
assert.equal(receipt.crisisId,crisis.id);assert.equal(receipt.challengeId,challenge.id);
assert.equal(receipt.challengeTitle,challenge.title);assert.equal(receipt.severity,1);
assert.equal(receipt.lossPct,28);assert.equal(receipt.affectedCount,4);
assert.equal(receipt.spilloverCount,0);
assert.deepEqual(JSON.parse(JSON.stringify(receipt)),JSON.parse(JSON.stringify(R.lastResolution(JSON.parse(JSON.stringify(cold))))));
assert.equal(R.lastResolution({cityCrises:{history:[{status:'legacy-retired'}]}}),null);
assert.equal(R.lastResolution({cityCrises:{active:{id:'new'},history:cold.cityCrises.history}}),null);
const readOnly=JSON.stringify(cold);R.lastResolution(cold);assert.equal(JSON.stringify(cold),readOnly);

const unrelated={money:300,current:other.id,learningCity:{active:{buildingId:'lab',challengeId:other.id}}};
ctx.window.state=unrelated;const unrelatedWorld=new World(unrelated);R.trigger(unrelated,unrelatedWorld,'supply_breakdown',80,3000000);
const priorSelection=selections;assert.equal(R.startResolution(unrelated,unrelatedWorld).ok,false);
assert.equal(selections,priorSelection,'do not overwrite another city job');
const noOpen={money:300,current:other.id};ctx.window.state=noOpen;const noWorld=new World(noOpen);
R.trigger(noOpen,noWorld,'grid_cascade',90,4000000);
ctx.selectChallenge=()=>{};assert.equal(R.startResolution(noOpen,noWorld).ok,false);
assert.equal(noOpen.worldOriginMissions?.active??null,null,'failed editor navigation must not create a world mission');
C.AdaptiveChallengeSelector.ranked=()=>[{challenge:locked},{challenge:other},{challenge}];
C.CodingRewardPipeline={evaluate:(_payload)=>({progressionEligible:_payload.challenge.id!==challenge.id})};
assert.equal(R.chooseChallenge(noOpen,noWorld,'grid_cascade').id,other.id,'avoid a practice-only challenge if another is eligible');
const svc=fs.readFileSync('src/civilization/phaser/service-visuals.js','utf8');
const adapter=fs.readFileSync('src/civilization/phaser/world-adapter.js','utf8');
const phase7=fs.readFileSync('src/progression/phase7-bootstrap.js','utf8');
const ui=fs.readFileSync('src/civilization/city-crisis-ui.js','utf8');
const visuals=fs.readFileSync('src/civilization/phaser/crisis-visuals.js','utf8');
for(const f of['city-crisis-system.js','city-crisis-ui.js','crisis-visuals.js'])assert.match(svc,new RegExp(f.replace('.','\\.')));
assert.match(adapter,/crisisSummary/);assert.match(adapter,/buildingCrisisStatus/);assert.match(phase7,/!C\.CityCrisisSystem/);assert.match(ui,/Resolve with coding/);assert.match(visuals,/city-crisis:resolved/);
console.log('R11 crises and disasters: ok');
// Clicking ordinary practice explicitly, even on the same problem, must not
// silently resolve a previously opened crisis. The saved crisis and draft remain.
const paused={money:300,current:other.id,attempts:{[challenge.id]:'my response draft'}};
ctx.window.state=paused;const pausedWorld=new World(paused);
const pa=R.trigger(paused,pausedWorld,'supply_breakdown',90,4000000);
ctx.selectChallenge=id=>{paused.current=id};
assert.equal(R.startResolution(paused,pausedWorld).ok,true);
const actualId=paused.current,actualChallenge=tasks.find(t=>t.id===actualId);
R.suspendResponse(paused);
assert.equal(C.WorldOriginMissions.missionCard(paused),null);
assert.equal(R.resolve(paused,pausedWorld,{normalized:{challenge:actualChallenge,correct:true,source:'judge'},progressionEligible:true}),null);
assert.equal(paused.worldOriginMissions.active.crisisId,pa.id);
assert.equal(R.startResolution(paused,pausedWorld).ok,true);
assert.equal(C.WorldOriginMissions.missionCard(paused).objective,actualChallenge.title);
assert.equal(paused.attempts[challenge.id],'my response draft');
assert.equal(R.resolve(paused,pausedWorld,{normalized:{challenge:actualChallenge,correct:true,source:'judge'},progressionEligible:true}).id,pa.id);
const damaged={current:other.id,cityCrises:{active:{id:'old',challengeId:challenge.id,icon:'⚠️',title:'Supply Chain Breakdown',origin:{id:'house'}}},worldOriginMissions:{active:{challengeId:other.id,buildingId:'house',origin:{placeName:'⚠️ Supply Chain Breakdown'}}}};
assert.equal(C.WorldOriginMissions.missionCard(damaged),null,'legacy crisis context corrupted by catalog training must remain hidden');
assert.equal(C.WorldOriginMissions.trainingStarted(damaged,{challenge}),null,'never retarget damaged crisis origin');
console.log('Separate explicit crisis response intent and stale legacy context: OK');
const drafts={money:300,current:challenge.id,attempts:{[challenge.id]:'regular draft'}};
ctx.window.state=drafts;const dw=new World(drafts);
ctx.selectChallenge=id=>{drafts.current=id};
R.trigger(drafts,dw,'supply_breakdown',90,5000000);
assert.equal(R.startResolution(drafts,dw).ok,true);
const did=drafts.current,original=drafts.attempts[did];
drafts.attempts[did]='private crisis response';
R.suspendResponse(drafts);
assert.equal(drafts.attempts[did],original,'ordinary same-ID editor recovers its own original draft');
drafts.attempts[did]='updated ordinary practice';
assert.equal(R.startResolution(drafts,dw).ok,true);
assert.equal(drafts.attempts[did],'private crisis response','explicit response restores same-ID crisis draft');
R.suspendResponse(drafts);
assert.equal(drafts.attempts[did],'updated ordinary practice','subsequent ordinary edits stay intact');
console.log('Crisis and ordinary drafts remain distinct even for the same problem: OK');
// The phone Code screen opens before deferred City modules finish loading.
// A deliberate ordinary selection must detach even in that startup window.
const coldDrafts={current:'some',attempts:{some:'crisis code'},cityCrises:{active:{id:'cold-crisis'}},
  worldOriginMissions:{active:{source:'crisis',crisisId:'cold-crisis',challengeId:'some',draftSlots:{regular:'ordinary code',response:'old response'}}},
  learningCity:{active:{catalogReturn:true,challengeId:'some'}}};
const coldCtx=vm.createContext({window:{Codeopolis:{}},state:coldDrafts,CHALLENGES:[{id:'some'}],unlocked:()=>true,persist(){},switchTab(){}});
const selectSource=fs.readFileSync('app.js','utf8').split('function selectChallenge(id,origin){')[1].split('// These tabs already exist')[0];
vm.runInContext('function selectChallenge(id,origin){'+selectSource,coldCtx);
coldCtx.selectChallenge('some');
assert.equal(coldDrafts.worldOriginMissions.active.suspended,true);
assert.equal(coldDrafts.attempts.some,'ordinary code');
assert.equal(coldDrafts.worldOriginMissions.active.draftSlots.response,'crisis code');
assert.equal(coldDrafts.learningCity.active.paused,true);
console.log('Cold Code selection before deferred City modules keeps both intents separate: OK');
damaged.worldOriginMissions.active.buildingId='academy';
damaged.worldOriginMissions.active.origin.placeId='house';
assert.equal(C.WorldOriginMissions.missionCard(damaged),null,
  'historically retargeted catalog building cannot disguise the original crisis banner');

// A background pressure scan must not silently replace a player's current
// inspector selection. The affected origin is still recorded and the crisis
// is still announced, but opening it/returning from a response is deliberate.
{
 const s={money:100,current:'other',population:40,solved:[]},w=new World(s);
 ctx.window.state=s;w.select(3,0);const before=JSON.stringify(w.selected);
 const first=R.scan(s,w,3000000);assert.equal(first.active,null);
 const event=R.scan(s,w,3020000);assert.equal(event.triggered,true);
 assert.notEqual(event.active.origin.x,3,'fixture must target another plot');
 assert.equal(JSON.stringify(w.selected),before,'background crisis must not retarget the inspected building');
 assert.equal(event.active.type,'grid_cascade');assert.ok(event.active.affected.length);
}
