import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=process.cwd(),failures=[];const ok=(c,m)=>{if(!c)failures.push(m)};
const C={util:{key:(x,y)=>`${x},${y}`,clamp:(v,a,b)=>Math.min(b,Math.max(a,v))},events:{emit(){}},registry:new Map(),register(n,v){this.registry.set(n,v)},get(n){return this.registry.get(n)}};
const BUILDINGS=[{id:'house',name:'Housing Block',icon:'🏠',cost:100,district:'core',population:30},{id:'lab',name:'Research Lab',icon:'🔬',cost:200,district:'research',researchRate:10},{id:'grid',name:'Power Grid',icon:'⚡',cost:300,district:'infrastructure',energy:10,powerSupply:40}];
const context=vm.createContext({window:{Codeopolis:C},Codeopolis:C,BUILDINGS,console,Date,Math,Number,Object,Array,Map,Set,JSON,structuredClone});const run=p=>vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context,{filename:p});
run('src/game/world.js');run('src/civilization/building-registry.js');run('src/civilization/placement-model.js');C.get('PlacementModel').install();run('src/civilization/building-management.js');C.get('BuildingManagement').install();run('src/civilization/adjacency-system.js');C.get('AdjacencySystem').install();run('src/civilization/city-services.js');C.get('CityServices').install();run('src/civilization/phaser/world-adapter.js');
const State={money:1000,population:18,energy:4,buildings:['house','lab','grid'],world:{version:3,width:7,height:5,migrated:true,tiles:{},camera:{},stats:{}}};const W=new (C.get('WorldSystem'))(State);
ok(W.placeBuilding('house',1,1,{construction:false}).ok,'house should place');ok(W.placeBuilding('lab',3,1,{construction:false}).ok,'lab should place');ok(W.placeBuilding('grid',5,1,{construction:false}).ok,'grid should place');
let summary=W.cityServiceSummary();ok(summary.powerDemand>0&&summary.powerSupply>=25,'services should compute power supply and demand');ok(summary.workerDemand>0&&summary.workers===18,'services should compute workforce demand');ok(summary.housingCapacity>=50,'housing building should add capacity');ok(summary.disconnected>=2,'non-camp buildings without roads should be disconnected');
State.population=1;
const floor=W.cityServiceSummary();
ok(floor.population===1&&floor.workers===12&&floor.workforceFloor===12&&floor.workforceFloorContribution===11,'show actual resident count separately from 12-worker minimum');
State.population=18;
summary=W.cityServiceSummary();
ok(summary.workforceFloorContribution===0,'no artificial workforce contribution above floor');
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

// The real legacy offline producer must not override the modern resident simulation.
const appSource=fs.readFileSync('app.js','utf8');
const offlineSource=appSource.match(/function applyOfflineProduction\(\)\{[^\n]+\}/)[0];
const offlineState={lastTick:1000,money:20,research:10,energy:5,population:14,happiness:72,streak:0,populationSimulation:{installed:true}};
const offlineSandbox=vm.createContext({state:offlineState,Date:{now:()=>61000},Math,productionRates:()=>({moneyRate:2,researchRate:3,energyDelta:0,popBonus:50,happyBonus:0})});
vm.runInContext(offlineSource+';applyOfflineProduction()',offlineSandbox);
if(offlineState.population!==14)throw new Error('Modern population was overwritten by legacy owned-building floor: '+offlineState.population);
if(offlineState.money!==22||offlineState.research!==13)throw new Error('Offline resource accrual must continue');
delete offlineState.populationSimulation;offlineState.lastTick=1000;
vm.runInContext('applyOfflineProduction()',offlineSandbox);
if(offlineState.population!==62)throw new Error('Genuinely legacy city fallback changed');
console.log('Population ownership: offline production cannot override modern migration; legacy fallback and money/research intact: OK');

