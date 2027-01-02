import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const events={on(){},emit(){}};const C={events,phaserCity:null};const ctx={window:{Codeopolis:C},setTimeout:()=>0,clearTimeout(){}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/civilization/phaser/living-city-citizens.js','utf8'),ctx);const L=C.LivingCityCitizens;
const snapshot={populationSummary:{population:12},roads:[{x:1,y:1},{x:2,y:1},{x:3,y:1},{x:3,y:2},{x:3,y:3}],buildings:[{id:'a',name:'A',x:0,y:1,progress:1},{id:'b',name:'B',x:4,y:3,progress:1},{id:'c',name:'C',x:6,y:6,progress:.5}]};
assert.equal(L.destinations(snapshot).length,2,'only completed buildings are citizen destinations');
const path=L.route(snapshot,{x:0,y:1},{x:4,y:3});assert.equal(path[0].x,0);assert.equal(path.at(-1).x,4);assert.ok(path.some(p=>p.x===3&&p.y===2),'route should follow connected roads');
const visible=L.populationFor(snapshot);assert.ok(visible>0&&visible<=L.MAX_CITIZENS,'visible population is bounded');assert.ok(visible<=snapshot.populationSummary.population,'visible citizens cannot exceed simulated population');assert.equal(L.populationFor({...snapshot,populationSummary:{population:0}}),0,'empty simulated city renders no citizens');
const planned=L.plan(snapshot,0);assert.equal(planned.from.id,'a');assert.equal(planned.to.id,'b');assert.ok(planned.path.length>=4);
const disconnected={...snapshot,roads:[{x:1,y:1},{x:8,y:8}]};const fallback=L.route(disconnected,{x:0,y:1},{x:9,y:8});assert.ok(fallback.length>=2,'disconnected roads still produce safe fallback route');
const k=p=>`${p.x},${p.y}`;
const big={populationSummary:{population:12},roads:[],buildings:[{id:'lab',name:'Lab',x:1,y:0,progress:1,footprint:{w:2,h:2}}]};const overBig=L.route(big,{x:0,y:0},{x:4,y:0});assert.ok(!overBig.some(p=>['1,0','2,0','1,1','2,1'].includes(k(p))),'overland legs walk round every cell of a 2x2 building, not just its anchor');
const dressed={populationSummary:{population:12},roads:[],buildings:[],scenery:new Set(['1,0','1,1'])};const overBed=L.route(dressed,{x:0,y:0},{x:3,y:0});assert.ok(!overBed.some(p=>dressed.scenery.has(k(p))),'overland legs walk round flower beds, rocks and trees');assert.equal(k(overBed.at(-1)),'3,0');
console.log('P5-A living city citizens and NPC pathing: ok');
// A connected completed home earns a real, bounded street detail. It is an
// illustration of population and access, not simulated occupancy of a lot.
const home=(x,y,placedAt=42,progress=1,roadConnected=true,footprint={w:1,h:1})=>({x,y,id:'house',placedAt,progress,footprint,service:{housingCapacity:24,roadConnected}});
const streets={populationSummary:{population:12},roads:[{x:2,y:1},{x:3,y:1},{x:9,y:9}],buildings:[home(1,1)]};
const plans=L.neighborhoodPlans(streets);
assert.equal(plans.length,1);
assert.deepEqual(JSON.parse(JSON.stringify(plans[0].path)),[{x:2,y:1},{x:3,y:1}]);
assert.equal(plans[0].home.placedAt,42);
assert.equal(L.neighborhoodPlans({...streets,roads:[{x:9,y:9}]}).length,0);
assert.equal(L.neighborhoodPlans({...streets,buildings:[home(1,1,42,0.99)]}).length,0);
assert.equal(L.neighborhoodPlans({...streets,buildings:[{...home(1,1),construction:{status:'queued'}}]}).length,0);
assert.equal(L.neighborhoodPlans({...streets,buildings:[home(1,1,42,1,false)]}).length,0);
assert.equal(L.neighborhoodPlans({...streets,populationSummary:{population:0}}).length,0);
const doorway=L.neighborhoodPlans({...streets,roads:[{x:2,y:1} ]});
assert.equal(doorway[0].path.length,1,'Single connected road still gets a stationary neighbor');
const multi=L.neighborhoodPlans({...streets,buildings:[home(0,0,42,1,true,{w:2,h:2})]});
assert.equal(multi[0].path[0].x,2,'A multi-cell facade can access its outer road');
const crowded={...streets,buildings:[home(1,1),home(2,0,43),home(3,0,44)]};
const assigned=L.neighborhoodPlans(crowded);
assert.equal(new Set(assigned.flatMap(p=>p.path.map(k))).size,assigned.reduce((n,p)=>n+p.path.length,0),'No shared road cells between decorative residents');
assert.ok(assigned.length<=L.populationFor(crowded));
assert.equal(JSON.stringify(L.neighborhoodPlans(crowded)),JSON.stringify(L.neighborhoodPlans(crowded)));
console.log('Connected housing: actual road-only resident plans: ok');
// No new animation loop at rest: one-cell roads and both Comfort sources
// are still visible. Existing sprite budget/cleanup and real map input own
// the street, with no badge click or reward handler on these illustrations.
let reduced=false,created=0,tweens=[],removed=0;
C.CityPayoff={reducedMotion:()=>reduced};
function sprite(x,y){created++;return{x,y,active:true,alpha:0,visible:false,scaleX:0,scaleY:0,
  setVisible(v){this.visible=v;return this},setAlpha(v){this.alpha=v;return this},setScale(v){this.scaleX=this.scaleY=v;return this},
  setOrigin(){return this},setDepth(d){this.depth=d;return this},setName(n){this.name=n;return this},
  setPosition(x,y){this.x=x;this.y=y;return this},setFlipX(){return this},
  destroy(){this.active=false;removed++}}}
const scene={add:{circle:sprite,ellipse:sprite},toWorld:(x,y)=>({x:x*32,y:y*16}),
  tweens:{add(t){tweens.push(t)},killTweensOf(targets){tweens=tweens.filter(t=>!targets.includes(t.targets))}}};
let locals=L.spawn(scene,streets);
assert.equal(locals.length,1);assert.ok(locals[0].neighborhood);
assert.equal(tweens.length,1);assert.equal(tweens[0].repeat,-1);
tweens[0].targets.t=.5;tweens[0].onUpdate();assert.equal(locals[0].sprite.x,80);
assert.equal(locals[0].sprite.input,undefined);
assert.equal(locals[0].sprite.visible,true);assert.equal(locals[0].sprite.alpha,.95);assert.equal(locals[0].sprite.scaleX,1.2);
const old=locals[0].sprite;reduced=true;
locals=L.spawn(scene,streets);
assert.ok(!old.active);assert.equal(tweens.length,0);assert.equal(locals[0].sprite.x,64);
assert.equal(locals[0].step,undefined);assert.equal(locals[0].sprite.visible,true);assert.equal(locals[0].sprite.alpha,.95);
// Renderer-generation counterexample: the former browser split sample
// could pass on generation A and fail on the newly constructed B before B's
// next real render. Actual spawn owns the recreation; the mock camera roster
// here represents a completed frame, not a browser rendering claim.
const camera={renderList:[locals[0].sprite]},priorCitizen=locals[0],priorGen=scene.citizenGen;
assert.ok(camera.renderList.includes(priorCitizen.sprite));
locals=L.spawn(scene,streets);
assert.ok(!priorCitizen.sprite.active&&locals[0].sprite!==priorCitizen.sprite);
assert.ok(scene.citizenGen>priorGen&&locals[0].gen===scene.citizenGen);
assert.deepEqual(JSON.parse(JSON.stringify(locals[0].home)),JSON.parse(JSON.stringify(priorCitizen.home)));
assert.deepEqual(JSON.parse(JSON.stringify(locals[0].route)),JSON.parse(JSON.stringify(priorCitizen.route)));
assert.ok(locals[0].sprite.visible&&!camera.renderList.includes(locals[0].sprite),'RED: old frame was submitted; current valid new generation not submitted yet');
camera.renderList=[locals[0].sprite];
const atomic={generation:scene.citizenGen,spriteGeneration:locals[0].gen,submitted:camera.renderList.includes(locals[0].sprite),
  sameHome:locals[0].home.placedAt===priorCitizen.home.placedAt,visible:locals[0].sprite.visible};
assert.ok(atomic.generation===atomic.spriteGeneration&&atomic.submitted&&atomic.sameHome&&atomic.visible);
console.log('Resident actual spawn-generation counterexample: old completed frame differs from current valid sprite until its next frame');
// Use the actual projector, including its energetic palette, at initial spawn.
vm.runInContext(fs.readFileSync('src/integration/city-visual-state-projection.js','utf8'),ctx);
C.game={state:{companyCity:{alignment:100},socialTeamCity:{synergy:100}}};
reduced=false;locals=L.spawn(scene,{...streets,roads:[{x:2,y:1}]});
assert.equal(locals[0].sprite.alpha,1);assert.equal(locals[0].sprite.scaleX,1.3);
assert.equal(tweens.length,0);assert.equal(locals.length,1);
L.spawn(scene,{...streets,roads:[]});assert.equal(scene.livingCitizens.length,0);
assert.equal(created,removed,'No stale decorative resident or shadow after erase');
console.log('Connected housing: bounded rendering, stationary Comfort/single tile, and cleanup: ok');

// A connected commissioned Recovery Park gets a calm visitor, not a
// second home or extra person beyond the existing decorative budget.
assert.equal(typeof L.parkVisitorPlans,'function','Recovery Park visitor model must be explicit');
const park=(x,y,placedAt=73,progress=1,roadConnected=true,happiness=8)=>({x,y,id:'park',placedAt,progress,footprint:{w:1,h:1},service:{roadConnected},effects:{happiness}});
const parkCity={populationSummary:{population:12},roads:[{x:3,y:2},{x:4,y:2},{x:9,y:9}],buildings:[park(2,2)]};
const parkRaw=JSON.stringify(parkCity);
const visits=L.parkVisitorPlans(parkCity);
assert.equal(visits.length,1);assert.equal(visits[0].park.placedAt,73);
assert.deepEqual(JSON.parse(JSON.stringify(visits[0].path)),[{x:3,y:2}]);
assert.equal(JSON.stringify(parkCity),parkRaw,'presentation must not mutate model');
for(const invalid of [
 {...parkCity,roads:[{x:9,y:9}]},
 {...parkCity,buildings:[park(2,2,73,.9)]},
 {...parkCity,buildings:[{...park(2,2),construction:{status:'queued'}}]},
 {...parkCity,buildings:[park(2,2,73,1,false)]},
 {...parkCity,buildings:[park(2,2,73,1,true,0)]},
 {...parkCity,buildings:[{...park(2,2),operation:{status:'outage'}}]},
 {...parkCity,populationSummary:{population:0}}
])assert.equal(L.parkVisitorPlans(invalid).length,0);
const shared={populationSummary:{population:12},roads:[{x:3,y:2},{x:4,y:2},{x:7,y:2}],buildings:[home(2,2,1),park(3,1,2),park(6,2,3)]};
const homePlans=L.neighborhoodPlans(shared),parkPlans=L.parkVisitorPlans(shared);
assert.ok(homePlans.length+parkPlans.length<=L.populationFor(shared));
assert.equal(new Set([...homePlans,...parkPlans].flatMap(r=>r.path.map(k))).size,[...homePlans,...parkPlans].reduce((n,r)=>n+r.path.length,0));
assert.equal(parkPlans.length,1);assert.equal(parkPlans[0].park.placedAt,3);
assert.equal(JSON.stringify(L.parkVisitorPlans(shared)),JSON.stringify(parkPlans));
let parkLocals=L.spawn(scene,parkCity);
assert.equal(parkLocals.length,1);assert.ok(parkLocals[0].parkVisitor&&!parkLocals[0].neighborhood);
assert.equal(parkLocals[0].activity,'resting');assert.equal(parkLocals[0].step,undefined);
assert.equal(parkLocals[0].sprite.input,undefined);assert.equal(tweens.length,0);
const one={...shared,populationSummary:{population:1}};
const onePlan=L.localPlans(one);assert.equal(onePlan.length,1);
assert.equal(onePlan[0].home?.placedAt,1,'A valid two-road walker must not lose the sole decorative share to a Park');
assert.equal(onePlan[0].path.length,2);
const staticCity={...one,roads:[{x:3,y:2},{x:7,y:2}]};
assert.equal(L.localPlans(staticCity)[0].park?.placedAt,2,'Park can still share stationary-only budget');
const alternate={populationSummary:{population:1},roads:[{x:3,y:2},{x:1,y:2},{x:0,y:2}],buildings:[home(2,2)]};
assert.deepEqual(L.neighborhoodPlans(alternate)[0].path.map(k).join(';'),'1,2;0,2','Prefer real walking access over isolated foreground doorway');
const laterWalk={populationSummary:{population:1},roads:[{x:2,y:1},{x:4,y:4},{x:5,y:4}],buildings:[home(1,1,1),home(3,4,2)]};
assert.equal(L.neighborhoodPlans(laterWalk)[0].home.placedAt,2,'A static early home must not consume the sole budget of a valid walker');
const moved={...parkCity,buildings:[park(5,2,73)]};
assert.equal(L.parkVisitorPlans(moved)[0].park.x,5);assert.equal(L.parkVisitorPlans(moved)[0].park.placedAt,73);assert.equal(L.parkVisitorPlans({...moved,roads:[{x:3,y:2}]}).length,0);
const oldVisitor=parkLocals[0].sprite;
reduced=true;parkLocals=L.spawn(scene,parkCity);
assert.ok(!oldVisitor.active);assert.equal(parkLocals[0].sprite.visible,true);assert.equal(tweens.length,0);
L.spawn(scene,{...parkCity,roads:[]});assert.equal(scene.livingCitizens.length,0);assert.equal(created,removed,'No stale visitor or shadow after road erase');
// Inspector explanation must use exactly the shared local allocation and
// distinguish model eligibility from per-home occupancy.
const exact={id:'house',x:2,y:2,placedAt:1};
const stateFor=(s,overrides={})=>({completed:true,roadConnected:true,population:s.populationSummary.population,reduced:false,...overrides});
const explain=(s,overrides={},plot=exact)=>L.streetActivity(s,plot,stateFor(s,overrides),L.localPlans(s));
assert.equal(explain(one).kind,'walking');
assert.equal(explain(one,{reduced:true}).kind,'comfort');
assert.equal(explain(one,{completed:false}).kind,'construction');
assert.equal(explain(one,{roadConnected:false}).kind,'no-road');
assert.equal(explain(one,{population:0}).kind,'population');
assert.equal(explain(staticCity).kind,'single-road-shared');
const staticOnly={...staticCity,buildings:[home(2,2,1)]};
assert.equal(explain(staticOnly).kind,'single-road');
assert.equal(explain(one,{}, {...exact,placedAt:99}).kind,'updating','never show prior plot identity');
const many={...one,populationSummary:{population:1},roads:[{x:3,y:2},{x:4,y:2},{x:3,y:0},{x:4,y:0}],buildings:[home(2,2,1),home(2,0,2)]};
assert.equal(explain(many).kind,'shared');
assert.equal(explain(one,{projectionCurrent:false}).kind,'updating','do not label stale road projection as actual');
assert.equal(explain(one).text.includes('occupancy'),false,'no per-home occupancy claim');
console.log('Connected Recovery Park: real completion/access/happiness, shared disjoint budget, calm visitor and cleanup: OK');
