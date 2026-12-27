import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('phase4.js','utf8');
const start=source.indexOf('function recallPracticeCandidate(');
assert(start>=0,'Recall feedback must offer eligible related Python practice');
const end=source.indexOf('function recallCardContent(',start);
const ctx=vm.createContext({
  CHALLENGES:[
    {id:'binary-search',title:'Binary Search',pattern:'Binary Search',diff:'Easy',available:true},
    {id:'search-insert',title:'Search Insert Position',pattern:'Binary Search',diff:'Easy',available:true},
    {id:'search-insert',title:'old duplicate',pattern:'Hash Map',diff:'Easy',available:true},
    {id:'rotated',title:'Search Rotated',pattern:'Binary Search',diff:'Medium',available:false},
    {id:'duplicate',title:'Contains Duplicate',pattern:'Hash Set',diff:'Easy',available:true},
    {id:'daily-temperatures',title:'Daily Temperatures',pattern:'Monotonic Stack',diff:'Medium',available:false},
  ],
  state:{current:'duplicate',solved:['binary-search']},
  unlocked:c=>c.available,
});
vm.runInContext(source.slice(start,end)+';globalThis.pick=recallPracticeCandidate;',ctx);
assert.equal(ctx.pick('Binary Search')?.id,'search-insert','prefer unsolved matching problem');
ctx.state.current='search-insert';ctx.state.solved=[];
assert.equal(ctx.pick('Binary Search')?.id,'binary-search','prefer distinct matching problem');
ctx.state.solved=['binary-search','search-insert'];
assert.equal(ctx.pick('Binary Search')?.id,'binary-search','review same concept after all solved');
assert.equal(ctx.pick('Monotonic Stack'),null,'locked matching problem does not route to unrelated challenge');
assert.equal(ctx.pick('Hash Map'),null,'duplicate ID is not an eligible alternate problem');
ctx.CHALLENGES[1].available=false;ctx.CHALLENGES[0].available=false;
assert.equal(ctx.pick('Binary Search'),null,'no bypass when a matching problem locks');
assert.equal(ctx.pick('Hash Set')?.id,'duplicate','current challenge may be the only matching practice');
console.log('Recall transfer selection: exact matching, canonical dedupe, distinct unsolved preference, no locked or unrelated routes');
