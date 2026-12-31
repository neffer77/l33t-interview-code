import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const emitted=[];let focused=0,missionCompleted=0,worldJob=null,started=null,launchedLegacy=0;const C={events:{on(){},emit(n,p){emitted.push([n,p])}},InterviewReadiness:{snapshot:s=>s.mockReadiness},AgeProgression:{current:s=>({level:s.eraLevel||1})},AdaptiveChallengeSelector:{ranked:()=>[{challenge:{id:'systems-1',pattern:'systems',difficulty:'medium'}},{challenge:{id:'array-1',pattern:'array',difficulty:'medium'}}],startChallenge:()=>{launchedLegacy++;return true}},LearningCityLoop:{challengeConcepts:c=>[c.pattern].filter(Boolean),navigator:()=>null},WorldOriginMissions:{begin(_s,model){worldJob=model},completion(){missionCompleted++}},get:n=>n==='Phase44MobileCamera'?{focusSelection(){focused++}}:null,phaserCity:{game:{scene:{getScene:()=>({refresh(){}})}},campaign:{render(){}}}};
const challenges=[{id:'systems-1',pattern:'systems',district:'systems',difficulty:'medium'},{id:'array-1',pattern:'arrays',district:'arrays',difficulty:'medium'},{id:'locked',pattern:'systems',district:'systems',difficulty:'medium'}];
const ctx={window:{Codeopolis:C},console,CHALLENGES:challenges,unlocked:c=>c.id!=='locked',
  selectChallenge:id=>{started=id;if(id!=='array-1')state.current=id},persist(){},setTimeout:fn=>{fn();return 1}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/progression/interview-city-campaign.js','utf8'),ctx);const K=C.InterviewCityCampaign;
const state={eraLevel:2,money:100,solved:{keep:true},conceptMastery:{concepts:{arrays:{keep:true}}},mockReadiness:{percent:22,verifiedConcepts:1,falseMastery:0,weakest:[{id:'arrays'}],band:'Building foundations'}};
const housing={x:1,y:1,id:'house',tile:{placedAt:123},def:{name:'Housing Block',district:'core'}};
let home=housing,road=false,power=false;
const world={world:{camera:{panX:3,panY:4,zoom:1.2},selected:{x:0,y:0}},placedBuildings(){return[home,{x:3,y:2,id:'foundry',def:{name:'Array Foundry',district:'arrays'}}].filter(Boolean)},buildingOperationStatus(){return{needsAttention:false}},buildingServiceStatus(x,y){return{x,y,roadConnected:x!==1||road,powerDemand:x===1?1:0,powerConnected:x!==1||power}},citySupplySummary(){return{rows:[]}},buildingDef(){return{district:'core'}},select(x,y){this.world.selected={x,y};return this.world.selected}};
assert.equal(K.MILESTONES.length,5);let snap=K.snapshot(state,world);assert.equal(snap.completed.includes('foundation_screen'),true);assert.equal(snap.endless,false);assert.equal(snap.needs[0].kind,'infrastructure');
assert.equal(snap.needs[0].service,'power','Campaign needs expose a typed service');
assert.equal(snap.needs[1].service,'road');
assert.equal(K.start(state,world,{...snap.needs[0],challenge:challenges[2]}).ok,false,'explicit locked challenge must not open or award');
assert.equal(K.start(state,world,{...snap.needs[0],challenge:challenges[1]}).ok,false,'failed editor selection must not record a job');
assert.equal(K.ensure(state).active,null);
assert.equal(world.world.selected.x,0,'failed launch did not change the selected plot');
state.townCenterAdvancement={practiceId:'protected'};
assert.equal(K.start(state,world,snap.needs[0]).ok,false,'another active origin must not be overwritten');
assert.equal(state.townCenterAdvancement.practiceId,'protected');
delete state.townCenterAdvancement;
const rank=C.AdaptiveChallengeSelector.ranked;
C.AdaptiveChallengeSelector.ranked=(_s,_w,opts)=>opts?.ignoreAgePool?rank():[{challenge:challenges[2]}];
assert.equal(K.chooseChallenge(state,world,['systems']).id,'systems-1','an unlocked prerequisite fills an empty adaptive pool');
C.AdaptiveChallengeSelector.ranked=rank;
const advertisedSupply={...snap.needs[0],kind:'supply',title:'Earn city supplies'};
assert.equal(typeof K.previewChallenge,'function','City supply practice needs a current eligible coding-job preview');
assert.equal(K.previewChallenge(state,world,advertisedSupply)?.id,'systems-1');
vm.runInContext(fs.readFileSync('src/progression/concept-resources.js','utf8'),ctx);
const shortage={...advertisedSupply,supplyState:'shortage',resource:'materials',concepts:['systems']};
const priorState=JSON.stringify(state),priorSelection=JSON.stringify(world.world.selected);
assert.equal(K.previewChallenge(state,world,shortage)?.id,'array-1','a fresh actual resource match wins over a merely related concept');
const quote=K.previewReward(shortage,K.previewChallenge(state,world,shortage));
assert.equal(quote.resourceId,'materials');assert.equal(quote.name,'Materials');assert.equal(quote.matchesNeed,true);
const other=K.previewReward(shortage,challenges[0]);assert.equal(other.resourceId,'infrastructure');assert.equal(other.matchesNeed,false);assert.equal(other.needName,'Materials');
assert.equal(K.previewReward({kind:'repair'},challenges[0]),null,'specialist jobs retain their own previews');
assert.equal(K.previewReward(shortage,null),null);
assert.equal(JSON.stringify(state),priorState);assert.equal(JSON.stringify(world.world.selected),priorSelection);
C.AdaptiveChallengeSelector.ranked=(_s,_w,opts)=>opts?.ignoreAgePool?rank():[{challenge:challenges[0]}];
assert.equal(K.previewChallenge(state,world,shortage)?.id,'array-1','look beyond the preferred age pool for an unlocked fresh resource match');
C.AdaptiveChallengeSelector.ranked=rank;
const freshSave=state.solved;state.solved=['array-1'];
assert.equal(K.previewChallenge(state,world,shortage)?.id,'systems-1','do not chase a repeat instead of fresh interview practice');
state.solved=freshSave;

assert.equal(K.previewChallenge(state,world,{...advertisedSupply,challenge:challenges[2]}),null,'never advertise a locked explicit challenge');
const previewState=JSON.stringify(state),previewSelection=JSON.stringify(world.world.selected);
assert.equal(K.start(state,world,advertisedSupply,{expectedChallengeId:'array-1'}).ok,false,'an old preview must not silently launch a different challenge');
assert.equal(JSON.stringify(state),previewState);
assert.equal(JSON.stringify(world.world.selected),previewSelection);
const oldSolved=JSON.stringify(state.solved),oldMastery=JSON.stringify(state.conceptMastery);const start=K.start(state,world,snap.needs[0]);assert.equal(start.ok,true);assert.equal(started,'systems-1');assert.equal(launchedLegacy,0);assert.equal(state.current,'systems-1');
const firstMission=K.ensure(state).active;
assert.equal(worldJob.campaignService,'power');
assert.equal(firstMission.origin.placedAt,123);
assert.equal(K.start(state,world,snap.needs[0]).resumed,true);
assert.equal(K.ensure(state).active,firstMission);
assert.equal(K.start(state,world,{...snap.needs[0],title:'Different job'}).ok,false);assert.equal(world.world.selected.x,1);world.world.camera.panX=99;world.world.camera.zoom=2;const done=K.complete(state,world,{normalized:{challenge:{id:'systems-1'},correct:true},progressionEligible:true});assert.ok(done);assert.equal(world.world.camera.panX,99,'utility completion does not move the view before the player chooses');assert.equal(world.world.camera.zoom,2);assert.equal(world.world.selected.x,1);assert.equal(missionCompleted,1);assert.equal(focused,0);assert.equal(JSON.stringify(state.solved),oldSolved);assert.equal(JSON.stringify(state.conceptMastery),oldMastery);
const receipt=K.serviceReceipt(state,world,done);
assert.equal(receipt.connected,false);
assert.equal(receipt.canReturn,true);
assert.match(receipt.status,/No powered road connection/);
const capital=state.money;
world.world.selected={x:3,y:2};
assert.equal(K.returnToServicePlot(state,world,{expected:{...done},navigate:true}),false,'an old foreground receipt cannot retarget a newer Campaign job');
assert.equal(world.world.selected.x,3);
assert.equal(K.returnToServicePlot(state,world,{expected:done,navigate:true}),true);
assert.equal(focused,1);
assert.equal(world.world.selected.x,1);
assert.equal(state.money,capital);
assert.equal(K.serviceReceipt(state,world,done).connected,false,'looking at the plot does not connect it');
road=true;
assert.equal(K.serviceReceipt(state,world,done).connected,false,'ordinary road does not imply power');
const targetInfra={component:0,network:{buildings:[]}};
const oldService=world.buildingServiceStatus;
world.buildingServiceStatus=function(x,y){return{...oldService(x,y),infrastructure:targetInfra}};
let offer={def:{id:'solar',name:'Wind Farm'},locked:'Requires Grid Engineering'};
C.BuildingRegistry={status:(_w,_s,id)=>id==='solar'?offer:null};
assert.equal(K.serviceReceipt(state,world,done).action,'review-source');
assert.match(K.serviceReceipt(state,world,done).next,/Wind Farm.*Requires Grid Engineering/);
offer={...offer,locked:null,owned:0,affordable:false,missing:{money:20,resources:{materials:2}}};
C.ConceptResources={RESOURCE_DEFS:{materials:{name:'Materials'}}};
assert.match(K.serviceReceipt(state,world,done).next,/20 Coins.*2 Materials/);
offer={...offer,owned:1};
assert.match(K.serviceReceipt(state,world,done).next,/owned Wind Farm.*same road network/);
targetInfra.network.buildings=[{x:7,y:6,id:'solar',component:2,profile:{powerSupply:18}}];
assert.equal(K.serviceReceipt(state,world,done).action,'roads');
assert.match(K.serviceReceipt(state,world,done).next,/Wind Farm at 7, 6.*different road network/);
targetInfra.network.buildings[0].component=null;
assert.match(K.serviceReceipt(state,world,done).next,/Wind Farm at 7, 6.*no road access/);
const before=JSON.stringify(state);
const selection=JSON.stringify(world.world.selected);
let reviewed=0;
C.phaserCity.catalog={open(_tile,opts){assert.equal(opts?.reviewId,'solar');reviewed++}};
targetInfra.network.buildings=[];
assert.equal(K.actOnServicePlot(state,world,'roads'),false,'a stale Roads action cannot operate another state');
assert.equal(K.actOnServicePlot(state,world,'review-source'),true);
assert.equal(reviewed,1);
assert.equal(JSON.stringify(state),before,'review never pays or spends');
assert.equal(JSON.stringify(world.world.selected),selection,'review never selects a plot');
world.buildingServiceStatus=oldService;

power=true;
assert.equal(K.serviceReceipt(state,world,done).connected,true);
const roadDone={...done,need:{...done.need,service:'road'}};
assert.equal(K.serviceReceipt(state,world,roadDone).connected,true);
road=false;
assert.equal(K.serviceReceipt(state,world,roadDone).connected,false);
assert.equal(K.serviceReceipt(state,world,{...done,need:{kind:'readiness'}}),null);
assert.equal(K.serviceReceipt(state,world,{...done,origin:{...done.origin,placedAt:null}}).canReturn,false);
assert.equal(K.serviceReceipt(state,world,{...done,need:{kind:'infrastructure'}}).canReturn,false);
world.world.tool={mode:'road'};assert.equal(K.returnToServicePlot(state,world),false);
delete world.world.tool;
state.simCityGrowth={history:[{kind:'build',id:'house',x:1,y:1,at:124}]};
assert.equal(K.returnToServicePlot(state,world),false,'bonus plot cannot impersonate a paid origin');
delete state.simCityGrowth;
for(const replacement of [null,{...housing,x:2},{...housing,tile:{placedAt:124}}]){
  home=replacement;world.world.selected={x:3,y:2};
  assert.equal(K.returnToServicePlot(state,world),false,'no retargeting a demolished, moved or replaced plot');
  assert.equal(world.world.selected.x,3);
  assert.equal(K.serviceReceipt(state,world,done).connected,null);
}
home=housing;road=power=false;
const previous={kind:'infrastructure',title:'Power Housing Block',origin:{id:'house',x:1,y:1},concepts:['systems']};
K.ensure(state).active={need:previous,origin:previous.origin,challengeId:'locked',startedAt:99};
state.worldOriginMissions={active:{challengeId:'locked',buildingId:'house',origin:{placeName:'Not this job'}}};
assert.equal(K.start(state,world,previous).ok,false,'matching challenge alone cannot replace another origin');
state.worldOriginMissions.active.origin.placeName='Power Housing Block';
let resumed=K.start(state,world,previous);
assert.equal(resumed.ok,true);
assert.equal(resumed.mission.challengeId,'systems-1','old locked Campaign work resumes on an actual unlocked replacement');
assert.equal(resumed.mission.startedAt,99);
assert.equal(K.ensure(state).history.length,1,'repairing an old launch did not award or complete it');
K.ensure(state).active=null; state.worldOriginMissions.active=null;
state.eraLevel=5;state.mockReadiness={percent:90,verifiedConcepts:7,falseMastery:0,weakest:[{id:'graphs'}],band:'Interview ready'};snap=K.snapshot(state,world);assert.equal(snap.endless,true);assert.equal(snap.completed.length,5);assert.match(snap.needs.at(-1).title,/Endless|Advance|Repair|Connect|Power/);
// Use the second same-type building: a nickname or type match would target the first.
const secondHouse={...housing,x:4,y:5,tile:{placedAt:456}};
const previousBuildings=world.placedBuildings;
world.placedBuildings=()=>[housing,secondHouse];
const supplyRow={x:4,y:5,id:'house',name:'Housing Block',recipe:{consumer:true},state:'disconnected',missing:{}};
world.citySupplySummary=()=>({rows:[supplyRow]});
world.buildingSupplyStatus=()=>supplyRow;
const supply=K.supplyNeeds(state,world)[0];
assert.equal(supply.title,'Earn supplies for Housing Block');
assert.match(supply.reason,/residence with no road connection/);
assert.deepEqual([supply.origin.x,supply.origin.y,supply.origin.placedAt],[4,5,456]);
const legacy={...supply,title:'Restore Housing Block',supplyState:undefined};
assert.equal(K.needKey(supply),K.needKey(legacy),'a saved supply job must still be resumable');
const supplyStart=K.start(state,world,supply);
assert.equal(supplyStart.ok,true);
vm.runInContext(fs.readFileSync('src/progression/concept-resources.js','utf8'),ctx);
const supplyDone=K.complete(state,world,{normalized:{challenge:{id:supplyStart.challenge.id},correct:true},resourceId:'trade',granted:7});
assert.equal(supplyDone.codingReward?.resourceId,'trade');
assert.equal(supplyDone.codingReward?.granted,7);
assert.equal(K.rewardReceiptLabel(supplyDone),'+7 Trade earned');
const savedSupply=JSON.parse(JSON.stringify(supplyDone));
assert.equal(K.rewardReceiptLabel(savedSupply),'+7 Trade earned','persist actual reward through reload');
assert.equal(K.rewardReceiptLabel({...savedSupply,codingReward:{resourceId:'trade',granted:0}}),'0 Trade added');
assert.equal(K.rewardReceiptLabel({...savedSupply,codingReward:undefined}),'','legacy receipts must not invent grants');
assert.equal(K.rewardReceiptLabel({...savedSupply,codingReward:{resourceId:'trade',granted:-1}}),'');
assert.equal(K.rewardReceiptLabel({...savedSupply,codingReward:{resourceId:'trade',granted:null}}),'');
const secondUtility=world.buildingServiceStatus;
world.buildingServiceStatus=()=>({roadConnected:false,powerDemand:1,powerConnected:false});
assert.equal(K.serviceReceipt(state,world,supplyDone).action,'roads');
assert.equal(K.serviceReceipt(state,world,supplyDone).canReturn,true);
state.simCityGrowth={history:[{kind:'build',id:'house',x:4,y:5,at:456}]};
assert.equal(K.serviceReceipt(state,world,supplyDone).canReturn,true,'a longstanding bonus plot may itself be the original target of supply practice');
delete state.simCityGrowth;
assert.equal(K.snapshot(state,world).needs.some(n=>n.kind==='supply'),false,'completed coding is not another open supply job while the exact plot is disconnected');
world.placedBuildings=()=>[housing,{...secondHouse,tile:{placedAt:999}}];
assert.equal(K.serviceReceipt(state,world,supplyDone).canReturn,false,'an unrelated replacement at the same coordinates cannot take the receipt');
assert.equal(K.snapshot(state,world).needs.some(n=>n.kind==='supply'),true,'a replacement never inherits completed credit');
world.placedBuildings=()=>[housing,secondHouse];
world.buildingServiceStatus=()=>({roadConnected:true,powerDemand:1,powerConnected:false});
supplyRow.state='shortage';supplyRow.missing={materials:2};
assert.match(K.serviceReceipt(state,world,supplyDone).status,/Road connected.*No powered road connection/);
assert.match(K.serviceReceipt(state,world,supplyDone).next,/2 Materials/);
assert.equal(K.snapshot(state,world).needs.some(n=>n.kind==='supply'),true,'distinct shortage stays available');
// Replay the latest exact receipt against live supply status, without awarding
// again or claiming output has already occurred.
const supplyBefore=JSON.stringify(state),selectedBefore=JSON.stringify(world.world.selected);
const originalRecipe=supplyRow.recipe;
supplyRow.recipe={inputs:{materials:2},outputs:{trade:3}};
supplyRow.state='running';supplyRow.missing={};
let payoff=K.serviceReceipt(state,world,supplyDone);
assert.equal(payoff.supplyOutcome,'ready');
assert.match(payoff.next,/Supplies available.*ready for the next production cycle/i);
assert.match(payoff.next,/Recipe output: 3 Trade/);
assert.doesNotMatch(payoff.next,/produced|earned/,'forecast must not claim completed output');
supplyRow.state='waiting';
payoff=K.serviceReceipt(state,world,supplyDone);
assert.equal(payoff.supplyOutcome,'waiting');
assert.match(payoff.next,/Supplies available.*scheduled cycle/i);
supplyRow.state='paused';
payoff=K.serviceReceipt(state,world,supplyDone);
assert.equal(payoff.supplyOutcome,'paused');
assert.match(payoff.next,/production is paused/i);assert.doesNotMatch(payoff.next,/ready for/);
supplyRow.state='budget';supplyRow.budgetShort=3;
payoff=K.serviceReceipt(state,world,supplyDone);assert.equal(payoff.supplyOutcome,'budget');assert.match(payoff.next,/3 more Coins/);
supplyRow.state='shortage';supplyRow.missing={materials:2};
payoff=K.serviceReceipt(state,world,supplyDone);assert.equal(payoff.supplyOutcome,'shortage');assert.match(payoff.next,/Still needed: 2 Materials/);
world.placedBuildings=()=>[housing,{...secondHouse,tile:{placedAt:999}}];
payoff=K.serviceReceipt(state,world,supplyDone);assert.equal(payoff.supplyOutcome,'unavailable');assert.doesNotMatch(payoff.next,/Supplies available|Recipe output/);
world.placedBuildings=()=>[housing,secondHouse];supplyRow.recipe=originalRecipe;delete supplyRow.budgetShort;
assert.equal(JSON.stringify(state),supplyBefore,'receipt reads cannot grant or spend supplies');
assert.equal(JSON.stringify(world.world.selected),selectedBefore);

world.placedBuildings=previousBuildings;
world.buildingServiceStatus=secondUtility;
const src=fs.readFileSync('src/civilization/phaser/service-visuals.js','utf8'),adapter=fs.readFileSync('src/civilization/phaser/world-adapter.js','utf8'),visual=fs.readFileSync('src/civilization/phaser/interview-campaign-visuals.js','utf8'),ui=fs.readFileSync('src/progression/interview-city-campaign-ui.js','utf8');assert.match(src,/interview-city-campaign\.js/);assert.match(src,/campaignDependencies/);assert.match(adapter,/campaignSummary/);assert.match(visual,/InterviewCityCampaign\.snapshot/);assert.match(ui,/Interview campaign/);assert.ok(emitted.some(([n])=>n==='campaign:milestone-complete'));console.log('R13 interview campaign integration: ok');
// Exercise the real panel renderer with stable and changing model snapshots.
vm.runInContext(ui,ctx);
const Panel=C.InterviewCityCampaignUI;
const nodes=new Map(),makeNode=()=>({textContent:'',hidden:false,dataset:{},style:{},classList:{toggle(){}},setAttribute(){},
  querySelector(sel){return node(sel)},querySelectorAll(){return []}});
function node(sel){if(!nodes.has(sel))nodes.set(sel,makeNode());return nodes.get(sel)}
let writes=0,rows='';
Object.defineProperty(node('[data-missions]'),'innerHTML',{get:()=>rows,set:v=>{writes++;rows=v}});
const first={kind:'supply',title:'Earn supplies',reason:'Earn resources',origin:{id:'house',x:1,y:1}};
const active={kind:'readiness',title:'Current city job',reason:'Continue practice',milestoneId:'current'};
let mock={readiness:{percent:22,band:'Foundations'},milestone:{milestone:K.MILESTONES[0]},completed:[],endless:false,
  needs:[first,active],active:null,lastCompleted:null};
const source=C.InterviewCityCampaign;
C.InterviewCityCampaign={...source,snapshot:()=>mock,serviceReceipt:()=>null};
const panel=Object.assign(Object.create(Panel.prototype),{state,world,panel:makeNode(),fab:makeNode(),open:true});
panel.render();
assert.match(panel.fab.textContent,/City jobs/i,'map action describes real jobs rather than campaign percent');
assert.match(rows,/Earn supplies/);
assert.match(rows,/Suggested problem: systems-1/,'preview names the actual selectable problem in City jobs');
assert.match(rows,/data-campaign-challenge="systems-1"/);
const unchanged=writes;panel.render();assert.equal(writes,unchanged,'identical state must not replace live job buttons');
mock={...mock,active:{need:active}};panel.render();
assert.match(panel.fab.textContent,/Resume job/i);
assert.ok(rows.indexOf('Current city job')<rows.indexOf('Earn supplies'),'resume exact active job before other needs');
assert.match(rows,/Resume mission/);
assert.equal(writes,unchanged+1);
mock={...mock,lastCompleted:savedSupply};panel.render();
assert.match(node('[data-campaign-credit]').textContent,/\+7 Trade earned/);
mock={...mock,lastCompleted:{...savedSupply,codingReward:{resourceId:'trade',granted:0}}};panel.render();
assert.match(node('[data-campaign-credit]').textContent,/0 Trade added/);
mock={...mock,lastCompleted:{...savedSupply,codingReward:undefined}};panel.render();
assert.doesNotMatch(node('[data-campaign-credit]').textContent,/Trade earned|Trade added/);
C.InterviewCityCampaign=source;

// Explicit City jobs navigation controls focus and scroll; render is not a user action.
const focusCalls=[];
const doneControl={focus(opts){focusCalls.push(['done',opts.preventScroll])}};
const listBody={scrollTop:180};
const trigger={focus(opts){focusCalls.push(['trigger',opts.preventScroll])}};
const navigation=Object.assign(Object.create(Panel.prototype),{
  open:false, fab:trigger, panel:{querySelector(sel){return sel==='[data-close]'?doneControl:listBody}},
  render(){focusCalls.push(['render',this.open])}
});
assert.equal(typeof navigation.openPanel,'function','explicit City jobs opening should own focus and scroll');
navigation.openPanel();
assert.equal(navigation.open,true);assert.equal(listBody.scrollTop,0);
assert.deepEqual(focusCalls,[['render',true],['done',true]]);
listBody.scrollTop=80;navigation.openPanel();
assert.equal(listBody.scrollTop,80,'opening an already open sheet should not reset reading position');
assert.equal(focusCalls.length,2);
navigation.closePanel(false);
assert.equal(navigation.open,false);assert.deepEqual(focusCalls.at(-1),['render',false]);
navigation.openPanel();navigation.closePanel(true);
assert.deepEqual(focusCalls.slice(-2),[['render',false],['trigger',true]]);

const buildTrigger={isConnected:true,disabled:false,getClientRects:()=>[{}],focus(opts){focusCalls.push(['build',opts.preventScroll])}};
navigation.openPanel({returnFocus:buildTrigger});navigation.closePanel(true);
assert.deepEqual(focusCalls.slice(-2),[['render',false],['build',true]],'Done restores visible Build control after catalog navigation');
navigation.openPanel({returnFocus:buildTrigger});buildTrigger.isConnected=false;navigation.closePanel(true);
assert.deepEqual(focusCalls.slice(-2),[['render',false],['trigger',true]],'stale opener falls back to ordinary City jobs trigger');
navigation.openPanel();navigation.closePanel(true);
assert.deepEqual(focusCalls.slice(-2),[['render',false],['trigger',true]],'catalog opener is not retained for subsequent visits');

// A connected market consumes actual Materials each production cycle. Once the
// original coding grant is used, its shortage should offer a new learning job,
// not an already-solved job or a mismatched resource.
{
  const s={money:10,population:0,solved:[]};
  const problems=[
    {id:'materials-first',title:'First arrays',district:'arrays',difficulty:'Easy'},
    {id:'materials-next',title:'Next arrays',district:'arrays',difficulty:'Easy'},
    {id:'other-fresh',title:'Unrelated hash',district:'hash',difficulty:'Easy'}
  ];
  let roadPresent=true;
  const market={x:1,y:1,id:'market',tile:{buildingId:'market',placedAt:100,footprint:{w:1,h:1}},def:{name:'Trading Market'}};
  const w={placedBuildings:()=>[market],roadTiles:()=>roadPresent?[{x:1,y:2}]:[],
    tile:(x,y)=>x===1&&y===1?market.tile:roadPresent&&x===1&&y===2?{road:true}:null,
    neighbors:(x,y)=>[{x:x+1,y},{x:x-1,y},{x,y:y+1},{x,y:y-1}],anchorFor:(x,y)=>({x,y}),
    world:{selected:{x:0,y:0}},select(x,y){this.world.selected={x,y}}};
  const cc={events:{emit(){}},AdaptiveChallengeSelector:{ranked:()=>problems.map(challenge=>({challenge}))}};
  const context=vm.createContext({window:{Codeopolis:cc},CHALLENGES:problems,unlocked:()=>true,
    selectChallenge:id=>s.current=id});
  for(const path of ['src/progression/concept-resources.js','src/progression/coding-reward-pipeline.js','src/civilization/city-supply-model.js','src/civilization/city-supply-runtime.js','src/progression/interview-city-campaign.js'])
    vm.runInContext(fs.readFileSync(path,'utf8'),context);
  const campaign=cc.InterviewCityCampaign, resources=cc.ConceptResources, supply=cc.CitySupplyRuntime;
  const initial=campaign.supplyNeeds(s,w)[0];
  assert.equal(initial.supplyState,'shortage');assert.equal(initial.resource,'materials');
  const origin={id:'market',x:1,y:1,placedAt:100};
  assert.equal(typeof campaign.plotSupplyOffer,'function','selected operating shortage needs an exact-plot offer');
  assert.equal(campaign.plotSupplyOffer(s,w,{...origin,placedAt:101}),null,'replacement cannot inherit an old preview');
  const offer=campaign.plotSupplyOffer(s,w,origin);
  assert.equal(offer.challenge.id,'materials-first');assert.equal(offer.resource,'materials');
  assert.equal(offer.missing.materials,2);
  s.townCenterAdvancement={practiceId:'existing'};
  const blocked=campaign.plotSupplyOffer(s,w,origin);
  assert.equal(blocked.challenge,null,'another active origin must not advertise a direct launch');
  assert.equal(blocked.blockedByActive,true);
  delete s.townCenterAdvancement;
  const beforeOffer=JSON.stringify(s),beforeSelection=JSON.stringify(w.world.selected);
  assert.equal(campaign.startPlotSupply(s,w,origin,'materials-first').ok,false,'stale selection cannot start a plot job');
  assert.equal(JSON.stringify(s),beforeOffer);assert.equal(JSON.stringify(w.world.selected),beforeSelection);
  w.select(1,1);
  assert.equal(campaign.startPlotSupply(s,w,origin,'other-fresh').ok,false,'changed suggestion cannot silently start a job');
  assert.equal(s.codingRewards,undefined,'viewing a shortage and rejecting stale launch do not credit a solve');
  const first=campaign.startPlotSupply(s,w,origin,'materials-first');assert.equal(first.challenge.id,'materials-first');
  const credit=cc.CodingRewardPipeline.process(s,{challenge:first.challenge,correct:true});
  const receipt=campaign.complete(s,w,credit);assert.ok(receipt);assert.equal(receipt.codingReward.granted,8);
  s.solved.push(first.challenge.id);
  assert.equal(campaign.supplyNeeds(s,w).length,0,'sufficient balance needs no new job');
  assert.equal(campaign.plotSupplyOffer(s,w,origin),null,'no shortage CTA after enough supplies');
  for(let i=0;i<4;i++)supply.cycle(s,w);
  assert.equal(resources.balances(s).materials,0);
  assert.equal(supply.summary(s,w).rows[0].state,'shortage');
  const next=campaign.supplyNeeds(s,w)[0];
  assert.ok(next,'actual production depleted the prior reward; a fresh matching job should return');
  assert.equal(campaign.previewChallenge(s,w,next).id,'materials-next');
  assert.equal(campaign.plotSupplyOffer(s,w,origin).challenge.id,'materials-next','plot preview follows fresh recurrence');
  assert.equal(campaign.previewReward(next,campaign.previewChallenge(s,w,next)).matchesNeed,true);
  assert.equal(s.codingRewards.solves,1,'preview adds no credit');
  // The prior receipt remains intact; only a new accepted problem can pay.
  assert.equal(campaign.ensure(s).lastCompleted,receipt);
  const restored=JSON.parse(JSON.stringify(s));
  restored.solved=[]; // Legacy solve list can be incomplete; receipt still excludes its problem.
  const restoredNeed=campaign.supplyNeeds(restored,w)[0];
  assert.equal(campaign.previewChallenge(restored,w,restoredNeed).id,'materials-next');
  const second=campaign.start(s,w,next,{expectedChallengeId:'materials-next'});
  assert.equal(second.challenge.id,'materials-next');
  const newCredit=cc.CodingRewardPipeline.process(s,{challenge:second.challenge,correct:true});
  const secondReceipt=campaign.complete(s,w,newCredit);assert.equal(secondReceipt.codingReward.granted,8);
  assert.equal(s.codingRewards.solves,2);
  s.solved.push('materials-next');
  for(let i=0;i<4;i++)supply.cycle(s,w);
  assert.equal(resources.balances(s).materials,0);
  assert.equal(campaign.supplyNeeds(s,w).length,0,'no solved or mismatched practice offered after prior receipts');
  const exhausted=campaign.plotSupplyOffer(s,w,origin);
  assert.equal(exhausted.missing.materials,2);assert.equal(exhausted.challenge,null,'shortage remains visible without a fake matching job');
  roadPresent=false;
  assert.equal(campaign.plotSupplyOffer(s,w,origin),null,'disconnected plot should plan roads, not supply practice');
}

// Upgrade funding is a quote, not a purchase. A matching fresh job must
// preserve the selected identity and quote through reward, reload and return.
{
  const s={money:100,solved:[]};
  const problems=[{id:'hash',title:'Hash job',district:'hash'},{id:'array',title:'Array job',district:'arrays'}];
  const target={id:'market',x:1,y:1,tile:{buildingId:'market',placedAt:500,level:1},def:{name:'Market'}};
  const cc={events:{emit(){}},AdaptiveChallengeSelector:{ranked:()=>problems.map(challenge=>({challenge}))}};
  const context=vm.createContext({window:{Codeopolis:cc},CHALLENGES:problems,unlocked:()=>true,setInterval:()=>1,
    selectChallenge:id=>s.current=id});
  for(const path of ['src/progression/concept-resources.js','src/civilization/simcity-growth-loop.js','src/progression/multi-resource-economy.js','src/progression/coding-reward-pipeline.js','src/progression/interview-city-campaign.js'])
    vm.runInContext(fs.readFileSync(path,'utf8'),context);
  const campaign=cc.InterviewCityCampaign, resources=cc.ConceptResources;
  const w={world:{selected:{x:1,y:1},tool:{mode:'inspect'}},placedBuildings:()=>[target],
    constructionProgress:()=>1,buildingLevel:()=>target.tile.level,
    multiResourceUpgradeCost:()=>target.tile.level<3?{money:60,resources:{materials:10,trade:2}}:null,
    select(x,y){this.world.selected={x,y}}};
  resources.refund(s,{trade:2});
  const origin={id:target.id,x:1,y:1,placedAt:500};
  const offer=campaign.plotUpgradeOffer(s,w,origin);
  assert.equal(offer.challenge.id,'array');
  assert.equal(offer.missing.resources.materials,10);
  assert.equal(offer.need.fromLevel,1);
  assert.equal(campaign.plotUpgradeOffer(s,w,{...origin,placedAt:501}),null);
  const old=JSON.stringify(s);
  assert.equal(campaign.startPlotUpgrade(s,w,origin,1,'hash').ok,false);
  assert.equal(JSON.stringify(s),old);
  s.cityCrises={active:{id:'crisis'}};
  assert.equal(campaign.plotUpgradeOffer(s,w,origin).challenge,null);
  delete s.cityCrises;
  w.select(0,0);assert.equal(campaign.startPlotUpgrade(s,w,origin,1,'array').ok,false);w.select(1,1);
  const started=campaign.startPlotUpgrade(s,w,origin,1,'array');
  assert.equal(started.ok,true);
  assert.equal(s.money,100);assert.equal(resources.balances(s).materials,0);
  assert.equal(target.tile.level,1);
  const reward=cc.CodingRewardPipeline.process(s,{challenge:started.challenge,correct:true});
  const receipt=campaign.complete(s,w,reward);
  assert.equal(receipt.codingReward.granted,8);
  assert.equal(reward.upgradeFunding,true);
  assert.equal(cc.SimCityGrowthLoop.grow(s,w,reward).reason,'upgrade funding requires a separate purchase');
  assert.equal(s.simCityGrowth,undefined);
  assert.equal(campaign.complete(s,w,reward),null);
  assert.equal(target.tile.level,1);
  const restored=JSON.parse(JSON.stringify(s));
  const quote=campaign.serviceReceipt(restored,w);
  assert.equal(quote.supplyOutcome,'shortage');
  assert.match(quote.status,/2 Materials/);
  assert.equal(campaign.returnToServicePlot(restored,w),true);
  assert.equal(campaign.plotUpgradeOffer(restored,w,origin).challenge,null,'no prior job payout advertised again');
  resources.refund(restored,{materials:2});
  assert.equal(campaign.serviceReceipt(restored,w).supplyOutcome,'ready');
  assert.equal(campaign.plotUpgradeOffer(restored,w,origin),null);
  const paid=cc.MultiResourceEconomy.spend(restored,w.multiResourceUpgradeCost(),'test:purchase');
  assert.equal(paid.ok,true);assert.equal(restored.money,40);assert.equal(resources.balances(restored).materials,0);
  target.tile.level=2;
  assert.equal(campaign.serviceReceipt(restored,w).supplyOutcome,'unavailable','never silently quote a different tier');
  target.tile.level=1;target.x=3;
  assert.equal(campaign.returnToServicePlot(restored,w),false,'moved plot cannot retarget an exact old location');
  target.x=1;target.tile.placedAt=501;
  assert.equal(campaign.returnToServicePlot(restored,w),false,'replacement cannot inherit quote');
  target.tile.placedAt=500;target.tile.level=3;
  assert.equal(campaign.plotUpgradeOffer(s,w,origin),null);
  target.tile.level=1;w.constructionProgress=()=>0.5;
  assert.equal(campaign.plotUpgradeOffer(s,w,origin),null);
}

// Scope the separate-purchase marker strictly to a live exact catalog
// funding job, not ordinary practice, a paused project or mismatched judge.
{
  const cc={events:{emit(){}}};
  const ctx=vm.createContext({window:{Codeopolis:cc},setInterval:()=>1});
  for(const p of ['src/progression/concept-resources.js','src/progression/coding-reward-pipeline.js','src/civilization/simcity-growth-loop.js'])
    vm.runInContext(fs.readFileSync(p,'utf8'),ctx);
  const challenge={id:'one',district:'hash'},s={current:'one',learningCity:{active:{catalogReturn:true,challengeId:'one',requirement:{purchaseFunding:true}}}};
  const reward=cc.CodingRewardPipeline.process(s,{challenge,correct:true});
  assert.equal(reward.purchaseFunding,true);assert.ok(reward.granted>0);
  assert.equal(cc.SimCityGrowthLoop.grow(s,{},reward).reason,'purchase funding requires a separate purchase');
  s.learningCity.active.paused=true;
  assert.equal(cc.CodingRewardPipeline.process(s,{challenge,correct:true}).purchaseFunding,undefined);
  s.learningCity.active.paused=false;s.current='different';
  assert.equal(cc.CodingRewardPipeline.process(s,{challenge,correct:true}).purchaseFunding,undefined);
}

// Coin-only or mixed upgrade funding is actual direct first/Daily evidence,
// not whatever incidental concept resource the selected Python job grants.
{
  const s={money:1,solved:[],current:'other',attempts:{other:'keep'},daily:{date:new Date().toISOString().slice(0,10),progress:0,target:2,completed:false}};
  const rows=[{id:'zero',title:'Zero Coin',district:'hash',money:0},{id:'blocked',title:'Blocked Coin',district:'hash',money:200},
    {id:'pay',title:'Paying job',district:'hash',money:40},{id:'resource',title:'Material job',district:'arrays',money:80}];
  const target={id:'market',x:1,y:2,tile:{buildingId:'market',placedAt:500,level:1},def:{name:'Market'}};
  const cc={events:{emit(){}},AdaptiveChallengeSelector:{ranked:()=>rows.map(challenge=>({challenge}))}};
  const ctx=vm.createContext({window:{Codeopolis:cc},CHALLENGES:rows,unlocked:()=>true,setInterval:()=>1,
    selectChallenge:(id,origin)=>{s.current=id;s.selectionOrigin=origin}});
  for(const path of ['src/progression/concept-resources.js','src/civilization/simcity-growth-loop.js','src/progression/multi-resource-economy.js','src/progression/coding-reward-pipeline.js','src/progression/learning-city-loop.js','src/progression/interview-city-campaign.js'])
    vm.runInContext(fs.readFileSync(path,'utf8'),ctx);
  const C=cc.InterviewCityCampaign,R=cc.ConceptResources,P=cc.CodingRewardPipeline;
  const original=P.evaluate;P.evaluate=(payload,state)=>{const r=original(payload,state);if(payload.challenge.id==='blocked'){r.progressionEligible=false;r.antiGrind.progressionBlocked=true}return r};
  const w={world:{selected:{x:1,y:2},tool:{mode:'inspect'}},placedBuildings:()=>[target],constructionProgress:()=>1,
    buildingLevel:()=>target.tile.level,multiResourceUpgradeCost:()=>({money:60,resources:{materials:4,trade:2}}),select(x,y){this.world.selected={x,y}}};
  const origin={id:'market',x:1,y:2,placedAt:500};
  R.refund(s,{trade:2});
  assert.equal(C.plotUpgradeOffer(s,w,origin).challenge.id,'resource','payable spendable resource shortage takes priority');
  s.solved=['resource'];R.refund(s,{materials:4});
  let offer=C.plotUpgradeOffer(s,w,origin);
  assert.equal(offer.challenge.id,'pay','reject non-paying and progression-blocked first jobs');
  assert.equal(offer.need.resource,'money');assert.equal(offer.coinPayout.total,40);
  assert.equal(C.startPlotUpgrade(s,w,origin,1,'zero').ok,false);
  assert.equal(C.startPlotUpgrade(s,w,origin,1,'pay').ok,true);
  assert.equal(s.selectionOrigin,'campaign-upgrade');assert.equal(s.money,1);assert.equal(target.tile.level,1);
  s.worldOriginMissions={active:{challengeId:'pay',source:'campaign'}};
  assert.equal(C.cancelUpgradeFunding(s,{id:'market',x:1,y:2,placedAt:501,fromLevel:1,economyCost:{money:60}}),false);
  assert.ok(C.cancelUpgradeFunding(s));assert.equal(s.interviewCityCampaign.active,null);assert.equal(s.worldOriginMissions.active,null);
  assert.equal(s.attempts.other,'keep');
  assert.equal(C.complete(s,w,{normalized:{challenge:rows[2],correct:true},coinPayout:{base:40,daily:0,total:40}}),null);
  assert.equal(C.startPlotUpgrade(s,w,origin,1,'pay').ok,true);
  s.money=41;s.solved.push('pay');
  const receipt=C.complete(s,w,{normalized:{challenge:rows[2],correct:true},progressionEligible:true,resourceId:'trade',granted:8,coinPayout:{base:40,daily:0,total:40}});
  assert.equal(receipt.coinReward.total,40);assert.equal(receipt.coinReward.base,40);assert.equal(receipt.coinReward.daily,0);
  assert.equal(C.rewardReceiptLabel(receipt),'+40 Coins earned (mission 40 · Daily Quest 0)');
  assert.equal(s.money,41);assert.equal(target.tile.level,1);assert.match(C.serviceReceipt(s,w).status,/19 Coins/);
  assert.equal(C.complete(s,w,{normalized:{challenge:rows[2],correct:true},coinPayout:{base:40,daily:0,total:40}}),null);
  s.daily.progress=1;s.solved.push('zero');s.assemblyEditorSources={resource:'copied',zero:'copied'};
  offer=C.plotUpgradeOffer(s,w,origin);assert.equal(offer.challenge.id,'pay');assert.equal(offer.coinPayout.daily,150);
  assert.equal(C.startPlotUpgrade(s,w,origin,1,'pay').ok,true);
  s.daily.completed=true;s.money+=150;
  const daily=C.complete(s,w,{normalized:{challenge:rows[2],correct:true},progressionEligible:true,resourceId:'trade',granted:3,coinPayout:{base:0,daily:150,total:150}});
  assert.equal(daily.coinReward.daily,150);assert.match(C.rewardReceiptLabel(daily),/Daily Quest 150/);
  const cold=JSON.parse(JSON.stringify(s));assert.equal(C.serviceReceipt(cold,w).supplyOutcome,'ready');assert.equal(C.returnToServicePlot(cold,w),true);
  s.money=1;s.solved=['zero','pay','resource','blocked'];assert.equal(C.plotUpgradeOffer(s,w,origin).challenge,null,'claimed Daily cannot be repeated');
  assert.match(C.plotUpgradeOffer(s,w,origin).reason,/No eligible paying Coin job/);
  target.tile.placedAt=501;assert.equal(C.returnToServicePlot(cold,w),false);assert.equal(C.serviceReceipt(cold,w).supplyOutcome,'unavailable');
  console.log('Exact upgrade Coins: mixed resource priority, no-payout/blocked/copy filtering, actual direct first/Daily receipts, cancel/no replay, exact cold quote and stale replacement.');
}
