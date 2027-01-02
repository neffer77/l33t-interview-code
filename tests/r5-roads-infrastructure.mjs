import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';class World{constructor(){this.tiles={'1,1':{road:true},'2,1':{road:true},'3,1':{road:true}};this.buildings=[{x:1,y:0,id:'solar'},{x:3,y:0,id:'house'},{x:7,y:0,id:'lab'}]}roadTiles(){return Object.entries(this.tiles).filter(([,t])=>t.road).map(([q])=>{const[x,y]=q.split(',').map(Number);return{x,y}})}placedBuildings(){return this.buildings}neighbors(x,y){return[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:x+dx,y:y+dy})).filter(p=>p.x>=0&&p.y>=0&&p.x<10&&p.y<5)}serviceProfile(x,y){const b=this.buildings.find(v=>v.x===x&&v.y===y);return b.id==='solar'?{powerSupply:20,powerDemand:1,roadRequired:true}:{powerSupply:0,powerDemand:5,roadRequired:true}}footprintCellsAt(x,y){return{cells:[{x,y}],anchor:{x,y},tile:{buildingId:'x'}}}anchorFor(x,y){return{x,y}}buildingServiceStatus(x,y){const p=this.serviceProfile(x,y);return{...p,roadConnected:true,efficiency:1,issues:[],city:{workerRatio:1,housingRatio:1}}}}const C={get:n=>n==='WorldSystem'?World:null,events:{emit(){}}};const ctx={window:{Codeopolis:C}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/civilization/infrastructure-network.js','utf8'),ctx);assert.equal(C.InfrastructureNetwork.install(),true);const w=new World(),net=w.infrastructureNetwork();assert.equal(net.components.length,1);assert.equal(net.connectedBuildings,2);assert.equal(net.poweredBuildings,2);assert.equal(net.powerSupply,20);assert.equal(net.powerDemand,6);assert.equal(w.infrastructureStatus(3,0).powerConnected,true);assert.equal(w.infrastructureStatus(7,0).roadConnected,false);assert.ok(w.buildingServiceStatus(7,0).efficiency<.5);const visuals=fs.readFileSync('src/civilization/phaser/service-visuals.js','utf8');assert.match(visuals,/InfrastructureNetwork/);assert.match(visuals,/poweredComponents/);assert.match(visuals,/footprintCenter/);console.log('R5 roads and infrastructure: ok');