for(const connected of [false,true]){
  const state={money:1000,population:120,energy:5,buildings:['house','grid'],world:{width:7,height:5,migrated:true}};
  const world=new (C.get('WorldSystem'))(state);C.game={state,world};
  C.ConceptResources.ensure(state).balances={materials:20,trade:20,stability:8};
  world.placeBuilding('house',1,1,{construction:false});
  world.placeBuilding('grid',5,1,{construction:false});
  if(connected)for(let x=1;x<=5;x++)world.setRoad(x,2,true);
  C.BuildingOperations.install(state,world);C.CitySupplyChain.install(state,world);
  const before=JSON.stringify(state), events=[];C.events.emit=(name)=>events.push(name);
  const quote=C.MultiResourceEconomy.previewHousing(world);
  if(!quote||!quote.build||quote.build.delta<=0||quote.build.before.residents!==120||quote.build.after.residents!==120)throw new Error('Housing build must forecast net capacity at constant actual residents');
  if(JSON.stringify(state)!==before||events.length)throw new Error('Housing quote mutated live state or emitted events');
  const {x,y}=quote.build;
  const paid=C.MultiResourceEconomy.purchaseBuilding(world,state,'house');if(!paid.ok)throw new Error('Real paid house required');
  if(state.population!==120||world.cityServiceSummary().housingCapacity!==quote.build.before.capacity)throw new Error('Inventory purchase alone cannot change housing or residents');
  if(!world.placeBuilding('house',x,y,{construction:false}).ok)throw new Error('Example lot is not legal');
  const actual=world.cityServiceSummary();
  if(actual.housingCapacity!==quote.build.after.capacity||Math.max(0,actual.population-actual.housingCapacity)!==quote.build.after.shortage)throw new Error('Completed actual building differs from projected model: '+JSON.stringify({quote,actual}));
  const after=JSON.stringify(state);events.length=0;
  const upgrade=C.MultiResourceEconomy.previewHousing(world).upgrade;
  if(!upgrade||upgrade.delta<=0||upgrade.after.shortage>=upgrade.before.shortage||JSON.stringify(state)!==after||events.length)throw new Error('Real capacity-improving upgrade should be offered read-only');
  if(!world.upgradeBuilding(upgrade.x,upgrade.y,state).ok||world.cityServiceSummary().housingCapacity!==upgrade.after.capacity)throw new Error('Actual upgrade must match its same-condition projection');
}
console.log('Housing net projection: actual new home and upgraded home match same-resident quote under connected/unconnected service, no state mutation or reward: OK');
run('src/civilization/city-crisis-system.js');
const crisisState={money:1000,population:120,energy:5,buildings:['house','grid'],world:{width:7,height:5,migrated:true}};
const crisisWorld=new (C.get('WorldSystem'))(crisisState);C.game={state:crisisState,world:crisisWorld};
C.ConceptResources.ensure(crisisState).balances={materials:20,trade:20,stability:8};
crisisWorld.placeBuilding('house',1,1,{construction:false});crisisWorld.placeBuilding('grid',5,1,{construction:false});
for(let x=1;x<=5;x++)crisisWorld.setRoad(x,2,true);
C.BuildingOperations.install(crisisState,crisisWorld);C.CitySupplyChain.install(crisisState,crisisWorld);C.CityCrisisSystem.install(crisisState,crisisWorld);
const normalHousing=crisisWorld.cityServiceSummary().housingCapacity;
const event=C.CityCrisisSystem.trigger(crisisState,crisisWorld,'transit_gridlock',90);
if(event.severity!==3||!event.affected.some(b=>b.id==='house')||crisisWorld.cityServiceSummary().housingCapacity>=normalHousing)throw new Error('Real crisis should reduce the affected house capacity');
const crisisBefore=JSON.stringify(crisisState);
const crisisQuote=C.MultiResourceEconomy.previewHousing(crisisWorld);
if(JSON.stringify(crisisState)!==crisisBefore||!crisisQuote.build||crisisQuote.build.before.capacity>=normalHousing)throw new Error('Crisis housing projection must use the live crisis model without mutation');
if(!C.MultiResourceEconomy.purchaseBuilding(crisisWorld,crisisState,'house').ok||!crisisWorld.placeBuilding('house',crisisQuote.build.x,crisisQuote.build.y,{construction:false}).ok||crisisWorld.cityServiceSummary().housingCapacity!==crisisQuote.build.after.capacity)throw new Error('Actual fully built house during crisis must match its same-condition preview');
console.log('Active severity-3 crisis forecast: affected house capacity and real new purchase agree, quote read-only: OK');

