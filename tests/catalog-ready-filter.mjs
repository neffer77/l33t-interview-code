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