// Exercise the actual planner's input transactions, including an occupied tail
// of a 2×2 footprint. No model-wide road event can announce a preview or undo.
const plannerBus={emit(){}};
const plannerC={events:plannerBus};
const clockTimers=new Map();let clockSeq=0;
const plannerVM=vm.createContext({window:{Codeopolis:plannerC},setTimeout:(fn,ms)=>{clockTimers.set(++clockSeq,{fn,ms});return clockSeq},clearTimeout:id=>clockTimers.delete(id)});
vm.runInContext(fs.readFileSync('src/civilization/road-planner-ui.js','utf8'),plannerVM);
const planner=Object.create(plannerC.RoadPlannerUI.prototype);
let roads=new Set(), before, selected, cues=[];
const plots={'2,2':{buildingId:'house',placedAt:12},'3,2':{occupiedBy:'2,2'},'2,3':{occupiedBy:'2,2'},'3,3':{occupiedBy:'2,2'}};
const key=(x,y)=>`${x},${y}`;
planner.scene={showRoadConnections:lots=>cues.push(Array.from(lots,({x,y})=>[x,y]))};
planner.world={
  neighbors:w.neighbors, tile(x,y){return plots[key(x,y)]||{road:roads.has(key(x,y))}},
  anchorFor(x,y){return plots[key(x,y)]?.occupiedBy?{x:2,y:2}:{x,y}},
  adjacencyStatus(){return {roadConnected:[...roads].some(k=>['4,2','4,3','3,4'].includes(k))}},
  setRoad(x,y,on){const k=key(x,y),changed=roads.has(k)!==on;if(plots[k])return {ok:false};
    if(on)roads.add(k); else roads.delete(k); return {ok:true,changed}},
  select(x,y){selected=[x,y]},
  beginCityEdit(){before=new Set(roads);return true},
  commitCityEdit(){return true},
  cancelCityEdit(){roads=new Set(before);return true}
};
planner.pointerTile=p=>p;planner.haptic=()=>{};planner.active=()=>true;
const captionClasses=new Set();planner.edgeHint={textContent:'',parentElement:{classList:{toggle(c,v){v?captionClasses.add(c):captionClasses.delete(c)}}}};
planner.world.buildingDef=id=>({name:id==='house'?'Housing Block':'Other'});
planner.applyAt({x:4,y:2});
assert.deepEqual(cues,[[[2,2]]], 'manual first road announces the footprint anchor, not the road tile');
assert.equal(planner.edgeHint.textContent,'Road access: Housing Block','ordinary Roads needs a named connection outcome even without a guide');
assert.ok(captionClasses.has('has-access'));
assert.equal(planner.roadOutcome.lots[0].placedAt,12);
assert.deepEqual(Array.from(planner.roadOutcome.lots,p=>[p.x,p.y,p.id]),[[2,2,'house']]);
assert.deepEqual(selected,[4,2]);
planner.applyAt({x:4,y:3});
planner.applyAt({x:4,y:2});
assert.equal(cues.length,1,'adding another road and erasing must not announce');
assert.notEqual(planner.edgeHint.textContent,'Road access lost: Housing Block','alternate adjacent road keeps access');
planner.applyAt({x:4,y:3});
assert.equal(planner.edgeHint.textContent,'Road access lost: Housing Block','last adjacent road actually erased');
assert.ok(captionClasses.has('has-loss'));
assert.equal(planner.roadOutcome.lots[0].placedAt,12);
assert.equal(cues.length,1,'loss must not replay the gained map badge');
planner.applyAt({x:4,y:2});
assert.equal(planner.edgeHint.textContent,'Road access: Housing Block','restored actual access replaces loss');
assert.equal(cues.length,2,'restoration announces genuine gain once');
planner.setBoundaryHint(false);
roads.clear();before=new Set(roads);
roads.add('4,2');roads.add('4,3');before=new Set(roads);
planner.down={id:1};planner.stroke={value:false,changed:0,cells:new Map(),dragged:true};
planner.stageRoad(4,2);planner.stageRoad(4,3);
assert.equal(planner.edgeHint.textContent,'','uncommitted erasure is not announced');
planner.cancelStroke();
assert.equal(roads.size,2,'cancel restores roads');
assert.equal(planner.edgeHint.textContent,'','cancel never shows loss');
planner.down={id:1};planner.stroke={value:false,changed:0,cells:new Map(),dragged:true};
planner.stageRoad(4,2);planner.stageRoad(4,3);planner.finishPointer({id:1,x:4,y:3},false);
assert.equal(roads.size,2,'release must not commit a staged erase');
assert.equal(planner.edgeHint.textContent,'','no loss before explicit Erase roads');
planner.confirmStroke();
assert.equal(planner.edgeHint.textContent,'Road access lost: Housing Block','committed erase stroke reports exact lost access');
const lossTimer=clockTimers.get(planner.roadOutcome.timer);lossTimer.fn();
assert.equal(planner.edgeHint.textContent,'','loss expires');
roads.clear();planner.setBoundaryHint(false);
assert.equal(planner.edgeHint.textContent,'','a new gesture never repeats previous outcome');
assert.ok(!captionClasses.has('has-access'));
roads.clear();before=new Set(roads);
planner.stroke={value:true,changed:0,cells:new Map(),dragged:true};planner.stageRoad(4,2);planner.cancelStroke();
assert.equal(roads.size,0);assert.equal(cues.length,2,'cancelled stroke must not announce');
planner.down={id:1};planner.stroke={value:true,changed:0,cells:new Map(),dragged:true};
planner.stageRoad(4,2);planner.stageRoad(4,3);
assert.equal(cues.length,2,'uncommitted stroke must not announce');
planner.finishPointer({id:1,x:4,y:3},false);
assert.equal(roads.size,0,'release must not commit a staged road');
planner.confirmStroke();
assert.deepEqual(cues,[[[2,2]],[[2,2]],[[2,2]]],'commit announces the building once across the stroke');
assert.equal(planner.edgeHint.textContent,'Road access: Housing Block');
const committedTimer=clockTimers.get(planner.roadOutcome.timer);
assert.ok(committedTimer&&committedTimer.ms<=3200);
committedTimer.fn();assert.equal(planner.edgeHint.textContent,'','bounded status expires independent of renderer');
roads.clear();before=new Set(roads);
planner.down={id:1};planner.stroke={value:true,changed:0,cells:new Map(),dragged:true};planner.stageRoad(4,2);planner.finishPointer({id:1,x:4,y:2},false);planner.confirmStroke();
assert.equal(planner.edgeHint.textContent,'Road access: Housing Block');
roads.clear();planner.refreshRoadOutcome();assert.equal(planner.edgeHint.textContent,'','actual disconnect clears outcome');
planner.applyAt({x:4,y:2});
plots['2,2'].placedAt++;
planner.refreshRoadOutcome();assert.equal(planner.edgeHint.textContent,'','replacement cannot inherit a named outcome');
plots['2,2'].placedAt=12;
const attrs={};planner.edgeHint.setAttribute=(k,v)=>attrs[k]=v;planner.edgeHint.removeAttribute=k=>delete attrs[k];
const genericWorld=planner.world,oldScene=planner.scene;
const twoLots=[{x:2,y:2,id:'house',placedAt:12},{x:6,y:2,id:'park',placedAt:20}];
const reach=new Set(['2,2','6,2']),labels=[];
planner.world={tile(x,y){const v=twoLots.find(v=>v.x===x&&v.y===y);return v?{buildingId:v.id,placedAt:v.placedAt}:null;},
  infrastructureStatus(x,y){return {roadConnected:reach.has(key(x,y))}},adjacencyStatus(){return {roadConnected:false}},
  buildingDef(id){return {name:id==='house'?'Housing Block':'Recovery Park'}}};
