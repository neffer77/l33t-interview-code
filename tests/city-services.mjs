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
  const serviceTotals=()=>{const {housingCapacity,population,workers,workerDemand,workforceFloorContribution}=world.cityServiceSummary();
    return {housingCapacity,population,workers,workerDemand,workforceFloorContribution};};
  const cityBefore=serviceTotals();
  const offer=C.MultiResourceEconomy.previewUpgrade(world,2,1);
  if(!offer || offer.current.happiness!==current.happiness || offer.next.level!==2)
    throw new Error('Park preview must show both live-model tier values');
  if(!offer.cityImpact||JSON.stringify(offer.cityImpact.before)!==JSON.stringify(cityBefore))
    throw new Error('An ordinary tier preview needs actual citywide housing and workforce totals');
  if(offer.cityImpact.after.population!==cityBefore.population||offer.cityImpact.after.workers!==cityBefore.workers)
    throw new Error('The quote must not promise residents or workers from a purchase');
  if(JSON.stringify(state)!==before || events.length!==eventCount || world.buildingLevel(2,1)!==1)
    throw new Error('Opening the quote must not mutate, emit or spend');
  if(connected ? offer.next.happiness<=current.happiness : offer.next.happiness!==current.happiness)
    throw new Error('Powered parks should gain Happiness; disconnected output can round to the same value');
  if(!world.upgradeBuilding(2,1,state).ok || world.buildingEffects(2,1).happiness!==offer.next.happiness)
    throw new Error('Dedicated purchase should produce exactly the previewed contribution');
  if(JSON.stringify(offer.cityImpact.after)!==JSON.stringify(serviceTotals()))
    throw new Error('A paid tier must reach the exact city service forecast at unchanged conditions');
  const copy=C.MultiResourceEconomy.formatUpgradeCityImpact(offer);
  if(offer.cityImpact.before.workerDemand!==offer.cityImpact.after.workerDemand&&(!copy?.text.includes('Workers needed')||!copy.text.includes('available')))
    throw new Error('Worker cost must be visible, not confused with available workers');
  if(!events.includes('learning:resources-spent')||!events.includes('world:building-upgraded'))
    throw new Error('A real purchase must still publish both normal events');
  state.money=0;
  const locked=C.MultiResourceEconomy.previewUpgrade(world,2,1);
  if(!locked || locked.affordable || locked.next.level!==3 || world.buildingLevel(2,1)!==2)
    throw new Error('The preview must not disappear or upgrade when the wallet is short');
}
const noChange={housingCapacity:20,population:3,workers:12,workerDemand:4,workforceFloorContribution:9};
if(C.MultiResourceEconomy.formatUpgradeCityImpact({cityImpact:{before:noChange,after:{...noChange}}})!==null||
   C.MultiResourceEconomy.formatUpgradeCityImpact({})!==null)
  throw new Error('Do not clutter a quote with unchanged/unavailable totals');
const workerCase=C.MultiResourceEconomy.formatUpgradeCityImpact({cityImpact:{before:noChange,after:{...noChange,workerDemand:5}}});
if(!workerCase.text.includes('12 available, incl. minimum')||workerCase.text.includes('housing slots'))
  throw new Error('Only changed metrics should appear, with honest minimum workforce');
console.log('Ordinary upgrade city capacity forecast: exact paid service totals, no resident/worker creation, unchanged/legacy hidden, actual minimum distinguished: OK');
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
  const general=C.MultiResourceEconomy.previewUpgrade(world,upgrade.x,upgrade.y),formatted=C.MultiResourceEconomy.formatUpgradeCityImpact(general);
  if(!general?.cityImpact||general.cityImpact.before.housingCapacity!==upgrade.before.capacity||general.cityImpact.after.housingCapacity!==upgrade.after.capacity||
     general.cityImpact.before.population!==120||general.cityImpact.after.population!==120||!formatted?.text.includes('housing slots')||!formatted.text.includes('120 residents'))
    throw new Error('Ordinary house quote must show net actual slots at same resident count, not nominal building contribution');
  if(JSON.stringify(state)!==after||events.length)throw new Error('Ordinary upgrade quote changed live state');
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
if(!service.breakdown||service.breakdown.road!==.58||service.breakdown.power!==.35||
   service.breakdown.raw!==.58*.35||service.breakdown.minimum!==.25||service.breakdown.efficiency!==.25)
  throw Error('The actual disconnected service floor needs exact explanatory factors');
