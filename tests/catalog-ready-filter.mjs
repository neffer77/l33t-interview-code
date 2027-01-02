import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const C={};
vm.runInNewContext(fs.readFileSync('src/civilization/building-catalog-ui.js','utf8'),{window:{Codeopolis:C}});
const rows=[
  {def:{id:'house'},locked:null,owned:0,affordable:true},
  {def:{id:'park'},locked:null,owned:1,affordable:false},
  {def:{id:'market'},locked:'Research required',owned:0,affordable:true},
  {def:{id:'lab'},locked:null,owned:0,affordable:false},
  {def:{id:'tower'},locked:'Age required',owned:1,affordable:true}
];
const view=C.BuildingCatalogUI.visibleRows;
assert.equal(typeof view,'function','ordinary catalog needs a real ready filter');
assert.deepEqual(Array.from(view(rows,'ready'),r=>r.def.id),['house','park']);
assert.deepEqual(Array.from(view(rows,'all'),r=>r.def.id),rows.map(r=>r.def.id));
assert.equal(view(rows,'ready').length,2);
rows[3].affordable=true;
assert.deepEqual(Array.from(view(rows,'ready'),r=>r.def.id),['house','park','lab'],'recompute availability after earned supplies');
rows.forEach(r=>{r.locked='Unavailable'});
assert.equal(view(rows,'ready').length,0,'no locked paid or affordable rows in ready list');
assert.equal(rows.length,5,'filter never modifies source catalog');
console.log('Catalog Ready filter: shared real action predicate, paid inventory, locked, funds, live recalculation and no mutation.');

// Open the existing resource-earning City jobs menu, never launch a coding
// problem or select a particular building just because its catalog is open.
const UI=C.BuildingCatalogUI.prototype;
assert.equal(typeof UI.openSupplyJobs,'function','the ordinary catalog needs a direct City jobs route');
const calls=[];
const state={money:100,solved:[],world:{selected:{x:4,y:6}}};
const baseline=JSON.stringify(state);
const ui=Object.create(UI);
ui.state=state;
ui.host={querySelector(selector){return selector.includes('hud-dock')?{click(){calls.push('collapse')}}:null}};
ui.isOrdinaryOpen=()=>true;
ui.close=()=>calls.push('catalog-close');
ui.notify=message=>calls.push(message);
C.phaserCity={campaign:{open:false,openPanel(){calls.push('jobs-open');this.open=true}}};
assert.equal(ui.openSupplyJobs(),true);
assert.deepEqual(calls,['catalog-close','collapse','jobs-open']);
assert.equal(JSON.stringify(state),baseline);
calls.length=0;
ui.isOrdinaryOpen=()=>false;
assert.equal(ui.openSupplyJobs(),false);
assert.deepEqual(calls,[]);
ui.isOrdinaryOpen=()=>true;
C.phaserCity={};
assert.equal(ui.openSupplyJobs(),false);
assert.equal(calls.length,1);
assert.match(calls[0],/opening/i);
assert.equal(JSON.stringify(state),baseline);
console.log('Catalog City jobs route: ordinary only, no auto mission or mutation, loading guard.');