planner.scene={showRoadConnections:lots=>labels.push(lots)};
planner.showNewRoadAccess(new Map(twoLots.map(v=>[key(v.x,v.y),v])));
assert.equal(planner.edgeHint.textContent,'Road access: Housing Block + 1 more');
assert.equal(attrs['aria-label'],'Road access: Housing Block, Recovery Park. Power and other services are separate.');
assert.equal(labels[0].length,2,'actual infrastructure takes precedence over adjacency-only presentation');
reach.delete('2,2');planner.refreshRoadOutcome();
assert.equal(planner.edgeHint.textContent,'Road access: Recovery Park','stale disconnected building removed without hiding still-live lot');
planner.clearRoadOutcome();assert.equal(attrs['aria-label'],undefined);
// Undo is a new committed change only when a road edit really removes access.
let undoLabel='Paint road stroke',undoTx=null;
planner.world.placedBuildings=()=>twoLots;
planner.world.ensureEditState=()=>({undo:[{label:undoLabel}],tx:undoTx});
reach.add('2,2');
const lossBefore=planner.roadUndoBefore();
assert.equal(lossBefore.lots.size,2);
reach.clear();
planner.showRoadUndoLoss(lossBefore,{ok:true,label:undoLabel});
assert.equal(planner.edgeHint.textContent,'Road access lost: Housing Block + 1 more');
assert.equal(attrs['aria-label'],'Road access lost: Housing Block, Recovery Park. Power and other services are separate.');
assert.equal(labels.length,1,'loss never triggers green map cues');
reach.add('2,2');planner.refreshRoadOutcome();
assert.equal(planner.edgeHint.textContent,'Road access lost: Recovery Park');
twoLots[1].placedAt++;planner.refreshRoadOutcome();
assert.equal(planner.edgeHint.textContent,'','replacement cannot inherit loss');
twoLots[1].placedAt--;
undoLabel='Upgrade building';assert.equal(planner.roadUndoBefore(),null);
undoLabel='Paint road stroke';undoTx={};assert.equal(planner.roadUndoBefore(),null,'uncommitted gesture cancellation is not Undo loss');
undoTx=null;
planner.world=genericWorld;planner.scene=oldScene;
console.log('Road connection feedback: committed tap and stroke only, exact multi-tile anchor, no redundant or cancelled cue: ok');

// Use the real catalog definition and services module, not a mocked supplier.
const app=fs.readFileSync('app.js','utf8');
const buildings=vm.runInNewContext(app.slice(app.indexOf('const BUILDINGS='),app.indexOf('const TECH='))+';BUILDINGS');
class RealServicesWorld extends World{
  tile(x,y){const b=this.buildings.find(v=>v.x===x&&v.y===y);return b?{buildingId:b.id}:this.tiles[x+','+y]}
  buildingDef(id){return buildings.find(b=>b.id===id)}
}
RealServicesWorld.prototype.__r5Infrastructure=false;
const liveC={get:n=>n==='WorldSystem'?RealServicesWorld:null,register(_n,m){this.services=m},events:{emit(){}}};
const liveVm=vm.createContext({window:{Codeopolis:liveC},setTimeout:(fn,ms)=>{clockTimers.set(++clockSeq,{fn,ms});return clockSeq},clearTimeout:id=>clockTimers.delete(id)});
for(const name of ['city-services','infrastructure-network'])vm.runInContext(fs.readFileSync('src/civilization/'+name+'.js','utf8'),liveVm);
assert.equal(liveC.services.install(),true);
assert.equal(liveC.InfrastructureNetwork.install(),true);
const real=new RealServicesWorld();
delete real.tiles['2,1'];
assert.equal(real.buildingServiceStatus(3,0).roadConnected,true);
assert.equal(real.buildingServiceStatus(3,0).powerConnected,false,'a Wind Farm on another network does not power this House');
real.tiles['2,1']={road:true};
assert.equal(real.infrastructureNetwork().powerSupply,18,'the actual Wind Farm supplies the real connected road network');
assert.equal(real.buildingServiceStatus(3,0).powerConnected,true);
delete real.tiles['1,1'];
assert.equal(real.buildingServiceStatus(3,0).powerConnected,false,'removing the Wind Farm’s road removes the connection');
// The road-access predicate means at least one road touching a footprint;
 // cutting a remote bridge can change power without losing road access.
real.tiles={'1,1':{road:true},'2,1':{road:true},'3,1':{road:true}};
assert.equal(real.infrastructureStatus(3,0).roadConnected,true);
delete real.tiles['2,1'];
assert.equal(real.infrastructureStatus(3,0).roadConnected,true);
assert.equal(real.infrastructureStatus(3,0).powerConnected,false);
real.tiles['4,0']={road:true};delete real.tiles['3,1'];
assert.equal(real.infrastructureStatus(3,0).roadConnected,true,'alternate adjacent road retains road access even on another component');
delete real.tiles['4,0'];
assert.equal(real.infrastructureStatus(3,0).roadConnected,false);
delete real.tiles['1,1'];
console.log('Wind Farm supply follows the actual connected road component: ok');

/* Exact Campaign receipt + real network + actual planner transactions. The
   joining cell is not next to the House, so adjacency alone won't find it. */
vm.runInContext(fs.readFileSync('src/progression/interview-city-campaign.js','utf8'),liveVm);
vm.runInContext(fs.readFileSync('src/civilization/road-planner-ui.js','utf8'),liveVm);
real.buildings[1].tile={placedAt:12};
real.tiles={'1,1':{road:true},'3,1':{road:true}};
real.world={tool:{mode:'road'}};
real.state={interviewCityCampaign:{lastCompleted:{need:{kind:'infrastructure',service:'power'},
  origin:{x:3,y:0,id:'house',placedAt:12}}}};