if(!service.breakdown.text.includes('Road 58%')||!service.breakdown.text.includes('Power 35%')||
   !service.breakdown.text.includes('minimum 25%')||service.capacityReview)
  throw Error('Explain the minimum without inventing another shortage');
powerWorld.setRoad(1,2,true);service=statusAt();
if(service.road.label!=='Road connected'||service.power.label!=='No powered road'||service.action!=='power')throw Error('road alone does not deliver power');
for(let x=2;x<=5;x++)powerWorld.setRoad(x,2,true);
service=statusAt();if(service.power.label!=='Powered road · 100%'||service.action)throw Error('actual connected local generator must clear warning');
if(service.breakdown||service.capacityReview)throw Error('Healthy commissioned plots should not show a redundant service breakdown');
const priorPower=JSON.stringify(powerState);
powerState.population=120;const crowdedPlot=statusAt();
if(crowdedPlot.capacityReview?.kind!=='housing'||crowdedPlot.capacityReview.rows[0].demand!==120||
   crowdedPlot.capacityReview.rows[0].available!==powerWorld.cityServiceSummary().housingCapacity||
   !crowdedPlot.breakdown.text.includes('Housing'))
  throw Error('Actual city housing pressure must explain the plot factor and direct review');
powerState.population=12;if(JSON.stringify(powerState)!==priorPower)throw Error('Service review projection changed the live fixture');
if(C.PlotServiceStatus.describe(powerWorld.buildingServiceStatus(1,1),false)!==null)throw Error('do not advertise finished service during construction');
// A deliberately small real connected generator and multiple real
// placed consumer fixtures exercise both capacity kinds without fake UI.
BUILDINGS.push({id:'tiny-grid',name:'Fixture Grid',district:'infrastructure',cost:100,powerSupply:1});
const capacityState={money:1000,population:1,buildings:['house','tiny-grid',...Array(8).fill('lab')],world:{width:10,height:6,migrated:true}};
const capacityWorld=new(C.get('WorldSystem'))(capacityState);C.game={state:capacityState,world:capacityWorld};
capacityWorld.placeBuilding('house',1,1,{construction:false});
capacityWorld.placeBuilding('tiny-grid',3,1,{construction:false});
for(let x=0;x<8;x++)capacityWorld.placeBuilding('lab',x,4,{construction:false});
for(let x=0;x<8;x++)capacityWorld.setRoad(x,3,true);
for(let x=1;x<3;x++)capacityWorld.setRoad(x,2,true);
const constrained=C.PlotServiceStatus.describe(capacityWorld.buildingServiceStatus(1,1),true);
if(constrained.capacityReview?.kind!=='power'||!constrained.capacityReview.rows.some(r=>r.kind==='workforce')||
   constrained.capacityReview.rows[0].demand!==capacityWorld.infrastructureNetwork().powerDemand||
   !constrained.capacityReview.text.includes('including minimum'))
  throw Error('Real connected grid/workforce shortfall needs exact quantities: '+JSON.stringify(constrained));
C.game={state:powerState,world:powerWorld};
console.log('Actual service factor products and capacity review: minimum, healthy/unfinished exclusions, exact connected grid, workforce floor and housing gap.');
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

