import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=process.cwd(),failures=[];const ok=(c,m)=>{if(!c)failures.push(m)};
const C={util:{key:(x,y)=>`${x},${y}`,clamp:(v,a,b)=>Math.min(b,Math.max(a,v))},events:{emit(){}},registry:new Map(),register(n,v){this.registry.set(n,v)},get(n){return this.registry.get(n)}};
const BUILDINGS=[{id:'house',name:'Housing Block',icon:'🏠',cost:100,district:'core',population:30},{id:'lab',name:'Research Lab',icon:'🔬',cost:200,district:'research',researchRate:10},{id:'grid',name:'Power Grid',icon:'⚡',cost:300,district:'infrastructure',energy:10,powerSupply:40}];
const context=vm.createContext({window:{Codeopolis:C},Codeopolis:C,BUILDINGS,console,Date,Math,Number,Object,Array,Map,Set,JSON,structuredClone});const run=p=>vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context,{filename:p});
run('src/game/world.js');run('src/civilization/building-registry.js');run('src/civilization/placement-model.js');C.get('PlacementModel').install();run('src/civilization/building-management.js');C.get('BuildingManagement').install();run('src/civilization/adjacency-system.js');C.get('AdjacencySystem').install();run('src/civilization/city-services.js');C.get('CityServices').install();run('src/civilization/phaser/world-adapter.js');
const State={money:1000,population:18,energy:4,buildings:['house','lab','grid'],world:{version:3,width:7,height:5,migrated:true,tiles:{},camera:{},stats:{}}};const W=new (C.get('WorldSystem'))(State);
ok(W.placeBuilding('house',1,1,{construction:false}).ok,'house should place');ok(W.placeBuilding('lab',3,1,{construction:false}).ok,'lab should place');ok(W.placeBuilding('grid',5,1,{construction:false}).ok,'grid should place');
let summary=W.cityServiceSummary();ok(summary.powerDemand>0&&summary.powerSupply>=25,'services should compute power supply and demand');ok(summary.workerDemand>0&&summary.workers===18,'services should compute workforce demand');ok(summary.housingCapacity>=50,'housing building should add capacity');ok(summary.disconnected>=2,'non-camp buildings without roads should be disconnected');
const initialState=JSON.stringify(State);
ok(summary.roadRequiredTotal===3,'road denominator counts only road-required buildings');
ok(summary.disconnectedBuildings?.length===3,'expose exact disconnected building records');
ok(summary.disconnectedBuildings?.some(b=>b.id==='lab'&&b.name==='Research Lab'&&b.x===3&&b.y===1),'disconnected list names the exact lab and anchor');
ok(JSON.stringify(State)===initialState,'reading exact disconnected list must not mutate state');
const before=W.buildingEffects(3,1);ok(before.serviceMultiplier<1,'disconnected lab should be service constrained');ok(before.researchRate<10,'service constraints should reduce operational research output');
W.setRoad(3,2,true);W.setRoad(2,2,true);W.setRoad(1,2,true);const after=W.buildingEffects(3,1);ok(after.service.roadConnected,'road beside lab should restore road service');ok(after.serviceMultiplier>before.serviceMultiplier,'road access should improve service efficiency');
summary=W.cityServiceSummary();ok(summary.disconnected<3,'road planner should reduce disconnected building count');
ok(summary.disconnectedBuildings?.length===1&&summary.disconnectedBuildings[0].id==='grid','connected house and lab disappear; exact grid remains');
const gridProfile=W.serviceProfile(5,1);ok(gridProfile.powerSupply>=40,'infrastructure building should expose dedicated power supply');
const snap=new (C.get('CivilizationWorldAdapter'))(W,State).snapshot();const lab=snap.buildings.find(b=>b.id==='lab');ok(snap.serviceSummary&&Number.isFinite(snap.serviceSummary.powerRatio),'renderer snapshot should expose service summary');ok(lab?.service&&Number.isFinite(lab.service.efficiency),'renderer building metadata should expose service efficiency');
run('src/civilization/road-planner-ui.js');
const planner=Object.create(C.RoadPlannerUI.prototype);planner.world=W;
let gridLot=summary.disconnectedBuildings[0];
ok(planner.canStartServiceLot(gridLot),'exact disconnected lot can be planned with real legal neighbors');
ok(!planner.canStartServiceLot({...gridLot,id:'lab'}),'stale/wrong lot identity cannot start a road plan');
ok(!planner.canStartServiceLot({...gridLot,placedAt:gridLot.placedAt+1}),'different building instance cannot start a road plan');
ok(planner.roadGuideOptions(gridLot).every(c=>!W.tile(c.x,c.y)?.buildingId&&!W.tile(c.x,c.y)?.occupiedBy&&!W.tile(c.x,c.y)?.road),'guide only suggests empty neighbors');
W.setTool('building','house');
ok(!planner.canStartServiceLot(gridLot),'active paid placement cannot be displaced by a service plan');
W.setTool('inspect');
const gridRoad=planner.roadGuideOptions(gridLot)[0];
ok(gridRoad&&W.setRoad(gridRoad.x,gridRoad.y,true).ok,'real candidate road placement succeeds');
ok(!planner.canStartServiceLot(gridLot),'already connected lot cannot start a stale plan');
BUILDINGS.push({id:'camp',name:'Starter Camp',district:'core',population:12});
const campState={money:1000,population:12,energy:5,buildings:['camp','house'],world:{width:7,height:5,migrated:true}};
const campWorld=new(C.get('WorldSystem'))(campState);
campWorld.placeBuilding('camp',1,1,{construction:false});campWorld.placeBuilding('house',3,1,{construction:false});
const campSummary=campWorld.cityServiceSummary();
ok(campSummary.roadRequiredTotal===1&&campSummary.disconnected===1&&campSummary.disconnectedBuildings[0].id==='house','road-exempt camp is not a disconnected service requirement');
State.population=100;const crowded=W.cityServiceSummary();ok(crowded.housingRatio<1&&crowded.issues.includes('housing pressure'),'over-capacity population should create housing pressure');
if(failures.length){console.error('\nCITY SERVICES TESTS FAILED');for(const f of failures)console.error(' - '+f);process.exit(1)}console.log('City services passed: roads, power, workforce, housing capacity, service penalties, and renderer metadata verified.');