real.setRoad=(x,y,on)=>{
  const k=key(x,y),changed=!!real.tiles[k]?.road!==on;
  if(on)real.tiles[k]={road:true};else delete real.tiles[k];
  return {ok:true,changed};
};
real.select=()=>{};
real.adjacencyStatus=(x,y)=>({roadConnected:real.infrastructureStatus(x,y)?.roadConnected});
real.beginCityEdit=()=>true;real.commitCityEdit=()=>true;
real.cancelCityEdit=()=>{delete real.tiles['2,1'];return true};
const powerPlanner=Object.create(liveC.RoadPlannerUI.prototype),powerCues=[];
Object.assign(powerPlanner,{world:real,state:real.state,pointerTile:p=>p,haptic(){},
  scene:{showPowerConnection(p){powerCues.push([p.id,p.x,p.y,p.placedAt])}}});
powerPlanner.applyAt({x:3,y:2});
assert.deepEqual(powerCues,[],'new road without live supply does not announce power');
powerPlanner.down={id:9};powerPlanner.stroke={value:true,changed:0,cells:new Map(),dragged:true};
powerPlanner.stageRoad(2,1);
assert.equal(real.infrastructureStatus(3,0).powerConnected,false);
assert.deepEqual(powerCues,[],'uncommitted preview does not create live power or announce');
powerPlanner.cancelStroke();
assert.equal(real.infrastructureStatus(3,0).powerConnected,false);
powerPlanner.down={id:9};powerPlanner.stroke={value:true,changed:0,cells:new Map(),dragged:true};
powerPlanner.stageRoad(2,1);
powerPlanner.finishPointer({id:9,x:2,y:1},false);powerPlanner.confirmStroke();
assert.deepEqual(powerCues,[['house',3,0,12]],'a committed remote join must announce power at the exact paid House');
powerPlanner.applyAt({x:2,y:1});
powerPlanner.applyAt({x:2,y:1});
assert.equal(powerCues.length,1,'first connection is not farmable by disconnecting and reconnecting');
// A normal road commit (not a campaign result) can alter an exact
// remote completed consumer's power, while its own road stays connected.
const remote=new RealServicesWorld();
remote.buildings=[{id:'solar',x:1,y:0},{id:'house',x:3,y:0},{id:'park',x:4,y:0}];
const placed=new Map(remote.buildings.map((b,i)=>[key(b.x,b.y),{buildingId:b.id,placedAt:30+i,constructionStatus:'complete'}]));
remote.tile=(x,y)=>placed.get(key(x,y))||remote.tiles[key(x,y)];
remote.tiles={'1,1':{road:true},'3,1':{road:true},'4,1':{road:true}};
remote.world={tool:{mode:'road'}};remote.state={};
remote.setRoad=(x,y,on)=>{const k=key(x,y),changed=!!remote.tiles[k]?.road!==on;if(on)remote.tiles[k]={road:true};else delete remote.tiles[k];return {ok:true,changed}};
remote.select=()=>{};remote.adjacencyStatus=(x,y)=>({roadConnected:remote.infrastructureStatus(x,y)?.roadConnected});
remote.beginCityEdit=()=>true;remote.commitCityEdit=()=>true;
let last='Erase road stroke';remote.ensureEditState=()=>({undo:[{label:last}]});
const ordinary=Object.create(liveC.RoadPlannerUI.prototype);
let full='';const classes=new Set();
Object.assign(ordinary,{world:remote,state:remote.state,pointerTile:p=>p,haptic(){},scene:{},
  edgeHint:{textContent:'',setAttribute(k,v){if(k==='aria-label')full=v},removeAttribute(k){if(k==='aria-label')full=''},parentElement:{classList:{toggle(k,on){on?classes.add(k):classes.delete(k)}}}}});
const demand=()=>remote.infrastructureNetwork().buildings.filter(b=>['house','park'].includes(b.id)).map(b=>[b.id,b.roadConnected,b.powerConnected]);
assert.deepEqual(Array.from(demand(),x=>Array.from(x)),[['house',true,false],['park',true,false]]);
// Deliberate staged road forecast is a read-only projection of the exact graph.
const proposal=(x,y,value)=>({value,staged:true,cells:new Map([[key(x,y),{x,y,kind:value?'add':'erase'}]])});
const forecastSnapshot=()=>JSON.stringify({tiles:remote.tiles,plots:[...placed],state:remote.state,world:remote.world});
const dryBefore=forecastSnapshot();
const bridge=ordinary.forecastRoadAccess(proposal(2,1,true));
assert.deepEqual(Array.from(bridge.powerGained,b=>[b.id,b.x,b.y,b.placedAt]),[['house',3,0,31],['park',4,0,32]]);
assert.equal(bridge.roadGained.length,0);assert.equal(bridge.powerLost.length,0);
assert.equal(forecastSnapshot(),dryBefore,'forecast must be read only, including exact identities');
assert.equal(ordinary.roadOutcome,undefined);
placed.get('1,0').constructionStatus='active';
assert.equal(ordinary.forecastRoadAccess(proposal(2,1,true)).powerGained.length,0,'nominal construction cannot promise operating power');
placed.get('1,0').constructionStatus='complete';
placed.get('4,0').constructionStatus='queued';
assert.deepEqual(Array.from(ordinary.forecastRoadAccess(proposal(2,1,true)).powerGained,b=>b.id),['house']);
placed.get('4,0').constructionStatus='complete';
assert.equal(ordinary.forecastRoadAccess(proposal(3,1,true)),null,'a stale formerly eligible tile cannot promise effects');
assert.equal(ordinary.forecastRoadAccess({...proposal(2,1,true),staged:false}),null,'no impact during held gesture');
const forecastAttrs={};
ordinary.roadImpact={dataset:{},textContent:'',hidden:true,setAttribute(k,v){forecastAttrs[k]=v},removeAttribute(k){delete forecastAttrs[k]}};
ordinary.renderRoadForecast(bridge);
assert.equal(ordinary.roadImpact.textContent,'If confirmed: Grid +2');
assert.match(forecastAttrs['aria-label'],/Housing Block at plot 3, 0, Recovery Park at plot 4, 0/);
assert.match(forecastAttrs['aria-label'],/not full grid capacity or building output/);
assert.equal(ordinary.roadImpact.hidden,false);
ordinary.renderRoadForecast(null);
assert.equal(ordinary.roadImpact.hidden,true);assert.equal(ordinary.roadImpact.textContent,'');assert.equal(ordinary.stagedImpact,null);
assert.equal(forecastAttrs['aria-label'],undefined);