// New paid-plot forecast uses exact detached model and all footprint cells,
// not nominal nameplate power or the city-wide capacity floor.
BUILDINGS.push({id:'solar',name:'Wind Farm',district:'core',cost:360,energy:6,powerSupply:18},
  {id:'hub',name:'Graph Transit Hub',district:'graphs',cost:600,population:20,happiness:4,footprint:{w:2,h:2}});
{
  const state={money:1000,population:18,energy:5,buildings:['park','house','solar','hub'],world:{width:8,height:6,migrated:true}};
  const w=new (C.get('WorldSystem'))(state);C.game={state,world:w};
  C.ConceptResources.ensure(state).balances={materials:20,trade:20,stability:8,compute:4};
  w.placeBuilding('park',1,1,{construction:false});w.placeBuilding('house',3,1,{construction:false});
  for(let x=1;x<=5;x++)w.setRoad(x,2,true);
  C.BuildingOperations.install(state,w);C.CitySupplyChain.install(state,w);C.CityCrisisSystem.install(state,w);
  const baseline=w.infrastructureNetwork(),before=JSON.stringify(state),events=[];
  C.events.emit=(name)=>events.push(name);
  const disconnected=C.MultiResourceEconomy.previewOwnedPlacement(w,'solar',7,5);
  if(!disconnected||disconnected.roadConnected||disconnected.gridSupplyDelta!==0||disconnected.newlyPowered.length)
    throw new Error('Disconnected Wind Farm must not advertise distributed power or serve other plots');
  const connected=C.MultiResourceEconomy.previewOwnedPlacement(w,'solar',5,1);
  if(!connected||!connected.roadConnected||connected.gridSupplyDelta<=0||connected.newlyPowered.length!==2)
    throw new Error('Connected Wind Farm must independently find exactly the two connected existing consumers');
  const hub=C.MultiResourceEconomy.previewOwnedPlacement(w,'hub',5,3);
  if(!hub||hub.cells.length!==4||!hub.roadConnected||hub.workerDemand<=0)
    throw new Error('Multi-cell legal placement must forecast actual footprint and worker demand');
  for(const [id,x,y] of [['solar',1,1],['solar',2,2],['solar',8,5],['hub',7,5],['house',0,0]])
    if(C.MultiResourceEconomy.previewOwnedPlacement(w,id,x,y)!==null)throw new Error('No forecast for occupied, road, outside, clipped or unowned placement');
  if(JSON.stringify(state)!==before||events.length)throw new Error('Forecast altered real tiles/resources/state or emitted an event');
  w.placeBuilding('solar',5,1,{construction:false});
  const actual=w.infrastructureNetwork(),fx=w.buildingEffects(5,1),profile=w.serviceProfile(5,1);
  if(connected.gridSupplyDelta!==actual.powerSupply-baseline.powerSupply||connected.powerDemand!==profile.powerDemand
    ||connected.happiness!==fx.happiness||connected.newlyPowered.some(p=>!actual.buildings.some(q=>q.x===p.x&&q.y===p.y&&q.id===p.id&&q.powerConnected)))
    throw new Error('Actual same-condition finished Wind Farm must match exact predicted grid/consumer/effect model');
  if(C.MultiResourceEconomy.previewOwnedPlacement(w,'solar',7,5)!==null)throw new Error('Consuming the only owned unit removes forecast entitlement');
}
console.log('Exact paid placement forecast: two actual existing powered-road connections, disconnected zero distributed supply, 2x2 footprint, blocked/road/edge/unowned null, genuine completed model match, no mutation/events');