// Ordinary card quote is the same purchase ledger, but readable without icons.
C.ConceptResources={RESOURCE_DEFS:{materials:{name:'Materials'},trade:{name:'Trade'}}};
const quote=C.BuildingCatalogUI.ordinaryQuote;
assert.equal(typeof quote,'function','ordinary catalog needs a named purchase quote');
const cost={money:88,resources:{materials:3,trade:2}};
const row={def:{name:'Housing Block',cost:160},economyCost:cost,owned:0,locked:null,affordable:false,missing:{money:7.125,resources:{materials:2}}};
const result=quote(row);
assert.equal(result.cost,'88 Coins · 3 Materials · 2 Trade');
assert.equal(result.missing,'7.13 Coins · 2 Materials');
assert.equal(result.status,'Need supplies');
assert.equal(result.action,'Need supplies');
const readyQuote=quote({...row,affordable:true,missing:{}});
assert.equal(readyQuote.action,'Build');
assert.equal(readyQuote.status,'Ready');
assert.equal(readyQuote.missing,'');
const owned=quote({...row,owned:2});
assert.equal(owned.cost,'Already paid · No second payment');
assert.equal(owned.missing,'');
assert.equal(owned.action,'Place owned ×2');
assert.equal(owned.status,'Paid · Place');
const locked=quote({...row,locked:'Research needed',owned:1});
assert.equal(locked.action,'Locked');
assert.equal(locked.status,'Locked');
assert.equal(locked.missing,'');
assert.equal(quote({...row,owned:0,locked:'Research needed'}).missing,'7.13 Coins · 2 Materials');
assert.equal(quote({...row,economyCost:{money:0,resources:{}},affordable:true,missing:{}}).cost,'Free');
assert.equal(row.economyCost.money,88);
assert.equal(row.missing.money,7.125);
console.log('Ordinary named quote: actual discount, missing amounts, ready/paid/locked, no mutation.');

// The new exact status supersedes only the old matching placement notice;
// unrelated errors and subsequent notices must remain visible.
{
  const classes=new Set(),toast={hidden:false,textContent:'',classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)}};
  const model={};vm.runInNewContext(fs.readFileSync('src/civilization/building-catalog-ui.js','utf8'),{window:{Codeopolis:model},document:{getElementById:()=>toast},setTimeout:()=>1,clearTimeout(){}});
  const c=Object.create(model.BuildingCatalogUI.prototype),lot={id:'solar',x:2,y:3};
  c.notify('Wind Farm construction started',lot);assert.ok(classes.has('show')&&!toast.hidden);
  assert.equal(c.dismissPlacementToast({...lot,x:4}),false);assert.ok(classes.has('show')&&!toast.hidden);
  assert.equal(c.dismissPlacementToast(lot),true);assert.ok(!classes.has('show')&&toast.hidden);
  c.notify('Place later');assert.ok(classes.has('show')&&!toast.hidden);assert.equal(c.dismissPlacementToast(lot),false);
  assert.equal(toast.textContent,'Place later');
}
console.log('Only duplicate matching placement toast is immediately hidden; following real notices still render.');