// Moving a commissioned generator is a real network change, even though it
// costs nothing and preserves its identity. Evaluate the exact before/after
// topology on copies, and prove the ordinary commit/Undo match.
run('src/civilization/city-editing.js');C.get('CityEditing').install();
{
  const state={money:1000,population:18,energy:5,buildings:['house','park','solar','hub','grid'],world:{width:9,height:7,migrated:true}};
  const w=new(C.get('WorldSystem'))(state);C.game={state,world:w};
  C.ConceptResources.ensure(state).balances={materials:20,trade:20,stability:8,compute:4};
  w.placeBuilding('house',1,1,{construction:false});w.placeBuilding('park',3,1,{construction:false});
  w.placeBuilding('solar',5,1,{construction:false});w.placeBuilding('hub',5,4,{construction:false});
  for(let x=1;x<=5;x++)w.setRoad(x,2,true);
  C.BuildingOperations.install(state,w);C.CitySupplyChain.install(state,w);C.CityCrisisSystem.install(state,w);
  const at=w.tile(5,1).placedAt;w.tile(5,1).level=2;
  const initial=w.infrastructureNetwork();
  if(!initial.buildings.find(b=>b.id==='house').powerConnected||!initial.buildings.find(b=>b.id==='park').powerConnected)throw Error('Fixture must have actual powered consumers');
  if(!w.beginRelocation(5,1).ok)throw Error('Actual move must start');
  const before=JSON.stringify({state,edit:w.ensureEditState()}),events=[];C.events.emit=(name)=>events.push(name);
  if(typeof w.previewRelocationImpact!=='function')throw Error('Moving an existing building needs a detached network forecast');
  const impact=w.previewRelocationImpact('solar',8,6);
  if(!impact||impact.placedAt!==at||impact.level!==2||!impact.before.roadConnected||impact.after.roadConnected||impact.gridSupplyDelta>=0
    ||impact.lostPower.map(b=>b.id).sort().join(',')!=='house,park'||impact.gainedPower.length)throw Error('Moving generator loses actual road + both powered consumers '+JSON.stringify(impact));
  if(w.previewRelocationImpact('solar',1,1)||w.previewRelocationImpact('solar',2,2)||w.previewRelocationImpact('solar',-1,0)||w.previewRelocationImpact('grid',8,6))throw Error('Blocked and wrong identity cannot forecast');
  const intent=w.world.relocation;intent.placedAt+=1;
  if(w.previewRelocationImpact('solar',8,6)!==null)throw Error('Stale same-ID source timestamp must not preview');
  intent.placedAt=at;
  const stationary=w.previewRelocationImpact('solar',5,1);
  if(!stationary||stationary.gridSupplyDelta||stationary.lostPower.length||stationary.gainedPower.length)throw Error('Same-site preview must not invent changes');
  if(JSON.stringify({state,edit:w.ensureEditState()})!==before||events.length)throw Error('Dry forecast mutated real state, Undo or events');
  if(!w.placeBuilding('solar',8,6,{relocation:true}).ok)throw Error('Actual move should succeed');
  const actual=w.infrastructureNetwork();
  if(actual.powerSupply!==initial.powerSupply+impact.gridSupplyDelta||w.tile(8,6).placedAt!==at||w.tile(8,6).level!==2||impact.lostPower.some(l=>actual.buildings.find(b=>b.x===l.x&&b.y===l.y).powerConnected))throw Error('Actual relocation differs from projection');
  if(!w.beginRelocation(8,6).ok)throw Error('Move back from isolated exact instance');
  const regain=w.previewRelocationImpact('solar',5,1);
  if(!regain||regain.lostPower.length||regain.gainedPower.map(b=>b.id).sort().join(',')!=='house,park'||regain.gridSupplyDelta!==-impact.gridSupplyDelta)throw Error('Restore preview must predict exact gained access');
  w.cancelRelocation();
  if(!w.undoCityEdit().ok||w.tile(5,1).placedAt!==at||!w.infrastructureNetwork().buildings.find(b=>b.id==='house').powerConnected)throw Error('Actual Undo must restore same powered network');
  if(w.previewRelocationImpact('solar',8,6)!==null)throw Error('No preview without active exact move');
  // Other footprint cells and upgraded specialization survive dry overlap.
  w.tile(5,4).level=3;w.tile(5,4).specialization='throughput';
  if(!w.beginRelocation(6,5).ok)throw Error('Two-cell child starts exact 2x2 move');
  const multi=w.previewRelocationImpact('hub',6,4);
  if(!multi||multi.level!==3||multi.specialization!=='throughput'||multi.cells.length!==4||multi.placedAt!==w.tile(5,4).placedAt)throw Error('Exact multi-cell overlapping move forecast');
  w.cancelRelocation();
}
console.log('Dry exact Move: powered→isolated projection, other named demands, blocked/stale/no-op, exact actual commitment and Undo, overlapping upgraded 2x2 identity: OK');

