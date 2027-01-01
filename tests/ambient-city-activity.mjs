import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let comfort=false;
const C={CityPayoff:{reducedMotion:()=>comfort}};const ctx={window:{Codeopolis:C}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/civilization/phaser/ambient-city-activity.js','utf8'),ctx);const A=C.AmbientCityActivity;
const ready=(i=1,extra={})=>({id:'solar',x:i,y:2,placedAt:i+100,district:'core',progress:1,operation:{status:'healthy',operating:true},supply:{hasRecipe:true,state:'running',networkConnected:true,due:true,recipe:{outputs:{infrastructure:2}},outputStorage:[{id:'infrastructure',expected:2,fits:2}]},...extra});
const variants=[ready(),ready(2,{progress:.6,construction:{status:'active'}}),ready(3,{progress:0,construction:{status:'queued'}}),ready(4,{operation:{status:'outage',operating:true}}),ready(5,{supply:{...ready().supply,state:'plot-paused'}}),ready(6,{supply:{...ready().supply,state:'paused'}}),ready(7,{supply:{...ready().supply,state:'disconnected',networkConnected:false}}),ready(8,{supply:{...ready().supply,state:'shortage'}}),ready(9,{supply:{...ready().supply,state:'budget'}}),ready(10,{supply:{...ready().supply,outputStorage:[{id:'infrastructure',expected:2,fits:0}]}}),ready(11,{supply:{...ready().supply,state:'waiting',due:false}}),ready(12,{supply:{...ready().supply,outputStorage:[{id:'infrastructure',expected:2,fits:1}]}}),ready(13,{supply:{hasRecipe:false}})];
const model=A.forSnapshot({seed:9,buildings:variants});
assert.deepEqual(Array.from(model,b=>b.x),[1,12,11],'only actual ready/waiting producers with output room; no fake activity under construction/paused/blocked/full/outage');
assert.equal(model[0].resource,'infrastructure','color/profile comes from actual output, not building district');
assert.equal(model[0].mode,'ready');assert.equal(model[2].mode,'waiting');
assert.equal(A.descriptor(ready(),7).phase,A.descriptor(ready(),7).phase);
assert.equal(A.forSnapshot({seed:9,buildings:Array.from({length:100},(_,i)=>ready(i+1))}).length,A.MAX_EFFECTS,'bounded true active city at 100 producers');
// A gallery-like live render fixture: keyed actual plot identity, no fake
// receipt; stable render retains the same objects/tween, queued or paused
// instantly retires; same-name replacement cannot inherit another marker.
let created=0,destroyed=0,tweens=0,killed=0;const attached=new Set,liveTweens=new Set;
function node(x=0,y=0){const n={x,y,active:true,visible:true,alpha:1,depth:0,
  setDepth(v){this.depth=v;return this},setAlpha(v){this.alpha=v;return this},setName(v){this.name=v;return this},
  destroy(){if(!this.active)return;this.active=false;attached.delete(this);destroyed++;for(const c of this.list||[])c.destroy()},
};created++;attached.add(n);return n;}
const scene={buildingRefs:new Map(),children:{exists:n=>attached.has(n)},add:{
  rectangle(x,y){return node(x,y)},container(x,y,items){const n=node(x,y);n.list=items;return n}},
  tweens:{add({targets}){tweens++;liveTweens.add(targets)},killTweensOf(n){if(liveTweens.delete(n))killed++}}};
for(const b of variants){scene.buildingRefs.set(b.x+','+b.y,{image:{active:true,depth:30,getBounds:()=>({x:b.x*32,y:32,width:28,height:42})},stage:'complete'});}
const snapshot={seed:9,buildings:variants};
A.render(scene,snapshot);const one=scene.ambientActivityByPlot.get('1,2'),waiting=scene.ambientActivityByPlot.get('11,2');
assert.ok(one.marker.active&&waiting.marker.active);assert.equal(one.row.placedAt,101);assert.equal(one.row.resource,'infrastructure');
assert.ok(liveTweens.has(one.light));assert.ok(!liveTweens.has(waiting.light));
assert.equal(one.marker.input,undefined);assert.equal(one.marker.list.some(n=>n.input),false);
const stableCount=created;A.render(scene,snapshot);assert.equal(scene.ambientActivityByPlot.get('1,2'),one);assert.equal(created,stableCount);assert.equal(tweens,2);
comfort=true;A.render(scene,snapshot);assert.equal(liveTweens.size,0);assert.ok(scene.ambientActivityByPlot.get('1,2').marker.active);assert.equal(scene.ambientActivityByPlot.get('1,2').light.alpha,1);
const paused={...snapshot,buildings:variants.map(b=>b.x===1?{...b,supply:{...b.supply,state:'plot-paused'}}:b)};
A.render(scene,paused);assert.ok(!scene.ambientActivityByPlot.has('1,2'));assert.ok(scene.ambientActivityByPlot.has('12,2'));
const full={...snapshot,buildings:variants.map(b=>b.x===1?{...b,supply:{...b.supply,outputStorage:[{id:'infrastructure',expected:2,fits:0}]}}:b)};
A.render(scene,full);assert.ok(!scene.ambientActivityByPlot.has('1,2'));
const replacement={...snapshot,buildings:variants.map(b=>b.x===1?{...b,placedAt:900}:b)};
A.render(scene,replacement);const current=scene.ambientActivityByPlot.get('1,2');assert.equal(current.row.placedAt,900);
attached.delete(current.marker);A.render(scene,replacement);assert.notEqual(scene.ambientActivityByPlot.get('1,2'),current);assert.equal(current.marker.active,false);
A.clear(scene);assert.equal(scene.ambientActivityByPlot.size,0);assert.equal(liveTweens.size,0);assert.equal(created,destroyed);
console.log('Truthful commissioned producer activity: actual headroom, waiting, blocked/paused/queued/full, static Comfort, bounded stable keyed render, stale replacement and detached lifecycle: OK');
