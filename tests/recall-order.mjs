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
const predictionStart=s.indexOf('function binaryRecallPrediction(');
assert(predictionStart>=0,'missed Binary Search should offer an optional fresh boundary operation prediction');
const predictionEnd=s.indexOf('function renderRecallBinaryPrediction(',predictionStart);
vm.runInContext(s.slice(predictionStart,predictionEnd)+';globalThis.predict=binaryRecallPrediction;',ctx);
const binary=ctx.bank.find(q=>q.pattern==='Binary Search');
assert.equal(ctx.predict({q:binary,ok:true},4),null,'no extra step after correct recall');
assert.equal(ctx.predict({q:ctx.bank[0],ok:false},4),null,'other patterns unchanged');
const left=ctx.predict({q:binary,ok:false},4),right=ctx.predict({q:binary,ok:false},5);
assert.notEqual(left.target,right.target);
assert.equal(left.mid,2);assert.equal(right.mid,2);
assert.equal(left.options[left.answer],'lo = mid + 1');
assert.equal(right.options[right.answer],'hi = mid - 1');
assert.equal(left.target,13);assert.equal(right.target,5);
console.log('Missed Binary Search: fresh Python boundary operation, both directions, correct recall unchanged');
const otherStart=s.indexOf('function otherRecallPrediction(');
assert(otherStart>=0,'missed advanced patterns need concrete fresh Python operation predictions');
vm.runInContext(s.slice(otherStart,s.indexOf('function renderRecallOperationPrediction(',otherStart))+';globalThis.other=otherRecallPrediction;',ctx);
for(const [pattern,answer] of [['Monotonic Stack','j = stack.pop()'],['Dynamic Programming','best = max(prev1, prev2 + 9)'],['Union Find','parent[2] = 0']]){
  const q=ctx.bank.find(x=>x.pattern===pattern),model=ctx.other({q,ok:false});
  assert.equal(model.options[model.answer],answer);
  assert.equal(new Set(model.options).size,3);
  assert(model.question&&model.why);
  assert.equal(ctx.other({q,ok:true}),null);
}
assert.equal(ctx.other({q:binary,ok:false}),null,'binary keeps its existing separate prediction model');
console.log('Advanced missed Recall operations: correct stack pop, DP recurrence, union roots; no extra step after correct recall');
for(const [pattern,answer] of [
  ['Sliding Window','counts[s[left]] -= 1; left += 1'],
  ['Intervals','out[-1][1] = max(out[-1][1], end)'],
  ['DFS / BFS','node = queue.popleft()'],
  ['Greedy','reach = max(reach, i + nums[i])'],
]){
  const q=ctx.bank.find(x=>x.pattern===pattern),model=ctx.other({q,ok:false});
  assert.ok(model,pattern+' missed Recall must offer a practical Python operation');
  assert.equal(model.options[model.answer],answer);
  assert.equal(new Set(model.options).size,3);
  assert(model.question&&model.why);
  assert.equal(ctx.other({q,ok:true}),null);
}
console.log('Remaining missed Recall patterns: real window shrink, interval merge, BFS queue, greedy reach; no extra step for correct recall');
