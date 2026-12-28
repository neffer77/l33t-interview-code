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