ordinary.applyTile(2,1,true);
assert.match(full,/Powered road gained: Housing Block at plot 3, 0, Recovery Park at plot 4, 0/,'indirect completed demand lots are named; neither loses local road');
assert.match(full,/not full grid capacity or building output/);
assert.equal(ordinary.roadOutcome.powerLots.length,2);
assert.deepEqual(Array.from(demand(),x=>Array.from(x)),[['house',true,true],['park',true,true]]);
ordinary.applyTile(2,2,true);assert.equal(ordinary.roadOutcome,null,'unrelated edit has no receipt');
ordinary.applyTile(2,2,false);
const beforeCut=forecastSnapshot();
const cut=ordinary.forecastRoadAccess(proposal(2,1,false));
assert.deepEqual(Array.from(cut.powerLost,b=>b.id),['house','park']);
assert.equal(cut.roadLost.length,0);
assert.equal(forecastSnapshot(),beforeCut);
const local=ordinary.forecastRoadAccess(proposal(4,1,false));
assert.deepEqual(Array.from(local.roadLost,b=>b.id),['park']);
assert.ok(local.powerLost.some(b=>b.id==='park'));
console.log('Dry staged infrastructure forecast: exact commissioned remote gain/loss, local access, stale/held exclusions, readable caption, no state or receipt.');
ordinary.applyTile(2,1,false);
assert.match(full,/Powered road lost: Housing Block at plot 3, 0, Recovery Park at plot 4, 0/);
assert.ok(classes.has('has-loss'));assert.deepEqual(Array.from(demand(),x=>Array.from(x)),[['house',true,false],['park',true,false]]);
const powerUndo=ordinary.roadUndoBefore();
remote.setRoad(2,1,true);ordinary.showRoadUndoLoss(powerUndo,{ok:true,label:last});
assert.match(full,/Powered road gained: Housing Block/,'real Undo of erase restores a powered road even without adjacency gain');
placed.get('3,0').placedAt=99;ordinary.refreshRoadOutcome();
assert.ok(!full.includes('Housing Block')&&full.includes('Recovery Park'),'same-name replacement cannot inherit old receipt');
ordinary.clearRoadOutcome();remote.setRoad(2,1,false);
// A generator under construction is not a commissioned city power source,
// even if the legacy graph already exposes a nominal supply.
placed.get('1,0').constructionStatus='active';
ordinary.applyTile(2,1,true);assert.equal(ordinary.roadOutcome,null,'no receipt for nominal uncommissioned source');
assert.deepEqual(Array.from(demand(),x=>Array.from(x)),[['house',true,true],['park',true,true]],'test specifically distinguishes legacy nominal graph from commissioned source');
ordinary.applyTile(2,1,false);placed.get('1,0').constructionStatus='complete';
placed.get('4,0').constructionStatus='queued';
ordinary.applyTile(2,1,true);
assert.match(full,/Housing Block/);assert.ok(!full.includes('Recovery Park'),'queued demand plot excluded');
ordinary.cancelStroke();assert.equal(full,'');
console.log('Actual ordinary remote powered roads: exact completed consumers, gain/loss/Undo, unrelated no-op and stale/queued/nominal supply excluded.');

const receipt=real.state.interviewCityCampaign.lastCompleted;
for(const origin of [{...receipt.origin,placedAt:13},{...receipt.origin,placedAt:null},receipt.origin]){
  real.state.interviewCityCampaign.lastCompleted={need:receipt.need,origin};
  if(origin===receipt.origin)real.state.simCityGrowth={history:[{kind:'build',id:'house',x:3,y:0,at:12}]};
  powerPlanner.applyAt({x:2,y:1});powerPlanner.applyAt({x:2,y:1});
  assert.equal(powerCues.length,1,'a replacement, old receipt without identity, or bonus cannot announce power');
}
delete real.state.simCityGrowth;
real.state.interviewCityCampaign.lastCompleted={need:receipt.need,origin:receipt.origin};
powerPlanner.applyAt({x:2,y:1});
powerPlanner.applyAt({x:2,y:1});
assert.deepEqual(powerCues,[['house',3,0,12],['house',3,0,12]],'another unmet eligible receipt can use a real commit by tap');
real.state=JSON.parse(JSON.stringify(real.state));
powerPlanner.state=real.state;
powerPlanner.applyAt({x:2,y:1});
powerPlanner.applyAt({x:2,y:1});
assert.equal(powerCues.length,2,'save and load preserve the receipt’s already-shown flag');
console.log('Campaign power connection: actual committed network, exact original, no preview, bonus, replacement or repeat: ok');