// A paid placement return belongs only to the actual catalog card and
// same in-memory visit; never to an unrelated selected map tile or cold load.
{
  const c=Object.create(UI),action={disabled:false,getBoundingClientRect:()=>({top:130,bottom:174,height:44}),getClientRects:()=>[{}],focus(opts){this.focused=opts.preventScroll}};
  const classes=new Set(['hidden']),calls=[];
  c.panel={classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)}};
  c.fab={setAttribute(){},focus(){}};c.closeButton={focus(){calls.push('close-focus')}};
  c.grid={scrollTop:410,clientHeight:140,getBoundingClientRect:()=>({top:100,bottom:240}),querySelector:s=>s.includes('solar')?action:null};
  c.catalogFilter='ready';c.reviewId='solar';c.selected={x:4,y:5};c.state={};
  c.world={world:{tool:{mode:'inspect'}},inventory:()=>[{id:'solar',count:1}]};
  c.isOrdinaryOpen=()=>!classes.has('hidden');
  c.render=()=>calls.push('render');
  classes.delete('hidden');
  assert.equal(typeof c.rememberPlacementOrigin,'function','ordinary placement must save its exact browsing origin');
  c.rememberPlacementOrigin('solar');
  assert.equal(c.placementReturn.phase,'placing');
  assert.equal(c.placementReturn.filter,'ready');assert.equal(c.placementReturn.reviewId,'solar');
  assert.equal(c.placementReturn.scrollTop,410);
  classes.add('hidden');
  assert.equal(c.markPlacementCancelled('market'),false,'unrelated cancellation cannot arm a stale return');
  assert.equal(c.placementReturn,null);
  classes.delete('hidden');c.rememberPlacementOrigin('solar');classes.add('hidden');
  assert.equal(c.markPlacementCancelled('solar'),true);
  assert.equal(c.placementReturn.phase,'cancelled');
  c.catalogFilter='all';c.reviewId=null;c.grid.scrollTop=0;
  c.open(null,{focusClose:true,opener:c.fab});
  assert.equal(c.catalogFilter,'ready');assert.equal(c.reviewId,'solar');
  assert.equal(c.grid.scrollTop,410);assert.ok(action.focused);
  assert.equal(c.placementReturn,null,'return is one-shot');
  assert.ok(!calls.includes('close-focus'),'focus belongs to the actual card');
  c.rememberPlacementOrigin('solar');classes.add('hidden');
  c.markPlacementCancelled('solar');c.world.inventory=()=>[];
  c.open(null,{focusClose:true,opener:c.fab});
  assert.equal(c.catalogFilter,'all');assert.equal(c.placementReturn,null);
  assert.ok(calls.includes('close-focus'),'missing paid inventory cannot restore stale card');
}
console.log('Exact ordinary paid placement bookmark: filter/review/scroll/focus, matching cancellation only, one-shot and stale inventory guard.');
{
  const c=Object.create(UI),handlers={};C.events={on:(event,cb)=>handlers[event]=cb};
  c.world={world:{tool:{mode:'inspect'}},selectedTile:()=>({buildingId:'park'})};
  c.render=()=>{};c.close=()=>{};c.notify=()=>{};c.bind();
  c.placementReturn={id:'solar',phase:'placing'};
  c.world.world.tool={mode:'building',buildingId:'solar'};handlers['world:tool']();
  assert.equal(c.placementReturn.id,'solar','same actual placement stays live');
  c.world.world.tool={mode:'inspect'};handlers['world:tool']();
  assert.equal(c.placementReturn.phase,'placing','actual Cancel is still required to arm');
  c.placementReturn.phase='cancelled';
  handlers['world:selected']({x:3,y:4});assert.equal(c.placementReturn,null,'unrelated map selection supersedes the bookmark');
  c.placementReturn={id:'solar',phase:'cancelled'};c.world.world.tool={mode:'road'};handlers['world:tool']();
  assert.equal(c.placementReturn,null,'unrelated editing supersedes the bookmark');
  c.placementReturn={id:'solar',phase:'placing'};handlers['world:building-placed']({id:'solar'});assert.equal(c.placementReturn,null,'real placement clears bookmark');
}

// Actual empty-tile selection must not replace the only first-run action
// with a locked Build catalog before supplies have been earned.
vm.runInNewContext(fs.readFileSync('src/civilization/manual-construction-loop.js','utf8'),{window:{Codeopolis:C}});
{
  const c=Object.create(UI),handlers={},opens=[];
  C.events={on:(event,cb)=>handlers[event]=cb};
  c.state={r4Construction:{manualStart:true,stage:'earn'},money:100,solved:[]};
  c.world={world:{tool:{mode:'inspect'}},selectedTile:()=>({}),placedBuildings:()=>[]};
  c.render=()=>{};c.open=tile=>opens.push(tile);c.close=()=>{};c.notify=()=>{};c.bind();
  const tile={x:3,y:2},before=JSON.stringify(c.state);
  handlers['world:selected'](tile);
  assert.equal(opens.length,0,'fresh empty tile inspect must keep starter supplies action reachable');
  assert.deepEqual(c.selected,tile,'ordinary selection still applies');assert.equal(JSON.stringify(c.state),before);
  c.state.r4Construction.stage='solve';handlers['world:selected'](tile);
  assert.equal(opens.length,0,'returning to unfinished starter coding job retains its action on map touch');
  c.state.r4Construction.stage='build';c.state.r4Construction.starterSuppliesIssued=true;handlers['world:selected'](tile);
  assert.deepEqual(opens,[tile],'after real starter supplies, selected empty tile can open Build normally');
  c.state.r4Construction={manualStart:false,stage:'earn'};handlers['world:selected'](tile);
  assert.deepEqual(opens,[tile,tile],'ordinary nonstarter selection stays unchanged');
}
console.log('Actual selection event: fresh/unfinished supplies stay reachable; earned/ordinary empty tile still opens Build.');

