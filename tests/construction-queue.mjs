import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=process.cwd(),failures=[],ok=(v,m)=>{if(!v)failures.push(m)};
const emitted=[];
const Codeopolis={util:{key:(x,y)=>`${x},${y}`,clamp:(v,a,b)=>Math.min(b,Math.max(a,v))},events:{emit(name,detail){emitted.push({name,detail})}},registry:new Map(),register(n,v){this.registry.set(n,v)},get(n){return this.registry.get(n)}};
const BUILDINGS=[{id:'house',name:'Housing Block',icon:'🏠',cost:180,district:'core',population:25},{id:'transit',name:'Graph Transit Hub',icon:'🚇',cost:650,district:'graphs',population:20,researchRate:10}];
const context=vm.createContext({window:{Codeopolis},Codeopolis,BUILDINGS,console,Date,Math,Number,Object,Array,Map,Set,JSON,productionRates:undefined});const run=p=>vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context,{filename:p});
run('src/game/world.js');run('src/civilization/building-registry.js');run('src/civilization/placement-model.js');Codeopolis.get('PlacementModel').install();run('src/civilization/construction-system.js');Codeopolis.get('ConstructionSystem').install();run('src/civilization/building-management.js');Codeopolis.get('BuildingManagement').install();run('src/civilization/adjacency-system.js');Codeopolis.get('AdjacencySystem').install();run('src/civilization/city-services.js');Codeopolis.get('CityServices').install();run('src/civilization/building-specializations.js');Codeopolis.get('BuildingSpecializations').install();run('src/civilization/phaser/world-adapter.js');
const World=Codeopolis.get('WorldSystem'),Adapter=Codeopolis.get('CivilizationWorldAdapter');const state={money:5000,population:100,energy:100,buildings:['house','transit'],world:{version:3,width:8,height:6,migrated:true,tiles:{},camera:{zoom:1,panX:0,panY:0},stats:{}}};const world=new World(state);
let a=world.placeBuilding('house',1,1),b=world.placeBuilding('transit',4,1);ok(a.ok&&b.ok,'two construction projects should place');let s=world.constructionSummary();ok(s.active.length===1&&s.queued.length===1,'one builder should create one active and one queued job');ok(world.constructionJobAt(1,1)?.status==='active','first project should start immediately');ok(world.constructionJobAt(4,1)?.status==='queued','second project should wait in queue');ok(world.constructionProgress(world.tile(4,1))===0,'queued project should remain at zero progress');
run('src/civilization/construction-queue-ui.js');
const Queue=Codeopolis.ConstructionQueueUI;
ok(typeof Queue.model==='function','Crew needs exact named plot/waiting and live remaining model');
if(typeof Queue.model!=='function'){console.error(failures);process.exit(1)}
const raw=JSON.stringify(state),initial=Queue.model(world,s,s.active[0].startedAt+1000);
ok(initial.busy===1&&initial.builders===1&&initial.waiting===1,'actual builder availability and waiting count');
ok(initial.jobs[0].name==='Housing Block'&&initial.jobs[0].status==='active'&&initial.jobs[0].remainingMs===s.active[0].durationMs-1000,'active exact remaining');
ok(initial.jobs[1].name==='Graph Transit Hub'&&initial.jobs[1].status==='queued'&&initial.jobs[1].position===1&&initial.jobs[1].remainingMs===null,'queued has actual position, no guessed ETA');
ok(initial.jobs[1].x===4&&initial.jobs[1].y===1&&initial.jobs[1].placedAt===world.tile(4,1).placedAt,'exact queued identity');
ok(JSON.stringify(state)===raw,'presentation calculation never mutates world');
let selected=null,closed=0,moreOpen=true;const handoff=[];const ui=Object.create(Queue.prototype);ui.world=world;
ui.host={querySelector(s){return s==='.hud-dock-open .hud-dock-more'&&moreOpen?{click(){moreOpen=false;handoff.push('collapse')}}:null}};
ui.close=()=>{closed++;handoff.push('close-crew')};const originalSelect=world.select.bind(world);
world.select=(x,y)=>{selected={x,y};handoff.push('select');return originalSelect(x,y)};
ok(!ui.review({...initial.jobs[1],placedAt:initial.jobs[1].placedAt-1})&&!selected&&!closed&&moreOpen,'stale identity cannot select or collapse More');
ok(ui.review(initial.jobs[1])&&selected.x===4&&selected.y===1&&closed===1,'explicit review selects exact live plot');
ok(handoff.join(',')==='close-crew,collapse,select'&&!moreOpen,'handoff must release expanded More before the exact ordinary inspector owns foreground');
world.setTool('road');ok(!ui.review(initial.jobs[0])&&closed===1,'review cannot hijack road edit');world.setTool('inspect');
const active=world.constructionJobAt(1,1),half=active.startedAt+Math.floor(active.durationMs/2);const halfProgress=world.constructionProgress(world.tile(1,1),half);ok(halfProgress>.45&&halfProgress<.55,'active construction should advance against its duration');ok(!world.unplaceBuilding(1,1).ok,'active construction should not be movable');
world.grantConstructionBoost(60000,'test');const boost=world.applyConstructionBoost(50000,1,1);ok(boost.ok,'earned code boost should accelerate an active project');world.updateConstruction(Date.now());s=world.constructionSummary();ok(!world.constructionJobAt(1,1),'large boost should complete the first project');const completion=emitted.filter(e=>e.name==='world:construction-complete');ok(completion.length===1&&completion[0].detail.id==='house'&&completion[0].detail.placedAt===active.enqueuedAt&&completion[0].detail.placedAt===world.tile(1,1).placedAt,'completion emits exact original construction job identity');ok(world.constructionJobAt(4,1)?.status==='active','next queued project should start when builder frees up');ok(s.boostBankMs===10000,'unused construction boost should remain banked');
const promoted=Queue.model(world,s,world.constructionJobAt(4,1).startedAt+250);
ok(promoted.jobs.length===1&&promoted.jobs[0].status==='active'&&promoted.jobs[0].placedAt===initial.jobs[1].placedAt&&promoted.jobs[0].remainingMs===world.constructionJobAt(4,1).durationMs-250,'queue promotes exact instance with actual remaining');
ok(!ui.matchesJob(initial.jobs[0],'active'),'completed job cannot spend a stale boost');
const snap=new Adapter(world,state).snapshot();ok(snap.version>=7,'renderer snapshot should retain construction metadata at v7 or newer');ok(snap.constructionSummary?.total===1,'renderer should expose construction queue summary');ok(snap.buildings.find(v=>v.id==='transit')?.construction?.status==='active','renderer should expose per-building construction status');
const serialized=JSON.parse(JSON.stringify(state)),reloaded=new World(serialized);const rs=reloaded.constructionSummary();ok(rs.total===1,'construction queue should survive save/load');ok(reloaded.constructionJobAt(4,1)?.id==='transit','reloaded queue should remain anchored to the building');
// A real offscreen finish must be retained across save/load, never inferred
// from old placed buildings or from a production/upgrade event.
ok(typeof world.recentConstructionCompletions==='function'&&typeof Queue.prototype.lookAtCompletion==='function','Missing durable recent construction completions');
if(typeof world.recentConstructionCompletions!=='function'){console.error(failures);process.exit(1)}
const finished=world.recentConstructionCompletions();
ok(finished.length===1&&finished[0].id==='house'&&finished[0].x===1&&finished[0].y===1&&finished[0].placedAt===active.enqueuedAt&&!finished[0].seen,'one actual completion, exact original identity');
const completedModel=Queue.model(world,s,Date.now());
ok(completedModel.completed.length===1&&completedModel.completed[0].name==='Housing Block'&&completedModel.unseen===1,'readable live completion and true unseen count');
ok(JSON.stringify(reloaded.recentConstructionCompletions())===JSON.stringify(finished),'completion survives cold reload');
ok(!reloaded.markConstructionCompletionSeen({...finished[0],placedAt:finished[0].placedAt+1}),'stale completion cannot acknowledge another plot');
ok(reloaded.markConstructionCompletionSeen(finished[0])&&!reloaded.markConstructionCompletionSeen(finished[0]),'only one explicit matching acknowledgement');
ok(reloaded.recentConstructionCompletions()[0].seen&&Queue.model(reloaded,reloaded.constructionSummary(),Date.now()).unseen===0,'seen record remains readable without new badge');
const oldSave=JSON.parse(JSON.stringify(state));delete oldSave.world.construction.recentCompletions;
delete oldSave.world.construction.queue[0].enqueuedAt;
const oldWorld=new World(oldSave);ok(oldWorld.recentConstructionCompletions().length===0,'do not invent history for legacy complete houses');
const restoredPending=oldWorld.constructionJobAt(4,1);ok(restoredPending?.enqueuedAt===oldWorld.tile(4,1).placedAt,'missing legacy pending timestamp restored only from exact matching saved anchor');
oldWorld.updateConstruction(restoredPending.startedAt+restoredPending.durationMs);
ok(oldWorld.recentConstructionCompletions().length===1&&oldWorld.recentConstructionCompletions()[0].id==='transit','legacy pending exact job becomes a genuine new completion on its own clock');
const boundedState={money:5000,buildings:Array(7).fill('house'),world:{version:3,width:8,height:6,migrated:true,tiles:{},camera:{},stats:{}}},bounded=new World(boundedState);
const stableWallet=boundedState.money,stableOwned=JSON.stringify(boundedState.buildings);
const saves=[];context.persist=render=>saves.push({render,state:JSON.parse(JSON.stringify(boundedState))});Codeopolis.game={world:bounded,state:boundedState};
ok(bounded.placeBuilding('house',0,0,{construction:false}).ok&&bounded.recentConstructionCompletions().length===0,'non-construction placement is not a new completion');
for(let x=1;x<=6;x++){
  ok(bounded.placeBuilding('house',x,0).ok,'paid inventory places exact queued fixture');
  const j=bounded.constructionJobAt(x,0);bounded.updateConstruction(j.startedAt+j.durationMs);
}
let recent=bounded.recentConstructionCompletions();
ok(saves.length===6&&saves.every(r=>r.render===false)&&saves.at(-1).state.world.construction.recentCompletions.length===4,'actual live completions synchronously saved exactly once each, no render');
ok(JSON.stringify(saves.at(-1).state.world.construction.recentCompletions)===JSON.stringify(recent),'cold persisted journal includes final exact completed record');
delete Codeopolis.game;delete context.persist;
ok(recent.length===4&&recent.map(r=>r.x).join(',')==='6,5,4,3','bounded newest four complete jobs, same-name rows remain distinct');
ok(boundedState.money===stableWallet&&JSON.stringify(boundedState.buildings)===stableOwned,'completion/observation never spends or grants ownership');
const stale=recent[0];ok(bounded.unplaceBuilding(stale.x,stale.y).ok,'remove real completed plot');
ok(!bounded.recentConstructionCompletions().some(r=>r.x===stale.x)&&!bounded.markConstructionCompletionSeen(stale),'removed completion cannot be acknowledged');
ok(bounded.placeBuilding('house',stale.x,stale.y,{construction:false}).ok,'place replacement');
ok(!bounded.recentConstructionCompletions().some(r=>r.x===stale.x)&&!bounded.markConstructionCompletionSeen(stale),'replacement is not the old completed job even if same name');
const staleState={money:1000,buildings:['house'],world:{version:3,width:8,height:6,migrated:true,tiles:{},camera:{},stats:{}}};
const staleWorld=new World(staleState);ok(staleWorld.placeBuilding('house',2,2).ok,'actual stale-job fixture place');
const oldJob={...staleWorld.constructionJobAt(2,2)};ok(staleWorld.cancelConstruction(2,2).ok&&staleWorld.placeBuilding('house',2,2).ok,'genuinely cancel and replace exact same-name site');
const liveJob=staleWorld.constructionJobAt(2,2);oldJob.enqueuedAt=liveJob.enqueuedAt-1;oldJob.startedAt=liveJob.startedAt-1000;
staleWorld.ensureConstructionState().queue.unshift(oldJob); // labeled stale legacy queue fixture
const staleEvents=emitted.length;
staleWorld.updateConstruction(oldJob.startedAt+oldJob.durationMs);
ok(staleWorld.tile(2,2).constructionStatus==='active'&&staleWorld.constructionJobAt(2,2)===liveJob
  &&staleWorld.ensureConstructionState().queue.length===1&&staleWorld.recentConstructionCompletions().length===0
  &&!emitted.slice(staleEvents).some(r=>r.name==='world:construction-complete'),'stale legacy same-name queue cannot commission or publish receipt/event for replacement or occupy its builder');