// Pan is a transient input submode, not a different world tool. Entering
// it rolls back an in-flight brush preview without changing guide ownership.
const panPlanner=Object.create(plannerC.RoadPlannerUI.prototype);
const panGuide={x:2,y:2,placedAt:12};
const panPower={kind:'connect',steps:[{x:2,y:1}]};
const panWorld={world:{tool:{mode:'road'}},cancelled:0,cancelCityEdit(){this.cancelled++;return true}};
Object.assign(panPlanner,{world:panWorld,guideLot:panGuide,powerPlan:panPower,
  scene:{drag:{id:1},groundTap:true},stroke:{value:true,changed:1},down:{id:1},lastPaint:{x:1,y:1},render(){}});
assert.equal(typeof panPlanner.setPanning,'function','Road planner needs explicit Pan / Resume painting without Done');
assert.equal(panPlanner.painting(),true);
assert.equal(panPlanner.setPanning(true),true);
assert.equal(panPlanner.painting(),false);
assert.equal(panWorld.world.tool.mode,'road');
assert.equal(panWorld.cancelled,0,'dry preview does not open an edit to roll back');
assert.equal(panPlanner.stroke,null);
assert.equal(panPlanner.down,null);
assert.equal(panPlanner.scene.drag,null);
assert.equal(panPlanner.scene.groundTap,false);
assert.equal(panPlanner.scene.roadPanMode,true);
assert.equal(panPlanner.guideLot,panGuide);
assert.equal(panPlanner.powerPlan,panPower);
// A pointer release captured before the switch cannot edit the road.
panPlanner.down={id:1,tile:{x:2,y:1},x:4,y:4};
panPlanner.applyAt=()=>{throw Error('Pan pointer must never reach the brush')};
panPlanner.finishPointer({id:1,x:4,y:4},false);
assert.equal(panPlanner.setPanning(false),true);
assert.equal(panPlanner.painting(),true);
assert.equal(panPlanner.scene.roadPanMode,false);
assert.equal(panPlanner.down,null);
assert.equal(panPlanner.guideLot,panGuide);
assert.equal(panPlanner.powerPlan,panPower);
panWorld.world.tool.mode='inspect';
assert.equal(panPlanner.setPanning(true),false,'ordinary inspect owns the camera, not a road mode');
class RestoredPlanner extends plannerC.RoadPlannerUI{install(){}bind(){}render(){}}
const restoredRoadScene={layout:{}},restoredRoadWorld={world:{tool:{mode:'road'}}};
const restoredRoad=new RestoredPlanner({},restoredRoadWorld,restoredRoadScene,{});
assert.equal(restoredRoadScene.roadPanMode,true,'restored active Road tool starts camera-only, never an unexpected live brush');
assert.equal(restoredRoad.painting(),false);
const restoredInspectScene={layout:{}};
new RestoredPlanner({},{world:{tool:{mode:'inspect'}}},restoredInspectScene,{});
assert.equal(restoredInspectScene.roadPanMode,false);
console.log('Road Pan is transient, cancels partial strokes, preserves literal guide and power target, and ignores stale release: ok');

// Citizen sprites have separate pointer handlers, not the scene's ground
// selection handler. Camera-only road Pan must also reject their panels.
for(const file of ['world-interactions','citizen-dialogue-mentorship'])
  vm.runInContext(fs.readFileSync('src/civilization/phaser/'+file+'.js','utf8'),plannerVM);
const panScene={roadPanMode:true,add:{rectangle(){throw Error("Camera-only road Pan must not create an interaction overlay")}}},emptyState={};
assert.equal(plannerC.WorldInteractions.openCitizen(panScene,{id:'c1'},emptyState,panWorld),null);
assert.equal(plannerC.WorldInteractions.openBuilding(panScene,{id:'house'},emptyState,panWorld),null);
assert.equal(plannerC.CitizenDialogueMentorship.open(panScene,{id:'c1'},emptyState,panWorld),null);
assert.deepEqual(emptyState,{},'pan interaction cannot create visits or mentorship state');

// The preview must not advertise occupied footprint tails or decorations.
const guidePlanner=Object.create(plannerC.RoadPlannerUI.prototype);
guidePlanner.guideLot={x:2,y:2,placedAt:12};
let connected=false;
guidePlanner.world={
  neighbors:w.neighbors,
  tile(x,y){return plots[key(x,y)]||null},
  decorationAt(x,y){return x===1&&y===2},
  adjacencyStatus(){return {roadConnected:connected}}
};
assert.deepEqual(Array.from(guidePlanner.roadGuideOptions(),p=>key(p.x,p.y)),['2,1']);
connected=true;
assert.equal(guidePlanner.roadGuideOptions().length,0);
connected=false;
guidePlanner.guideLot.placedAt=13;
assert.equal(guidePlanner.roadGuideOptions().length,0,'stale placement cannot receive a cue');
console.log('First-house road suggestion: skips occupied and decorated neighbors; connected and stale plots are excluded: ok');