// A player-chosen building target is not a reservation, training mission,
// saved quote, or entitlement. Live status comes from the real current row.
const B=C.BuildingCatalogUI;
assert.equal(typeof B.planBuilding,'function','ordinary catalog needs a durable optional building goal');
const plannedState={money:65,buildings:[],current:'two-sum',attempts:{'two-sum':'draft'},learningCity:{active:{challengeId:'stock'},pending:{buildingId:'market'},goal:{buildingId:'lab'}}};
const planRows=[{def:{id:'house',name:'Housing Block'},economyCost:{money:80,resources:{trade:2}},missing:{money:15,resources:{trade:1}},owned:0,locked:null,affordable:false},
  {def:{id:'park',name:'Recovery Park'},economyCost:{money:30,resources:{}},missing:{money:0,resources:{}},owned:0,locked:null,affordable:true}];
C.BuildingRegistry={catalog:()=>planRows,status:(_w,_s,id)=>planRows.find(r=>r.def.id===id)};
const planWorld={buildingDef:id=>planRows.find(r=>r.def.id===id)?.def,tile:(x,y)=>x===3&&y===4?{buildingId:'house',placedAt:123}:null};
const stable=JSON.stringify(plannedState);
const stale=JSON.parse(stable);stale.learningCity.purchaseGoal={buildingId:'obsolete'};
assert.equal(B.buildPlan(stale,planWorld),null,'unknown saved id must not become the registry fallback free building');
assert.equal(B.planBuilding(plannedState,planWorld,'unknown'),false);assert.equal(JSON.stringify(plannedState),stable);
assert.equal(B.planBuilding(plannedState,planWorld,'house'),true);
assert.equal(B.buildPlan(plannedState,planWorld).quote.missing,'15 Coins · 1 Trade');
assert.equal(B.buildPlan(plannedState,planWorld).quote.status,'Need supplies');
let copy=JSON.parse(JSON.stringify(plannedState));delete copy.learningCity.purchaseGoal;assert.equal(JSON.stringify(copy),stable);
planRows[0].missing={money:0,resources:{trade:1}};
assert.equal(B.buildPlan(plannedState,planWorld).quote.missing,'1 Trade');
planRows[0].affordable=true;planRows[0].missing={money:0,resources:{}};
assert.equal(B.buildPlan(plannedState,planWorld).quote.status,'Ready');
planRows[0].owned=1;
assert.equal(B.buildPlan(plannedState,planWorld).quote.status,'Paid · Place');
assert.equal(B.buildPlan(plannedState,planWorld).quote.missing,'');
assert.equal(B.planBuilding(plannedState,planWorld,'park'),true);
assert.equal(B.buildPlan(plannedState,planWorld).id,'park');
assert.equal(B.clearBuildPlan(plannedState,'house'),false);
assert.equal(B.clearBuildPlan(plannedState,'park'),true);
assert.equal(B.buildPlan(plannedState,planWorld),null);
assert.equal(B.planBuilding(plannedState,planWorld,'house'),true);
const exact={id:'house',x:3,y:4,placedAt:123,fromInventory:true};
for(const invalid of [{...exact,id:'park'},{...exact,fromInventory:false},{...exact,moved:true},{...exact,placedAt:124},{...exact,x:2}])assert.equal(B.confirmPlannedPlacement(plannedState,planWorld,invalid),false);
assert.equal(B.buildPlan(plannedState,planWorld).id,'house');
assert.equal(B.confirmPlannedPlacement(plannedState,planWorld,exact),true);
assert.equal(B.confirmPlannedPlacement(plannedState,planWorld,exact),false);
assert.equal(B.buildPlan(plannedState,planWorld),null);
copy=JSON.parse(JSON.stringify(plannedState));delete copy.learningCity.purchaseGoal;assert.equal(JSON.stringify(copy),stable);
console.log('Build plan: exact live quote, goal replacement/cancel/persist, unrelated and moving/free/stale placement rejected, actual paid matching placement clears only once.');

