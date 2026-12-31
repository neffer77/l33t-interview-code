import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const handlers={};const C={events:{on:(e,f)=>handlers[e]=f,emit(){}},get(){return null},game:{state:{buildings:['camp'],population:12},world:{world:{version:3,migrated:true},placedBuildings:()=>[{id:'camp'}],roadTiles:()=>[{x:1,y:1}]}}};
const ctx={window:{Codeopolis:C,state:C.game.state},document:undefined,Date,setTimeout:()=>0,setInterval:()=>0,URLSearchParams};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/quality/r1-production-audit.js','utf8'),ctx);const A=C.R1ProductionAudit;assert.equal(A.VERSION,1);const world=A.worldSnapshot();assert.equal(world.placedBuildings,1);assert.equal(world.population,12);const modules=A.moduleSnapshot();assert.ok(modules.p2.total>10);assert.ok(modules.p6.total>10);const snap=A.snapshot();assert.ok(snap.warnings.some(x=>/missing/i.test(x)));assert.ok(handlers['civilization:phaser-fallback']);
const boot=fs.readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8');const timeout=Number(boot.match(/PHASER_BOOT_TIMEOUT_MS=(\d+)/)?.[1]||0);assert.ok(timeout>=30000,`Phaser boot timeout too aggressive: ${timeout}`);assert.match(boot,/civilization:phaser-load/);assert.match(boot,/civilization:phaser-fallback/);
console.log('R1 production/runtime audit: ok');

// Exercise the actual bootstrap contract under deterministic slow creation.
// The engine/DOM boundary is a controlled adapter; production wait and start
// own the deadline, duplicate guard and fallback disposal.
function bootHarness(){
  let now=0,seq=0;const timers=new Map(),events=[],made=[],hosts=[];
  const timer=(fn,delay=0)=>{const id=++seq;timers.set(id,{fn,at:now+delay});return id};
  const clear=id=>timers.delete(id);
  function advance(to){
    while(true){
      const due=[...timers].filter(([,v])=>v.at<=to).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];
      if(!due)break;
      const [id,task]=due;timers.delete(id);now=task.at;task.fn();
    }
    now=to;
  }
  const canvas={style:{display:''},insertAdjacentElement(_,host){hosts.push(host)}};
  const document={getElementById:id=>id==='cityCanvas'?canvas:null,createElement:()=>({removed:false,remove(){this.removed=true}})};
  const C={events:{emit:(name,data)=>events.push([name,data]),on(){}},register(_,module){this.boot=module},
    get(name){return name==='CivilizationWorldAdapter'?class{}:{install(){}}}};
  for(const name of ['R1ProductionAudit','ManualConstructionLoop','Phase44Diagnostics','BuildingRegistry','BuildingCatalogUI','ConceptResources','CodingRewardPipeline','MultiResourceEconomy','CurriculumDistricts','ResourceGatedBuildings','BuildingManagementUI','CityBuildingsUI','CityEditingUI','BuildingSpecializationUI','ConstructionQueueUI','CityServicesUI','PlanningOverlayUI','Phase1GuideUI','ConceptResourceUI','CurriculumDistrictUI','Phase44Assets','BuildingAssetSystem','PhaserCityScene','LivingCityCitizens','BuildingTierVisuals','AdjacencyVisuals','ServiceVisuals','SpecializationVisuals','CurriculumDistrictVisuals','PlacementController','RoadPlannerUI'])C[name]={install(){}};
  class Game{
    constructor(){this.destroyed=false;this.scene={add(){},start(){},getScene(){return null}};made.push(this)}
    destroy(){this.destroyed=true}
  }
  const Phaser={Game,CANVAS:1,AUTO:0,Scale:{RESIZE:1}};
  const context=vm.createContext({window:{Codeopolis:C,Phaser,matchMedia:()=>({matches:true})},document,Phaser,
    Date:{now:()=>now},setTimeout:timer,clearTimeout:clear,requestAnimationFrame:fn=>timer(fn,16),
    cancelAnimationFrame:clear,clearInterval(){},console:{warn(){}}});
  vm.runInContext(boot,context);
  return {C,events,made,hosts,canvas,advance,now:()=>now};
}
{
  const h=bootHarness(),scene={layout:{},input:{},cameras:{main:{}}};
  const result=h.C.boot.waitForCityScene({scene:{getScene:()=>h.now()>=6500?scene:null}})
    .then(value=>({value}),error=>({error:String(error)}));
  h.advance(7000);
  assert.equal((await result).value,scene,'scene created after old 5s limit must still be accepted');
}
{
  const h=bootHarness();
  let error;
  const result=h.C.boot.waitForCityScene({scene:{getScene:()=>null}}).catch(e=>{error=String(e)});
  h.advance(6000);await Promise.resolve();
  assert.equal(error,undefined,'premature scene deadline');
  h.advance(22000);await result;
  assert.match(error,/scene initialization timeout/,'never-ready scene fails within bounded budget');
}
{
  const h=bootHarness(),first=h.C.boot.start({},{});for(let i=0;i<40;i++)await Promise.resolve();
  assert.equal(h.made.length,1,JSON.stringify(h.events));assert.equal(h.hosts.length,1);
  const duplicate=await h.C.boot.start({},{});
  assert.equal(duplicate,false,'concurrent startup is a no-op');
  assert.equal(h.made.length,1,JSON.stringify(h.events));assert.equal(h.hosts.length,1);
  h.advance(22000);assert.equal(await first,false);
  assert.equal(h.made[0].destroyed,true,'failed pending game must be destroyed');
  assert.equal(h.hosts[0].removed,true,'failed pending host must be removed');
  assert.equal(h.canvas.style.display,'');
  assert.equal(h.C.phaserCity,null);
  assert.equal(h.events.filter(([name])=>name==='civilization:phaser-fallback').length,1);
}
console.log('Phaser boot: delayed scene succeeds, deadline bounded, duplicate guard and pending renderer disposal: ok');