staleWorld.updateConstruction(liveJob.startedAt+liveJob.durationMs);
ok(staleWorld.recentConstructionCompletions().length===1&&staleWorld.recentConstructionCompletions()[0].placedAt===liveJob.enqueuedAt
  &&staleWorld.tile(2,2).constructionStatus==='complete'&&!staleWorld.constructionJobAt(2,2),'exact replacement still genuinely finishes on its own schedule');

const completeUI=Object.create(Queue.prototype);completeUI.world=bounded;completeUI.host={querySelector:()=>null};let looked=0;
completeUI.review=()=>{looked++;return true};completeUI.render=()=>{};
ok(!completeUI.lookAtCompletion(stale)&&looked===0,'stale completion cannot navigate');
const live=bounded.recentConstructionCompletions()[0];
ok(completeUI.lookAtCompletion(live)&&looked===1&&!bounded.recentConstructionCompletions()[0].seen,'deliberate look only exact live plot, not implicit mark seen');
console.log('Durable exact construction history: actual completed-only, bounded four, migration, cold, explicit acknowledgement, stale and no debit/reward');
// The directory is read-only and identity-bound, including pending sites.
run('src/civilization/city-buildings-ui.js');
const Directory=Codeopolis.CityBuildingsUI;
const directoryRaw=JSON.stringify(state);
const listings=Directory.model(world);
ok(listings.length===2&&listings.some(r=>r.id==='house'&&r.status==='complete')&&listings.some(r=>r.id==='transit'&&r.status==='active'),'directory includes completed and active exact plots');
ok(Directory.filter(listings,'construction').length===1&&Directory.filter(listings,'type:house').length===1,'status and type filters');
ok(JSON.stringify(state)===directoryRaw,'directory projection leaves saved state exact');
ok(Directory.matches(world,listings[0])&&!Directory.matches(world,{...listings[0],placedAt:listings[0].placedAt-1}),'reject stale exact plot identity');
let chosen=null,closedDirectory=0;
const directory=Object.create(Directory.prototype);directory.world=world;
directory.close=()=>closedDirectory++;directory.render=()=>{};
world.select=(x,y)=>{chosen={x,y};return originalSelect(x,y)};
const exact=listings[0];
ok(!directory.locate({...exact,placedAt:exact.placedAt+1})&&!chosen&&!closedDirectory,'stale directory action cannot close or select different instance');
ok(directory.locate(exact)&&chosen.x===exact.x&&chosen.y===exact.y&&closedDirectory===1,'valid deliberate directory selection reaches exact plot');
world.setTool('road');ok(!directory.locate(listings[1])&&closedDirectory===1,'directory cannot take ownership from road editing');world.setTool('inspect');
const sameNameState=JSON.parse(JSON.stringify(serialized)),sameNameWorld=new World(sameNameState);
sameNameState.buildings.push('house');const extra=sameNameWorld.placeBuilding('house',2,4);
ok(extra.ok,'fixture creates a genuinely queued second House');
const sameName=Directory.filter(Directory.model(sameNameWorld),'type:house');
ok(sameName.length===2&&sameName.some(r=>r.status==='complete')&&sameName.some(r=>r.status==='queued'),'same-name exact completed and queued plots remain distinct');
const queuedHouse=sameName.find(r=>r.status==='queued');ok(sameNameWorld.cancelConstruction(queuedHouse.x,queuedHouse.y).ok&&!Directory.matches(sameNameWorld,queuedHouse),'cancelled exact plot cannot be located from a stale row');
// A single exact completed site can have multiple genuine needs; count
// rows, not reasons. Use the actual storage-headroom warning formatter.
run('src/civilization/city-supply-model.js');
Codeopolis.ConceptResources={RESOURCE_DEFS:{infrastructure:{name:'Infrastructure'}}};
const records=[
 {id:'solar',x:1,y:1,tile:{buildingId:'solar',placedAt:100},def:{name:'Wind Farm'}},
 {id:'solar',x:2,y:1,tile:{buildingId:'solar',placedAt:101},def:{name:'Wind Farm'}},
 {id:'park',x:3,y:1,tile:{buildingId:'park',placedAt:102},def:{name:'Recovery Park'}},
 {id:'solar',x:4,y:1,tile:{buildingId:'solar',placedAt:103},def:{name:'Wind Farm'}},
 {id:'solar',x:5,y:1,tile:{buildingId:'solar',placedAt:104},def:{name:'Wind Farm'}}
];
const supplies={1:{state:'running',outputStorage:[{id:'infrastructure',expected:2,stored:249,capacity:250,fits:1}]},2:{state:'waiting',outputStorage:[{id:'infrastructure',expected:2,stored:250,capacity:250,fits:0}]},4:{state:'plot-paused',outputStorage:[{id:'infrastructure',expected:2,stored:250,capacity:250,fits:0}]},5:{state:'running',outputStorage:[{id:'infrastructure',expected:2,stored:250,capacity:250,fits:0}]}};
const issues={3:['No powered road connection']};const condition={3:{operating:true,needsAttention:true,health:72,status:'healthy'}};
const attentionWorld={world:{tool:{mode:'inspect'}},placedBuildings:()=>records,tile:(x,y)=>records.find(r=>r.x===x&&r.y===y)?.tile,
 buildingDef:id=>records.find(r=>r.id===id).def,constructionJobAt:x=>x===5?{status:'queued'}:null,
 buildingServiceStatus:x=>({issues:issues[x]||[]}),buildingSupplyStatus:x=>supplies[x],buildingOperationStatus:x=>condition[x]};
