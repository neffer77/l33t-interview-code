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
assert.equal(ctx.predict({q:binary,ok:true},4)?.options[ctx.predict({q:binary,ok:true},4)?.answer],'lo = mid + 1','correct concept should still offer optional Python syntax');
assert.equal(ctx.predict({q:ctx.bank[0],ok:false},4),null,'other patterns unchanged');
const left=ctx.predict({q:binary,ok:false},4),right=ctx.predict({q:binary,ok:false},5);
assert.notEqual(left.target,right.target);
assert.equal(left.mid,2);assert.equal(right.mid,2);
assert.equal(left.options[left.answer],'lo = mid + 1');
assert.equal(right.options[right.answer],'hi = mid - 1');
assert.equal(left.target,13);assert.equal(right.target,5);
console.log('Missed Binary Search: fresh Python boundary operation, both directions, optional for either outcome');
const otherStart=s.indexOf('function otherRecallPrediction(');
assert(otherStart>=0,'missed advanced patterns need concrete fresh Python operation predictions');
vm.runInContext(s.slice(otherStart,s.indexOf('function renderRecallOperationPrediction(',otherStart))+';globalThis.other=otherRecallPrediction;',ctx);
for(const [pattern,answer] of [['Monotonic Stack','j = stack.pop()'],['Dynamic Programming','best = max(prev1, prev2 + 9)'],['Union Find','parent[2] = 0']]){
  const q=ctx.bank.find(x=>x.pattern===pattern),model=ctx.other({q,ok:false});
  assert.equal(model.options[model.answer],answer);
  assert.equal(new Set(model.options).size,3);
  assert(model.question&&model.why);
  assert.deepEqual(ctx.other({q,ok:true}),model,'correct and wrong recall can both offer optional Python practice');
}
assert.equal(ctx.other({q:binary,ok:false}),null,'binary keeps its existing separate prediction model');
const hash=ctx.bank.find(x=>x.pattern==='Hash Map');
for(const ok of [true,false]){
  const model=ctx.other({q:hash,ok});
  assert.equal(model?.options[model.answer],'seen = {}; seen[n] = i');
  assert.match(model.why,/dictionary.*index/i);
  assert.equal(new Set(model.options).size,3);
}
assert.equal(ctx.other({q:ctx.bank.find(x=>x.pattern==='Two Pointers'),ok:true}),null,'Two Pointers keeps its own prediction card');

console.log('Advanced missed Recall operations: correct stack pop, DP recurrence, union roots; available for correct recall too');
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
  assert.deepEqual(ctx.other({q,ok:true}),model,'correct and wrong recall can both offer optional Python practice');
}
console.log('Remaining missed Recall patterns: real window shrink, interval merge, BFS queue, greedy reach; available for correct recall too');

const scenarios=ctx.bank.filter(q=>q.scenario===true);
const originals=ctx.bank.filter(q=>!q.scenario);
assert.equal(originals.length,10,'original conceptual questions remain');
assert.equal(scenarios.length,14,'four additional data type and recursion drills');
assert.deepEqual(Array.from(scenarios.slice(0,10),q=>q.pattern),Array.from(originals,q=>q.pattern));
assert.deepEqual(Array.from(scenarios.slice(10),q=>q.pattern),['Hash Set','Stack','Tree DFS','Heap']);
assert.equal(new Set(ctx.bank.map(q=>q.q)).size,24,'save question identity must be unique');
for(const [pattern,approach,syntax] of [
  ['Hash Set','A set of IDs already seen','seen = set(); seen.add(n)'],
  ['Stack','Keep unmatched openers in last-in-first-out order','opener = stack.pop()'],
  ['Tree DFS','Return 0 for a missing node, then combine both child depths','return 1 + max(depth(node.left), depth(node.right))'],
  ['Heap','Keep a min-heap containing at most the best k values','heapq.heappop(best)'],
]){
  const q=scenarios.find(x=>x.pattern===pattern);
  assert.equal(q?.options[q.answer],approach);
  for(const ok of [true,false]){
    const model=ctx.other({q,ok});
    assert.equal(model?.options[model.answer],syntax,pattern+' concrete Python operation');
    assert.equal(new Set(model.options).size,3);
    assert.ok(model.why.length>40);
  }
}
const sentinel=ctx.bank[0];
assert.equal(sentinel.q,'What is the main reason to introduce a hash map in an interview solution?');
const cardStart=s.indexOf('function recallCardContent(');
vm.runInContext(s.slice(cardStart,s.indexOf('function answerRecall(',cardStart))+
  ';globalThis.card=recallCardContent;globalThis.esc=x=>String(x);globalThis.recallPairExample=()=>null;',ctx);
for(const q of scenarios){
  assert(q.why&&q.why.length>20);
  assert.equal(q.options.length,4);
  assert.equal(new Set(q.options).size,4);
  assert.ok(q.answer>=0&&q.answer<4);
  assert(!q.q.toLowerCase().includes(q.pattern.toLowerCase()),'scenario prompt must not name its pattern');
  const before=ctx.card(q,null,{order:[0,1,2,3]});
  assert.match(before,/<span class="tag">Which approach\?<\/span>/);
  assert(!before.includes(q.why),'reason must not appear before answer');
  for(const ok of [true,false]){
    const after=ctx.card(q,{ok},null);
    assert(after.includes(q.pattern)&&after.includes(q.why));
    assert.match(after,/Next recall/);
  }
}
assert.match(ctx.card(sentinel,null,{order:[0,1,2,3]}),/<span class="tag">Hash Map<\/span>/);
console.log('Fourteen unlabeled Recall scenarios: original identity, balanced choice inputs, post-answer explanation and Python operations');

// Short scenario choices must not collapse to a single-line 37px touch target.
const recallCSS=fs.readFileSync('styles.css','utf8');
assert.match(recallCSS,/#recallDrill\s+\.recall-option\s*\{[^}]*min-height:\s*44px/,'all Recall choices need a 44px minimum');
console.log('Recall controls: explicit 44px minimum, including short single-line choices');

// Reward receipts describe only actual new answer records. Legacy pending
// feedback has no historical receipt, so never infer a payout from correctness.
const receiveStart=s.indexOf('function recallRewardReceipt(');
assert(receiveStart>=0,'Recall should display a durable actual payout receipt');
vm.runInContext(s.slice(receiveStart,s.indexOf('function recallPending(',receiveStart))+';globalThis.receipt=recallRewardReceipt;globalThis.receiptText=recallRewardText;',ctx);
assert.equal(ctx.receipt({},true),null);
assert.equal(ctx.receipt({rewardReceipt:{baseResearch:4,dailyResearch:0}},false),null);
assert.equal(ctx.receipt({rewardReceipt:{baseResearch:0,dailyResearch:30}},false),null);
const base=ctx.receipt({rewardReceipt:{baseResearch:4,dailyResearch:0}},true);
assert.match(ctx.receiptText(base),/\+4 Research points/);
assert.doesNotMatch(ctx.receiptText(base),/Memory Calibration/);
const bonus=ctx.receipt({rewardReceipt:{baseResearch:4,dailyResearch:30}},true);
assert.match(ctx.receiptText(bonus),/\+30 Research points.*Memory Calibration/);
assert.match(ctx.receiptText(ctx.receipt({rewardReceipt:{baseResearch:0,dailyResearch:0}},false)),/No Research points/);
console.log('Recall receipt: base, actual daily bonus, wrong answer and legacy pending remain distinct');