// On a short shell, focusing a dock action can scroll the positioned parent.
// The outline must still land on the physical point the player will tap.
const guideHost={scrollTop:270,scrollLeft:11,clientTop:2,clientLeft:1,getBoundingClientRect(){return {top:24,left:8}}};
guidePlanner.host=guideHost;
guidePlanner.guideLot.placedAt=12;
guidePlanner.world.world={tool:{mode:'road'}};
guidePlanner.locate={hidden:true};

guidePlanner.firstCopy={hidden:true,parentElement:{classList:{toggle(){}}}};
guidePlanner.guide={
  hidden:true,offsetParent:guideHost,style:{},dataset:{},
  getBoundingClientRect(){
    const width=parseFloat(this.style.width),height=parseFloat(this.style.height);
    return {width,height,x:8+1+parseFloat(this.style.left)-guideHost.scrollLeft-width/2,
      y:24+2+parseFloat(this.style.top)-guideHost.scrollTop-height/2};
  }
};
guidePlanner.showRoadGuide({tile:{x:3,y:5},p:{x:178,y:191},w:39.7,h:19.8});
const physical=guidePlanner.guide.getBoundingClientRect();
assert.ok(Math.abs(physical.x+physical.width/2-178)<0.01);
assert.ok(Math.abs(physical.y+physical.height/2-191)<0.01);
assert.equal(guidePlanner.guide.hidden,false);
let tracked=0;
guidePlanner.trackRoadGuide=()=>tracked++;
guidePlanner.invalidateRoadGuide();
assert.equal(guidePlanner.guide.hidden,true,'resize hides the previous visible cue synchronously');
assert.equal(guidePlanner.guideSettleFrames,2,'the guide waits for fresh camera geometry');
assert.equal(tracked,1,'active guide requests reprojection');
console.log('First-house road outline maps to the same viewport point after a dock focus scroll: ok');

guidePlanner.showRoadGuide(null,true);
assert.equal(guidePlanner.locate.hidden,false,'the locator is shown only in the hidden legal-guide state');
connected=true;
guidePlanner.showRoadGuide(null);
assert.equal(guidePlanner.locate.hidden,true);
assert.equal(guidePlanner.firstCopy.hidden,false);
assert.equal(guidePlanner.firstCopy.textContent,'Housing Block connected');
connected=false;
guidePlanner.showRoadGuide(null);
assert.equal(guidePlanner.firstCopy.hidden,true,'Undo restores planner help rather than a stale connection');
assert.equal(guidePlanner.locate.hidden,true,'no hidden-target measurement has been made yet');
console.log('First-road planner state: actionable hidden guide, connected confirmation and cleared Undo: ok');

guidePlanner.world.world.tool.mode='inspect';
guidePlanner.state={r4Construction:{manualStart:true}};
guidePlanner.world.placedBuildings=()=>[{id:'house',x:2,y:2,tile:plots['2,2']}];
const source={buildingId:'house',x:2,y:2,placedAt:12};
assert.equal(guidePlanner.canStartFirstHouse(source),true);
for(const expected of [{...source,placedAt:13},{...source,x:3},{...source,buildingId:'park'}])
  assert.equal(guidePlanner.canStartFirstHouse(expected),false,'only the exact original paid House can enter');
connected=true;
assert.equal(guidePlanner.canStartFirstHouse(source),false,'already connected needs no road action');
connected=false;
guidePlanner.world.decorationAt=()=>true;
assert.equal(guidePlanner.canStartFirstHouse(source),false,'no legal adjacent tile means no road action');
console.log('City receipt Roads: exact house identity, connection and legal adjacent tile required: ok');

// Service guide uses the real road-component model, not nominal power.
assert.ok(liveC.CityPowerGuide,'Power Services must provide an actionable read-only power plan');
real.tiles={'1,1':{road:true},'3,1':{road:true}};
const target={x:3,y:0,id:'house',placedAt:real.tile(3,0)?.placedAt};
const prior=JSON.stringify(real.tiles);
const plan=liveC.CityPowerGuide.plan(real,target);
assert.equal(plan.kind,'connect');assert.equal(plan.generator.id,'solar');
assert.deepEqual(Array.from(plan.steps,p=>[p.x,p.y]),[[2,1]]);
assert.equal(JSON.stringify(real.tiles),prior,'planning must not paint roads');
real.tiles['2,1']={road:true};assert.equal(liveC.CityPowerGuide.plan(real,target).kind,'connected');
delete real.tiles['2,1'];real.decorationAt=(x,y)=>x===2&&y===1;
const detour=liveC.CityPowerGuide.plan(real,target);assert.equal(detour.kind,'connect');
assert.ok(detour.steps.length>1&&!detour.steps.some(p=>p.x===2&&p.y===1));
delete real.decorationAt;
const oldBuildings=real.buildings;real.buildings=real.buildings.filter(b=>b.id!=='solar');
assert.equal(liveC.CityPowerGuide.plan(real,target).kind,'review-generator');
real.buildings=oldBuildings;
console.log('Power service plan: nominal supply versus actual network, shortest legal first road, no edits, actual generator preferred: OK');

