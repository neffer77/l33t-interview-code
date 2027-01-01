import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';const C={};const ctx={window:{Codeopolis:C}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/civilization/phaser/building-asset-system.js','utf8'),ctx);const A=C.BuildingAssetSystem;assert.equal(A.audit().recipes,11);assert.equal(A.audit().footprintAware,true);assert.deepEqual(Array.from(A.audit().stages),['foundation','frame','shell','complete']);assert.equal(A.stageFor(0),'foundation');assert.equal(A.stageFor(.5),'frame');assert.equal(A.stageFor(.8),'shell');assert.equal(A.stageFor(1),'complete');const home=A.recipe('house','core',{w:1,h:1},1),tower=A.recipe('tower','core',{w:1,h:1},3),lab=A.recipe('lab','research',{w:2,h:2},2);assert.equal(home.kind,'house');assert.ok(tower.height>home.height);assert.equal(lab.w,2);assert.equal(lab.h,2);assert.ok(A.dimensions(lab).width>A.dimensions(home).width);const k1=A.keyFor({id:'house',district:'core',footprint:{w:1,h:1},level:1},'complete'),k2=A.keyFor({id:'house',district:'core',footprint:{w:1,h:1},level:2},'complete');assert.notEqual(k1,k2);const bootstrap=fs.readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8'),tiers=fs.readFileSync('src/civilization/phaser/building-tier-visuals.js','utf8');assert.match(bootstrap,/building-asset-system\.js/);assert.match(bootstrap,/!C\.BuildingAssetSystem/);assert.match(tiers,/BuildingAssetSystem\.generate/);assert.match(tiers,/footprintCenter/);assert.match(tiers,/stageFor/);console.log('R3 building asset system: ok');
// The exact finished atlas art must gain static light only when its real
// road component has a commissioned positive source and full local power.
{
vm.runInContext(fs.readFileSync('src/civilization/phaser/building-tier-visuals.js','utf8'),ctx);
const lights=C.BuildingTierVisuals;
assert.equal(typeof lights.neighborhoodLightPlan,'function','RED: map needs a real powered-neighborhood light plan');
const tile={buildingId:'house',placedAt:42};
const world={tile:()=>tile};
let built=0;
const scene={world,add:{graphics(){built++;return {active:true,commands:[],clear(){this.commands=[];return this},setDepth(v){this.depth=v;return this},setName(v){this.name=v;return this},fillStyle(c,a){this.color=c;this.alpha=a},fillRect(...v){this.commands.push([this.color,this.alpha,...v])},destroy(){this.active=false}}}}};
const home={id:'house',x:2,y:3,placedAt:42,level:1,progress:1,construction:null,service:{roadConnected:true,powerConnected:true,powerDemand:2},infrastructure:{component:1,powerRatio:1},operation:{operating:true,status:'healthy'}};
const solar={id:'solar',x:5,y:3,placedAt:44,progress:1,construction:null,service:{powerSupply:8},infrastructure:{component:1},operation:{operating:true,status:'healthy'}};
const ref={id:'house',stage:'complete',assetKey:'bld-house-1',image:{active:true,visible:true,frame:{name:'bld-house-1'},x:105,y:140,displayOriginX:33,displayOriginY:56,scaleX:1,scaleY:1,depth:530}};
const snapshot={dayPhase:.5,buildings:[home,solar]};
const day=lights.neighborhoodLightPlan(scene,home,ref,snapshot);assert.ok(day&&!day.night&&day.pixels.length&&day.plot.placedAt===42);
const night=lights.neighborhoodLightPlan(scene,home,ref,{...snapshot,dayPhase:0});assert.ok(night.night&&night.alpha>day.alpha);
for(const b of [{...home,progress:.8},{...home,construction:{status:'queued'}},{...home,service:{...home.service,roadConnected:false}},{...home,service:{...home.service,powerConnected:false}},{...home,infrastructure:{component:1,powerRatio:.4}},{...home,operation:{operating:true,status:'outage'}},{...home,operation:{operating:true}}]){
 assert.equal(lights.neighborhoodLightPlan(scene,b,ref,{...snapshot,buildings:[b,solar]}),null);
}
for(const other of [{...solar,progress:.5},{...solar,construction:{status:'active'}},{...solar,service:{powerSupply:0}},{...solar,infrastructure:{component:2}},{...solar,operation:{operating:true,status:'outage'}}]){
 assert.equal(lights.neighborhoodLightPlan(scene,home,ref,{...snapshot,buildings:[home,other]}),null);
}
tile.placedAt=99;assert.equal(lights.neighborhoodLightPlan(scene,home,ref,snapshot),null);tile.placedAt=42;
lights.syncNeighborhoodLight(scene,home,ref,snapshot);
assert.ok(ref.powerLight.active&&ref.powerLight.commands.length&&ref.powerLight.depth>ref.image.depth);
const existing=ref.powerLight,painted=JSON.stringify(existing.commands),samePlan=ref.powerLightPlan;
lights.syncNeighborhoodLight(scene,home,ref,snapshot);assert.equal(built,1);assert.equal(ref.powerLight,existing);assert.equal(ref.powerLightPlan,samePlan);assert.equal(JSON.stringify(existing.commands),painted);
lights.syncNeighborhoodLight(scene,home,ref,{...snapshot,dayPhase:0});assert.equal(ref.powerLight,existing);assert.notEqual(JSON.stringify(existing.commands),painted);assert.equal(built,1);
lights.syncNeighborhoodLight(scene,{...home,service:{...home.service,powerConnected:false}},ref,snapshot);assert.equal(existing.active,false);assert.equal(ref.powerLight,null);
// Every supported actual atlas frame uses only pixels inside its own house or park art.
const atlas=JSON.parse(fs.readFileSync('assets/city.json','utf8')).frames;
for(const id of ['house','park'])for(let level=1;level<=3;level++){
 const frame='bld-'+id+'-'+level,f=atlas[frame].frame;tile.buildingId=id;
 const b={...home,id,level},r={...ref,id,assetKey:frame,image:{...ref.image,frame:{name:frame},displayOriginX:f.w/2,displayOriginY:f.h-4}};
 const plan=lights.neighborhoodLightPlan(scene,b,r,{...snapshot,buildings:[b,solar]});
 assert.ok(plan,frame);assert.ok(plan.pixels.every(p=>p.x>=105-f.w/2&&p.y>=140-(f.h-4)&&p.x+p.w<=105+f.w/2&&p.y+p.h<=144),frame);
}
console.log('Powered neighborhood light plan: exact real source, commissioned/unknown/partial/outage/stale refusals; each actual atlas tier, no idle rebuild, dawn/dusk and disconnect: OK');
}
