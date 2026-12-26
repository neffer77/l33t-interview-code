import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const s=fs.readFileSync('phase4.js','utf8');
const bank=s.slice(s.indexOf('const RECALL_QUESTIONS='),s.indexOf('state.learning=Object.assign'));
const begin=s.indexOf('// Recall order: deterministic per persistent seed');
assert(begin>=0,'Recall Drill still displays canonical choice order');
const code=s.slice(begin,s.indexOf('function recallPresentation(',begin));
const ctx=vm.createContext({});vm.runInContext(bank+code+';globalThis.bank=RECALL_QUESTIONS;globalThis.order=recallChoiceOrder;',ctx);
const diversity=new Set();
for(let seed=1;seed<=128;seed++){
  const positions=[];
  for(let n=0;n<12;n++){
    const q=ctx.bank[n%ctx.bank.length],o=Array.from(ctx.order(seed,n,q.answer));
    assert.deepEqual(o.slice().sort(),[0,1,2,3]);assert.deepEqual(Array.from(ctx.order(seed,n,q.answer)),o);
    positions.push(o.indexOf(q.answer));diversity.add(o.join(''));
  }
  for(let n=0;n<12;n+=4)assert.deepEqual(positions.slice(n,n+4).sort(),[0,1,2,3]);
  for(let selected=0;selected<4;selected++)assert(positions.slice(0,10).filter(v=>v===selected).length<=3);
}
assert.equal(diversity.size,24);
console.log('Recall choices: 1,536 valid stable permutations, all 128 seed blocks balanced, all 24 orderings; fixed first position <=3/10');