// A reward's optional named goal receipt is detached evidence from the
// accepted transaction, not a payout or a new entitlement. Compare the
// same in-memory plan object; even removing/re-adding the same ID is stale.
planRows[0].owned=0;planRows[0].locked=null;planRows[0].affordable=false;
planRows[0].missing={money:15.125,resources:{trade:2}};
assert.equal(B.planBuilding(plannedState,planWorld,'house'),true);
assert.equal(typeof B.captureGoalProgress,'function','accepted pass needs a precise before-quote, not current-only Build label');
const beforeGoal=B.captureGoalProgress(plannedState,planWorld);
assert.equal(beforeGoal.missingText,'15.13 Coins · 2 Trade');
const unchangedGoal=JSON.stringify(plannedState);
planRows[0].missing={money:12.2,resources:{trade:2}};
assert.equal(B.goalProgress(plannedState,planWorld,beforeGoal,{coins:0,granted:0}),null,'passive Coin drift is not a mission receipt');
assert.equal(B.goalProgress(plannedState,planWorld,beforeGoal,{coins:0,resourceId:'materials',granted:4}),null,'unrelated resource payout cannot credit goal');
assert.equal(B.goalProgress(plannedState,planWorld,beforeGoal,{coins:Infinity,resourceId:'trade',granted:Infinity}),null,'malformed payout cannot claim progress');
planRows[0].missing={money:0,resources:{trade:1}};
const partial=B.goalProgress(plannedState,planWorld,beforeGoal,{coins:80,resourceId:'trade',granted:1});
assert.equal(partial.id,'house');assert.equal(partial.beforeMissing,'15.13 Coins · 2 Trade');assert.equal(partial.afterMissing,'1 Trade');
assert.equal(partial.afterStatus,'Need supplies');assert.equal(partial.newlyReady,false);
assert.equal(partial.payoutText,'80 Coins · 1 Trade');
assert.equal(B.currentGoalReceipt(plannedState,planWorld,partial).id,'house');
planRows[0].missing={resources:{}};planRows[0].affordable=true;
const ready=B.goalProgress(plannedState,planWorld,beforeGoal,{coins:80,resourceId:'trade',granted:2});
assert.equal(ready.newlyReady,true);assert.equal(ready.afterMissing,'Nothing missing');assert.equal(ready.afterStatus,'Ready');
assert.equal(B.captureGoalProgress(plannedState,planWorld),null,'already-ready goal cannot earn duplicate readiness');
assert.equal(JSON.stringify(plannedState),unchangedGoal,'snapshot, compare and reveal validation are read-only');
B.clearBuildPlan(plannedState,'house');B.planBuilding(plannedState,planWorld,'house');
assert.equal(B.currentGoalReceipt(plannedState,planWorld,ready),null,'same ID re-planned is a different intent');
assert.equal(B.goalProgress(plannedState,planWorld,beforeGoal,{coins:80,resourceId:'trade',granted:2}),null);
planRows[0].locked='Research required';planRows[0].affordable=false;
planRows[0].missing={money:3,resources:{trade:1}};
const lockedGoal=B.captureGoalProgress(plannedState,planWorld);
planRows[0].missing={resources:{}};planRows[0].affordable=true;
const stillLocked=B.goalProgress(plannedState,planWorld,lockedGoal,{coins:5,resourceId:'trade',granted:1});
assert.equal(stillLocked.newlyReady,false);assert.equal(stillLocked.afterStatus,'Locked · Research required');
planRows[0].locked=null;
const unlocked=B.goalProgress(plannedState,planWorld,lockedGoal,{coins:0,granted:0});
assert.equal(unlocked.newlyReady,true);assert.equal(unlocked.payoutText,'');
assert.equal(unlocked.beforeStatus,'Locked · Research required');assert.equal(unlocked.afterStatus,'Ready');
const priorStarter=C.ManualConstructionLoop;C.ManualConstructionLoop={starterOffer:()=>true};
assert.equal(B.currentGoalReceipt(plannedState,planWorld,unlocked),null,'starter route supersedes any malformed old ordinary goal');C.ManualConstructionLoop=priorStarter;
console.log('Goal receipt: precise before/current quote, genuine relevant payout vs passive drift, partial/locked/ready and stale same-id replacement; no writes.');