// The preview must run the installed production effects, not a separate
// formula or a temporary change to the live tile or economy.
run('src/progression/concept-resources.js');
run('src/progression/multi-resource-economy.js');
C.MultiResourceEconomy.install();
run('src/civilization/infrastructure-network.js');
C.InfrastructureNetwork.install();
run('src/civilization/building-operations.js');
run('src/civilization/city-supply-model.js');
run('src/civilization/city-supply-runtime.js');
run('src/civilization/city-supply-chain.js');
BUILDINGS.push({id:'park',name:'Recovery Park',district:'strings',cost:260,happiness:5});
for(const connected of [false,true]){
  const state={money:1000,population:12,energy:5,buildings:['park','grid'],world:{width:7,height:5,migrated:true}};
  const world=new (C.get('WorldSystem'))(state);
  C.game={state,world};
  const events=[];
  C.events.emit=(name)=>events.push(name);
  C.ConceptResources.ensure(state).balances={materials:10,trade:10,stability:8};
  world.placeBuilding('park',2,1,{construction:false});
  world.placeBuilding('grid',5,1,{construction:false});
  if(connected)for(let x=2;x<=5;x++)world.setRoad(x,2,true);
  C.BuildingOperations.install(state,world);
  C.CitySupplyChain.install(state,world);
  const current=world.buildingEffects(2,1), before=JSON.stringify(state), eventCount=events.length;
  const offer=C.MultiResourceEconomy.previewUpgrade(world,2,1);
  if(!offer || offer.current.happiness!==current.happiness || offer.next.level!==2)
    throw new Error('Park preview must show both live-model tier values');
  if(JSON.stringify(state)!==before || events.length!==eventCount || world.buildingLevel(2,1)!==1)
    throw new Error('Opening the quote must not mutate, emit or spend');
  if(connected ? offer.next.happiness<=current.happiness : offer.next.happiness!==current.happiness)
    throw new Error('Powered parks should gain Happiness; disconnected output can round to the same value');
  if(!world.upgradeBuilding(2,1,state).ok || world.buildingEffects(2,1).happiness!==offer.next.happiness)
    throw new Error('Dedicated purchase should produce exactly the previewed contribution');
  if(!events.includes('learning:resources-spent')||!events.includes('world:building-upgraded'))
    throw new Error('A real purchase must still publish both normal events');
  state.money=0;
  const locked=C.MultiResourceEconomy.previewUpgrade(world,2,1);
  if(!locked || locked.affordable || locked.next.level!==3 || world.buildingLevel(2,1)!==2)
    throw new Error('The preview must not disappear or upgrade when the wallet is short');
}
console.log('Park upgrade model: disconnected and powered exact Happiness, read-only quote, actual charge and wallet shortfall: OK');