// Actual Services render uses the same layout key across numeric updates.
// Model DOM attachment explicitly: writing the section's innerHTML
// disconnects its heading, whereas writing a dedicated body cannot.
run('src/civilization/city-services-ui.js');
{
  const ui=Object.create(C.CityServicesUI.prototype);
  const state={money:1000,population:18,energy:5,buildings:['house','grid'],world:{width:7,height:5,migrated:true}};
  const world=new (C.get('WorldSystem'))(state);
  world.placeBuilding('house',1,1,{construction:false});world.placeBuilding('grid',5,1,{construction:false});
  ui.world=world;
  let card=null,key=null,grid={innerHTML:''},close={onclick:null,focus(){}};
  const section=markup=>{
    const h={isConnected:true},body={innerHTML:markup};
    return {heading:h,body,querySelector:s=>s==='[data-service-migration-body]'?body:null,
      set innerHTML(v){h.isConnected=false;body.innerHTML=v}};
  };
  ui.panel={
    classList:{contains:()=>false},scrollTop:0,
    querySelector(s){return s==='.p1-services-grid'?grid:s==='[data-service-migration]'?card:s==='[data-service-migration-body]'?card?.body:s==='.p1-services-close'?close:null},
    querySelectorAll:()=>[],get children(){return card?[card]:[]},
    insertBefore(fragment,before){if(before!==card)throw Error('Migration section must remain attached across layout changes')},
    set innerHTML(v){if(card)card.heading.isConnected=false;card=section(v)}
  };
  context.document={activeElement:null,createElement(tag){
    if(tag!=='template')throw Error('unexpected DOM type '+tag);
    return {content:{querySelector:()=>({remove(){}})},innerHTML:''};
  }};
  ui.render();key=ui.layoutKey;const old=card.heading,oldBody=card.body.innerHTML;
  state.population=17;ui.render();
  if(key!==ui.layoutKey)throw Error('Fixture must exercise the exact same-layout numeric migration update');
  if(!old.isConnected||card.heading!==old)throw Error('Same-layout numeric migration update detached the actual heading');
  if(card.body.innerHTML===oldBody||!card.body.innerHTML.includes('Residents 17'))throw Error('Live migration text must update while its heading stays attached');
  world.setRoad(1,2,true);ui.render();
  if(key===ui.layoutKey)throw Error('Expected genuine road topology layout change');
  if(!old.isConnected||card.heading!==old)throw Error('Real road layout change detached existing migration heading');
  console.log('Services migration heading survives same-layout resident and real road layout changes; live body still updates: OK');
}

// Exact plot power status must not mirror nominal city-wide capacity.
const powerState={money:1000,population:12,energy:5,buildings:['house','grid'],world:{width:7,height:5,migrated:true}};
const powerWorld=new(C.get('WorldSystem'))(powerState); C.game={state:powerState,world:powerWorld};
powerWorld.placeBuilding('house',1,1,{construction:false});powerWorld.placeBuilding('grid',5,1,{construction:false});
const statusAt=()=>C.PlotServiceStatus.describe(powerWorld.buildingServiceStatus(1,1),true);
let service=statusAt();
if(service.power.label!=='No powered road'||service.road.label!=='No road access'||service.action!=='road')throw Error('disconnected plot must not show nominal city power');
powerWorld.setRoad(1,2,true);service=statusAt();
if(service.road.label!=='Road connected'||service.power.label!=='No powered road'||service.action!=='power')throw Error('road alone does not deliver power');
for(let x=2;x<=5;x++)powerWorld.setRoad(x,2,true);
service=statusAt();if(service.power.label!=='Powered road · 100%'||service.action)throw Error('actual connected local generator must clear warning');
if(C.PlotServiceStatus.describe(powerWorld.buildingServiceStatus(1,1),false)!==null)throw Error('do not advertise finished service during construction');
const source=fs.readFileSync('src/civilization/building-management-ui.js','utf8');
if(!source.includes('C.PlotServiceStatus')||!source.includes('data-plot-service-action'))throw Error('actual inspector must use exact plot status and action');
console.log('Exact finished plot road and distributed power status: OK');
run('src/civilization/phaser/service-visuals.js');
const labels=[],plot={x:1,y:1,id:'house',progress:1,footprint:{w:1,h:1}};
const fakeScene={world:powerWorld,snapshot:{buildings:[plot]},iso:{footprintCenter:()=>({x:20,y:20}),depth:()=>1},
  toWorld:()=>({x:20,y:20}),add:{graphics:()=>({setDepth(){return this},fillStyle(){},fillEllipse(){}}),
    text(x,y,t){labels.push(t);return {setOrigin(){return this},setDepth(){return this}}}}};
C.ServiceVisuals.drawInfrastructure(fakeScene);
if(labels.length)throw Error('healthy local plot should not display service warning');
powerWorld.setRoad(3,2,false);C.ServiceVisuals.drawInfrastructure(fakeScene);
if(!labels.at(-1)?.startsWith('POWER '))throw Error('isolated local power not visibly distinguished');
plot.progress=.5;labels.length=0;C.ServiceVisuals.drawInfrastructure(fakeScene);
if(labels.length)throw Error('unfinished plot must not receive service badge');
plot.progress=1;powerWorld.setRoad(1,2,false);plot.supply={state:'disconnected'};
C.ServiceVisuals.drawInfrastructure(fakeScene);
if(labels.some(t=>t.includes('ROAD')))throw Error('do not duplicate logistics road warning');
console.log('Existing service map marker: healthy and unfinished hidden, exact local power and no duplicate logistics badge: OK');