const attentionRows=Directory.model(attentionWorld),byX=x=>attentionRows.find(r=>r.x===x);
ok(Directory.filter(attentionRows,'attention').map(r=>r.x).sort().join(',')==='1,2,3','attention counts actual partial/full storage and maintenance, not paused or pending');
ok(byX(1).issues.some(m=>m.includes('Only 1 of 2 Infrastructure fits'))&&byX(2).issues.some(m=>m.includes('Storage full: Infrastructure')),'exact real storage warnings on distinct paid plots');
ok(byX(3).issues.some(m=>m.includes('72%'))&&byX(3).issueKinds.includes('repair'),'real maintenance condition alongside power issue');
ok(!byX(4).issues.length&&byX(4).notes.includes('Production paused')&&!byX(5).issues.length,'deliberate pause informational and unfinished plots do not report future storage');
const attentionUI=Object.create(Directory.prototype);attentionUI.world=attentionWorld;attentionUI.select={value:'attention'};attentionUI.render=()=>{};attentionUI.close=()=>{throw Error('resolved stale attention must not close')};
attentionWorld.select=()=>{throw Error('resolved stale attention must not navigate')};supplies[1]={state:'running',outputStorage:[{id:'infrastructure',expected:2,stored:248,capacity:250,fits:2}]};
ok(!attentionUI.locate(byX(1)),'resolved attention row must revalidate current exact need before Locate');
ok(typeof Directory.attentionCaption==='function','count must have compact visible and full accessible captions');
if(typeof Directory.attentionCaption==='function'){
  const zero=Directory.attentionCaption(0),one=Directory.attentionCaption(1),many=Directory.attentionCaption(125);
  ok(zero.text==='🏘️ Buildings'&&zero.aria==='Buildings','zero issues is regular Buildings entry');
  ok(one.text==='🏘️ Buildings · 1!'&&one.aria==='Buildings, 1 needs attention','compact actual singular count, full accessible reason');
  ok(many.text==='🏘️ Buildings · 125!'&&many.aria==='Buildings, 125 need attention'&&many.text.length<25,'bounded short label stays compact at large map counts');
}
console.log('Directory commissioned attention: exact storage headroom, maintenance, pause/queue exclusion and resolved stale action.');
if(failures.length){console.error('CONSTRUCTION QUEUE TESTS FAILED');for(const f of failures)console.error(' - '+f);process.exit(1)}console.log('Construction queue passed: builder slots, queuing, progress, code boosts, move protection, renderer metadata, and persistence verified.');