// Detached service readers must never tick an unrelated actual expired
// construction job or publish a completion/repair rendering side effect.
run('src/civilization/construction-system.js');C.get('ConstructionSystem').install();
{
  const state={money:1000,population:18,energy:5,buildings:['solar','house'],world:{width:8,height:6,migrated:true}};
  const w=new(C.get('WorldSystem'))(state);C.game={state,world:w};
  C.ConceptResources.ensure(state).balances={materials:20,compute:4,stability:8};
  w.placeBuilding('solar',1,1,{construction:false});w.placeBuilding('house',3,1);
  w.setRoad(1,2,true);w.setRoad(2,2,true);w.setRoad(3,2,true);
  const job=w.constructionJobAt(3,1);
  if(!job||job.status!=='active')throw Error('Actual unrelated queued construction required');
  job.startedAt=Date.now()-job.durationMs-100; // deterministic elapsed-clock fixture only
  if(!w.beginRelocation(1,1).ok)throw Error('Completed generator can move');
  state.buildingOperations={buildings:{},pendingRepair:{key:'0,0',x:0,y:0,buildingId:'solar',placedAt:12}};
  state.worldOriginMissions={active:{source:'repair'}};
  let renders=0;C.WorldOriginMissions={render:()=>renders++};
  const before=JSON.stringify({state,edit:w.ensureEditState()}),events=[];C.events.emit=(name)=>events.push(name);
  const forecast=w.previewRelocationImpact('solar',7,5);
  if(!forecast||forecast.lostPower.length||w.constructionJobAt(3,1)!==job||JSON.stringify({state,edit:w.ensureEditState()})!==before||events.length||renders)
    throw Error('Dry forecast must not commission/credit pending house, tick live job, or render stale repair '+JSON.stringify({forecast,events,renders}));
}
console.log('Detached Move does not tick elapsed actual construction, claim pending consumers, or render a stale repair: OK');

