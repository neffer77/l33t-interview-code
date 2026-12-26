import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';class World{constructor(){this.tiles={'1,1':{road:true},'2,1':{road:true},'3,1':{road:true}};this.buildings=[{x:1,y:0,id:'solar'},{x:3,y:0,id:'house'},{x:7,y:0,id:'lab'}]}roadTiles(){return Object.entries(this.tiles).filter(([,t])=>t.road).map(([q])=>{const[x,y]=q.split(',').map(Number);return{x,y}})}placedBuildings(){return this.buildings}neighbors(x,y){return[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:x+dx,y:y+dy})).filter(p=>p.x>=0&&p.y>=0&&p.x<10&&p.y<5)}serviceProfile(x,y){const b=this.buildings.find(v=>v.x===x&&v.y===y);return b.id==='solar'?{powerSupply:20,powerDemand:1,roadRequired:true}:{powerSupply:0,powerDemand:5,roadRequired:true}}footprintCellsAt(x,y){return{cells:[{x,y}],anchor:{x,y},tile:{buildingId:'x'}}}anchorFor(x,y){return{x,y}}buildingServiceStatus(x,y){const p=this.serviceProfile(x,y);return{...p,roadConnected:true,efficiency:1,issues:[],city:{workerRatio:1,housingRatio:1}}}}const C={get:n=>n==='WorldSystem'?World:null,events:{emit(){}}};const ctx={window:{Codeopolis:C}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/civilization/infrastructure-network.js','utf8'),ctx);assert.equal(C.InfrastructureNetwork.install(),true);const w=new World(),net=w.infrastructureNetwork();assert.equal(net.components.length,1);assert.equal(net.connectedBuildings,2);assert.equal(net.poweredBuildings,2);assert.equal(net.powerSupply,20);assert.equal(net.powerDemand,6);assert.equal(w.infrastructureStatus(3,0).powerConnected,true);assert.equal(w.infrastructureStatus(7,0).roadConnected,false);assert.ok(w.buildingServiceStatus(7,0).efficiency<.5);const visuals=fs.readFileSync('src/civilization/phaser/service-visuals.js','utf8');assert.match(visuals,/InfrastructureNetwork/);assert.match(visuals,/poweredComponents/);assert.match(visuals,/footprintCenter/);console.log('R5 roads and infrastructure: ok');

// Exercise the actual planner's input transactions, including an occupied tail
// of a 2×2 footprint. No model-wide road event can announce a preview or undo.
const plannerBus={emit(){}};
const plannerC={events:plannerBus};
const plannerVM=vm.createContext({window:{Codeopolis:plannerC}});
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
  commitCityEdit(){return true},
  cancelCityEdit(){roads=new Set(before);return true}
};
planner.pointerTile=p=>p;planner.haptic=()=>{};planner.active=()=>true;
planner.applyAt({x:4,y:2});
assert.deepEqual(cues,[[[2,2]]], 'manual first road announces the footprint anchor, not the road tile');
assert.deepEqual(selected,[4,2]);
planner.applyAt({x:4,y:3});
planner.applyAt({x:4,y:2});
assert.equal(cues.length,1,'adding another road and erasing must not announce');
roads.clear();before=new Set(roads);
planner.stroke={value:true,changed:0};planner.paint(4,2);planner.cancelStroke();
assert.equal(roads.size,0);assert.equal(cues.length,1,'cancelled stroke must not announce');
planner.down={id:1};planner.stroke={value:true,changed:0};
planner.paint(4,2);planner.paint(4,3);
assert.equal(cues.length,1,'uncommitted stroke must not announce');
planner.finishPointer({id:1},true);
assert.deepEqual(cues,[[[2,2]],[[2,2]]],'commit announces the building once across the stroke');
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
const liveVm=vm.createContext({window:{Codeopolis:liveC}});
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
real.commitCityEdit=()=>true;
real.cancelCityEdit=()=>{delete real.tiles['2,1'];return true};
const powerPlanner=Object.create(liveC.RoadPlannerUI.prototype),powerCues=[];
Object.assign(powerPlanner,{world:real,state:real.state,pointerTile:p=>p,haptic(){},
  scene:{showPowerConnection(p){powerCues.push([p.id,p.x,p.y,p.placedAt])}}});
powerPlanner.applyAt({x:3,y:2});
assert.deepEqual(powerCues,[],'new road without live supply does not announce power');
powerPlanner.down={id:9};powerPlanner.stroke={value:true,changed:0};
powerPlanner.paint(2,1);
assert.equal(real.infrastructureStatus(3,0).powerConnected,true);
assert.deepEqual(powerCues,[],'uncommitted live network must not announce power');
powerPlanner.cancelStroke();
assert.equal(real.infrastructureStatus(3,0).powerConnected,false);
powerPlanner.down={id:9};powerPlanner.stroke={value:true,changed:0};
powerPlanner.paint(2,1);
powerPlanner.finishPointer({id:9},true);
assert.deepEqual(powerCues,[['house',3,0,12]],'a committed remote join must announce power at the exact paid House');
powerPlanner.applyAt({x:2,y:1});
powerPlanner.applyAt({x:2,y:1});
assert.equal(powerCues.length,1,'first connection is not farmable by disconnecting and reconnecting');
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
