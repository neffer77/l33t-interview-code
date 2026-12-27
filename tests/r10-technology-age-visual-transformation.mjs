import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const emitted=[];const C={events:{on(){},emit:(n,p)=>emitted.push([n,p])},AgeProgression:{current:s=>({level:s?.eraLevel||1})},game:null};const ctx={window:{Codeopolis:C,state:null},console,setTimeout,clearTimeout};ctx.window.window=ctx.window;vm.createContext(ctx);for(const f of['src/civilization/phaser/building-asset-system.js','src/civilization/phaser/age-city-transformation.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);const A=C.BuildingAssetSystem,T=C.AgeCityTransformation;
assert.equal(A.VERSION,2);assert.equal(A.audit().architectureByAge,true);assert.deepEqual(Array.from(A.audit().ages),[1,2,3,4,5,6]);const a1=A.recipe('house','core',{w:1,h:1},1,1),a4=A.recipe('house','core',{w:1,h:1},1,4),a6=A.recipe('house','core',{w:1,h:1},1,6);assert.equal(a1.ageStyle.material,'timber');assert.equal(a4.ageStyle.material,'industrial');assert.equal(a6.ageStyle.material,'arcology');assert.ok(a6.height>a1.height);assert.notEqual(A.keyFor({id:'house',district:'core',footprint:{w:1,h:1},level:1,ageLevel:1}),'',A.keyFor({id:'house',district:'core',footprint:{w:1,h:1},level:1,ageLevel:6}));assert.notEqual(A.keyFor({id:'house',district:'core',footprint:{w:1,h:1},level:1,ageLevel:1}),A.keyFor({id:'house',district:'core',footprint:{w:1,h:1},level:1,ageLevel:6}));
class World{constructor(state){this.state=state}anchorFor(x,y){return{x,y}}tile(){return{buildingId:'transit'}}placedBuildings(){return[{x:1,y:1,id:'transit'}]}buildingEffects(){return{population:10,energy:10,happiness:10,moneyRate:5,researchRate:5}}serviceProfile(){return{powerSupply:10,housingCapacity:10,workerDemand:4}}}const state={eraLevel:4,tech:['systems_architecture','distributed_systems']},world=new World(state);C.game={state,world};ctx.window.state=state;assert.equal(T.level(state),4);assert.equal(T.profile(state).density,'industrial');assert.ok(T.relevantTechs({id:'transit'},state).length>=2);const cap=T.buildingCapability(state,world,1,1);assert.ok(cap.multiplier>1.07);assert.ok(cap.techs.includes('systems_architecture'));assert.ok(cap.techs.includes('distributed_systems'));assert.equal(T.installCapabilities(state,world),true);assert.equal(typeof world.buildingAgeCapability,'function');assert.ok(world.buildingEffects(1,1).population>10);assert.ok(world.serviceProfile(1,1).powerSupply>10);assert.equal(T.audit(state,world).learningProgressDestructive,false);assert.equal(T.audit(state,world).technologyHardware,true);
const service=fs.readFileSync('src/civilization/phaser/service-visuals.js','utf8'),visual=fs.readFileSync('src/progression/age-visual-evolution.js','utf8'),district=fs.readFileSync('src/progression/district-age-evolution.js','utf8'),adapter=fs.readFileSync('src/civilization/phaser/world-adapter.js','utf8'),tiers=fs.readFileSync('src/civilization/phaser/building-tier-visuals.js','utf8');assert.match(service,/age-city-transformation\.js/);assert.match(service,/ensureAgeCity/);assert.match(visual,/physical-city-transformation/);assert.doesNotMatch(visual,/setTint\?\./);assert.match(district,/footprintCenter/);assert.match(adapter,/technologies/);assert.match(adapter,/ageLevel/);assert.match(adapter,/ageTransformation/);assert.match(tiers,/ref\.age/);assert.match(tiers,/currentAge/);
// Capture the actual geometry commands at the renderer boundary, not a duplicated art implementation.
const roads=[{x:3,y:3,mask:10},{x:6,y:3,mask:3},{x:7,y:3,mask:8}];
const painter=()=>({
  commands:[],gone:false,setDepth(d){this.depth=d;return this;},setName(n){this.name=n;return this;},destroy(){this.gone=true;},
  fillStyle(c,a){this.color=c;this.alpha=a;},fillRect(...r){this.commands.push([this.color,...r]);},
  fillCircle(...r){this.commands.push([this.color,'circle',...r]);},
  lineStyle(){},beginPath(){},moveTo(){},lineTo(){},strokePath(){},strokeCircle(){}
});
const scene={
  snapshot:{roads},add:{graphics:painter},iso:{depth:(x,y,index)=>(x+y)*100+index},
  toWorld:(x,y)=>({x:100+x*32,y:200+y*16})
};
const fixtureRows=()=>scene.__r10AgeObjects.filter(g=>g.depth%100===14);
assert.equal(T.apply(scene,{eraLevel:2}).level,2);
const ageTwo=fixtureRows();
assert.deepEqual(Array.from(ageTwo,g=>g.depth),[614,914],'fixtures retain every-third-road cadence');
const [planted,lamp]=ageTwo.map(g=>g.commands);
assert.ok(planted.some(c=>c[0]===0xffdc80)&&lamp.some(c=>c[0]===0xffdc80),'warm copper lanterns render in explicit Age II');
assert.ok(planted.some(c=>c[0]===0x7aab70)&&!lamp.some(c=>c[0]===0x7aab70),'only alternate fixture sites get the curb planter');
for(const [i,g] of ageTwo.entries()){
  const p=scene.toWorld(roads[i].x,roads[i].y);
  assert.ok(g.commands.some(c=>c[0]===0x364348&&c[1]===p.x+21&&c[2]===p.y-17&&c[3]===2&&c[4]===13),'same curb anchor');
}
T.apply(scene,{eraLevel:1});assert.equal(fixtureRows().length,0,'Age I has no roadside fixtures');
T.apply(scene,{eraLevel:2});
const living=Array.from(scene.__r10AgeObjects);
T.apply(scene,{eraLevel:2});assert.ok(living.every(g=>g.gone));assert.equal(fixtureRows().length,2);
T.apply(scene,{eraLevel:3});
const wayfinders=fixtureRows();
assert.equal(T.profile({eraLevel:3}).fixture,'algorithm-wayfinders');
assert.deepEqual(Array.from(wayfinders,g=>g.depth),[614,914]);
assert.ok(wayfinders.every(g=>g.name==='age-three-wayfinder'&&g.commands.some(c=>c[0]===0x81d2bb)));
const preview=T.algorithmWayfinderPreview(),p=scene.toWorld(3,3);
const fromMap=Array.from(wayfinders[0].commands,([color,x,y,w,h])=>[x-p.x-21,y-p.y+5,w,h,color]);
const fromSvg=Array.from(preview.matchAll(/<rect x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)" fill="#([0-9a-f]+)"/g),
  m=>[...m.slice(1,5).map(Number),parseInt(m[5],16)]);
assert.deepEqual(fromSvg,fromMap,'The Town Center preview uses every exact map pixel rectangle, including its order');
assert.ok(fromMap.every(([x,y,w,h])=>x>=-10&&x+w<=9&&y>=-24&&y+h<=4),'Wayfinder fits the same curb envelope');
T.apply(scene,{eraLevel:4});
const utility=fixtureRows();
assert.deepEqual(Array.from(utility,g=>g.depth),[614,914]);
assert.ok(utility.every(g=>g.name==='age-four-utility'&&g.commands.some(c=>c[0]===0xf2a85f)),
  'Age IV renders identifiable industrial utility pixels rather than the old plain post');
const utilMap=Array.from(utility[0].commands,([color,x,y,w,h])=>[x-p.x-21,y-p.y+5,w,h,color]);
const utilSvg=Array.from(T.systemsUtilityPreview().matchAll(/<rect x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)" fill="#([0-9a-f]+)"/g),
  m=>[...m.slice(1,5).map(Number),parseInt(m[5],16)]);
assert.deepEqual(utilSvg,utilMap,'Age IV preview uses the same map pixels and order');
const amber=utilMap.filter(r=>r[4]===0xffb95c);
assert.equal(amber.length,2,'both insulated crossbar heads keep their own amber lamp');
assert.ok(amber.every(([, ,w,h])=>w>=4&&h>=3),
  'crossbar lights must remain legible after the map scales down on a phone');
assert.ok(utilMap.length>=12 && utilMap.every(([x,y,w,h])=>x>=-10&&x+w<=9&&y>=-24&&y+h<=4),'Utility fixture fits the existing curb envelope');
T.apply(scene,{eraLevel:4});assert.ok(utility.every(g=>g.gone));assert.equal(fixtureRows().length,2);
T.apply(scene,{eraLevel:5});
const smart=fixtureRows();
assert.deepEqual(Array.from(smart,g=>g.depth),[614,914]);
assert.ok(smart.every(g=>g.name==='age-five-smart-node'&&g.commands.some(c=>c[0]===0x92f5e4)),
  'Age V paints a dedicated smart-node rather than a plain post');
const smartMap=Array.from(smart[0].commands,([color,x,y,w,h])=>[x-p.x-21,y-p.y+5,w,h,color]);
const smartSvg=Array.from(T.smartNodePreview().matchAll(/<rect x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)" fill="#([0-9a-f]+)"/g),
  m=>[...m.slice(1,5).map(Number),parseInt(m[5],16)]);
assert.deepEqual(smartSvg,smartMap,'Age V Town Center preview uses the same map pixels and order');
const mint=smartMap.filter(r=>r[4]===0x92f5e4);
assert.ok(mint.length>=2&&mint.every(([, ,w,h])=>w>=4&&h>=3),'two readable lit panels');
assert.ok(smartMap.length>=12&&smartMap.every(([x,y,w,h])=>x>=-10&&x+w<=9&&y>=-24&&y+h<=4),'smart-node fits the curb envelope');
T.apply(scene,{eraLevel:5});assert.ok(smart.every(g=>g.gone));assert.equal(fixtureRows().length,2);
T.apply(scene,{eraLevel:6});
const frontier=fixtureRows();
assert.deepEqual(Array.from(frontier,g=>g.depth),[614,914]);
assert.ok(frontier.every(g=>g.name==='age-six-energy-beacon'&&g.commands.some(c=>c[0]===0xe7b7ff)),
  'the final age paints a distinct violet energy core, not a generic post');
const frontierMap=Array.from(frontier[0].commands,([color,x,y,w,h])=>[x-p.x-21,y-p.y+5,w,h,color]);
const frontierSvg=Array.from(T.frontierBeaconPreview().matchAll(/<rect x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="(\d+)" fill="#([0-9a-f]+)"/g),
  m=>[...m.slice(1,5).map(Number),parseInt(m[5],16)]);
assert.deepEqual(frontierSvg,frontierMap,'final-age preview uses actual road art');
assert.ok(frontierMap.some(([,,,h,c])=>c===0xe7b7ff&&h>=5),'readable crystal core');
assert.ok(frontierMap.length>=12&&frontierMap.every(([x,y,w,h])=>x>=-10&&x+w<=9&&y>=-24&&y+h<=4),'beacon fits curb envelope');
T.apply(scene,{eraLevel:6});assert.ok(frontier.every(g=>g.gone));assert.equal(fixtureRows().length,2);
console.log('R10 technology and age visual transformation: ok');