// The existing map cue is still the only road badge. Saved Comfort must
// override OS normal motion, and a crowded stroke is visibly bounded.
const sceneC={CityPayoff:{reducedMotion:()=>true}};
vm.runInNewContext(fs.readFileSync('src/civilization/phaser/city-scene.js','utf8'),{
  window:{Codeopolis:sceneC},Phaser:{Scene:class{}},matchMedia:()=>({matches:false})
});
const roadScene=new sceneC.PhaserCityScene(),many=Array.from({length:5},(_,i)=>({x:i,y:1,id:'house',placedAt:100+i}));
let animated=0,connectedLots=new Set(many.map(p=>key(p.x,p.y)));
Object.assign(roadScene,{connectionCues:new Map(),world:{tile(x,y){const p=many.find(p=>p.x===x&&p.y===y);return p?{buildingId:p.id,placedAt:p.placedAt}:null},
  adjacencyStatus(x,y){return {roadConnected:connectedLots.has(key(x,y))}}},
  cameras:{main:{zoom:1}},time:{delayedCall:(ms,fn)=>({ms,fn,remove(){}})},toWorld:(x,y)=>({x:x*32,y:y*16}),badgeY:()=>0,
  children:{exists:()=>true},tweens:{killTweensOf(){},add(){animated++}},
  add:{text(x,y,text){return {x,y,text,alpha:1,active:true,setOrigin(){return this},setDepth(){return this},setName(){return this},
    setAlpha(v){this.alpha=v;return this},destroy(){this.active=false}}}}
});
roadScene.showRoadConnections(many);
assert.equal(roadScene.connectionCues.size,3,'keep at most three existing road badges while inline status represents full set');
assert.equal(animated,0,'saved Comfort prevents road cue tween even with OS normal motion');
assert.ok([...roadScene.connectionCues.values()].every(c=>c.label.alpha===1&&c.label.text==='Road connected'));
const firstRoad=roadScene.connectionCues.get('road:0,1');connectedLots.delete('0,1');
roadScene.drawConnectionCues();assert.ok(!firstRoad.label.active);
const other=roadScene.connectionCues.get('road:1,1');other.expiresAt=Date.now()-1;
roadScene.drawConnectionCues();assert.ok(!other.label.active,'wall time retires a cue after a sleeping renderer');
sceneC.CityPayoff.reducedMotion=()=>false;
roadScene.showRoadConnections(many.slice(2,3));
assert.equal(animated,1,'normal motion gets one gentle map label animation');
console.log('Road map cues: existing exact lot badges bounded, saved Comfort static, normal gentle motion, stale and elapsed cues retired.');

// A pressed brush is a plan, not real road state; the last release owns
// the authoritative transaction. Test actual planner methods before any edit.
const brush=Object.create(plannerC.RoadPlannerUI.prototype),brushRoads=new Set(['0,1']);
let brushWrites=0,brushBegins=0,brushSelected=null;
Object.assign(brush,{world:{world:{tool:{mode:'road'}},inside:(x,y)=>x>=0&&y>=0&&x<4&&y<4,
  tile:(x,y)=>x===2&&y===1?{occupiedBy:'2,0'}:{road:brushRoads.has(key(x,y))},
  decorationAt:(x,y)=>x===3&&y===1?{id:'tree'}:null,
  canSetRoad(x,y,v){const t=this.tile(x,y);return !this.inside(x,y)?{ok:false,reason:'Outside city limits'}:t.occupiedBy?{ok:false,reason:'A building occupies this tile'}:v&&this.decorationAt(x,y)?{ok:false,reason:'Remove the decoration before building a road'}:{ok:true,changed:!!t.road!==!!v}},
  beginCityEdit(){brushBegins++;return true},setRoad(x,y,v){brushWrites++;const r=this.canSetRoad(x,y,v);if(r.ok&&r.changed)v?brushRoads.add(key(x,y)):brushRoads.delete(key(x,y));return r},
  select(x,y){brushSelected=[x,y]},neighbors:()=>[],commitCityEdit:()=>true,cancelCityEdit(){throw Error('A dry preview has no edit to roll back')}},
  scene:{},haptic(){},stroke:{value:true,changed:0,cells:new Map(),dragged:true},down:{id:1}});
for(let x=0;x<4;x++)brush.stageRoad(x,1);
assert.equal(brushWrites,0);assert.equal(brushBegins,0);assert.equal(brushSelected,null);
assert.deepEqual(Array.from(brush.stroke.cells.values(),c=>c.kind),['unchanged','add','blocked','blocked']);
brush.cancelStroke();assert.deepEqual([...brushRoads],['0,1']);
brush.stroke={value:true,changed:0,cells:new Map(),dragged:true};brush.down={id:1};
for(let x=0;x<4;x++)brush.stageRoad(x,1);
brush.pointerTile=p=>p;brush.finishPointer({id:1,x:3,y:1},false);
assert.equal(brushBegins,0);assert.equal(brushWrites,0,'released path remains a preview');
brush.confirmStroke();
assert.equal(brushBegins,1);assert.equal(brushWrites,1);assert.deepEqual([...brushRoads],['0,1','1,1']);
assert.deepEqual(brushSelected,[1,1]);assert.equal(brush.stroke,null);
const originalLegality=brush.world.canSetRoad;
brush.stroke={value:true,changed:0,cells:new Map(),dragged:true};brush.down={id:1};brush.stageRoad(1,2);
brush.world.canSetRoad=()=>({ok:false,reason:'A building occupies this tile'});
brush.finishPointer({id:1,x:1,y:2},false);brush.confirmStroke();
assert.equal(brushBegins,1);assert.equal(brushWrites,1,'a newly blocked planned cell must be revalidated before opening an edit');
brush.world.canSetRoad=originalLegality;

console.log('Dry road preview: unchanged, valid and blocked cells classified without mutation, cancel only discards plan.');