// Primary City request chooses a real next need, not a generic tutorial or
// fictional count. Actual world service/network model, with no writes.
context.setInterval=()=>1;context.clearInterval=()=>{};context.setTimeout=()=>{};
run('src/civilization/population-simulation.js');
{
  const state={money:1000,population:2,happiness:60,energy:5,buildings:['house','park','grid'],world:{width:8,height:6,migrated:true}};
  const w=new(C.get('WorldSystem'))(state);C.game={state,world:w};
  if(!C.CitizenNeeds?.snapshot)throw Error('Primary City requires a real citizen-needs snapshot');
  if(C.CitizenNeeds.caption?.({population:0,happiness:73})!=='0 residents · 73% ☺'||C.CitizenNeeds.caption?.({population:1,happiness:100})!=='1 resident · 100% ☺')throw Error('Primary City caption must fit the narrow title lane without losing either metric');

  const request=()=>{
    // Existing live simulation normalizes operation/supply/crisis metadata on
    // the first model read after a new plot. Prime that ordinary service read
    // in this eventless fixture exactly as the application does.
    C.PopulationSimulation.summary(state,w);
    const before=JSON.stringify(state),r=C.CitizenNeeds.snapshot(state,w);
    if(JSON.stringify(state)!==before)throw Error('Reading citizen needs must not modify initialized city');return r};
  if(request()!==null)throw Error('No new request should cover the empty-city starter');
  w.placeBuilding('park',1,1,{construction:false});
  const home=request();
  if(home.kind!=='housing' || home.buildId!=='house' || home.population!==2)throw Error('Park-only city needs a home before pretending residents have a house');
  w.placeBuilding('house',3,1,{construction:false});
  const road=request();
  if(road.kind!=='road'||road.target.id!=='house'||road.target.x!==3||road.target.placedAt!==w.tile(3,1).placedAt||road.count!==2)throw Error('Prioritize exact completed home over other disconnected plots');
  w.setRoad(3,2,true);
  if(request().target.id!=='park'||request().count!==1)throw Error('After connecting home, name the remaining actual road need');
  w.setRoad(2,2,true);w.setRoad(1,2,true);
  const power=request();
  if(power.kind!=='power'||power.count!==2||power.target.id!=='house'||power.buildId!=='solar')throw Error('A road does not deliver power; actual powered connection needed');
  w.placeBuilding('grid',4,1,{construction:false});w.setRoad(4,2,true);
  const ready=request();
  if(['road','power'].includes(ready.kind))throw Error('Connected generator cannot leave stale road/power request');
  const m=C.PopulationSimulation.summary(state,w);
  if(ready.population!==m.population||ready.happiness!==m.happiness||ready.capacity!==m.housingCapacity||ready.jobs!==m.jobs)throw Error('Needs metrics must match authoritative population simulation');
  state.population=m.housingCapacity+4;
  const crowded=request();
  if(crowded.kind!=='housing'||crowded.count!==4)throw Error('Use actual building housing deficit, not service workforce/housing baseline');
  if(C.CitizenNeeds.same(road,request())||!C.CitizenNeeds.same(road,{...road,population:99}))throw Error('Stale request exact owner guard must ignore only changing non-action metrics');
  // A real elapsed construction job remains pending until the authoritative
  // simulation commits it. Opening/read cannot commission it as a side effect.
  const pendingState={money:1000,population:1,happiness:60,energy:5,buildings:['park','house'],world:{width:8,height:6,migrated:true}};
  const pw=new(C.get('WorldSystem'))(pendingState);C.game={state:pendingState,world:pw};
  pw.placeBuilding('park',1,1,{construction:false});pw.placeBuilding('house',3,1);
  const job=pw.constructionJobAt(3,1);if(!job)throw Error('Expected real active construction');
  const now=Date.now();job.startedAt=now-job.durationMs-10;
  C.PopulationSimulation.summary(pendingState,pw);
  // A pending home should not tell the player to wait when a completed
  // Park still has an actual actionable road need; never suggest a route
  // to the unfinished home or tick its elapsed completion.
  const beforeParkRoad=JSON.stringify(pendingState),parkNeed=C.CitizenNeeds.snapshot(pendingState,pw);
  if(parkNeed.kind!=='road'||parkNeed.count!==1||parkNeed.target.id!=='park'||parkNeed.target.placedAt!==pw.tile(1,1).placedAt||JSON.stringify(pendingState)!==beforeParkRoad||!pw.constructionJobAt(3,1))throw Error('Pending House must not mask the finished Park road need');
  pw.setRoad(1,2,true);C.PopulationSimulation.summary(pendingState,pw);
  const pendingBefore=JSON.stringify(pendingState),pending=C.CitizenNeeds.snapshot(pendingState,pw);
  if(pending.kind!=='housing-wait'||pending.target.placedAt!==pw.tile(3,1).placedAt||JSON.stringify(pendingState)!==pendingBefore||!pw.constructionJobAt(3,1))throw Error('Elapsed pending House must stay waiting until actual completion');
  pw.updateConstruction(now);
  const afterCommission=C.CitizenNeeds.snapshot(pendingState,pw);
  if(afterCommission.kind!=='road'||afterCommission.target.id!=='house'||afterCommission.count!==1)throw Error('Actual commission changes next request to finished House');
  console.log('Primary citizen needs: no starter interference, explicit House then actual road/power, exact housing deficit/live resident snapshot, stale ownership and no writes: OK');
}
