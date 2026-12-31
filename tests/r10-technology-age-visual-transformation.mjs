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
  lineStyle(w,c,a){this.stroke=[w,c,a]},beginPath(){this.moves=[]},moveTo(x,y){this.moves.push([x,y])},lineTo(x,y){this.moves.push([x,y])},strokePath(){this.paths??=[];this.paths.push({style:this.stroke,points:this.moves})},strokeCircle(){}
});
const scene={
  snapshot:{roads},add:{graphics:painter},iso:{depth:(x,y,index)=>(x+y)*100+index},
  toWorld:(x,y)=>({x:100+(x-y)*32,y:200+(x+y)*16})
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

// Every actual static age-road overlay must remain inside the paved topology.
const directions=[[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]];
// Test the known predecessor error before checking additional metadata.
scene.snapshot={roads:[{x:4,y:4,mask:1}]};T.apply(scene,{eraLevel:1});
const firstStreet=scene.__r10AgeObjects.find(o=>o.depth%100===6.5),firstCenter=scene.toWorld(4,4);
assert.ok(firstStreet.paths.some(q=>q.points[0][0]===firstCenter.x&&q.points[0][1]===firstCenter.y
  &&Math.abs((q.points[1][0]-firstCenter.x)+2*(q.points[1][1]-firstCenter.y))<1e-6&&q.points[1][0]>firstCenter.x),
  'north grid neighbor must paint the NE projected shared-edge route, not the north screen vertex');
for(let age=1;age<=6;age++)for(let mask=0;mask<16;mask++){
  const r={x:4,y:4,mask},p=scene.toWorld(r.x,r.y);
  scene.snapshot={roads:[r]};
  T.apply(scene,{eraLevel:age});
  const g=scene.__r10AgeObjects.find(o=>o.depth%100===6.5);
  const arms=directions.filter(([bit])=>mask&bit).map(([bit,dx,dy])=>({bit,x:(dx-dy)*16,y:(dx+dy)*8}));
  const kind=arms.length===0?'isolated':arms.length===1?'endpoint':arms.length===2?(mask===5||mask===10?'straight':'corner'):'junction';
  assert.ok(g&&g.name==='age-road-surface','existing age overlay must explicitly render real topology');
  assert.deepEqual(JSON.parse(JSON.stringify(g.roadTopology)),{x:r.x,y:r.y,mask,kind});
  const centerPaths=(g.paths||[]).filter(q=>q.points.length===2&&q.points[0][0]===p.x&&q.points[0][1]===p.y);
  const used=centerPaths.map(q=>{
    const dx=q.points[1][0]-p.x,dy=q.points[1][1]-p.y;
    const arm=arms.find(a=>dx*a.x+dy*a.y>0&&Math.abs(dx*a.y-dy*a.x)<1e-6&&Math.abs(dx)<=Math.abs(a.x)&&Math.abs(dy)<=Math.abs(a.y));
    assert.ok(arm,JSON.stringify({age,mask,dx,dy}));return arm.bit;
  });
  if(age!==2)assert.deepEqual(used,arms.map(a=>a.bit),'centerlines only along every committed half-edge');
  else {
    // Age II uses a dotted line, never the old horizontal row. Each dot must
    // lie on an actual projected arm, except the compact isolated/junction core.
    const dots=g.commands.filter(c=>c[1]==='circle').map(c=>({x:c[2]-p.x,y:c[3]-p.y}));
    for(const dot of dots){
      if(!dot.x&&!dot.y)continue;
      assert.ok(arms.some(a=>dot.x*a.x+dot.y*a.y>0&&Math.abs(dot.x*a.y-dot.y*a.x)<1e-6&&Math.abs(dot.x)<=Math.abs(a.x)),{age,mask,dot});
    }
    assert.equal(dots.filter(d=>d.x||d.y).length,arms.length*2);
  }
  if(kind==='endpoint'){
    const cap=(g.paths||[]).find(q=>q.points.length===2&&q.points[0][0]+q.points[1][0]===2*p.x&&q.points[0][1]+q.points[1][1]===2*p.y);
    assert.ok(cap,'endpoint has a compact transverse finish');
    const dx=cap.points[1][0]-p.x,dy=cap.points[1][1]-p.y;
    assert.equal(dx*arms[0].x+dy*arms[0].y,0);
  }
  assert.ok((g.paths||[]).every(q=>q.points.every(([x,y])=>Math.abs(x-p.x)<=16&&Math.abs(y-p.y)<=8)),{age,mask});
}
console.log('All 96 age/mask street accents: exact projected committed half-edges, isolated pad, true endpoint cap, straight/corner/junction only; no false spokes');