// Hash Market has an actual Build/Place identity even while research or
// funding is locked. Wallet research and lifetime milestones are different.
{
  const r={def:{id:'market',name:'Hash Market',district:'hash',cost:320},economyCost:{money:176,resources:{trade:4,materials:2}},
    locked:'Learn more first: 11 more Trade earned',owned:0,affordable:true,missing:{resources:{}},
    resourceGate:{gate:{resourceId:'trade',minEarned:24,minDistrictLevel:1,support:{materials:8}},earned:13,districtLevel:1,locked:true}};
  const tech={unlocked:false,researchable:false,requirements:[
    {type:'age',have:1,need:2,met:false},{type:'tech',id:'foundational_engineering',met:false},
    {type:'mastery',have:1,need:2,level:2,branch:'data',met:false},{type:'resource',id:'trade',have:5,need:24,met:false}]};
  C.TechnologyTree={BY_ID:{foundational_engineering:{name:'Foundational Engineering'}}};
  const city={unlocked:true,cost:70,balance:110,missingPrerequisites:[]};
  const read=()=>C.BuildingCatalogUI.marketDecision(r,tech,city,{trade:13,materials:26});
  const before=JSON.stringify({r,tech,city});
  const m=read();
  assert.equal(m.action,'Build · Locked');assert.equal(m.ready,false);
  assert.equal(m.wallet.text,'Trade in wallet for Indexed Data: 5 / 24 · 19 more needed in wallet');
  assert.equal(m.lifetime[0].text,'Lifetime Trade earned: 13 / 24 · 11 more to earn');
  assert.equal(m.lifetime[1].text,'Trade district level: 1 / 1');
  assert.equal(m.lifetime[2].text,'Lifetime Materials earned: 26 / 8');
  assert.equal(m.city,'City Research: Hash Infrastructure · Researched');
  assert.equal(m.indexed,'Concept Tech: Indexed Data · Locked');
  assert.ok(m.requirements.some(x=>x.text==='Age: 1 / 2'&&!x.met));
  assert.ok(m.requirements.some(x=>x.text==='Foundational Engineering'&&!x.met));
  assert.ok(m.requirements.some(x=>x.text==='Data concepts at mastery 2+: 1 / 2'&&!x.met));
  assert.equal(JSON.stringify({r,tech,city}),before);
  tech.unlocked=true;tech.requirements[3].have=0;tech.requirements[3].met=false;
  r.resourceGate.earned=27;r.resourceGate.locked=false;r.locked=null;r.affordable=false;
  const funded=C.BuildingCatalogUI.marketDecision(r,tech,city,{trade:27,materials:26});
  assert.equal(funded.wallet.text,'Trade in wallet: 0 · Indexed Data already researched');
  assert.equal(funded.wallet.met,true);assert.equal(funded.lifetime[0].text,'Lifetime Trade earned: 27 / 24');
  assert.equal(funded.action,'Build · Need supplies');assert.equal(funded.ready,false);
  r.affordable=true;assert.equal(read().action,'Build');
  r.owned=1;assert.equal(read().action,'Place owned ×1');
  console.log('Hash Market: distinct actual wallet and lifetime progress, explicit Build/Place identity, no gate mutation.');
}
