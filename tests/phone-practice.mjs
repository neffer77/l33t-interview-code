import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

const pathname = 'src/curriculum/phone-practice.js';
const window = {};
if (existsSync(pathname)) vm.runInNewContext(readFileSync(pathname, 'utf8'), { window });
const M = window.CodeopolisPhonePractice;
assert.ok(M, 'Phone practice model must be available in the page');
const plain = value => JSON.parse(JSON.stringify(value));
const dup = M.get('contains-duplicate');
const lower = M.get('search-insert');
const anagram = M.get('valid-anagram');
const faded = M.get('repeated-positive');
assert.deepEqual(Array.from(M.gapKeys ?? []), ['<','<=','>','>=','==','!=','(',')'],
  'the gap keypad offers neutral whole comparisons without invalid standalone tokens');
assert.equal(M.canInsertGapKey('n < 0', 2, 3, '<='), true);
assert.equal(M.canInsertGapKey('x'.repeat(119), 119, 119, '!='), false,
  'atomic insertion must not truncate a two-character comparison or overflow the field');
assert.equal(M.canInsertGapKey('x'.repeat(120), 10, 11, '=='), false);
assert.equal(M.canInsertGapKey('x'.repeat(120), 10, 12, '=='), true,
  'replacing an equally sized selection is allowed at the limit');
assert.equal(M.canInsertGapKey('x'.repeat(118), 118, 118, '>='), true);
assert.equal(M.canInsertGapKey('n 0', 2, 2, 'n <= 0'), false, 'the keypad cannot supply an answer');
assert.deepEqual([dup, lower, anagram, faded].map(e => e.mode), ['tiles', 'tiles', 'tiles', 'gap']);
assert.equal(M.get('nonexistent'), null);
assert.equal(M.get('constructor'), null);
assert.equal(dup.followUp, faded.id);
assert.deepEqual([...M.challengeIds], ['contains-duplicate', 'search-insert', 'valid-anagram']);
assert.notEqual(dup.tiles[0].id, 'seen');
for (const exercise of [dup, lower, anagram]) {
  assert.equal(exercise.mission, true, 'a library board also solves its own real Code mission');
  assert.equal(M.resolveRoute(exercise, exercise.id, false), 'mission');
  assert.equal(M.resolveRoute(exercise, exercise.id, true), 'library',
    'matching the active mission does not make library practice pay');
  assert.equal(M.resolveRoute(exercise, exercise.id), 'library', 'old routes resume as practice');
  assert.equal(M.resolveRoute(exercise, 'valid-parens', false), null);
  assert.equal(M.resolveRoute(exercise, 'valid-parens', true), 'library');
}
assert.equal(M.resolveRoute(M.get('valid-parens'), 'valid-parens'), 'mission',
  'existing same-mission routes restore from old sessions');
assert.equal(M.resolveRoute(M.get('valid-parens'), 'valid-parens', true), null);
assert.equal(M.resolveRoute(faded, 'valid-parens', true), 'library');
assert.equal(M.resolveRoute(faded, 'valid-parens', false), null);


let draft = M.fresh(dup);
assert.equal(M.ready(dup, draft), false);
assert.equal(M.code(dup, draft), 'def contains_duplicate(nums):\n    pass\n');
draft = M.change(dup, draft, { type: 'put', id: 'seen', index: 0 });
draft = M.change(dup, draft, { type: 'put', id: 'loop', index: 1 });
const withLoop = draft;
draft = M.change(dup, draft, { type: 'put', id: 'seen', index: 2 });
assert.deepEqual([...draft.order], ['loop', 'seen']);
assert.deepEqual([...withLoop.order], ['seen', 'loop'], 'history snapshots are immutable');
draft = M.change(dup, draft, { type: 'move', id: 'seen', delta: -1 });
draft = M.change(dup, draft, { type: 'indent', id: 'loop', delta: 1 });
assert.match(M.code(dup, draft), /\n        for n in nums:/);
draft = M.change(dup, draft, { type: 'indent', id: 'loop', delta: -1 });
draft = M.change(dup, draft, { type: 'remove', id: 'loop' });
assert.deepEqual([...draft.order], ['seen']);
assert.deepEqual(plain(M.restore(dup, { version: 999, order: ['seen'] })), plain(M.fresh(dup)));
const restored = M.restore(dup, { version: dup.version, order: ['seen', 'seen', 'bad', 'loop'], indents: { seen: 99, loop: 999, bad: 2 } });
assert.deepEqual([...restored.order], ['seen', 'loop']);
assert.equal(restored.indents.seen, 0);
assert.equal(restored.indents.loop, 0);
assert.ok(!Object.hasOwn(restored.indents, 'bad'));
const bucket = new Map();
const storage = { getItem: key => bucket.get(key), setItem: (key, value) => bucket.set(key, value), removeItem: key => bucket.delete(key) };
assert.ok(M.save(storage, dup, restored));
assert.deepEqual(plain(M.load(storage, dup)), plain(restored));
assert.deepEqual(plain(M.load(storage, lower)), plain(M.fresh(lower)));
for (const key of bucket.keys()) bucket.set(key, 'invalid-json');
assert.deepEqual(plain(M.load(storage, dup)), plain(M.fresh(dup)));
assert.equal(M.save({ setItem() { throw new Error('quota'); } }, dup, restored), false);
assert.ok(M.clear(storage, dup));
assert.equal(bucket.size, 0);
const oldLibraryKey = 'codeopolis.phonePractice.draft.contains-duplicate';
bucket.set(oldLibraryKey, JSON.stringify(restored));
assert.deepEqual(plain(M.load(storage, dup, 'library')), plain(restored));
assert.deepEqual(plain(M.load(storage, dup, 'mission')), plain(M.fresh(dup)));
assert.ok(M.save(storage, dup, withLoop, 'mission'));
assert.deepEqual([...M.load(storage, dup, 'mission').order], ['seen','loop']);
assert.deepEqual([...M.load(storage, dup, 'library').order], [...restored.order]);
assert.ok(M.clear(storage, dup, 'mission'));
assert.equal(bucket.size, 1, 'resetting Code Assemble must not clear the Practice Library');
assert.deepEqual(plain(M.load(storage, dup, 'library')), plain(restored));
assert.ok(M.clear(storage, dup, 'library'));


const full = (e, ids) => ids.reduce((d, id, index) => M.change(e, d, { type: 'put', id, index }), M.fresh(e));
const goodDup = M.code(dup, full(dup, ['seen','loop','repeat','yes','remember','no']));
const goodLower = M.code(lower, full(lower, ['bounds','loop','mid','step','answer']));
const goodAnagram = M.code(anagram, full(anagram, ['length','counts','count-s','count-t','answer']));
const gap = M.change(faded, M.fresh(faded), { type: 'gap', value: 'n <= 0\r\n' });
assert.equal(gap.gap, 'n <= 0');
assert.equal(M.ready(faded, gap), true);
assert.equal(M.ready(faded, M.fresh(faded)), false);
assert.equal(M.ready(faded, M.change(faded, M.fresh(faded), {type:'gap',value:'sum(range(10**9)) > n'})), false);
assert.equal(M.ready(faded, M.change(faded, M.fresh(faded), {type:'gap',value:'not (n > 0)'})), true);
assert.match(goodLower, /for _ in range\(len\(nums\)\.bit_length\(\)\):/);
assert.equal(M.ready(dup, full(dup, ['seen','loop','repeat','yes','remember','no'])), true);
const goodFaded = M.code(faded, gap);
const py = [
  goodDup, goodLower, goodAnagram, goodFaded,
  'assert contains_duplicate([1, 2, 1]) and not contains_duplicate([])',
  'assert search_insert([1, 3, 5, 6], 5) == 2 and search_insert([], 5) == 0',
  'assert is_anagram("åß", "ßå") and not is_anagram("a", "b")',
  'assert repeated_positive([0, 0, -2, -2, 1]) is False and repeated_positive([4, -2, 4]) is True',
].join('\n');
const checked = spawnSync('python3', ['-c', py], { encoding: 'utf8' });
assert.equal(checked.status, 0, checked.stderr || checked.error?.message);
for (const result of [null, { results: [] }, { results: [{ index: 0, ok: true }] }, { results: [{index:0,ok:true},{index:0,ok:true}] }, { results: [{index:0,ok:true},,{index:2,ok:true}] }, { timedOut: true, results: [{ index:0,ok:true }] }]) {
  assert.notEqual(M.verdict(result, 2, false).kind, 'pass');
}
assert.equal(M.verdict({results:[{index:0,ok:true},{index:1,ok:true}]}, 2, false).kind, 'pass');
assert.equal(M.verdict({results:[]}, 0, true).kind, 'unavailable');
const testFailure = { results: [{ index: 0, ok: false, expected: 'secret expected', actual: 'secret actual', error: 'secret error'}] };
assert.match(JSON.stringify(M.verdict(testFailure, 1, false)), /secret expected/);
assert.doesNotMatch(JSON.stringify(M.verdict(testFailure, 1, true)), /secret/);
assert.doesNotMatch(JSON.stringify(M.verdict({fatal:'secret trace'}, 1, true)), /secret/);
// Pyodide returns the value of a final top-level expression (not an expression
// nested in try/except). Exercise the actual Scriptable fallback harness.
const fallbackWindow = {};
const runLastExpression = source => {
  const program = [
    'import ast, sys',
    'tree = ast.parse(sys.stdin.read())',
    'scope = {}',
    'if tree.body and isinstance(tree.body[-1], ast.Expr):',
    '    final = tree.body.pop()',
    '    exec(compile(tree, "<fixture>", "exec"), scope)',
    '    print(eval(compile(ast.Expression(final.value), "<fixture>", "eval"), scope))',
    'else:',
    '    exec(compile(tree, "<fixture>", "exec"), scope)',
  ].join('\n');
  const child = spawnSync('python3', ['-c', program], { input: source, encoding: 'utf8' });
  assert.equal(child.status, 0, child.stderr || child.error?.message);
  return child.stdout.trim() || undefined;
};
vm.runInNewContext(readFileSync('src/platform/phase43-p0-runtime.js', 'utf8'), {
  window: fallbackWindow,
  location: {search: '?source=scriptable'},
  URLSearchParams,
  document: { readyState: 'complete', querySelector: () => null, querySelectorAll: () => [], body: {} },
  matchMedia: () => ({ matches: false }),
  MutationObserver: class { observe() {} },
  loadPyodide: async () => ({ runPythonAsync: async source => runLastExpression(source) }),
});
const fallbackAccepted = await fallbackWindow.judge({fn:'contains_duplicate'}, goodDup, [['([1, 1],)', 'True']]);
assert.equal(fallbackAccepted.fatal, null, 'Scriptable fallback must return its JSON result, not undefined');
assert.equal(fallbackAccepted.results[0].ok, true, JSON.stringify(fallbackAccepted.results[0]));
const fallbackRejected = await fallbackWindow.judge({fn:'contains_duplicate'}, 'def broken syntax', [['([],)', 'False']]);
assert.match(fallbackRejected.fatal, /SyntaxError/);
assert.equal(fallbackRejected.results.length, 0);
console.log('Phone practice: model, executable Python, drafts and strict judge verdicts passed');

const two = M.get('two-sum');
assert.equal(two?.mode,'tiles','the main Code mission should have an Assemble board of its own');
assert.match(two.signature,/two_sum\(nums, target\)/);
const twoSumCode = M.code(two,full(two,['seen','loop','need','found','remember','no']));
const testedTwoSum = spawnSync('python3',['-c',twoSumCode+'\nassert two_sum([3,3],6) == [0,1]\nassert two_sum([-1,-2,-3,-4,-5],-8)==[2,4]'],{encoding:'utf8'});
assert.equal(testedTwoSum.status,0,testedTwoSum.stderr);

const drill = M.get('two-sum-lookup-order');
assert.equal(two.followUp,'two-sum-lookup-order','a genuinely passed Two Sum should offer exactly one faded drill');
assert.equal(drill?.mode,'choice');
const unplaced = M.fresh(drill);
assert.equal(M.ready(drill,unplaced),false);
const badChoice = M.change(drill, unplaced, {type:'choice',id:'__proto__'});
assert.equal(M.ready(drill,badChoice),false,'do not turn arbitrary storage values into Python');
const beforeLookup = M.change(drill, unplaced, {type:'choice',id:'before'});
const afterLookup = M.change(drill, unplaced, {type:'choice',id:'after'});
assert.equal(M.ready(drill,beforeLookup),true,'let real judge show why the plausible wrong placement fails');
assert.equal(M.ready(drill,afterLookup),true);
assert.equal(M.save(storage,drill,afterLookup),true);
assert.equal(M.load(storage,drill).choice,'after');
const drillProgram = [
  M.code(drill,beforeLookup),
  'assert supply_pair([3],6) == [0,0]',
  M.code(drill,afterLookup),
  'assert supply_pair([2,7,11],9) == [0,1]',
  'assert supply_pair([3],6) == []',
  'assert supply_pair([3,3],6) == [0,1]',
  'assert supply_pair([1,2,5],8) == []',
  'assert supply_pair([-4,0,2],-4) == [0,1]',
].join('\n');
const testedDrill = spawnSync('python3',['-c',drillProgram],{encoding:'utf8'});
assert.equal(testedDrill.status,0,testedDrill.stderr);

vm.runInNewContext(readFileSync('src/curriculum/approach-practice.js', 'utf8'), { window });
const approach = window.CodeopolisApproachPractice;

const anagramBrief=approach.getForChallenge('valid-anagram',null);
assert.ok(anagramBrief,'Canonical Valid Anagram needs its own optional Think first');
assert.equal(anagramBrief.correct,'signed-frequencies');
const anagramOps=approach.anagramOps;
assert.deepEqual(Array.from(anagramOps.steps,s=>s.correct),['unequal-length','empty-dict','increment-s','decrement-t','zero-balances']);
const anagramParts=anagramOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const anagramOracle=spawnSync('python3',['-c',String.raw`
import itertools,json,sys
parts=json.loads(sys.argv[1]);body='def is_anagram(s, t):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['is_anagram'];checks=0
# Independently sort all characters (including arbitrary Unicode), never
# another dictionary or Counter, and compare complete sequences.
def oracle(s,t):return sorted(s)==sorted(t)
words=[''.join(v) for n in range(6) for v in itertools.product('aåß',repeat=n)]
for s in words:
    for t in words:
        actual=solve(s,t);assert type(actual) is bool and actual==oracle(s,t),(s,t,actual)
        checks+=1
for s,t in [('Aa','aA'),('A','a'),('🙂å','å🙂'),('é','e\u0301'),('a a','aa '),('ab!','!ba'),('a!','a?')]:
    assert solve(s,t)==oracle(s,t),(s,t)
def wrong(old,new,s,t):
    bad={};exec(body.replace(old,new),bad)
    try:r=bad['is_anagram'](s,t)
    except (KeyError,TypeError,AttributeError):return
    assert type(r) is not bool or r!=oracle(s,t),(old,new,s,t,r)
wrong('if len(s) != len(t):','if len(s) == len(t):','a','a')
wrong('counts = {}','counts = set()','a','a')
wrong('counts.get(ch, 0) + 1','1','aab','aba')
wrong('counts.get(ch, 0) - 1','counts[ch] - 1','ab','ac')
wrong('counts.get(ch, 0) - 1','counts.get(ch, 0) + 1','ab','ba')
wrong('return not any(counts.values())','return not counts','ab','ba')
wrong('return not any(counts.values())','return sum(counts.values()) == 0','aab','abb')
wrong('return not any(counts.values())','return not any(counts)','ab','ba')
print(f'Valid Anagram independently sorted-character oracle: {checks} exact Unicode string pairs, case/punctuation/combining character/empty/length checks, eight concrete wrong variants')
`,JSON.stringify(anagramParts)],{encoding:'utf8'});
assert.equal(anagramOracle.status,0,anagramOracle.stderr);console.log(anagramOracle.stdout.trim());
const anagramProgress={money:100,solved:[],mastery:{},history:[],attempts:{'valid-anagram':'draft'}};
assert(approach.expose(anagramProgress,'valid-anagram'));assert(approach.choose(anagramProgress,'valid-anagram','signed-frequencies'));
assert.deepEqual(anagramProgress.solved,[]);assert.deepEqual(anagramProgress.mastery,{});assert.deepEqual(anagramProgress.history,[]);assert.equal(anagramProgress.money,100);assert.equal(anagramProgress.attempts['valid-anagram'],'draft');
const anagramBefore=anagramOps.record([],0,'unequal-length');
assert.deepEqual(Array.from(anagramOps.retry(anagramOps.record(anagramBefore,1,'set-init'),1)),Array.from(anagramBefore));
assert.equal(anagramOps.retry(anagramOps.record(anagramBefore,1,'empty-dict'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='valid-anagram'),'same-job practice must not change mixed review');

const insertBrief=approach.getForChallenge('search-insert',null);
assert.ok(insertBrief,'Actual Search Insert Position needs its own optional Think first');
assert.equal(insertBrief.correct,'lower-bound-index');
const insertOps=approach.insertOps;
assert.deepEqual(Array.from(insertOps.steps,s=>s.correct),['include-end-slot','strict-loop','floor-mid','retain-first-ge','return-position']);
const insertParts=insertOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const insertOracle=spawnSync('python3',['-c',String.raw`
import itertools,json,sys
parts=json.loads(sys.argv[1]);body='def search_insert(nums, target):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['search_insert'];checks=0
def oracle(a,t):return next((i for i,v in enumerate(a) if v>=t),len(a))
for n in range(13):
    for vals in itertools.combinations(range(-6,6),n):
        for t in range(-8,9):
            a=list(vals);assert solve(a,t)==oracle(a,t) and a==list(vals),(a,t);checks+=1
for a,t in [([10**80],10**80),([-10**80,10**80],0),([0,0,0],0),([1,1,2,2],2),([1,1,2,2],3)]:
    before=a.copy();assert solve(a,t)==oracle(a,t) and a==before
def wrong(old,new,a,t):
    bad={};exec(body.replace(old,new),bad)
    try:r=bad['search_insert'](a.copy(),t)
    except (IndexError,TypeError):return
    assert r!=oracle(a,t),(old,new,a,t,r)
wrong('lo, hi = 0, len(nums)','lo, hi = 0, len(nums) - 1',[1,3],4)
wrong('if lo >= hi:','if lo > hi:',[1,3],4)
wrong('if lo >= hi:','if lo + 1 >= hi:',[1],2)
wrong('(lo + hi) // 2','(lo + hi) / 2',[1,3],2)
wrong('(lo + hi) // 2','(lo + hi + 1) // 2',[1],2)
wrong('nums[mid] < target','nums[mid] <= target',[1,3],3)
wrong('hi = mid','hi = mid - 1',[1,3],3)
wrong('lo = mid + 1','lo = mid',[1],2)
wrong('return lo','return -1',[],1)
print(f'Search Insert independent linear first-at-least oracle: {checks} distinct sorted arrays/targets, duplicate extension, empty/end slots and large integers; nine faulty operations, unchanged input')
`,JSON.stringify(insertParts)],{encoding:'utf8'});
assert.equal(insertOracle.status,0,insertOracle.stderr);console.log(insertOracle.stdout.trim());
const insertProgress={money:100,solved:[],mastery:{},history:[],attempts:{'search-insert':'draft'}};
assert(approach.expose(insertProgress,'search-insert'));assert(approach.choose(insertProgress,'search-insert','lower-bound-index'));
assert.deepEqual(insertProgress.solved,[]);assert.deepEqual(insertProgress.mastery,{});assert.deepEqual(insertProgress.history,[]);assert.equal(insertProgress.money,100);assert.equal(insertProgress.attempts['search-insert'],'draft');
const insertBefore=insertOps.record([],0,'include-end-slot');
assert.deepEqual(Array.from(insertOps.retry(insertOps.record(insertBefore,1,'inclusive-loop'),1)),Array.from(insertBefore));
assert.equal(insertOps.retry(insertOps.record(insertBefore,1,'strict-loop'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='search-insert'),'same-job practice must not change mixed review');

const minimumBrief=approach.getForChallenge('find-min-rotated',null);
assert.ok(minimumBrief,'Find Minimum in Rotated Sorted Array needs its own optional Think first');
assert.equal(minimumBrief.correct,'minimum-boundary');
const minimumOps=approach.minimumOps;
assert.deepEqual(Array.from(minimumOps.steps,s=>s.correct),['last-index','distinct-bounds','floor-mid','right-edge','keep-mid','return-value']);
const minimumParts=minimumOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const minimumOracle=spawnSync('python3',['-c',String.raw`
import json,sys,itertools,ast
parts=json.loads(sys.argv[1]);body='def find_min(nums):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['find_min']
checks=0
for n in range(1,13):
    for vals in itertools.combinations(range(-6,6),n):
        for cut in range(n):
            a=list(vals[cut:]+vals[:cut]);before=a.copy();assert solve(a)==min(a) and a==before,a;checks+=1
for a in [[5,6,1,2,3],[11,13,15,17],[2,1],[1,2],[-10**100,10**100],[4,5,6,7,0,1,2]]:
    before=a.copy();assert solve(a)==min(a) and a==before
# Execute faulty choices with bounded iteration through a Python AST loop guard.
def wrong(old,new,a):
    tree=ast.parse(body.replace(old,new));loop=next(n for n in ast.walk(tree) if isinstance(n,ast.While));loop.body.insert(0,ast.parse('steps += 1; assert steps < 40').body[0]);loop.body.insert(1,ast.parse('assert steps < 40').body[0]);tree.body[0].body.insert(0,ast.parse('steps=0').body[0]);ast.fix_missing_locations(tree)
    ns={};exec(compile(tree,'wrong','exec'),ns)
    try:actual=ns['find_min'](a.copy())
    except (IndexError,AssertionError):return
    assert actual!=min(a),(old,new,a,actual)
wrong('len(nums) - 1','len(nums)',[2,1])
wrong('while left < right:','while left <= right:',[3])
wrong('(left + right) // 2','(left + right + 1) // 2',[2,1])
wrong('nums[mid] > nums[right]','nums[mid] > nums[left]',[1,2,3])
wrong('left = mid + 1','left = mid',[2,1])
wrong('right = mid','right = mid - 1',[5,6,1,2,3])
wrong('return nums[left]','return left',[11])
print(f'Find Minimum independent built-in min oracle: {checks} rotations of distinct nonempty sorted subsets, singletons/unrotated/endpoints/large ints and input preserved; seven wrong variants')
`,JSON.stringify(minimumParts)],{encoding:'utf8'});
assert.equal(minimumOracle.status,0,minimumOracle.stderr);console.log(minimumOracle.stdout.trim());
const minimumProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(minimumProgress,'find-min-rotated'));assert(approach.choose(minimumProgress,'find-min-rotated','minimum-boundary'));
assert.deepEqual(minimumProgress.solved,[]);assert.deepEqual(minimumProgress.mastery,{});assert.deepEqual(minimumProgress.history,[]);assert.equal(minimumProgress.money,100);
const minimumBefore=minimumOps.record([],0,'last-index');
assert.deepEqual(Array.from(minimumOps.retry(minimumOps.record(minimumBefore,1,'inclusive-loop'),1)),Array.from(minimumBefore));
assert.equal(minimumOps.retry(minimumOps.record(minimumBefore,1,'distinct-bounds'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='find-min-rotated'),'same-job practice must not change mixed review');

const histogramBrief=approach.getForChallenge('largest-rectangle',null);
assert.ok(histogramBrief,'Largest Rectangle in Histogram needs its own optional Think first');
assert.equal(histogramBrief.correct,'monotonic-start-stack');
const histogramOps=approach.histogramOps;
assert.deepEqual(Array.from(histogramOps.steps,s=>s.correct),['empty-stack-best','sentinel-copy','start-right','pop-taller','inherit-start','exclusive-width','push-pair','return-best']);
const histogramParts=histogramOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
// Each existing same-job operation earns its own actual Python state
// diagram; the model is an independent expected snapshot, not a screenshot
// invented from final code. Unknown earlier heights remain null.
const histogramDiagrams=histogramOps.steps.map((step,i)=>({i,code:histogramParts[i],diagram:step.histogramTrace}));
assert.ok(histogramDiagrams.every(d=>d.diagram?.before?.heights&&d.diagram?.after?.heights),'All eight histogram cards need actual bar / stack state');
const histogramDiagramOracle=spawnSync('python3',['-c',String.raw`
import json,sys,textwrap
cards=json.loads(sys.argv[1])
for card in cards:
 i,code,d=card['i'],textwrap.dedent(card['code']),card['diagram'];a,b=d['before'],d['after']
 assert a['heights']==b['heights'],(i,a,b)
 ns={k:v for k,v in a.items() if k in ('heights','right','height','start','top','best')}
 if 'stack' in a:ns['stack']=[tuple(v) for v in a['stack']]
 if i==1:
    exec('scan=[]\n'+code+'\n    scan.append((right,height))',ns)
    assert list(map(list,ns['scan']))==b['scan'] and ns['heights']==a['heights']
 elif i==3:
    exec('popped=[]\n'+code+'\n    popped.append(stack.pop())',ns)
    assert list(map(list,ns['popped']))==b['popped']
 elif i==7:
    exec('def finish(best):\n    '+code,ns)
    assert ns['finish'](a['best'])==b['returned']
 else:
    exec(code,ns)
 for k in ('stack','start','top','best'):
    if k in b:assert (list(map(list,ns[k])) if k=='stack' else ns[k])==b[k],(i,k,ns,b)
 if i==5:
    r=b['rectangle'];assert r['width']==a['right']-a['start'] and r['height']==a['top']
    assert r['area']==r['width']*r['height']==ns['best']==10
    assert all(v is not None and v>=r['height'] for v in a['heights'][r['start']:r['end']])
    assert a['heights'][r['end']]<r['height']
print('Eight independent CPython histogram diagrams: exact sentinel, LIFO pops, inherited start, exclusive span and maximum; original heights preserved.')
`,JSON.stringify(histogramDiagrams)],{encoding:'utf8'});
assert.equal(histogramDiagramOracle.status,0,histogramDiagramOracle.stderr);console.log(histogramDiagramOracle.stdout.trim());
const histogramOracle=spawnSync('python3',['-c',String.raw`
import json,sys,itertools
parts=json.loads(sys.argv[1]);body='def largest_rectangle_area(heights):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['largest_rectangle_area']
def oracle(a):
    return max([0]+[min(a[i:j])*(j-i) for i in range(len(a)) for j in range(i+1,len(a)+1)])
checks=0
for n in range(8):
    for values in itertools.product(range(5),repeat=n):
        a=list(values);assert solve(a)==oracle(values) and a==list(values),values
        checks+=1
for values in [[2,1,5,6,2,3],[2,4,4],[2,1,2],[0,0,2,0],[10**6,10**6]]:
    a=list(values);assert solve(a)==oracle(values) and a==values
def wrong(old,new,values):
    bad={};exec(body.replace(old,new),bad)
    a=list(values)
    try:actual=bad['largest_rectangle_area'](a)
    except (IndexError,TypeError,ValueError):return
    assert actual!=oracle(values) or a!=values,(old,new,values,actual)
wrong('enumerate(heights + [0])','enumerate(heights)',[2,4,4])
wrong('while stack and stack[-1][1] > height:','while stack[-1][1] > height:',[2])
wrong('while stack and stack[-1][1] > height:','if stack and stack[-1][1] > height:',[2,4,4])
wrong('start, top = stack.pop()','old_start, top = stack.pop()',[2,1,2])
wrong('top * (right - start)','top * (right - start + 1)',[2])
wrong('stack.append((start, height))','stack.append((right, height))',[2,1,2])
wrong('return best','return top',[2,4])
print(f'Largest Rectangle independent all-contiguous-spans oracle: {checks} nonnegative arrays, empty/zeros/equal/increasing/decreasing, input preserved; seven wrong variants')
`,JSON.stringify(histogramParts)],{encoding:'utf8'});
assert.equal(histogramOracle.status,0,histogramOracle.stderr);console.log(histogramOracle.stdout.trim());
const histogramProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(histogramProgress,'largest-rectangle'));assert(approach.choose(histogramProgress,'largest-rectangle','monotonic-start-stack'));
assert.deepEqual(histogramProgress.solved,[]);assert.deepEqual(histogramProgress.mastery,{});assert.deepEqual(histogramProgress.history,[]);assert.equal(histogramProgress.money,100);
const histogramBefore=histogramOps.record([],0,'empty-stack-best');
assert.deepEqual(Array.from(histogramOps.retry(histogramOps.record(histogramBefore,1,'no-sentinel'),1)),Array.from(histogramBefore));
assert.equal(histogramOps.retry(histogramOps.record(histogramBefore,1,'sentinel-copy'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='largest-rectangle'),'same-job practice must not change mixed review');

const lastStoneBrief=approach.getForChallenge('last-stone',null);
assert.ok(lastStoneBrief,'Last Stone Weight needs its own optional Think first');
assert.equal(lastStoneBrief.correct,'max-heap-smash');
const lastStoneOps=approach.lastStoneOps;
assert.deepEqual(Array.from(lastStoneOps.steps,s=>s.correct),['import-heapq','negative-copy','heapify-copy','two-stones','decode-pop','reinsert-negative','return-remainder']);
const lastStoneParts=lastStoneOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const lastStoneOracle=spawnSync('python3',['-c',String.raw`
import json,sys,itertools
parts=json.loads(sys.argv[1]);body='def last_stone_weight(stones):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['last_stone_weight']
def oracle(values):
    q=sorted(values)
    while len(q)>1:
        a=q.pop();b=q.pop()
        if a!=b:q=sorted(q+[a-b])
    return q[0] if q else 0
checks=0
for n in range(8):
    for values in itertools.product(range(1,6),repeat=n):
        a=list(values);expected=oracle(values)
        assert solve(a)==expected and a==list(values),values
        checks+=1
for values in [[],[0],[0,0],[0,2,0],[1000,1,999],[10,6,4],[4,4],[2,7,4,1,8,1]]:
    a=list(values);assert solve(a)==oracle(values) and a==values
def wrong(old,new,values):
    bad={};exec(body.replace(old,new),bad)
    try:actual=bad['last_stone_weight'](list(values))
    except (IndexError,NameError,AttributeError):return
    assert actual!=oracle(values),(old,new,values,actual)
wrong('heap = [-weight for weight in stones]','heap = list(stones)',[2,7,4,1,8,1])
wrong('heapq.heapify(heap)','pass',[1,2,3])
wrong('while len(heap) > 1:','while heap:',[1])
wrong('heavier = -heapq.heappop(heap)','heavier = heapq.heappop(heap)',[9,7,6])
wrong('heapq.heappush(heap, -(heavier - lighter))','heapq.heappush(heap, heavier - lighter)',[9,7,6])
wrong('return -heap[0] if heap else 0','return heap[0]',[4,4])
print(f'Last Stone Weight independent repeated-sort oracle: {checks} positive arrays, empty/equal/large and zero extension, input preserved; six wrong operations')
`,JSON.stringify(lastStoneParts)],{encoding:'utf8'});
assert.equal(lastStoneOracle.status,0,lastStoneOracle.stderr);console.log(lastStoneOracle.stdout.trim());
const lastStoneProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(lastStoneProgress,'last-stone'));assert(approach.choose(lastStoneProgress,'last-stone','max-heap-smash'));
assert.deepEqual(lastStoneProgress.solved,[]);assert.deepEqual(lastStoneProgress.mastery,{});assert.deepEqual(lastStoneProgress.history,[]);assert.equal(lastStoneProgress.money,100);
const lastStoneBefore=lastStoneOps.record([],0,'import-heapq');
assert.deepEqual(Array.from(lastStoneOps.retry(lastStoneOps.record(lastStoneBefore,1,'positive-copy'),1)),Array.from(lastStoneBefore));
assert.equal(lastStoneOps.retry(lastStoneOps.record(lastStoneBefore,1,'negative-copy'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='last-stone'),'same-job practice must not change mixed review');

const middleListBrief=approach.getForChallenge('middle-list',null);
assert.ok(middleListBrief,'Middle of the Linked List needs its own optional Think first');
assert.equal(middleListBrief.correct,'fast-slow');
const middleListOps=approach.middleListOps;
assert.deepEqual(Array.from(middleListOps.steps,s=>s.correct),['both-head','safe-two-step','slow-one','fast-two','return-node']);
const middleListParts=middleListOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const middleDiagrams=Array.from(middleListOps.steps,step=>({id:step.id,code:step.choices.find(c=>c[0]===step.correct)[1],diagram:step.listTrace}));
assert.ok(middleDiagrams.every(s=>s.diagram),'all five middle-node operation cards need original-node pointer diagrams');
const middleDiagramOracle=spawnSync('python3',['-c',String.raw`
import json,sys,textwrap
steps=json.loads(sys.argv[1])
class ListNode:
    count=0
    def __init__(self,val):self.val=val;self.next=None;ListNode.count+=1
checks=0
for step in steps:
    d=step['diagram']
    for example in [d]+([d['alternate']] if d.get('alternate') else []):
        before,after=example['before'],example['after']
        original={k:ListNode(v) for k,v,n in before['nodes']}
        for k,v,n in before['nodes']:original[k].next=original[n] if n else None
        env={k:original[n] if n else None for k,n in before['refs'].items()}
        count=ListNode.count;code=textwrap.dedent(step['code'])
        if step['id']=='guard':
            env['condition']=False
            exec(code+'\n    condition=True\n    break',env)
            assert env['condition']==after['condition']==False
        elif step['id']=='finish':
            exec('def result():\n    '+code,env)
            assert env['result']() is original[after['returned']]
        else:exec(code,env)
        assert before['nodes']==after['nodes'] and ListNode.count==count
        for k,v,n in after['nodes']:
            assert original[k].val==v and original[k].next is (original[n] if n else None),(step['id'],k)
        for k,n in after['refs'].items():assert env[k] is (original[n] if n else None),(step['id'],k)
        assert len(set(original.values()))==len(original)
        checks+=1
guard=steps[1]['diagram']
assert guard['before']['nodes']==[] and guard['before']['refs']['fast'] is None
assert guard['alternate']['before']['nodes']==[['A',0,None]] and guard['alternate']['before']['refs']['fast']=='A'
assert steps[0]['diagram']['after']['refs']['fast']==steps[0]['diagram']['after']['refs']['slow']=='A'
assert steps[2]['diagram']['after']['refs']['slow']=='B' and steps[2]['diagram']['after']['refs']['fast']=='A'
assert steps[3]['diagram']['after']['refs']['fast']=='C' and steps[3]['diagram']['after']['refs']['slow']=='B'
assert steps[4]['diagram']['after']['returned']=='C' and ['C',0,'D'] in steps[4]['diagram']['after']['nodes']
print(f'{checks} independent CPython middle-node pointer states: equal-valued original nodes, no altered links or allocations, empty and singleton short-circuit, second middle reference.')
`,JSON.stringify(middleDiagrams)],{encoding:'utf8'});
assert.equal(middleDiagramOracle.status,0,middleDiagramOracle.stderr);console.log(middleDiagramOracle.stdout.trim());
const middleListOracle=spawnSync('python3',['-c',String.raw`
import json,sys,itertools
parts=json.loads(sys.argv[1]);body='def middle_node(head):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
class ListNode:
    constructed=0
    def __init__(self,val=0,next=None):self.val=val;self.next=next;ListNode.constructed+=1
def nodes(values):
    out=[ListNode(v) for v in values]
    for a,b in zip(out,out[1:]):a.next=b
    return out
ns={'ListNode':ListNode};exec(body,ns);solve=ns['middle_node']
checks=0
for n in range(8):
    for values in itertools.product(range(-2,3),repeat=n):
        a=nodes(values);before=ListNode.constructed;links=[node.next for node in a]
        expected=a[n//2] if n else None
        result=solve(a[0] if a else None)
        assert result is expected,(values,result,expected)
        assert [node.next for node in a]==links and [node.val for node in a]==list(values)
        assert ListNode.constructed==before
        checks+=1
def wrong(old,new,values):
    bad={'ListNode':ListNode};exec(body.replace(old,new),bad)
    a=nodes(values);expected=a[len(a)//2] if a else None
    try:actual=bad['middle_node'](a[0] if a else None)
    except AttributeError:return
    assert actual is not expected,(old,new,values)
wrong('slow = fast = head','slow = fast = head.next',[1])
wrong('fast is not None and fast.next is not None','fast.next is not None and fast is not None',[])
wrong('slow = slow.next','slow = slow.next.next',[1,2])
wrong('fast = fast.next.next','fast = fast.next',[1,2,3,4])
wrong('return slow','return slow.val',[1])
print(f'Middle of Linked List independent index identity oracle: {checks} arrays; empty, even second middle, duplicates/zero/negative, immutable links/values and no allocation; five wrong operations')
`,JSON.stringify(middleListParts)],{encoding:'utf8'});
assert.equal(middleListOracle.status,0,middleListOracle.stderr);console.log(middleListOracle.stdout.trim());
const middleListProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(middleListProgress,'middle-list'));assert(approach.choose(middleListProgress,'middle-list','fast-slow'));
assert.deepEqual(middleListProgress.solved,[]);assert.deepEqual(middleListProgress.mastery,{});assert.deepEqual(middleListProgress.history,[]);assert.equal(middleListProgress.money,100);
const middleListBefore=middleListOps.record([],0,'both-head');
assert.deepEqual(Array.from(middleListOps.retry(middleListOps.record(middleListBefore,1,'unsafe-order'),1)),Array.from(middleListBefore));
assert.equal(middleListOps.retry(middleListOps.record(middleListBefore,1,'safe-two-step'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='middle-list'),'same-job practice must not change mixed review');

const reverseListBrief=approach.getForChallenge('reverse-list',null);
assert.ok(reverseListBrief,'Reverse Linked List needs its own optional Think first');
assert.equal(reverseListBrief.correct,'reverse-links');
const reverseListOps=approach.reverseListOps;
assert.deepEqual(Array.from(reverseListOps.steps,s=>s.correct),['empty-prefix','node-guard','save-next','reverse-link','advance-prefix','advance-suffix','return-prefix']);
const reverseListParts=reverseListOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const reverseDiagrams=Array.from(reverseListOps.steps,step=>({id:step.id,code:step.choices.find(c=>c[0]===step.correct)[1],diagram:step.listTrace}));
assert.ok(reverseDiagrams.every(s=>s.diagram),'all seven existing reversal cards need concrete original-identity diagrams');
const reverseDiagramOracle=spawnSync('python3',['-c',String.raw`
import json,sys,textwrap
steps=json.loads(sys.argv[1])
class ListNode:
    def __init__(self,val,next=None):self.val=val;self.next=next
for step in steps:
    before,after=step['diagram']['before'],step['diagram']['after']
    original={k:ListNode(v) for k,v,_ in before['nodes']}
    for k,v,n in before['nodes']:original[k].next=original[n] if n else None
    env={k:original[n] if n else None for k,n in before['refs'].items()}
    code=textwrap.dedent(step['code'])
    if step['id']=='guard':
        env['condition']=False
        exec(code+'\n    condition=True\n    break',env)
        assert env['condition']==after['condition']
    elif step['id']=='finish':
        exec('def result():\n    '+code,env)
        assert env['result']() is original[after['returned']]
    else:exec(code,env)
    assert set(original)=={k for k,_,_ in after['nodes']}
    for k,v,n in after['nodes']:
        assert original[k].val==v and original[k].next is (original[n] if n else None),(step['id'],k,n)
    for k,n in after['refs'].items():assert env[k] is (original[n] if n else None),(step['id'],k,n)
    assert len(set(original.values()))==len(original)
save=next(s['diagram'] for s in steps if s['id']=='save')
assert 'next_node' not in save['before']['refs'] and save['after']['refs']['next_node']=='B'
reverse=next(s['diagram'] for s in steps if s['id']=='reverse')
assert ['B',2,'C'] in reverse['before']['nodes'] and ['B',2,'A'] in reverse['after']['nodes']
assert reverse['after']['refs']['next_node']=='C'
advance=next(s['diagram'] for s in steps if s['id']=='advance')
assert advance['before']['refs']['head']=='B' and advance['after']['refs']['head']=='C'
print('Seven independent CPython reverse diagram states: same object identities, exact next links and saved references.')
`,JSON.stringify(reverseDiagrams)],{encoding:'utf8'});
assert.equal(reverseDiagramOracle.status,0,reverseDiagramOracle.stderr);console.log(reverseDiagramOracle.stdout.trim());
const reverseListOracle=spawnSync('python3',['-c',String.raw`
import json,sys,itertools
parts=json.loads(sys.argv[1]);body='def reverse_list(head):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
class ListNode:
    constructed=0
    def __init__(self,val=0,next=None):self.val=val;self.next=next;ListNode.constructed+=1
def nodes(values):
    out=[ListNode(v) for v in values]
    for a,b in zip(out,out[1:]):a.next=b
    return out
def walk(head,limit):
    result=[];seen=set()
    while head is not None:
        assert isinstance(head,ListNode) and head not in seen and len(result)<limit
        result.append(head);seen.add(head);head=head.next
    return result
ns={'ListNode':ListNode};exec(body,ns);solve=ns['reverse_list']
checks=0
for n in range(8):
    for values in itertools.product(range(-2,3),repeat=n):
        a=nodes(values);before=ListNode.constructed
        actual=walk(solve(a[0] if a else None),len(a))
        assert actual==a[::-1] and [node.val for node in actual]==list(values[::-1])
        assert ListNode.constructed==before
        checks+=1
def wrong(old,new,values):
    bad={'ListNode':ListNode};exec(body.replace(old,new),bad)
    a=nodes(values)
    try:actual=walk(bad['reverse_list'](a[0] if a else None),len(a))
    except (AttributeError,AssertionError):return
    assert actual!=a[::-1],(old,new,values)
wrong('while head is not None:','while head and head.val:',[0,1])
wrong('next_node = head.next','next_node = None',[1,2])
wrong('head.next = previous','head.next = None',[1,2])
wrong('previous = head','previous = next_node',[1,2])
wrong('return previous','return head',[1])
print(f'Reverse Linked List independent original-identity oracle: {checks} arrays, zero/negative/duplicate/empty, exact links and no allocation/cycles; five wrong-operation counterexamples')
`,JSON.stringify(reverseListParts)],{encoding:'utf8'});
assert.equal(reverseListOracle.status,0,reverseListOracle.stderr);console.log(reverseListOracle.stdout.trim());
const reverseListProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(reverseListProgress,'reverse-list'));assert(approach.choose(reverseListProgress,'reverse-list','reverse-links'));
assert.deepEqual(reverseListProgress.solved,[]);assert.deepEqual(reverseListProgress.mastery,{});assert.deepEqual(reverseListProgress.history,[]);assert.equal(reverseListProgress.money,100);
let reverseListBefore=reverseListOps.record([],0,'empty-prefix');
assert.deepEqual(Array.from(reverseListOps.retry(reverseListOps.record(reverseListBefore,1,'value-guard'),1)),Array.from(reverseListBefore));
assert.equal(reverseListOps.retry(reverseListOps.record(reverseListBefore,1,'node-guard'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='reverse-list'),'same-job practice must not change mixed review');

const mergeListsBrief=approach.getForChallenge('merge-two-lists',null);
assert.ok(mergeListsBrief,'Merge Two Sorted Lists needs its own optional Think first');
assert.equal(mergeListsBrief.correct,'compare-current');
const mergeListsOps=approach.mergeListsOps;
assert.deepEqual(Array.from(mergeListsOps.steps,s=>s.correct),['shared-sentinel','both-heads','take-left','take-right','advance-tail','attach-chain','return-head']);
const mergeListsParts=mergeListsOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const mergeListDiagrams=Array.from(mergeListsOps.steps,step=>({id:step.id,code:step.choices.find(c=>c[0]===step.correct)[1],diagram:step.listTrace}));
assert.ok(mergeListDiagrams.every(s=>s.diagram),'every existing merge card needs a concrete pointer diagram');
const mergeDiagramOracle=spawnSync('python3',['-c',String.raw`
import json,sys,textwrap
steps=json.loads(sys.argv[1])
class ListNode:
    def __init__(self,val=0,next=None):self.val=val;self.next=next
for step in steps:
    d=step['diagram']; before=d['before']; expected=d['after']
    original={k:ListNode(v if v is not None else 0) for k,v,_ in before['nodes']}
    for k,v,n in before['nodes']:original[k].next=original[n] if n else None
    env={'ListNode':ListNode}
    for k,n in before['refs'].items():env[k]=original[n] if n else None
    code=textwrap.dedent(step['code'])
    if step['id']=='guard':
        # Execute the exact loop guard, one iteration at most.
        env['condition']=False
        exec(code+'\n    condition=True\n    break',env)
        assert env['condition']==expected['condition']
    elif step['id']=='right':
        exec('if list1.val<=list2.val:\n    pass\n'+code,env)
    elif step['id']=='finish':
        exec('def result():\n    '+code,env)
        returned=env['result']()
        assert returned is (original[expected['returned']] if expected['returned'] else None)
    else:exec(code,env)
    byid={v:k for k,v in original.items()}
    if step['id']=='dummy':
        fresh=env['dummy'];assert fresh is env['tail'] and fresh not in byid
        byid[fresh]='S';original['S']=fresh
    assert sorted(original)==sorted(k for k,_,_ in expected['nodes'])
    for k,val,n in expected['nodes']:
        assert original[k].val==(0 if val is None else val)
        assert original[k].next is (original[n] if n else None),(step['id'],k,n)
    for k,n in expected['refs'].items():assert env[k] is (original[n] if n else None),(step['id'],k,n)
    assert len(set(original.values()))==len(original)
    assert all(obj is original[k] for obj,k in byid.items())
# The two equal-valued nodes remain distinct, and the left splice retains
# A.next=C until a later append overwrites that link.
left=next(s for s in steps if s['id']=='left')['diagram']['after']
assert ['A',1,'C'] in left['nodes'] and ['B',1,'D'] in left['nodes']
assert left['refs']=={'dummy':'S','tail':'S','list1':'C','list2':'B'}
print('Seven independent CPython merge diagram states: exact original node identities, all next edges and variable references.')
`,JSON.stringify(mergeListDiagrams)],{encoding:'utf8'});
assert.equal(mergeDiagramOracle.status,0,mergeDiagramOracle.stderr);console.log(mergeDiagramOracle.stdout.trim());
const mergeListsOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import combinations_with_replacement
parts=json.loads(sys.argv[1]);body='def merge_two_lists(list1,list2):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
class ListNode:
    constructed=0
    def __init__(self,val=0,next=None):self.val=val;self.next=next;ListNode.constructed+=1
def nodes(values):
    out=[ListNode(v) for v in values]
    for a,b in zip(out,out[1:]):a.next=b
    return out
def walk(head,limit):
    result=[];seen=set()
    while head is not None:
        assert isinstance(head,ListNode) and head not in seen and len(result)<limit,('non-node, cycle or overlong result',head)
        result.append(head);seen.add(head);head=head.next
    return result
ns={'ListNode':ListNode};exec(body,ns);solve=ns['merge_two_lists']
seq=[s for n in range(6) for s in combinations_with_replacement(range(-2,3),n)]
checks=0
for x in seq:
    for y in seq:
        a,b=nodes(x),nodes(y)
        # Stable sort of original node identities is independent of the
        # pointer algorithm and protects both multiplicity and equal ties.
        expected=sorted(a+b,key=lambda node:node.val)
        before=ListNode.constructed
        result=solve(a[0] if a else None,b[0] if b else None)
        actual=walk(result,len(expected))
        assert actual==expected,(x,y,[n.val for n in actual])
        assert ListNode.constructed==before+1,'only the sentinel may be allocated by this version'
        assert [n.val for n in actual]==sorted(x+y);checks+=1
def wrong(old,new,x,y):
    bad={'ListNode':ListNode};exec(body.replace(old,new),bad)
    a,b=nodes(x),nodes(y);expected=sorted(a+b,key=lambda n:n.val)
    try:actual=walk(bad['merge_two_lists'](a[0] if a else None,b[0] if b else None),len(expected))
    except (AttributeError,AssertionError):return
    assert actual!=expected,(old,new,x,y)
wrong('while list1 and list2:','while list1 or list2:',[1],[2,3])
wrong('tail.next = list1','tail.next = list1.val',[1],[2])
wrong('        tail = tail.next','        pass',[1,3],[2,4])
wrong('tail.next = list1 or list2','tail.next = None',[1],[2,3])
wrong('return dummy.next','return dummy',[],[])
print(f'Merge Two Sorted Lists stable original-node identity oracle: {checks} sorted input pairs, duplicate/negative/empty/uneven, exact one sentinel, no lost/copied/cyclic nodes, wrong guards/links/tail/remainder/return')
`,JSON.stringify(mergeListsParts)],{encoding:'utf8'});
assert.equal(mergeListsOracle.status,0,mergeListsOracle.stderr);console.log(mergeListsOracle.stdout.trim());
const mergeListsProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(mergeListsProgress,'merge-two-lists'));assert(approach.choose(mergeListsProgress,'merge-two-lists','compare-current'));
assert.deepEqual(mergeListsProgress.solved,[]);assert.deepEqual(mergeListsProgress.mastery,{});assert.deepEqual(mergeListsProgress.history,[]);assert.equal(mergeListsProgress.money,100);
let mergeListsBefore=[];mergeListsBefore=mergeListsOps.record(mergeListsBefore,0,'shared-sentinel');
assert.deepEqual(Array.from(mergeListsOps.retry(mergeListsOps.record(mergeListsBefore,1,'either-head'),1)),Array.from(mergeListsBefore));
assert.equal(mergeListsOps.retry(mergeListsOps.record(mergeListsBefore,1,'both-heads'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='merge-two-lists'),'same-job practice must not change mixed review');

const redundantBrief=approach.getForChallenge('redundant-connection',null);
assert.ok(redundantBrief,'Redundant Connection needs its own optional Think first');
assert.equal(redundantBrief.correct,'compare-representatives');
const redundantOps=approach.redundantOps;
assert.deepEqual(Array.from(redundantOps.steps,s=>s.correct),['identity-parent','find-definition','path-halving','return-root','edge-roots','same-root-cycle','swap-roots','attach-smaller']);
const redundantParts=redundantOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const redundantOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import combinations
parts=json.loads(sys.argv[1]);body='def find_redundant_connection(edges):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['find_redundant_connection']
def oracle(edges):
    graph={}
    for a,b in edges:
        todo=[a];seen=set()
        while todo:
            v=todo.pop()
            if v==b:return [a,b]
            if v in seen:continue
            seen.add(v);todo.extend(graph.get(v,[]))
        graph.setdefault(a,[]).append(b);graph.setdefault(b,[]).append(a)
def connected(n,edges):
    graph={i:set() for i in range(1,n+1)}
    for a,b in edges:graph[a].add(b);graph[b].add(a)
    group={1};todo=[1]
    while todo:
        v=todo.pop()
        for w in graph[v]-group:group.add(w);todo.append(w)
    return len(group)==n
checks=0
for n in range(3,7):
    pairs=list(combinations(range(1,n+1),2))
    for combo in combinations(pairs,n):
        if not connected(n,combo):continue
        for seq in (combo,combo[::-1],combo[1:]+combo[:1],tuple((b,a) for a,b in combo[::-1])):
            edges=[list(v) for v in seq];before=[v[:] for v in edges]
            assert solve(edges)==oracle(edges),(edges,solve(edges),oracle(edges))
            assert edges==before;checks+=1
# Four already-seen endpoints are not necessarily one component.
edges=[[1,2],[3,4],[2,3],[1,4]];assert solve(edges)==[1,4]
# Instrument the exact accepted operation snippets separately, not a
# second hand-written version of find.
parents=[0,1,1,2,3]
findns={'parent':parents};exec('\n'.join(parts[1:4]),findns)
assert findns['find'](4)==1 and parents[4]==2
def wrong(old,new):
    bad={};exec(body.replace(old,new),bad)
    assert bad['find_redundant_connection'](edges)!=oracle(edges),(old,new)
wrong('parent = list(range(len(edges) + 1))','parent = [0] * (len(edges) + 1)')
wrong('ra, rb = find(a), find(b)','ra, rb = a, b')
wrong('return [a, b]','return [ra, rb]')
# The non-copy swap must preserve the smaller representative.
edges=[[1,2],[3,1],[3,2]]
wrong('ra, rb = rb, ra','ra = rb')
print(f'Redundant Connection independent prior-edge reachability oracle: {checks} connected tree-plus-edge order/orientation cases; separate previously seen groups, path halving, nonmutation')
`,JSON.stringify(redundantParts)],{encoding:'utf8'});
assert.equal(redundantOracle.status,0,redundantOracle.stderr);console.log(redundantOracle.stdout.trim());
const redundantProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(redundantProgress,'redundant-connection'));assert(approach.choose(redundantProgress,'redundant-connection','compare-representatives'));
assert.deepEqual(redundantProgress.solved,[]);assert.deepEqual(redundantProgress.mastery,{});assert.deepEqual(redundantProgress.history,[]);assert.equal(redundantProgress.money,100);
let redundantBefore=[];for(const [index,key] of [[0,'identity-parent'],[1,'find-definition']])redundantBefore=redundantOps.record(redundantBefore,index,key);
assert.deepEqual(Array.from(redundantOps.retry(redundantOps.record(redundantBefore,2,'jump-no-compression'),2)),Array.from(redundantBefore));
assert.equal(redundantOps.retry(redundantOps.record(redundantBefore,2,'path-halving'),2),null);
assert.ok(!approach.variants.some(p=>p.id==='redundant-connection'),'same-job practice must not change mixed review');

const componentsBrief=approach.getForChallenge('connected-components',null);
assert.ok(componentsBrief,'Connected Components needs its own optional Think first');
assert.equal(componentsBrief.correct,'all-unseen-components');
const componentsOps=approach.componentsOps;
assert.deepEqual(Array.from(componentsOps.steps,s=>s.correct),['separate-lists','undirected-edges','seen-count','all-starts','new-component','stack-pop','mark-before-push','return-count']);
const componentsParts=componentsOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const componentDiagrams=Array.from(componentsOps.steps,step=>({id:step.id,code:step.choices.find(c=>c[0]===step.correct)[1],diagram:step.componentTrace}));
assert.ok(componentDiagrams.every(s=>s.diagram),'all eight DFS operation cards need actual adjacency, seen and stack diagrams');
const componentDiagramOracle=spawnSync('python3',['-c',String.raw`
import json,sys,textwrap
steps=json.loads(sys.argv[1])
for step in steps:
    before,after=step['diagram']['before'],step['diagram']['after']
    e={k:(set(v) if k=='seen' else v) for k,v in json.loads(json.dumps(before)).items() if k!='independent'}
    code=textwrap.dedent(step['code'])
    if step['id']=='starts':
        e['eligible']=[]
        exec(code+'\n    eligible.append(start)',e)
    elif step['id']=='visit':
        exec(code+'\n    break',e)
    elif step['id']=='finish':
        exec('def result():\n    '+code,e);e['returned']=e['result']()
    else:exec(code,e)
    for k,v in after.items():
        if k=='independent':
            assert (len({id(row) for row in e['graph']})==len(e['graph'])) is v
        elif k=='seen':assert sorted(e[k])==v,(step['id'],k,e[k],v)
        else:assert e[k]==v,(step['id'],k,e[k],v)
    if step['id'] not in ['adjacency','edges']:assert before['graph']==after['graph']
assert steps[0]['diagram']['after']['graph']==[[],[],[],[]]
assert steps[1]['diagram']['after']['graph']==[[1],[0]]
assert steps[3]['diagram']['after']['eligible']==[2,3,4]
assert steps[5]['diagram']['after']['stack']==[1] and steps[5]['diagram']['after']['node']==2
assert steps[6]['diagram']['after']['seen']==[0,1,2] and steps[6]['diagram']['after']['stack']==[1,2]
assert steps[7]['diagram']['after']['returned']==3
print('Eight independently executed CPython component diagrams: independent adjacency rows, both directions, isolates, exact LIFO and seen-before-push, original graph unchanged, actual count.')
`,JSON.stringify(componentDiagrams)],{encoding:'utf8'});
assert.equal(componentDiagramOracle.status,0,componentDiagramOracle.stderr);console.log(componentDiagramOracle.stdout.trim());
const componentsOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import combinations
parts=json.loads(sys.argv[1]);body='def count_components(n,edges):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['count_components']
def oracle(n,edges):
    reach=[[i==j for j in range(n)] for i in range(n)]
    for a,b in edges:reach[a][b]=reach[b][a]=True
    for k in range(n):
        for i in range(n):
            if reach[i][k]:
                for j in range(n):reach[i][j]|=reach[k][j]
    return sum(not any(reach[i][:i]) for i in range(n))
checks=0
for n in range(7):
    pairs=list(combinations(range(n),2))
    for mask in range(1<<len(pairs)):
        edges=[list(v) for i,v in enumerate(pairs) if mask>>i&1];before=[r[:] for r in edges]
        assert solve(n,edges)==oracle(n,edges),(n,edges)
        assert edges==before
        checks+=1
        # Reverse both insertion order and endpoints: undirected connectivity
        # cannot depend on how the caller oriented the edge pair.
        reverse=[e[::-1] for e in reversed(edges)]
        assert solve(n,reverse)==oracle(n,edges);checks+=1
for n,edges in [(5,[[0,1],[1,2],[2,0],[0,1],[3,3]]),(3,[[2,1],[1,2],[0,0]]),(1,[]),(0,[])]:
    before=[e[:] for e in edges];assert solve(n,edges)==oracle(n,edges) and edges==before;checks+=1
def wrong(old,new,n,edges):
    bad={};exec(body.replace(old,new),bad)
    try:actual=bad['count_components'](n,edges)
    except (IndexError,AttributeError):return
    assert actual!=oracle(n,edges),(old,new,actual)
wrong('graph = [[] for _ in range(n)]','graph = [[]] * n',4,[[0,1],[2,3]])
wrong('        graph[b].append(a)','        pass',2,[[1,0]])
wrong('for start in range(n):','for start in range(len(edges)):',4,[])
wrong('        count += 1','        count += 0',1,[])
wrong('return count','return len(seen)',3,[[0,1],[1,2]])
# Instrument the actual visited stack: every node is pushed once, even
# with repeated edges, a self-loop, triangle and an isolated vertex.
pushes=[]
class Stack(list):
    def __init__(self,source):super().__init__(source);pushes.extend(source)
    def append(self,x):pushes.append(x);super().append(x)
ins={ 'Stack':Stack };exec(body.replace('stack = [start]','stack = Stack([start])'),ins)
assert ins['count_components'](5,[[0,1],[0,2],[1,2],[2,0],[2,2],[3,3]])==3
assert sorted(pushes)==list(range(5)),pushes
print(f'Connected Components independent transitive-closure oracle: {checks} graph/order cases, all simple undirected graphs through V=6; isolates, cycles, duplicate/self-loop, nonmutation and wrong operations; each vertex pushed once')
`,JSON.stringify(componentsParts)],{encoding:'utf8'});
assert.equal(componentsOracle.status,0,componentsOracle.stderr);console.log(componentsOracle.stdout.trim());
const componentsProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(componentsProgress,'connected-components'));assert(approach.choose(componentsProgress,'connected-components','all-unseen-components'));
assert.deepEqual(componentsProgress.solved,[]);assert.deepEqual(componentsProgress.mastery,{});assert.deepEqual(componentsProgress.history,[]);assert.equal(componentsProgress.money,100);
let componentsBefore=[];for(const [index,key] of [[0,'separate-lists'],[1,'undirected-edges'],[2,'seen-count'],[3,'all-starts'],[4,'new-component'],[5,'stack-pop']])componentsBefore=componentsOps.record(componentsBefore,index,key);
assert.deepEqual(Array.from(componentsOps.retry(componentsOps.record(componentsBefore,6,'push-without-seen'),6)),Array.from(componentsBefore));
assert.equal(componentsOps.retry(componentsOps.record(componentsBefore,6,'mark-before-push'),6),null);
assert.ok(!approach.variants.some(p=>p.id==='connected-components'),'same-job practice must not change mixed review');

const sameTreeBrief=approach.getForChallenge('same-tree',null);
assert.ok(sameTreeBrief,'Same Tree needs its own optional Think first');
assert.equal(sameTreeBrief.correct,'matching-positions');
const sameTreeOps=approach.sameTreeOps;
assert.deepEqual(Array.from(sameTreeOps.steps,s=>s.correct),['none-or-identity','compare-values','left-pair','right-pair','both-match']);
const sameTreeParts=sameTreeOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const sameTreeOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
from functools import lru_cache
parts=json.loads(sys.argv[1]);body='def is_same_tree(p,q):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['is_same_tree']
class Node:
    def __init__(self,val,left=None,right=None):self.val,self.left,self.right=val,left,right
@lru_cache(None)
def shapes(n):
    if n==0:return (None,)
    return tuple((l,r) for i in range(n) for l in shapes(i) for r in shapes(n-1-i))
def build(shape,vals):
    if shape is None:return None
    return Node(next(vals),build(shape[0],vals),build(shape[1],vals))
def positions(root):
    if root is None:return {}
    out={};queue=[('',root)]
    for path,node in queue:
        out[path]=node.val
        if node.left is not None:queue.append((path+'L',node.left))
        if node.right is not None:queue.append((path+'R',node.right))
    return out
def snap(root):
    return (id(root),root.val,snap(root.left),snap(root.right)) if root is not None else None
trees=[(build(sh,iter(vals)),sh,vals) for n in range(5) for sh in shapes(n) for vals in product((-1,0,2),repeat=n)]
entries=[(r,positions(r),snap(r)) for r,_,_ in trees]
checks=0
for p,pm,ps in entries:
    for q,qm,qs in entries:
        assert solve(p,q) is (pm==qm)
        checks+=1
for root,_,before in entries:assert snap(root)==before
# Independently allocated but equal trees, including deliberate deeper mismatches.
for n in range(5,8):
    for sh in shapes(n):
        for v in (-1,0,5):
            p=build(sh,iter([v]*n));q=build(sh,iter([v]*n));r=build(sh,iter([v]*(n-1)+[v+1]))
            assert p is not q and solve(p,q) is True and solve(p,r) is False;checks+=2
def wrong(old,new,p,q):
    bad={};exec(body.replace(old,new),bad)
    try:actual=bad['is_same_tree'](p,q)
    except (AttributeError,RecursionError):return
    assert actual is not (positions(p)==positions(q)),(old,new,actual)
wrong('p is None or q is None','p is None and q is None',Node(0),None)
wrong('return p is q','return True',None,Node(0))
wrong('if p.val != q.val:','if p is not q:',Node(0),Node(0))
wrong('is_same_tree(p.left, q.left)','is_same_tree(p.left, q.right)',Node(0,Node(2)),Node(0,Node(2)))
wrong('is_same_tree(p.right, q.right)','is_same_tree(p.left, q.left)',Node(0,None,Node(2)),Node(0,None,Node(-1)))
wrong('return left_matches and right_matches','return left_matches or right_matches',Node(0,Node(2)),Node(0,Node(-1)))
print(f'Same Tree independent position-map oracle: {checks} ordered tree pairs, arbitrary shapes/negative/zero/duplicates, independently allocated equal and deep mismatch, nonmutation and wrong-pair counterexamples')
`,JSON.stringify(sameTreeParts)],{encoding:'utf8'});
assert.equal(sameTreeOracle.status,0,sameTreeOracle.stderr);console.log(sameTreeOracle.stdout.trim());
const sameTreeProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(sameTreeProgress,'same-tree'));assert(approach.choose(sameTreeProgress,'same-tree','matching-positions'));
assert.deepEqual(sameTreeProgress.solved,[]);assert.deepEqual(sameTreeProgress.mastery,{});assert.deepEqual(sameTreeProgress.history,[]);assert.equal(sameTreeProgress.money,100);
let sameTreeBefore=[];for(const [index,key] of [[0,'none-or-identity'],[1,'compare-values'],[2,'left-pair'],[3,'right-pair']])sameTreeBefore=sameTreeOps.record(sameTreeBefore,index,key);
assert.deepEqual(Array.from(sameTreeOps.retry(sameTreeOps.record(sameTreeBefore,4,'either-matches'),4)),Array.from(sameTreeBefore));
assert.equal(sameTreeOps.retry(sameTreeOps.record(sameTreeBefore,4,'both-match'),4),null);
assert.ok(!approach.variants.some(p=>p.id==='same-tree'),'same-job practice must not change mixed review');

const invertTreeBrief=approach.getForChallenge('invert-tree',null);
assert.ok(invertTreeBrief,'Invert Binary Tree needs its own optional Think first');
assert.equal(invertTreeBrief.correct,'mirror-recursively');
const invertTreeOps=approach.invertTreeOps;
assert.deepEqual(Array.from(invertTreeOps.steps,s=>s.correct),['empty-none','right-to-left','left-to-right','swap-saved','return-root']);
const invertTreeParts=invertTreeOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const invertTreeOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
from functools import lru_cache
parts=json.loads(sys.argv[1]);body='def invert_tree(root):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['invert_tree']
class Node:
    def __init__(self,val,left=None,right=None):self.val,self.left,self.right=val,left,right
@lru_cache(None)
def shapes(n):
    if not n:return (None,)
    return tuple((l,r) for i in range(n) for l in shapes(i) for r in shapes(n-1-i))
def build(shape,vals):
    if shape is None:return None
    return Node(next(vals),build(shape[0],vals),build(shape[1],vals))
def by_path(root):
    if root is None:return {}
    paths={};queue=[('',root)]
    for path,node in queue:
        assert id(node) not in {pair[0] for pair in paths.values()},'cycle or alias'
        paths[path]=(id(node),node.val)
        if node.left is not None:queue.append((path+'L',node.left))
        if node.right is not None:queue.append((path+'R',node.right))
    return paths
mirror=lambda paths:{k.translate(str.maketrans('LR','RL')):v for k,v in paths.items()}
checks=0
for n in range(7):
    for shape in shapes(n):
        for vals in product((-2,0,3),repeat=n):
            root=build(shape,iter(vals));before=by_path(root)
            assert solve(root) is root
            assert by_path(root)==mirror(before),(shape,vals)
            assert solve(root) is root and by_path(root)==before
            checks+=1
def wrong(old,new):
    bad={};exec(body.replace(old,new),bad)
    root=Node(1,Node(2,None,Node(4)),Node(3));want=mirror(by_path(root))
    try:
        actual=bad['invert_tree'](root)
        assert actual is root and by_path(actual)==want
    except (AssertionError,AttributeError,RecursionError):return
    raise AssertionError((old,new))
wrong('return None','return 0')
wrong('invert_tree(root.right)','invert_tree(root.left)')
wrong('root.left, root.right = new_left, new_right','root.left = root.right\n    root.right = root.left')
wrong('return root','return new_left')
root=Node(1,None,Node(2,None,Node(3)));before=by_path(root);assert solve(root) is root and by_path(root)==mirror(before)
bad={};exec(body.replace('new_right = invert_tree(root.left)','new_right = root.left'),bad)
root=Node(1,Node(2,None,Node(4)));want=mirror(by_path(root));bad['invert_tree'](root);assert by_path(root)!=want
print(f'Invert Binary Tree independent mirrored path identity/value oracle: {checks} arbitrary trees sizes 0–6, double inversion, negative/zero/duplicates, single-child/deep, cycle/alias and wrong-operation counterexamples')
`,JSON.stringify(invertTreeParts)],{encoding:'utf8'});
assert.equal(invertTreeOracle.status,0,invertTreeOracle.stderr);console.log(invertTreeOracle.stdout.trim());
const invertTreeProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(invertTreeProgress,'invert-tree'));assert(approach.choose(invertTreeProgress,'invert-tree','mirror-recursively'));
assert.deepEqual(invertTreeProgress.solved,[]);assert.deepEqual(invertTreeProgress.mastery,{});assert.deepEqual(invertTreeProgress.history,[]);assert.equal(invertTreeProgress.money,100);
let invertTreeBefore=[];for(const [index,key] of [[0,'empty-none'],[1,'right-to-left'],[2,'left-to-right']])invertTreeBefore=invertTreeOps.record(invertTreeBefore,index,key);
assert.deepEqual(Array.from(invertTreeOps.retry(invertTreeOps.record(invertTreeBefore,3,'overwrite-left'),3)),Array.from(invertTreeBefore));
assert.equal(invertTreeOps.retry(invertTreeOps.record(invertTreeBefore,3,'swap-saved'),3),null);
assert.ok(!approach.variants.some(p=>p.id==='invert-tree'),'same-job practice must not change mixed review');

const validateBstBrief=approach.getForChallenge('validate-bst',null);
assert.ok(validateBstBrief,'Validate BST needs its own optional Think first');
assert.equal(validateBstBrief.correct,'ancestor-bounds');
const validateBstOps=approach.validateBstOps;
assert.deepEqual(Array.from(validateBstOps.steps,s=>s.correct),['carry-bounds','empty-valid','strict-lower','strict-upper','left-tighten','right-tighten','root-unbounded']);
const validateBstParts=validateBstOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const bstPaths=[validateBstBrief,...validateBstOps.steps.filter(s=>['lower','upper','left','right'].includes(s.id))].map(s=>s.treePath);
assert.ok(bstPaths.every(Boolean),'Existing ancestor and duplicate operations need concrete tree paths, not another drill');
assert.deepEqual(Array.from(bstPaths,p=>Array.from(p.values)),[[10,15,6],[10,15,10],[10,15,15],[10,15,6],[10,5,12]]);
const pathOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
paths=json.loads(sys.argv[1])
def independent(p):
    v=p['values'];dirs=p['branches'];current=v[-1]
    # Every right turn adds a strict lower bound from that ancestor;
    # every left turn adds a strict upper bound independently.
    lowers=[node for node,d in zip(v,dirs) if d=='right']
    uppers=[node for node,d in zip(v,dirs) if d=='left']
    lo=max(lowers) if lowers else None
    hi=min(uppers) if uppers else None
    valid=all(current>n for n in lowers) and all(current<n for n in uppers)
    return lo,hi,valid
def propagate(p):
    lo=hi=None
    for n,d in zip(p['values'],p['branches']):
        if d=='left':hi=n
        else:lo=n
    n=p['values'][-1]
    return lo,hi,(lo is None or n>lo) and (hi is None or n<hi)
for p in paths:
    assert independent(p)==propagate(p)
    assert not independent(p)[2]
    root,parent,child=p['values']
    if child not in (root,parent):
        assert (child<parent if p['branches'][1]=='left' else child>parent)
count=0
for root,parent,probe in product(range(-3,4),repeat=3):
    for d in ('left','right'):
        if not (parent<root if d=='left' else parent>root):continue
        for second in ('left','right'):
            p={'values':[root,parent,probe],'branches':[d,second]}
            assert independent(p)==propagate(p)
            count+=1
print(count,'independent ancestor-bound path cases including strict equality and zero/negative limits')
`,JSON.stringify(bstPaths)],{encoding:'utf8'});
assert.equal(pathOracle.status,0,pathOracle.stderr);console.log(pathOracle.stdout.trim());
const validateBstOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
from functools import lru_cache
parts=json.loads(sys.argv[1]);body='def is_valid_bst(root):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['is_valid_bst']
class Node:
    def __init__(self,val,left=None,right=None):self.val,self.left,self.right=val,left,right
@lru_cache(None)
def shapes(n):
    if n==0:return (None,)
    return tuple((l,r) for i in range(n) for l in shapes(i) for r in shapes(n-1-i))
def build(shape,vals):
    if shape is None:return None
    return Node(next(vals),build(shape[0],vals),build(shape[1],vals))
def inorder(r):return inorder(r.left)+[r.val]+inorder(r.right) if r else []
def snapshot(r):return (r.val,snapshot(r.left),snapshot(r.right),id(r)) if r else None
def oracle(r):
    vals=inorder(r)
    return all(a<b for a,b in zip(vals,vals[1:]))
checks=0
for n in range(7):
    for shape in shapes(n):
        for vals in product((-2,0,3),repeat=n):
            root=build(shape,iter(vals));before=snapshot(root)
            assert solve(root)==oracle(root),(shape,vals)
            assert snapshot(root)==before;checks+=1
ext=10**1000
assert solve(Node(0,Node(-ext),Node(ext)))
bad1=Node(10,Node(5,None,Node(12)),Node(15))
bad2=Node(10,Node(5),Node(15,Node(6),None))
assert not solve(bad1) and not solve(bad2)
def wrong(old,new,root):
    bad={};exec(body.replace(old,new),bad);assert bad['is_valid_bst'](root)!=oracle(root)
wrong('node.val <= lo','node.val < lo',Node(2,None,Node(2)))
wrong('node.val >= hi','node.val > hi',Node(2,Node(2),None))
wrong('valid(node.left, lo, node.val)','valid(node.left, None, node.val)',bad2)
wrong('valid(node.right, node.val, hi)','valid(node.right, node.val, None)',bad1)
wrong('if node is None:\n            return True','if node is None:\n            return False',Node(0))
print(f'Validate BST independent strict inorder oracle: {checks} arbitrary tree shape/key cases sizes 0–6, duplicate/zero/negative/extreme and deep ancestor violations; unchanged nodes and wrong-bound counterexamples')
`,JSON.stringify(validateBstParts)],{encoding:'utf8'});
assert.equal(validateBstOracle.status,0,validateBstOracle.stderr);console.log(validateBstOracle.stdout.trim());
const validateBstProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(validateBstProgress,'validate-bst'));assert(approach.choose(validateBstProgress,'validate-bst','ancestor-bounds'));
assert.deepEqual(validateBstProgress.solved,[]);assert.deepEqual(validateBstProgress.mastery,{});assert.deepEqual(validateBstProgress.history,[]);assert.equal(validateBstProgress.money,100);
let validateBstBefore=[];for(const [index,key] of [[0,'carry-bounds'],[1,'empty-valid'],[2,'strict-lower'],[3,'strict-upper']])validateBstBefore=validateBstOps.record(validateBstBefore,index,key);
assert.deepEqual(Array.from(validateBstOps.retry(validateBstOps.record(validateBstBefore,4,'drop-lower'),4)),Array.from(validateBstBefore));
assert.equal(validateBstOps.retry(validateBstOps.record(validateBstBefore,4,'left-tighten'),4),null);
assert.ok(!approach.variants.some(p=>p.id==='validate-bst'),'same-job practice must not change mixed review');

const kthBstBrief=approach.getForChallenge('kth-smallest-bst',null);
assert.ok(kthBstBrief,'Kth Smallest BST needs its own optional Think first');
assert.equal(kthBstBrief.correct,'inorder-stack');
const kthBstOps=approach.kthBstOps;
assert.deepEqual(Array.from(kthBstOps.steps,s=>s.correct),['empty-stack','walk-valid-rank','push-left','pop-last','decrement-visit','return-value','right-next']);
const kthBstPieces=kthBstOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const kthBstOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import permutations
parts=json.loads(sys.argv[1]);body='def kth_smallest(root,k):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['kth_smallest']
class Node:
    def __init__(self,val):self.val,self.left,self.right=val,None,None
def build(values):
    root=Node(values[0]);nodes=[root]
    for val in values[1:]:
        cur=root;node=Node(val);nodes.append(node)
        while True:
            side='left' if val<cur.val else 'right'
            if getattr(cur,side) is None:setattr(cur,side,node);break
            cur=getattr(cur,side)
    return root,nodes
checks=0
for n in range(1,8):
    for seq in permutations((-8,-3,0,2,5,9,17)[:n]):
        root,nodes=build(seq);before=[(x.val,x.left,x.right) for x in nodes]
        for k,want in enumerate(sorted(seq),1):
            assert solve(root,k)==want;checks+=1
        assert before==[(x.val,x.left,x.right) for x in nodes]
class StopAtFirst:
    val=-4
    left=None
    @property
    def right(self):raise AssertionError('must return before reading right at k=0')
assert solve(StopAtFirst(),1)==-4
def wrong(old,new,values,k):
    bad={};exec(body.replace(old,new),bad);root,_=build(values)
    try: actual=bad['kth_smallest'](root,k)
    except (IndexError,AttributeError):return
    assert actual!=sorted(values)[k-1],(old,new,actual)
wrong('stack.pop()','stack.pop(0)',[5,1,7],1)
wrong('if k == 0:','if k == 1:',[5,1,7],2)
wrong('return root.val','return root',[5,1,7],1)
wrong('root = root.right','root = root.left',[5,1,7],3)
print(f'Kth Smallest BST independent sorted input oracle: {checks} legal ranks across insertion permutations size 1–7 with negative/zero/skew, unchanged node pointers; early stop and wrong FIFO/off-by-one/node/right counterexamples')
`,JSON.stringify(kthBstPieces)],{encoding:'utf8'});
assert.equal(kthBstOracle.status,0,kthBstOracle.stderr);console.log(kthBstOracle.stdout.trim());
const kthBstProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(kthBstProgress,'kth-smallest-bst'));assert(approach.choose(kthBstProgress,'kth-smallest-bst','inorder-stack'));
assert.deepEqual(kthBstProgress.solved,[]);assert.deepEqual(kthBstProgress.mastery,{});assert.deepEqual(kthBstProgress.history,[]);assert.equal(kthBstProgress.money,100);
let kthBstBefore=[];for(const [index,key] of [[0,'empty-stack'],[1,'walk-valid-rank'],[2,'push-left']])kthBstBefore=kthBstOps.record(kthBstBefore,index,key);
assert.deepEqual(Array.from(kthBstOps.retry(kthBstOps.record(kthBstBefore,3,'pop-first'),3)),Array.from(kthBstBefore));
assert.equal(kthBstOps.retry(kthBstOps.record(kthBstBefore,3,'pop-last'),3),null);
assert.ok(!approach.variants.some(p=>p.id==='kth-smallest-bst'),'same-job practice must not change mixed review');

const lcaBrief=approach.getForChallenge('lca-bst',null);
assert.ok(lcaBrief,'Lowest Common Ancestor needs its own optional Think first');
assert.equal(lcaBrief.correct,'directed-walk');
const lcaOps=approach.lcaOps;
assert.deepEqual(Array.from(lcaOps.steps,s=>s.correct),['while-node','both-smaller','move-left','both-greater','move-right','return-node']);
const lcaPieces=lcaOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const lcaOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from functools import lru_cache
from itertools import permutations
parts=json.loads(sys.argv[1]);body='def lowest_common_ancestor(root,p,q):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['lowest_common_ancestor']
class Node:
    def __init__(self,val,left=None,right=None):self.val,self.left,self.right=val,left,right
@lru_cache(None)
def trees(lo,hi):
    if lo>hi:return (None,)
    return tuple(Node(3*k-8,left,right) for k in range(lo,hi+1) for left in trees(lo,k-1) for right in trees(k+1,hi))
def walk(root,path=()):
    if root is not None:
        yield path+(root,);yield from walk(root.left,path+(root,));yield from walk(root.right,path+(root,))
def oracle(a,b):
    return next(n for n in reversed(a) if n in b)
checks=0
for n in range(2,8):
    for root in trees(0,n-1):
        paths=list(walk(root));before=[(a[-1],a[-1].left,a[-1].right,a[-1].val) for a in paths]
        for a,b in permutations(paths,2):
            assert solve(root,a[-1],b[-1]) is oracle(a,b);checks+=1
        assert before==[(a[-1],a[-1].left,a[-1].right,a[-1].val) for a in walk(root)]
root=Node(6,Node(2,Node(0),Node(4)),Node(8,Node(7),Node(9)))
def wrong(old,new,p,q):
    bad={};exec(body.replace(old,new),bad)
    a,b=next(a for a in walk(root) if a[-1].val==p),next(a for a in walk(root) if a[-1].val==q)
    assert bad['lowest_common_ancestor'](root,a[-1],b[-1]) is not oracle(a,b)
wrong('p.val < root.val and q.val < root.val','p.val < root.val or q.val < root.val',2,8)
wrong('p.val > root.val and q.val > root.val','p.val >= root.val and q.val >= root.val',8,9)
wrong('return root','return root.val',2,4)
print(f'LCA independent path-intersection oracle: {checks} ordered distinct target pairs across all BST shapes of size 2–7, negative, skew, equality, unchanged nodes; wrong OR/non-strict/value counterexamples')
`,JSON.stringify(lcaPieces)],{encoding:'utf8'});
assert.equal(lcaOracle.status,0,lcaOracle.stderr);console.log(lcaOracle.stdout.trim());
const lcaProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(lcaProgress,'lca-bst'));assert(approach.choose(lcaProgress,'lca-bst','directed-walk'));
assert.deepEqual(lcaProgress.solved,[]);assert.deepEqual(lcaProgress.mastery,{});assert.deepEqual(lcaProgress.history,[]);assert.equal(lcaProgress.money,100);
let lcaBefore=[];for(const [index,key] of [[0,'while-node'],[1,'both-smaller'],[2,'move-left']])lcaBefore=lcaOps.record(lcaBefore,index,key);
assert.deepEqual(Array.from(lcaOps.retry(lcaOps.record(lcaBefore,3,'right-equality'),3)),Array.from(lcaBefore));
assert.equal(lcaOps.retry(lcaOps.record(lcaBefore,3,'both-greater'),3),null);
assert.ok(!approach.variants.some(p=>p.id==='lca-bst'),'same-job practice must not change mixed review');

const subsetsBrief=approach.getForChallenge('subsets',null);
assert.ok(subsetsBrief,'Subsets needs its own optional Think first');
assert.equal(subsetsBrief.correct,'include-exclude');
const subsetsOps=approach.subsetsOps;
assert.deepEqual(Array.from(subsetsOps.steps,s=>s.correct),['empty-subset','loop-values','independent-copies','extend-old','return-all']);
const subsetsPieces=subsetsOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const subsetsOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import combinations,permutations
parts=json.loads(sys.argv[1])
body='def subsets(nums):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def canon(groups):
    return sorted(tuple(sorted(group)) for group in groups)
def oracle(nums):
    return canon(combo for size in range(len(nums)+1) for combo in combinations(nums,size))
checks=0
for length in range(8):
    for seq in permutations((-7,-2,0,3,6,9,11),length):
        original=list(seq);nums=original[:];result=ns['subsets'](nums);checks+=1
        assert canon(result)==oracle(original) and nums==original and len(result)==2**length
        assert len({id(part) for part in result})==len(result),'every subset owns its own list'
        assert all(isinstance(part,list) for part in result)
for nums in [[],[1,2,3],[4,-2,0],[0],[-5]]:
    assert canon(ns['subsets'](nums))==oracle(nums)
def wrong(old,new,nums):
    bad={};exec(body.replace(old,new),bad);result=bad['subsets'](nums)
    assert canon(result)!=oracle(nums) or len({id(part) for part in result})!=len(result),(old,new,nums,result)
wrong('out = [[]]','out = []',[1,2])
wrong('for value in nums:','for value in range(len(nums)):',[4,-2,0])
wrong('[part + [value] for part in out]','[part for part in out]',[1,2])
wrong('out.extend(with_value)','out = with_value',[1,2])
print(f'Subsets independent itertools.combinations oracle: {checks} distinct ordered integer lists, empty and exact 2^n independent groups, no input mutation; wrong seed/index/alias/overwrite counterexamples')
`,JSON.stringify(subsetsPieces)],{encoding:'utf8'});
assert.equal(subsetsOracle.status,0,subsetsOracle.stderr);console.log(subsetsOracle.stdout.trim());
const subsetsProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(subsetsProgress,'subsets'));assert(approach.choose(subsetsProgress,'subsets','include-exclude'));
assert.deepEqual(subsetsProgress.solved,[]);assert.deepEqual(subsetsProgress.mastery,{});assert.deepEqual(subsetsProgress.history,[]);assert.equal(subsetsProgress.money,100);
let subsetsBefore=[];for(const [index,key] of [[0,'empty-subset'],[1,'loop-values']])subsetsBefore=subsetsOps.record(subsetsBefore,index,key);
assert.deepEqual(Array.from(subsetsOps.retry(subsetsOps.record(subsetsBefore,2,'alias-old'),2)),Array.from(subsetsBefore));
assert.equal(subsetsOps.retry(subsetsOps.record(subsetsBefore,2,'independent-copies'),2),null);
assert.ok(!approach.variants.some(p=>p.id==='subsets'),'same-job practice must not change mixed review');

const palindromeBrief=approach.getForChallenge('valid-palindrome',null);
assert.ok(palindromeBrief,'Valid Palindrome needs its own optional Think first');
assert.equal(palindromeBrief.correct,'skip-compare-inward');
const palindromeOps=approach.palindromeOps;
assert.deepEqual(Array.from(palindromeOps.steps,s=>s.correct),['endpoint-bounds','while-distinct','skip-left-alnum','skip-right-alnum','lower-mismatch','move-both','return-after']);
const palindromePieces=palindromeOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const palindromeOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
parts=json.loads(sys.argv[1])
body='def is_palindrome(s):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(s):
    chars=[ch.lower() for ch in s if ch.isalnum()]
    return chars==chars[::-1]
checks=0
for size in range(7):
    for seq in product('aA0bB! ',repeat=size):
        s=''.join(seq);actual=ns['is_palindrome'](s);checks+=1
        assert type(actual) is bool and actual==oracle(s),(s,actual,oracle(s))
for s,want in [('A man, a plan, a canal: Panama',True),('race a car',False),(' ',True),('0P',False),('',True),('a',True),('a1A',True),('AB!ba',True),('!A?b',False),('Éé',True),('İi',False),('Σσ',True)]:
    assert ns['is_palindrome'](s)==want==oracle(s)
def wrong(old,new,s):
    bad={};exec(body.replace(old,new),bad)
    try: got=bad['is_palindrome'](s)
    except IndexError: return
    assert got!=oracle(s),(old,new,s,got)
wrong('len(s) - 1','len(s)','aa')
wrong('.isalnum()','.isalpha()','0P')
wrong('.lower()','','Aa')
wrong('        right -= 1\n    return True','        right += 1\n    return True','abba')
wrong('    return True','        return True','abca')
print(f'Valid Palindrome independent filtered per-character lower/reverse oracle: {checks} ASCII strings, empty/single/odd/even mixed case digits punctuation, additional Unicode per-character examples, wrong boundaries/isalpha/case/pointer/early return')
`,JSON.stringify(palindromePieces)],{encoding:'utf8'});
assert.equal(palindromeOracle.status,0,palindromeOracle.stderr);console.log(palindromeOracle.stdout.trim());
const palindromeProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(palindromeProgress,'valid-palindrome'));assert(approach.choose(palindromeProgress,'valid-palindrome','skip-compare-inward'));
assert.deepEqual(palindromeProgress.solved,[]);assert.deepEqual(palindromeProgress.mastery,{});assert.deepEqual(palindromeProgress.history,[]);assert.equal(palindromeProgress.money,100);
let palindromeBefore=[];for(const [index,key] of [[0,'endpoint-bounds'],[1,'while-distinct']])palindromeBefore=palindromeOps.record(palindromeBefore,index,key);
assert.deepEqual(Array.from(palindromeOps.retry(palindromeOps.record(palindromeBefore,2,'alpha-only'),2)),Array.from(palindromeBefore));
assert.equal(palindromeOps.retry(palindromeOps.record(palindromeBefore,2,'skip-left-alnum'),2),null);
assert.ok(!approach.variants.some(p=>p.id==='valid-palindrome'),'same-job practice must not change mixed review');

const topKBrief=approach.getForChallenge('top-k-frequent',null);
assert.ok(topKBrief,'Top K Frequent needs its own optional Think first');
assert.equal(topKBrief.correct,'count-then-retain');
const topKOps=approach.topKOps;
assert.deepEqual(Array.from(topKOps.steps,s=>s.correct),['imports','count-all','empty-heap','items-value-count','count-first','strict-cap','pop-min','return-values']);
const topKPieces=topKOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const topKOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
parts=json.loads(sys.argv[1])
body='def top_k_frequent(nums,k):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(nums,k,result):
    distinct=set(nums)
    frequencies=sorted((nums.count(v) for v in distinct), reverse=True)
    return len(result)==k and len(set(result))==k and set(result)<=distinct and sorted((nums.count(v) for v in result),reverse=True)==frequencies[:k]
checks=0
for length in range(1,8):
    for seq in product((-3,-1,0,2),repeat=length):
        original=list(seq)
        for k in range(1,len(set(seq))+1):
            nums=original[:];result=ns['top_k_frequent'](nums,k);checks+=1
            assert oracle(original,k,result) and nums==original,(original,k,result)
for nums,k,expected in [([1,1,1,2,2,3],2,{1,2}),([1],1,{1}),([4,4,4,5,5,6,6,6,6],2,{4,6}),([9,1,1,1],1,{1})]:
    assert set(ns['top_k_frequent'](nums,k))==expected
def wrong(old,new,nums,k):
    bad={};exec(body.replace(old,new),bad);assert not oracle(nums,k,bad['top_k_frequent'](nums,k)),(old,new,nums,k)
wrong('heapq.heappush(heap, (n, v))','heapq.heappush(heap, (v, n))',[9,4,4,4],1)
wrong('if len(heap) > k:','if len(heap) >= k:',[1],1)
wrong('return [v for _, v in heap]','return [n for n, _ in heap]',[9,1,1,1],1)
print(f'Top K Frequent independent list-count rank oracle: {checks} cases including ties, duplicates, negatives, k endpoints, no input mutation, and wrong priority/cap/return counterexamples')
`,JSON.stringify(topKPieces)],{encoding:'utf8'});
assert.equal(topKOracle.status,0,topKOracle.stderr);console.log(topKOracle.stdout.trim());
const topKProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(topKProgress,'top-k-frequent'));assert(approach.choose(topKProgress,'top-k-frequent','count-then-retain'));
assert.deepEqual(topKProgress.solved,[]);assert.deepEqual(topKProgress.mastery,{});assert.deepEqual(topKProgress.history,[]);assert.equal(topKProgress.money,100);
let topKBefore=[];for(const [index,key] of [[0,'imports'],[1,'count-all'],[2,'empty-heap'],[3,'items-value-count']])topKBefore=topKOps.record(topKBefore,index,key);
assert.deepEqual(Array.from(topKOps.retry(topKOps.record(topKBefore,4,'value-first'),4)),Array.from(topKBefore));
assert.equal(topKOps.retry(topKOps.record(topKBefore,4,'count-first'),4),null);
assert.ok(!approach.variants.some(p=>p.id==='top-k-frequent'),'same-job practice must not change mixed review');

const comboBrief=approach.getForChallenge('combination-sum',null);
assert.ok(comboBrief,'Combination Sum needs its own optional Think first');
assert.equal(comboBrief.correct,'take-or-skip');
const comboOps=approach.comboOps;
assert.deepEqual(Array.from(comboOps.steps,s=>s.correct),['empty-lists','index-remaining','save-copy','exhausted-negative','append-value','reuse-index','pop-path','skip-next','start-return']);
const comboPieces=comboOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const comboOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product,permutations
parts=json.loads(sys.argv[1])
body='def combination_sum(candidates,target):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def canonical(groups):
    return sorted(tuple(sorted(g)) for g in groups)
def oracle(candidates,target):
    # Enumerate independent multiplicities, not recursive take/skip paths.
    return canonical([[v for v,count in zip(candidates,counts) for _ in range(count)]
                      for counts in product(*(range(target//v+1) for v in candidates))
                      if sum(v*count for v,count in zip(candidates,counts))==target])
checks=0
for n in range(5):
    for seq in permutations(range(1,6),n):
        original=list(seq)
        for target in range(13):
            candidates=original[:];actual=ns['combination_sum'](candidates,target);expected=oracle(original,target);checks+=1
            assert canonical(actual)==expected and len(actual)==len(expected) and candidates==original,(original,target,actual,expected,candidates)
            assert len(set(map(id,actual)))==len(actual),'each solution owns its own list'
for candidates,target,want in [([9,2],4,[[2,2]]),([2,3,6,7],7,[[2,2,3],[7]]),([2],1,[]),([2,3,5],8,[[2,2,2,2],[2,3,3],[3,5]]),([],0,[[]]),([2,5],0,[[]])]:
    assert canonical(ns['combination_sum'](candidates,target))==canonical(want)==oracle(candidates,target)
def wrong(old,new,candidates,target):
    bad={};exec(body.replace(old,new),bad);assert canonical(bad['combination_sum'](candidates,target))!=oracle(candidates,target),(old,new)
wrong('out.append(path[:])','out.append(path)',[2,3],4)
wrong('dfs(i, remaining - value)','dfs(i+1, remaining - value)',[2],4)
wrong('if i == len(candidates) or remaining < 0:','if i == len(candidates) or remaining < 0 or candidates[i] > remaining:',[9,2],4)
wrong('path.pop()','pass',[2,3],3)
print(f'Combination Sum independent count-vector oracle {checks} distinct-positive unsorted/ordered input-target cases; reuse, zero remaining, impossible, unique copied groups and nonmutation; wrong alias/reuse/unsorted stop/missing pop counterexamples')
`,JSON.stringify(comboPieces)],{encoding:'utf8'});
assert.equal(comboOracle.status,0,comboOracle.stderr);console.log(comboOracle.stdout.trim());
const comboProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(comboProgress,'combination-sum'));assert(approach.choose(comboProgress,'combination-sum','take-or-skip'));
assert.deepEqual(comboProgress.solved,[]);assert.deepEqual(comboProgress.mastery,{});assert.deepEqual(comboProgress.history,[]);assert.equal(comboProgress.money,100);
let comboBefore=[];for(const [index,key] of [[0,'empty-lists'],[1,'index-remaining'],[2,'save-copy'],[3,'exhausted-negative'],[4,'append-value']])comboBefore=comboOps.record(comboBefore,index,key);
assert.deepEqual(Array.from(comboOps.retry(comboOps.record(comboBefore,5,'advance-on-take'),5)),Array.from(comboBefore));
assert.equal(comboOps.retry(comboOps.record(comboBefore,5,'reuse-index'),5),null);
assert.ok(!approach.variants.some(p=>p.id==='combination-sum'),'same-job practice must not change mixed review');

const kthBrief=approach.getForChallenge('kth-largest',null);
assert.ok(kthBrief,'Kth Largest needs its own optional Think first');
assert.equal(kthBrief.correct,'retain-largest');
const kthOps=approach.kthOps;
assert.deepEqual(Array.from(kthOps.steps,s=>s.correct),['import-heapq','empty-list','scan-original','push-value','strict-cap','pop-smallest','return-root']);
const kthPieces=kthOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const kthOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
parts=json.loads(sys.argv[1])
body='def find_kth_largest(nums,k):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
checks=0
for n in range(1,7):
    for values in product(range(-2,3),repeat=n):
        original=list(values);ranking=sorted(original,reverse=True)
        for k in range(1,n+1):
            nums=original[:];actual=ns['find_kth_largest'](nums,k);checks+=1
            assert type(actual) is int and actual==ranking[k-1] and nums==original,(original,k,actual,ranking,nums)
for nums,k,want in [([-2,-2,-5],2,-2),([-4,-9],1,-4),([4,-5,-5,0,-9],4,-5),([3,2,1,5,6,4],2,5),([3,2,3,1,2,4,5,5,6],4,4),([1],1,1)]:
    assert ns['find_kth_largest'](nums,k)==want
def wrong(old,new,nums,k,want):
    bad={};exec(body.replace(old,new),bad)
    try: actual=bad['find_kth_largest'](nums,k)
    except IndexError: return
    assert actual!=want,(old,new,nums,k,actual)
wrong('heap = []','heap = [0] * k',[-4,-9],1,-4)
wrong('len(heap) > k','len(heap) >= k',[4,2,5],2,4)
wrong('heapq.heappop(heap)','heap.pop()',[1,5],1,5)
wrong('for value in nums:','for value in set(nums):',[-2,-2,-5],2,-2)
print(f'Kth Largest independent descending-sorted oracle {checks} valid ranks; negative/duplicate, k=1/n and no input mutation; wrong fake zeros, >=, tail and deduplication counterexamples')
`,JSON.stringify(kthPieces)],{encoding:'utf8'});
assert.equal(kthOracle.status,0,kthOracle.stderr);console.log(kthOracle.stdout.trim());
const kthProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(kthProgress,'kth-largest'));assert(approach.choose(kthProgress,'kth-largest','retain-largest'));
assert.deepEqual(kthProgress.solved,[]);assert.deepEqual(kthProgress.mastery,{});assert.deepEqual(kthProgress.history,[]);assert.equal(kthProgress.money,100);
let kthBefore=[];for(const [index,key] of [[0,'import-heapq'],[1,'empty-list'],[2,'scan-original'],[3,'push-value']])kthBefore=kthOps.record(kthBefore,index,key);
assert.deepEqual(Array.from(kthOps.retry(kthOps.record(kthBefore,4,'pop-at-k'),4)),Array.from(kthBefore));
assert.equal(kthOps.retry(kthOps.record(kthBefore,4,'strict-cap'),4),null);
assert.ok(!approach.variants.some(p=>p.id==='kth-largest'),'same-job practice must not change mixed review');

const meetingBrief=approach.getForChallenge('meeting-rooms',null);
assert.ok(meetingBrief,'Meeting Rooms needs its own optional Think first');
assert.equal(meetingBrief.correct,'sorted-neighbors');
const meetingOps=approach.meetingOps;
assert.deepEqual(Array.from(meetingOps.steps,s=>s.correct),['sorted-copy','adjacent-range','read-endpoints','strict-overlap','reject-inside','accept-after']);
const meetingPieces=meetingOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const meetingOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import combinations,product
parts=json.loads(sys.argv[1])
body='def can_attend_meetings(intervals):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(intervals):
    # Independently compare every pair: positive-length overlap of half-open
    # time ranges, never sort or inspect only adjacent meetings.
    return not any(max(a[0],b[0]) < min(a[1],b[1]) for a,b in combinations(intervals,2))
times=list(combinations(range(-2,4),2));checks=0
for n in range(5):
    for meetings in product(times,repeat=n):
        original=[list(p) for p in meetings];arg=[row[:] for row in original]
        expected=oracle(original);actual=ns['can_attend_meetings'](arg);checks+=1
        assert type(actual) is bool and actual==expected and arg==original,(original,actual,expected,arg)
for case,want in [([],True),([[4,7]],True),([[2,5],[0,2]],True),([[0,30],[5,10],[15,20]],False),
 ([[2,4],[0,2],[3,6]],False),([[7,10],[2,4]],True),([[3,6],[1,4]],False),([[1,3],[1,3]],False)]:
    assert ns['can_attend_meetings'](case)==oracle(case)==want
def wrong(old,new,case,want):
    bad={};exec(body.replace(old,new),bad);assert bad['can_attend_meetings'](case)!=want
wrong('next_start < previous_end','next_start <= previous_end',[[0,2],[2,4]],True)
wrong('ordered = sorted(intervals)','ordered = intervals',[[7,10],[2,4]],True)
wrong('    return True','        return True',[[0,2],[2,5],[4,6]],False)
print(f'Meeting Rooms independent all-pairs interval overlap oracle {checks} ordered lists; touching, unsorted, nested and late-conflict counterexamples; no input mutation')
`,JSON.stringify(meetingPieces)],{encoding:'utf8'});
assert.equal(meetingOracle.status,0,meetingOracle.stderr);console.log(meetingOracle.stdout.trim());
const meetingProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(meetingProgress,'meeting-rooms'));assert(approach.choose(meetingProgress,'meeting-rooms','sorted-neighbors'));
assert.deepEqual(meetingProgress.solved,[]);assert.deepEqual(meetingProgress.mastery,{});assert.deepEqual(meetingProgress.history,[]);assert.equal(meetingProgress.money,100);
let meetingBefore=[];for(const [index,key] of [[0,'sorted-copy'],[1,'adjacent-range'],[2,'read-endpoints']])meetingBefore=meetingOps.record(meetingBefore,index,key);
assert.deepEqual(Array.from(meetingOps.retry(meetingOps.record(meetingBefore,3,'touch-reject'),3)),Array.from(meetingBefore));
assert.equal(meetingOps.retry(meetingOps.record(meetingBefore,3,'strict-overlap'),3),null);
assert.ok(!approach.variants.some(p=>p.id==='meeting-rooms'),'same-job practice must not change mixed review');

const orangesBrief=approach.getForChallenge('rotting-oranges',null);
assert.ok(orangesBrief,'Rotting Oranges needs its own optional Think first');
assert.equal(orangesBrief.correct,'simultaneous-waves');
const orangesOps=approach.orangesOps;
assert.deepEqual(Array.from(orangesOps.steps,s=>s.correct),['init-deque','scan-grid','seed-sources','clock-fresh','fixed-wave','orthogonal','fresh-bounds','mark-enqueue','return-time']);
const orangesPieces=orangesOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const orangesOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
parts=json.loads(sys.argv[1])
body='def oranges_rotting(grid):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(g):
    # Snapshot the whole prior minute, simultaneously replace just fresh cells
    # that touch a rotten neighbor. No queue or traversal ordering.
    prev=[row[:] for row in g];minutes=0
    while any(v==1 for row in prev for v in row):
        nxt=[row[:] for row in prev]
        for y,row in enumerate(prev):
            for x,v in enumerate(row):
                if v==1 and any(0<=r<len(prev) and 0<=c<len(prev[r]) and prev[r][c]==2
                  for r,c in ((y-1,x),(y+1,x),(y,x-1),(y,x+1))):
                    nxt[y][x]=2
        if prev==nxt:return -1,prev
        prev=nxt;minutes+=1
    return minutes,prev
checks=0
for rows,cols in product(range(1,4),repeat=2):
    for seq in product(range(3),repeat=rows*cols):
        g=[list(seq[r*cols:r*cols+cols]) for r in range(rows)]
        expected,final=oracle(g);clone=[r[:] for r in g];actual=ns['oranges_rotting'](clone);checks+=1
        assert type(actual) is int and actual==expected and clone==final,(g,actual,expected,clone,final)
for grid,expected in [([],0),([[]],0),([[0,2]],0),([[1]],-1),([[2,1,1,1,1,1,2]],3),
 ([[2,0],[0,1]],-1),([[2,1,2]],1),([[2,1,1],[1,1,0],[0,1,1]],4),([[2],[],[1]],-1)]:
    result,final=oracle(grid);clone=[r[:] for r in grid]
    assert ns['oranges_rotting'](clone)==result==expected and clone==final,(grid,result,expected)
bad={};exec(body.replace('if cell == 2:','if cell == 2 and not ready:'),bad)
assert bad['oranges_rotting']([[2,1,1,1,1,1,2]])!=3
bad={};exec(body.replace('for _ in range(len(ready)):','while ready:'),bad)
assert bad['oranges_rotting']([[2,1,1]])!=2
bad={};exec(body.replace('grid[row][col] = 2','pass'),bad)
assert bad['oranges_rotting']([[2,1,2]])!=1
print(f'Rotting Oranges independent synchronous minute oracle {checks} grids; exact terminal mutation, empty/blocked/multiple-source/shared-neighbor and ragged implementation sanity; wrong single source, wave, and duplicate-mark counterexamples')
`,JSON.stringify(orangesPieces)],{encoding:'utf8'});
assert.equal(orangesOracle.status,0,orangesOracle.stderr);console.log(orangesOracle.stdout.trim());
const orangesProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(orangesProgress,'rotting-oranges'));assert(approach.choose(orangesProgress,'rotting-oranges','simultaneous-waves'));
assert.deepEqual(orangesProgress.solved,[]);assert.deepEqual(orangesProgress.mastery,{});assert.deepEqual(orangesProgress.history,[]);assert.equal(orangesProgress.money,100);
let orangesBefore=[];for(const [index,key] of [[0,'init-deque'],[1,'scan-grid'],[2,'seed-sources'],[3,'clock-fresh']])orangesBefore=orangesOps.record(orangesBefore,index,key);
assert.deepEqual(Array.from(orangesOps.retry(orangesOps.record(orangesBefore,4,'unbounded-wave'),4)),Array.from(orangesBefore));
assert.equal(orangesOps.retry(orangesOps.record(orangesBefore,4,'fixed-wave'),4),null);
assert.ok(!approach.variants.some(p=>p.id==='rotting-oranges'),'same-job practice must not change mixed review');

const minPathBrief=approach.getForChallenge('min-path-sum',null);
assert.ok(minPathBrief,'Minimum Path Sum needs its own optional Think first');
assert.equal(minPathBrief.correct,'cheapest-prefix');
const minPathOps=approach.minPathOps;
assert.deepEqual(Array.from(minPathOps.steps,s=>s.correct),['init-inf','seed-start','scan-rows','enumerate-cells','old-above','new-left','add-minimum','return-last']);
const minPathPieces=minPathOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const minPathOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product,combinations
parts=json.loads(sys.argv[1])
body='def min_path_sum(grid):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(g):
    rows,cols=len(g),len(g[0]);best=float('inf')
    # Every complete route is an ordered sequence of rows-1 downs, cols-1 rights.
    for down in combinations(range(rows+cols-2),rows-1):
        r=c=0;total=g[0][0]
        for step in range(rows+cols-2):
            if step in down:r+=1
            else:c+=1
            total+=g[r][c]
        best=min(best,total)
    return best
checks=0
for rows,cols in product(range(1,4),repeat=2):
    for seq in product(range(3),repeat=rows*cols):
        g=[list(seq[r*cols:r*cols+cols]) for r in range(rows)];original=[r[:] for r in g]
        actual=ns['min_path_sum'](g);expected=oracle(g);checks+=1
        assert type(actual) is int and actual==expected and g==original,(g,actual,expected)
for g,expected in [([[0]],0),([[0,2,0]],2),([[0],[2],[0]],2),([[1,3,1],[1,5,1],[4,2,1]],7),([[1,8,9],[2,1,4],[0,5,1]],9),([[1,-3],[2,-4]],-6)]:
    assert ns['min_path_sum'](g)==oracle(g)==expected,(g,expected,oracle(g))
bad={};exec(body.replace('if col else float("inf")','if col else 0'),bad)
assert bad['min_path_sum']([[5],[1]])!=6
bad={};exec(body.replace('enumerate(row)','reversed(list(enumerate(row)))'),bad)
assert bad['min_path_sum']([[1,2],[3,4]])!=7
bad={};exec(body.replace('costs[col - 1] if col else float("inf")','row[col - 1] if col else float("inf")'),bad)
assert bad['min_path_sum']([[1,8,9],[2,1,4],[0,5,1]])!=9
print(f'Minimum Path Sum independent complete-route oracle {checks} nonempty grids; zero, single-axis, signed sanity; wrong boundary/scan/raw neighbor counterexamples')
`,JSON.stringify(minPathPieces)],{encoding:'utf8'});
assert.equal(minPathOracle.status,0,minPathOracle.stderr);console.log(minPathOracle.stdout.trim());
const minPathProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(minPathProgress,'min-path-sum'));assert(approach.choose(minPathProgress,'min-path-sum','cheapest-prefix'));
assert.deepEqual(minPathProgress.solved,[]);assert.deepEqual(minPathProgress.mastery,{});assert.deepEqual(minPathProgress.history,[]);assert.equal(minPathProgress.money,100);
let minPathBefore=[];for(const [index,key] of [[0,'init-inf'],[1,'seed-start'],[2,'scan-rows'],[3,'enumerate-cells'],[4,'old-above']])minPathBefore=minPathOps.record(minPathBefore,index,key);
assert.deepEqual(Array.from(minPathOps.retry(minPathOps.record(minPathBefore,5,'raw-left'),5)),Array.from(minPathBefore));
assert.equal(minPathOps.retry(minPathOps.record(minPathBefore,5,'new-left'),5),null);
assert.ok(!approach.variants.some(p=>p.id==='min-path-sum'),'same-job practice must not change mixed review');

const partitionBrief=approach.getForChallenge('partition-subset',null);
assert.ok(partitionBrief,'Partition Equal Subset Sum needs its own optional Think first');
assert.equal(partitionBrief.correct,'half-reachable');
const partitionOps=approach.partitionOps;
assert.deepEqual(Array.from(partitionOps.steps,s=>s.correct),['sum-all','odd-check','half-integer','seed-zero','scan-items','snapshot-sums','merge-union','return-membership']);
const partitionPieces=partitionOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const partitionOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product,combinations
parts=json.loads(sys.argv[1])
body='def can_partition(nums):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(a):
    # Assign a distinct index to either of the two groups, never both.
    total=sum(a)
    if total%2:return False
    for k in range(len(a)+1):
        for chosen in combinations(range(len(a)),k):
            selected=sum(a[i] for i in chosen)
            if selected==total-selected:return True
    return False
checks=0
for k in range(8):
    for seq in product(range(1,6),repeat=k):
        a=list(seq);original=a[:];actual=ns['can_partition'](a);expected=oracle(a);checks+=1
        assert type(actual) is bool and actual==expected and a==original,(a,actual,expected)
for a,expected in [([],True),([1],False),([2],False),([1,5,11,5],True),([1,2,3,5],False),([2,2,1,1],True),([2,2,3,5],False)]:
    assert ns['can_partition'](a)==oracle(a)==expected
bad={};exec(body.replace('reachable = {0}','reachable = set()'),bad)
assert not bad['can_partition']([1,1])
bad={};exec(body.replace('for value in nums:','for value in set(nums):'),bad)
assert not bad['can_partition']([2,2,2,2,2,2])
# Unbounded ascending recurrence permits the same item more than once.
def reuse(a):
    target=sum(a)//2;reachable={0}
    if sum(a)%2:return False
    for value in a:
        for subtotal in range(target+1):
            if subtotal in reachable and subtotal+value<=target:reachable.add(subtotal+value)
    return target in reachable
assert reuse([2,2,3,5]) and not oracle([2,2,3,5])
print(f'Partition independent index-subset oracle {checks} arrays (positive items plus empty implementation edge); empty seed, deduplication and reuse counterexamples')
`,JSON.stringify(partitionPieces)],{encoding:'utf8'});
assert.equal(partitionOracle.status,0,partitionOracle.stderr);console.log(partitionOracle.stdout.trim());
const partitionProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(partitionProgress,'partition-subset'));assert(approach.choose(partitionProgress,'partition-subset','half-reachable'));
assert.deepEqual(partitionProgress.solved,[]);assert.deepEqual(partitionProgress.mastery,{});assert.deepEqual(partitionProgress.history,[]);assert.equal(partitionProgress.money,100);
let partitionBefore=[];for(const [index,key] of [[0,'sum-all'],[1,'odd-check'],[2,'half-integer'],[3,'seed-zero'],[4,'scan-items']])partitionBefore=partitionOps.record(partitionBefore,index,key);
assert.deepEqual(Array.from(partitionOps.retry(partitionOps.record(partitionBefore,5,'reuse-item'),5)),Array.from(partitionBefore));
assert.equal(partitionOps.retry(partitionOps.record(partitionBefore,5,'snapshot-sums'),5),null);
assert.ok(!approach.variants.some(p=>p.id==='partition-subset'),'same-job practice must not change mixed review');

const lisBrief=approach.getForChallenge('lis',null);
assert.ok(lisBrief,'LIS needs its own optional Think first');
assert.equal(lisBrief.correct,'smallest-tails');
const lisOps=approach.lisOps;
assert.deepEqual(Array.from(lisOps.steps,s=>s.correct),['import-left','empty-tails','scan-original','find-left','append-end','replace-tail','minimal-tails','return-length']);
const lisPieces=[0,1,2,3,4,5,7].map(i=>{const step=lisOps.steps[i];return step.choices.find(c=>c[0]===step.correct)[1];});
const lisOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product,combinations
parts=json.loads(sys.argv[1])
body='def length_of_lis(nums):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(a):
    # Enumerate all subsequences, retaining original index order.
    for k in range(len(a),0,-1):
        for sub in combinations(a,k):
            if all(x<y for x,y in zip(sub,sub[1:])):return k
    return 0
checks=0
for k in range(8):
    for seq in product(range(-2,3),repeat=k):
        a=list(seq);original=a[:];actual=ns['length_of_lis'](a);expected=oracle(a);checks+=1
        assert type(actual) is int and actual==expected and a==original,(a,actual,expected)
for a,expected in [([],0),([7,7,7,7],1),([3,5,6,2,4],3),([10,9,2,5,3,7,101,18],4),([0,1,0,3,2,3],4)]:
    assert ns['length_of_lis'](a)==oracle(a)==expected
bad={};exec(body.replace('bisect_left','bisect_right'),bad)
assert bad['length_of_lis']([7,7,7,7])!=1
bad={};exec(body.replace('for value in nums:','for value in sorted(nums):'),bad)
assert bad['length_of_lis']([3,2,1])!=1
bad={};exec(body.replace('tails[i] = value','pass'),bad)
assert bad['length_of_lis']([4,1,2,3])!=3
print(f'LIS independent exhaustive ordered-subsequence oracle {checks} arrays; duplicate, sorted-order and no-replace counterexamples')
`,JSON.stringify(lisPieces)],{encoding:'utf8'});
assert.equal(lisOracle.status,0,lisOracle.stderr);console.log(lisOracle.stdout.trim());
const lisProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(lisProgress,'lis'));assert(approach.choose(lisProgress,'lis','smallest-tails'));
assert.deepEqual(lisProgress.solved,[]);assert.deepEqual(lisProgress.mastery,{});assert.deepEqual(lisProgress.history,[]);assert.equal(lisProgress.money,100);
let lisBefore=[];for(const [index,key] of [[0,'import-left'],[1,'empty-tails'],[2,'scan-original']])lisBefore=lisOps.record(lisBefore,index,key);
assert.deepEqual(Array.from(lisOps.retry(lisOps.record(lisBefore,3,'find-right'),3)),Array.from(lisBefore));
assert.equal(lisOps.retry(lisOps.record(lisBefore,3,'find-left'),3),null);
assert.ok(!approach.variants.some(p=>p.id==='lis'),'same-job practice must not change mixed review');

const pathsBrief=approach.getForChallenge('unique-paths',null);
assert.ok(pathsBrief,'Unique Paths needs its own optional Think first');
assert.equal(pathsBrief.correct,'sum-entry');
const pathsOps=approach.pathsOps;
assert.deepEqual(Array.from(pathsOps.steps,s=>s.correct),['init-ones','rows-after-top','cols-left-right','add-above-left','rolling-trace','single-axis','return-last']);
const pathsPieces=[0,1,2,3,6].map(i=>{const step=pathsOps.steps[i];return step.choices.find(c=>c[0]===step.correct)[1];});
const pathsOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from math import comb
from itertools import product
parts=json.loads(sys.argv[1])
body='def unique_paths(m, n):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
# A route consists of m-1 downs and n-1 rights in any order.
def oracle(m,n):return comb(m+n-2,m-1)
checks=0
for m,n in product(range(1,101),repeat=2):
    actual=ns['unique_paths'](m,n);expected=oracle(m,n);checks+=1
    assert type(actual) is int and actual==expected,(m,n,actual,expected)
for m,n,expected in [(3,7,28),(3,2,3),(1,1,1),(1,100,1),(100,1,1),(3,4,10)]:
    assert ns['unique_paths'](m,n)==expected==oracle(m,n)
bad={};exec(body.replace('range(1, n)','range(n-1,0,-1)'),bad)
assert bad['unique_paths'](3,4)!=oracle(3,4)
bad={};exec(body.replace('row[col] += row[col - 1]','row[col] = row[col - 1]'),bad)
assert bad['unique_paths'](3,4)!=oracle(3,4)
print(f'Unique Paths independent binomial route oracle {checks} positive grids; reverse update and overwrite counterexamples')
`,JSON.stringify(pathsPieces)],{encoding:'utf8'});
assert.equal(pathsOracle.status,0,pathsOracle.stderr);console.log(pathsOracle.stdout.trim());
const pathsProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(pathsProgress,'unique-paths'));assert(approach.choose(pathsProgress,'unique-paths','sum-entry'));
assert.deepEqual(pathsProgress.solved,[]);assert.deepEqual(pathsProgress.mastery,{});assert.deepEqual(pathsProgress.history,[]);assert.equal(pathsProgress.money,100);
let pathsBefore=[];for(const [index,key] of [[0,'init-ones'],[1,'rows-after-top'],[2,'cols-left-right']])pathsBefore=pathsOps.record(pathsBefore,index,key);
assert.deepEqual(Array.from(pathsOps.retry(pathsOps.record(pathsBefore,3,'overwrite'),3)),Array.from(pathsBefore));
assert.equal(pathsOps.retry(pathsOps.record(pathsBefore,3,'add-above-left'),3),null);
assert.ok(!approach.variants.some(p=>p.id==='unique-paths'),'same-job practice must not change mixed review');

const decodeBrief=approach.getForChallenge('decode-ways',null);
assert.ok(decodeBrief,'Decode Ways needs its own optional Think first');
assert.equal(decodeBrief.correct,'count-both');
const decodeOps=approach.decodeOps;
assert.deepEqual(Array.from(decodeOps.steps,s=>s.correct),['guard-zero','base-counts','scan-index','reset-ways','single-nonzero','pair-slice','pair-valid','swap','return-prev']);
const decodePieces=decodeOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const decodeOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
parts=json.loads(sys.argv[1])
body='def num_decodings(s):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
alphabet={str(i) for i in range(1,27)}
# Independently enumerate every legal partition into printable letters.
def oracle(s):
    if not s:return 0
    def count(rest):
        if not rest:return 1
        return sum(count(rest[k:]) for k in (1,2) if len(rest)>=k and rest[:k] in alphabet)
    return count(s)
checks=0
for n in range(6):
    for case in product('0123456789',repeat=n):
        s=''.join(case);actual=ns['num_decodings'](s);checks+=1
        assert type(actual) is int and actual==oracle(s),(s,actual,oracle(s))
for s,expected in [('226',3),('12',2),('06',0),('1',1),('230',0),('10',1),('20',1),('27',1),('30',0),('100',0),('101',1),('1111',5),('',0)]:
    assert ns['num_decodings'](s)==expected==oracle(s),(s,expected)
# Bounds must not allow a leading zero in a two-character suffix.
bad={};exec(body.replace('10 <= pair <= 26','1 <= pair <= 26'),bad)
assert bad['num_decodings']('101')!=oracle('101')
# Sequential overwriting destroys the older prefix count.
bad={};exec(body.replace('two_back, prev = prev, ways','prev = ways\n        two_back = prev'),bad)
assert bad['num_decodings']('226')!=oracle('226')
print(f'Decode Ways independent legal-partition oracle {checks} strings; invalid zero pair and overwrite counterexamples')
`,JSON.stringify(decodePieces)],{encoding:'utf8'});
assert.equal(decodeOracle.status,0,decodeOracle.stderr);console.log(decodeOracle.stdout.trim());
const decodeProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(decodeProgress,'decode-ways'));assert(approach.choose(decodeProgress,'decode-ways','count-both'));
assert.deepEqual(decodeProgress.solved,[]);assert.deepEqual(decodeProgress.mastery,{});assert.deepEqual(decodeProgress.history,[]);assert.equal(decodeProgress.money,100);
let decodeBefore=[];for(const [index,key] of [[0,'guard-zero'],[1,'base-counts'],[2,'scan-index'],[3,'reset-ways']])decodeBefore=decodeOps.record(decodeBefore,index,key);
assert.deepEqual(Array.from(decodeOps.retry(decodeOps.record(decodeBefore,4,'allow-zero'),4)),Array.from(decodeBefore));
assert.equal(decodeOps.retry(decodeOps.record(decodeBefore,4,'single-nonzero'),4),null);
assert.ok(!approach.variants.some(p=>p.id==='decode-ways'),'same-job practice must not change mixed review');

const jumpBrief=approach.getForChallenge('jump-game',null);
assert.ok(jumpBrief,'Jump Game needs its own optional Think first');
assert.equal(jumpBrief.correct,'farthest-plan');
const jumpOps=approach.jumpOps;
assert.deepEqual(Array.from(jumpOps.steps,s=>s.correct),['start-last','enumerate','reachable-guard','extend-max','reach-last','zero-can-skip','return-false']);
const jumpPieces=[0,1,2,3,4,6].map(i=>{const step=jumpOps.steps[i];return step.choices.find(c=>c[0]===step.correct)[1];});
const jumpOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
from collections import deque
parts=json.loads(sys.argv[1])
body='def can_jump(nums):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(nums):
    # Explore every reachable index, not an interval maximum.
    pending=deque([0]);seen={0}
    while pending:
        i=pending.popleft()
        if i==len(nums)-1:return True
        for j in range(i+1,min(len(nums),i+nums[i]+1)):
            if j not in seen:seen.add(j);pending.append(j)
    return False
checks=0
# The published mission requires a non-empty list of nonnegative jumps.
for n in range(1,8):
    for case in product(range(5),repeat=n):
        nums=list(case);before=nums[:];actual=ns['can_jump'](nums);checks+=1
        assert isinstance(actual,bool) and actual==oracle(before),(case,actual)
        assert nums==before,(case,'mutated')
for case,expected in [([0],True),([2,0,0],True),([1,0,2],False),([3,0,0,1,0],True),([2,3,1,1,4],True),([3,2,1,0,4],False),([10**9,0],True)]:
    assert ns['can_jump'](case)==expected==oracle(case),case
# Without the guard an unreachable index can illegally extend the frontier.
wrong=body.replace('if i > farthest:\n            return False','if i < 0:\n            return False')
bad={};exec(wrong,bad)
assert bad['can_jump']([1,0,2]) and not oracle([1,0,2])
# Overwriting (rather than maximizing) can lose a currently reachable index.
wrong=body.replace('max(farthest, i + step)','i + step')
bad={};exec(wrong,bad)
assert not bad['can_jump']([3,0,0,1,0]) and oracle([3,0,0,1,0])
print(f'Jump Game independent BFS index graph oracle {checks} nonempty arrays; unreachable and overwritten reach counterexamples')
`,JSON.stringify(jumpPieces)],{encoding:'utf8'});
assert.equal(jumpOracle.status,0,jumpOracle.stderr);console.log(jumpOracle.stdout.trim());
const jumpProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(jumpProgress,'jump-game'));assert(approach.choose(jumpProgress,'jump-game','farthest-plan'));
assert.deepEqual(jumpProgress.solved,[]);assert.deepEqual(jumpProgress.mastery,{});assert.deepEqual(jumpProgress.history,[]);assert.equal(jumpProgress.money,100);
let jumpBeforeGuard=[];for(const [index,key] of [[0,'start-last'],[1,'enumerate']])jumpBeforeGuard=jumpOps.record(jumpBeforeGuard,index,key);
assert.deepEqual(Array.from(jumpOps.retry(jumpOps.record(jumpBeforeGuard,2,'guard-equal'),2)),Array.from(jumpBeforeGuard));
assert.equal(jumpOps.retry(jumpOps.record(jumpBeforeGuard,2,'reachable-guard'),2),null);
assert.ok(!approach.variants.some(p=>p.id==='jump-game'),'same-job practice must not change mixed review');

const containerBrief=approach.getForChallenge('container-water',null);
assert.ok(containerBrief,'Container With Most Water needs its own optional Think first');
assert.equal(containerBrief.correct,'shorter-wall-plan');
const containerOps=approach.containerOps;
assert.deepEqual(Array.from(containerOps.steps,s=>s.correct),['endpoints','distinct-walls','shorter-height','width-area','keep-best','move-shorter','return-best']);
const containerPieces=containerOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const containerOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product,combinations
parts=json.loads(sys.argv[1])
body='def max_area(height):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns)
def oracle(heights):
    return max(((j-i)*min(heights[i],heights[j]) for i,j in combinations(range(len(heights)),2)),default=0)
checks=0
for n in range(8):
    for case in product(range(5),repeat=n):
        height=list(case);before=height[:];actual=ns['max_area'](height);checks+=1
        assert actual==oracle(before),(case,actual)
        assert height==before,(case,'mutated')
for case,expected in [([5,4,3,2,1],6),([1,8,6,2,5,4,8,3,7],49),([4,3,2,1,4],16),([1,1],1),([],0),([5],0),([0,0,0],0),([10**9,0,10**9],2*10**9)]:
    assert ns['max_area'](case)==expected==oracle(case),case
# The plausible opposite move really loses the optimum on this descending case.
wrong=body.replace('height[left] < height[right]', 'height[left] > height[right]')
bad={};exec(wrong,bad)
assert bad['max_area']([5,4,3,2,1])==4 and oracle([5,4,3,2,1])==6
print(f'Container independent all-wall-pairs oracle {checks} nonnegative height arrays; wrong taller move counterexample')
`,JSON.stringify(containerPieces)],{encoding:'utf8'});
assert.equal(containerOracle.status,0,containerOracle.stderr);console.log(containerOracle.stdout.trim());
const containerProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(containerProgress,'container-water'));assert(approach.choose(containerProgress,'container-water','shorter-wall-plan'));
assert.deepEqual(containerProgress.solved,[]);assert.deepEqual(containerProgress.mastery,{});assert.deepEqual(containerProgress.history,[]);assert.equal(containerProgress.money,100);
let containerBeforeMove=[];for(const [index,key] of [[0,'endpoints'],[1,'distinct-walls'],[2,'shorter-height'],[3,'width-area'],[4,'keep-best']])containerBeforeMove=containerOps.record(containerBeforeMove,index,key);
assert.deepEqual(Array.from(containerOps.retry(containerOps.record(containerBeforeMove,5,'move-taller'),5)),Array.from(containerBeforeMove));
assert.equal(containerOps.retry(containerOps.record(containerBeforeMove,5,'move-shorter'),5),null);
assert.ok(!approach.variants.some(p=>p.id==='container-water'),'same-job practice must not change mixed review');

const anagramGroupBrief=approach.getForChallenge('group-anagrams',null);
assert.ok(anagramGroupBrief,'Group Anagrams needs its own optional Think first');
assert.equal(anagramGroupBrief.correct,'canonical-buckets');
const anagramGroupOps=approach.anagramGroupOps;
assert.deepEqual(Array.from(anagramGroupOps.steps,s=>s.correct),['dict-init','scan-original','tuple-key','append-original','keep-duplicates','return-groups']);
const anagramGroupPieces=[0,1,2,3,5].map(i=>{const step=anagramGroupOps.steps[i];return step.choices.find(c=>c[0]===step.correct)[1];});
const anagramGroupOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
from collections import Counter
parts=json.loads(sys.argv[1]);body='def group_anagrams(strs):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines());ns={};exec(body,ns)
def norm(groups):return sorted(tuple(sorted(group)) for group in groups)
def oracle(strs):
    # Pairwise multiset equality; no sorting/canonical keys in this partition.
    groups=[]
    for word in strs:
        for group in groups:
            if Counter(word)==Counter(group[0]):
                group.append(word);break
        else:groups.append([word])
    return groups
words=[''.join(letters) for n in range(4) for letters in product('ab',repeat=n)]
checks=0
for n in range(5):
    for case in product(words,repeat=n):
        strs=list(case);before=strs[:];actual=ns['group_anagrams'](strs);checks+=1
        assert isinstance(actual,list) and all(isinstance(g,list) for g in actual),case
        assert norm(actual)==norm(oracle(before)),(case,actual)
        assert strs==before,(case,'mutated')
for case in [[],[''],['',''],['abb','aab','bab','abb'],['eat','tea','tan','ate','nat','bat'],['abc','cab','bca','abb']]:
    assert norm(ns['group_anagrams'](case))==norm(oracle(case)),case
print(f'Group Anagrams independent pairwise multiset partition oracle {checks} word-list cases')
`,JSON.stringify(anagramGroupPieces)],{encoding:'utf8'});
assert.equal(anagramGroupOracle.status,0,anagramGroupOracle.stderr);console.log(anagramGroupOracle.stdout.trim());
const anagramGroupProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(anagramGroupProgress,'group-anagrams'));assert(approach.choose(anagramGroupProgress,'group-anagrams','canonical-buckets'));
assert.deepEqual(anagramGroupProgress.solved,[]);assert.deepEqual(anagramGroupProgress.mastery,{});assert.deepEqual(anagramGroupProgress.history,[]);assert.equal(anagramGroupProgress.money,100);
let anagramGroupBeforeKey=[];for(const [index,key] of [[0,'dict-init'],[1,'scan-original']])anagramGroupBeforeKey=anagramGroupOps.record(anagramGroupBeforeKey,index,key);
assert.deepEqual(Array.from(anagramGroupOps.retry(anagramGroupOps.record(anagramGroupBeforeKey,2,'set-key'),2)),Array.from(anagramGroupBeforeKey));
assert.equal(anagramGroupOps.retry(anagramGroupOps.record(anagramGroupBeforeKey,2,'tuple-key'),2),null);
assert.ok(!approach.variants.some(p=>p.id==='group-anagrams'),'same-job practice must not change mixed review');

const rotatedBrief=approach.getForChallenge('search-rotated',null);
assert.ok(rotatedBrief,'Rotated Search needs its own optional Think first');
assert.equal(rotatedBrief.correct,'sorted-half');
const rotatedOps=approach.rotatedOps;
assert.deepEqual(Array.from(rotatedOps.steps,s=>s.correct),['inclusive-bounds','scan-mid','match-first','left-sorted','keep-left-range','keep-right-range','absent']);
const rotatedPieces=rotatedOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const rotatedOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import combinations
parts=json.loads(sys.argv[1]);body='def search_rotated(nums, target):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines());ns={};exec(body,ns)
checks=0
for n in range(10):
    for increasing in combinations(range(-4,5),n):
        for offset in range(max(1,n)):
            nums=list(increasing[offset:]+increasing[:offset]);before=nums[:]
            for target in range(-5,6):
                want=next((i for i,v in enumerate(before) if v==target),-1);checks+=1
                assert ns['search_rotated'](nums,target)==want,(nums,target,want)
                assert nums==before,(nums,'mutated')
for nums,target,want in [([6,7,0,1,2,3,4,5],7,1),([4,5,6,7,0,1,2],0,4),([4,5,6,7,0,1,2],2,6),([1],1,0),([1],0,-1),([],2,-1)]:
    assert ns['search_rotated'](nums,target)==want,(nums,target)
print(f'Rotated Search independent linear oracle {checks} increasing-subset/rotation/target cases')
`,JSON.stringify(rotatedPieces)],{encoding:'utf8'});
assert.equal(rotatedOracle.status,0,rotatedOracle.stderr);console.log(rotatedOracle.stdout.trim());
const rotatedProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(rotatedProgress,'search-rotated'));assert(approach.choose(rotatedProgress,'search-rotated','sorted-half'));
assert.deepEqual(rotatedProgress.solved,[]);assert.deepEqual(rotatedProgress.mastery,{});assert.deepEqual(rotatedProgress.history,[]);assert.equal(rotatedProgress.money,100);
let rotatedBeforeRight=[];for(const [index,key] of [[0,'inclusive-bounds'],[1,'scan-mid'],[2,'match-first'],[3,'left-sorted'],[4,'keep-left-range']])rotatedBeforeRight=rotatedOps.record(rotatedBeforeRight,index,key);
assert.deepEqual(Array.from(rotatedOps.retry(rotatedOps.record(rotatedBeforeRight,5,'wrong-half'),5)),Array.from(rotatedBeforeRight));
assert.equal(rotatedOps.retry(rotatedOps.record(rotatedBeforeRight,5,'keep-right-range'),5),null);
assert.ok(!approach.variants.some(p=>p.id==='search-rotated'),'same-job practice must not change mixed review');

const wordBrief=approach.getForChallenge('word-search',null);
assert.ok(wordBrief,'Word Search needs its own optional Think first');
assert.equal(wordBrief.correct,'current-path-dfs');
const wordOps=approach.wordOps;
assert.deepEqual(Array.from(wordOps.steps,s=>s.correct),['orthogonal','finished-first','ragged-bounds','reject-path-letter','mark-and-recurse','always-undo','every-start']);
const wordPieces=wordOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const wordOracle=spawnSync('python3',['-c',String.raw`
import json,sys,copy
from itertools import product,permutations
parts=json.loads(sys.argv[1]);body='def exist(board, word):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines());ns={};exec(body,ns)
def path_words(board):
    # Build an independent oracle by enumerating permutations of distinct
    # coordinates, retaining only paths where consecutive points are adjacent.
    coords=[(r,c) for r,row in enumerate(board) for c in range(len(row))]
    words={''}
    for n in range(1,len(coords)+1):
        for path in permutations(coords,n):
            if all(abs(a[0]-b[0])+abs(a[1]-b[1])==1 for a,b in zip(path,path[1:])):
                words.add(''.join(board[r][c] for r,c in path))
    return words
# Exhaust all binary cell assignments for shapes with up to 3 rows of
# independently variable length 0–3 and at most five actual cells.
shapes=[shape for rows in range(4) for shape in product(range(4),repeat=rows) if sum(shape)<=5]
checks=0
for shape in shapes:
    for letters in product('AB',repeat=sum(shape)):
        board=[];offset=0
        for width in shape:
            board.append(list(letters[offset:offset+width]));offset+=width
        before=copy.deepcopy(board);possible=path_words(board)
        for length in range(sum(shape)+2):
            for chars in product('AB',repeat=length):
                word=''.join(chars);checks+=1
                assert ns['exist'](board,word)==(word in possible),(board,word)
                assert board==before,(board,word,'mutated')
classic=[list('ABCE'),list('SFCS'),list('ADEE')]
for word,expected in [('ABCCED',True),('SEE',True),('ABCB',False)]:
    before=copy.deepcopy(classic);assert ns['exist'](classic,word)==expected;assert classic==before
# Deliberately omit backtracking in the generated candidate to verify a
# minimal counterexample. Every enumerated rectangular/ragged shape with fewer than three cells and
# binary word up to its size cannot distinguish this variant from the oracle.
wrong=body.replace('        path.remove((r, c))','        pass');bad={};exec(wrong,bad)
for shape in (shape for shape in shapes if sum(shape)<3):
    for letters in product('AB',repeat=sum(shape)):
        board=[];offset=0
        for width in shape:board.append(list(letters[offset:offset+width]));offset+=width
        for n in range(sum(shape)+1):
            for chars in product('AB',repeat=n):
                word=''.join(chars);assert bad['exist'](board,word)==(word in path_words(board)),(board,word)
assert ns['exist']([list('ABB')],'BBA') is True
assert bad['exist']([list('ABB')],'BBA') is False
print(f'Word Search operation oracle {checks} binary/ragged board-word cases; minimum no-undo counterexample ABB/BBA')
`,JSON.stringify(wordPieces)],{encoding:'utf8'});
assert.equal(wordOracle.status,0,wordOracle.stderr);console.log(wordOracle.stdout.trim());
const wordProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(wordProgress,'word-search'));assert(approach.choose(wordProgress,'word-search','current-path-dfs'));
assert.deepEqual(wordProgress.solved,[]);assert.deepEqual(wordProgress.mastery,{});assert.deepEqual(wordProgress.history,[]);assert.equal(wordProgress.money,100);
let wordBeforeUndo=[];for(const [index,key] of [[0,'orthogonal'],[1,'finished-first'],[2,'ragged-bounds'],[3,'reject-path-letter'],[4,'mark-and-recurse']])wordBeforeUndo=wordOps.record(wordBeforeUndo,index,key);
assert.deepEqual(Array.from(wordOps.retry(wordOps.record(wordBeforeUndo,5,'global-visited'),5)),Array.from(wordBeforeUndo));
assert.equal(wordOps.retry(wordOps.record(wordBeforeUndo,5,'always-undo'),5),null);
assert.ok(!approach.variants.some(p=>p.id==='word-search'),'same-job practice must not change mixed review');

const robberBrief=approach.getForChallenge('house-robber',null);
assert.ok(robberBrief,'House Robber needs its own optional Think first');
assert.equal(robberBrief.correct,'rolling-dp');
const robberOps=approach.robberOps;
assert.deepEqual(Array.from(robberOps.steps,s=>s.correct),['init-zero','skip-prev','take-two-back','max-choice','tuple-update','return-prev']);
const robberPieces=robberOps.steps.slice(0,5).map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const robberOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
parts=json.loads(sys.argv[1]);body='def rob(nums):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())+'\n    return prev';ns={};exec(body,ns)
def oracle(nums):
    return max(sum(v for i,v in enumerate(nums) if mask & (1<<i)) for mask in range(1<<len(nums)) if not mask & (mask<<1))
for n in range(8):
    for case in product((0,1,2,5),repeat=n):
        nums=list(case);before=nums[:]
        assert ns['rob'](nums)==oracle(before),case
        assert nums==before,case
for nums in [[],[0],[5],[2,1,1,2],[2,7,9,3,1],[0,0,0],[1,100,1,1,100]]:
    assert ns['rob'](nums)==oracle(nums),nums
`,JSON.stringify(robberPieces)],{encoding:'utf8'});
assert.equal(robberOracle.status,0,robberOracle.stderr);
const robberProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(robberProgress,'house-robber'));assert(approach.choose(robberProgress,'house-robber','rolling-dp'));
assert.deepEqual(robberProgress.solved,[]);assert.deepEqual(robberProgress.mastery,{});assert.deepEqual(robberProgress.history,[]);assert.equal(robberProgress.money,100);
const robberFirst=robberOps.record([],0,'init-zero');
let robberBeforeUpdate=robberFirst;
for(const [index,key] of [[1,'skip-prev'],[2,'take-two-back'],[3,'max-choice']])robberBeforeUpdate=robberOps.record(robberBeforeUpdate,index,key);
assert.deepEqual(Array.from(robberOps.retry(robberOps.record(robberBeforeUpdate,4,'overwrite-old'),4)),Array.from(robberBeforeUpdate));
assert.equal(robberOps.retry(robberOps.record(robberBeforeUpdate,4,'tuple-update'),4),null);
assert.ok(!approach.variants.some(p=>p.id==='house-robber'),'same-job practice must not change mixed review');

const mergeBrief=approach.getForChallenge('merge-intervals',null);
assert.ok(mergeBrief,'Merge Intervals needs its own optional Think first');
assert.equal(mergeBrief.correct,'sort-frontier');
const mergeOps=approach.mergeOps;
assert.deepEqual(Array.from(mergeOps.steps,s=>s.correct),['empty-list','sorted-pairs','strict-gap','fresh-pair','extend-max','finish-cost']);
const mergePieces=mergeOps.steps.slice(0,5).map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const mergeOracle=spawnSync('python3',['-c',String.raw`
import json,sys,copy
from itertools import product
parts=json.loads(sys.argv[1]);body='def merge_intervals(intervals):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())+'\n    return merged';ns={};exec(body,ns)
def oracle(rows):
    # Connected components under pairwise closed interval intersection.
    unseen=set(range(len(rows)));answer=[]
    while unseen:
        group={unseen.pop()};queue=list(group)
        while queue:
            i=queue.pop();a,b=rows[i]
            for j in list(unseen):
                c,d=rows[j]
                if max(a,c)<=min(b,d):
                    unseen.remove(j);group.add(j);queue.append(j)
        answer.append([min(rows[i][0] for i in group),max(rows[i][1] for i in group)])
    return sorted(answer)
options=[(a,b) for a in range(-2,3) for b in range(a,3)]
for n in range(5):
    for case in product(options,repeat=n):
        rows=[list(r) for r in case];before=copy.deepcopy(rows)
        result=ns['merge_intervals'](rows)
        assert result==oracle(before),(case,result)
        assert rows==before,(case,rows)
        assert all(result_row is not input_row for result_row in result for input_row in rows),case
`,JSON.stringify(mergePieces)],{encoding:'utf8'});
assert.equal(mergeOracle.status,0,mergeOracle.stderr);
const mergeProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(mergeProgress,'merge-intervals'));assert(approach.choose(mergeProgress,'merge-intervals','sort-frontier'));
assert.deepEqual(mergeProgress.solved,[]);assert.deepEqual(mergeProgress.mastery,{});assert.deepEqual(mergeProgress.history,[]);assert.equal(mergeProgress.money,100);
let mergeFirst=mergeOps.record([],0,'empty-list');mergeFirst=mergeOps.record(mergeFirst,1,'sorted-pairs');
assert.deepEqual(Array.from(mergeOps.retry(mergeOps.record(mergeFirst,2,'touch-separate'),2)),Array.from(mergeFirst));
assert.equal(mergeOps.retry(mergeOps.record(mergeFirst,2,'strict-gap'),2),null);
assert.ok(!approach.variants.some(p=>p.id==='merge-intervals'),'same-job practice must not change mixed review');

const productBrief=approach.getForChallenge('product-except-self',null);
assert.ok(productBrief,'Product of Array Except Self needs its own optional Think first');
assert.equal(productBrief.correct,'prefix-suffix');
const productOps=approach.productOps;
assert.deepEqual(Array.from(productOps.steps,s=>s.correct),['ones','store-prefix','reverse-range','combine-first','zero-index','two-zeros']);
const productPieces=productOps.steps.slice(0,4).map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const productOracle=spawnSync('python3',['-c',String.raw`
import json,sys,math
from itertools import product
parts=json.loads(sys.argv[1]);body='def product_except_self(nums):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())+'\n    return out';ns={};exec(body,ns)
for n in range(7):
    for nums in product((-2,-1,0,1,2),repeat=n):
        assert ns['product_except_self'](list(nums))==[math.prod(nums[:i]+nums[i+1:]) for i in range(n)],nums
`,JSON.stringify(productPieces)],{encoding:'utf8'});
assert.equal(productOracle.status,0,productOracle.stderr);
const productProgress={money:100,solved:[],mastery:{},history:[]};
assert(approach.expose(productProgress,'product-except-self'));assert(approach.choose(productProgress,'product-except-self','prefix-suffix'));
assert.deepEqual(productProgress.solved,[]);assert.deepEqual(productProgress.mastery,{});assert.deepEqual(productProgress.history,[]);assert.equal(productProgress.money,100);
let productFirst=productOps.record([],0,'ones');
assert.deepEqual(Array.from(productOps.retry(productOps.record(productFirst,1,'include-self'),1)),Array.from(productFirst));
assert.equal(productOps.retry(productOps.record(productFirst,1,'store-prefix'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='product-except-self'),'same-job practice must not change mixed review');

const subarrayBrief=approach.getForChallenge('min-subarray-len',null);
assert.ok(subarrayBrief,'Minimum Size Subarray Sum needs ordinary Think first and actual positive-sum window operations');
assert.equal(subarrayBrief.correct,'positive-window');
const subarrayOps=approach.subarrayOps;
assert.deepEqual(Array.from(subarrayOps.steps,s=>s.correct),['setup','expand','while-valid','measure','drop-left','finish']);
const subarrayPieces=subarrayOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const subarrayOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
parts=json.loads(sys.argv[1]);body='def min_subarray_len(target, nums):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines());ns={};exec(body,ns)
def brute(target,nums):
    return min((j-i for i in range(len(nums)) for j in range(i+1,len(nums)+1) if sum(nums[i:j])>=target),default=0)
for n in range(7):
    for nums in product((1,2,4),repeat=n):
        for target in range(1,sum(nums)+3):
            assert ns['min_subarray_len'](target,nums)==brute(target,nums),(target,nums)
for target,nums in [(7,[2,3,1,2,4,3]),(4,[1,4,4]),(8,[1,1,1,8]),(11,[1]*8),(15,[1,2,3,4,5]),(5,[])]:
    assert ns['min_subarray_len'](target,nums)==brute(target,nums),(target,nums)
`,JSON.stringify(subarrayPieces)],{encoding:'utf8'});
assert.equal(subarrayOracle.status,0,subarrayOracle.stderr);
const subarrayProgress={money:100,solved:[]};
assert(approach.expose(subarrayProgress,'min-subarray-len'));assert(approach.choose(subarrayProgress,'min-subarray-len','positive-window'));assert.deepEqual(subarrayProgress.solved,[]);assert.equal(subarrayProgress.money,100);
let subarrayFirst=subarrayOps.record([],0,'setup');subarrayFirst=subarrayOps.record(subarrayFirst,1,'expand');
assert.deepEqual(Array.from(subarrayOps.retry(subarrayOps.record(subarrayFirst,2,'if-valid'),2)),Array.from(subarrayFirst));
assert.equal(subarrayOps.retry(subarrayOps.record(subarrayFirst,2,'while-valid'),2),null);

const replaceBrief=approach.getForChallenge('character-replacement',null);
assert.ok(replaceBrief,'Character Replacement needs ordinary Think first and actual replacement-budget operations');
assert.equal(replaceBrief.correct,'frequency-budget');
const replaceOps=approach.replaceOps;
assert.deepEqual(Array.from(replaceOps.steps,s=>s.correct),['setup','count','keep-bound','budget','drop','best']);
const replacePieces=replaceOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const replaceOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
from collections import Counter
parts=json.loads(sys.argv[1]);body='def character_replacement(s,k):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines());ns={};exec(body,ns)
def brute(s,k):
    return max([0]+[j-i for i in range(len(s)) for j in range(i+1,len(s)+1) if j-i-max(Counter(s[i:j]).values())<=k])
for n in range(8):
    for a in product('ABé',repeat=n):
        s=''.join(a)
        for k in range(n+2):
            assert ns['character_replacement'](s,k)==brute(s,k),(s,k)
for s,k in [('AABBB',1),('AABABBA',1),('ABAB',2),('',2),('AAAA',0),('é🙂é',1)]:
    assert ns['character_replacement'](s,k)==brute(s,k),(s,k)
`,JSON.stringify(replacePieces)],{encoding:'utf8'});
assert.equal(replaceOracle.status,0,replaceOracle.stderr);
const replaceProgress={money:100,solved:[]};
assert(approach.expose(replaceProgress,'character-replacement'));assert(approach.choose(replaceProgress,'character-replacement','frequency-budget'));assert.deepEqual(replaceProgress.solved,[]);assert.equal(replaceProgress.money,100);
let replaceFirst=replaceOps.record([],0,'setup');replaceFirst=replaceOps.record(replaceFirst,1,'count');replaceFirst=replaceOps.record(replaceFirst,2,'keep-bound');
assert.deepEqual(Array.from(replaceOps.retry(replaceOps.record(replaceFirst,3,'budget-strict'),3)),Array.from(replaceFirst));
assert.equal(replaceOps.retry(replaceOps.record(replaceFirst,3,'budget'),3),null);

const minWindowBrief=approach.getForChallenge('min-window',null);
assert.ok(minWindowBrief,'Minimum Window needs ordinary Think first and concrete multiset window operations');
assert.equal(minWindowBrief.correct,'count-target');
const minWindowOps=approach.minWindowOps;
assert.deepEqual(Array.from(minWindowOps.steps,s=>s.correct),['count-target','expand','meet-exact','shrink-valid','release','finish']);
const minWindowPieces=minWindowOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const minWindowOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
from collections import Counter
parts=json.loads(sys.argv[1]);body='def min_window(s, t):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines());ns={};exec(body,ns)
def brute(s,t):
    if not t:return ''
    want=Counter(t)
    return min((s[i:j] for i in range(len(s)) for j in range(i+1,len(s)+1) if not(want-Counter(s[i:j]))),key=len,default='')
for n in range(6):
    for a in product('abé',repeat=n):
        s=''.join(a)
        for m in range(4):
            for b in product('abé',repeat=m):
                t=''.join(b);assert ns['min_window'](s,t)==brute(s,t),(s,t)
for s,t in [('ADOBECODEBANC','ABC'),('ABBCBA','AABC'),('é🙂é','éé'),('abc',''),('a','aa')]:
    assert ns['min_window'](s,t)==brute(s,t),(s,t)
`,JSON.stringify(minWindowPieces)],{encoding:'utf8'});
assert.equal(minWindowOracle.status,0,minWindowOracle.stderr);
const minWindowProgress={money:100,solved:[]};assert(approach.expose(minWindowProgress,'min-window'));assert(approach.choose(minWindowProgress,'min-window','count-target'));assert.deepEqual(minWindowProgress.solved,[]);assert.equal(minWindowProgress.money,100);
let minWindowFirst=minWindowOps.record([],0,'count-target');minWindowFirst=minWindowOps.record(minWindowFirst,1,'expand');
assert.deepEqual(Array.from(minWindowOps.retry(minWindowOps.record(minWindowFirst,2,'meet-presence'),2)),Array.from(minWindowFirst));
assert.equal(minWindowOps.retry(minWindowOps.record(minWindowFirst,2,'meet-exact'),2),null);

const windowBrief=approach.getForChallenge('longest-substring',null);
assert.ok(windowBrief,'Longest Substring needs ordinary Think first and concrete sliding-window Python operations');
assert.equal(windowBrief.correct,'shrink-window');
const windowOps=approach.windowOps;
assert.deepEqual(Array.from(windowOps.steps,s=>s.correct),['init-window','enumerate-right','shrink-while','add-char','longest']);
const windowSnippets=windowOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const windowOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
a,b,c,d,e=json.loads(sys.argv[1])
body='def length_of_longest_substring(s):\n'+'\n'.join('    '+line for line in a.splitlines())+'\n    '+b+'\n'+'\n'.join('        '+line for line in c.splitlines())+'\n        '+d+'\n'+'\n'.join('    '+line for line in e.splitlines())
ns={};exec(body,ns)
def brute(s):
    return max([0]+[j-i for i in range(len(s)) for j in range(i+1,len(s)+1) if len(set(s[i:j]))==j-i])
for n in range(8):
    for chars in product('abé',repeat=n):
        s=''.join(chars)
        assert ns['length_of_longest_substring'](s)==brute(s),s
for s in ['abba','pwwkew','é🙂é','a a','dvdf','']:
    assert ns['length_of_longest_substring'](s)==brute(s),s
`,JSON.stringify(windowSnippets)],{encoding:'utf8'});
assert.equal(windowOracle.status,0,windowOracle.stderr);
const windowProgress={money:100,solved:[]};
assert(approach.expose(windowProgress,'longest-substring'));
assert(approach.choose(windowProgress,'longest-substring','shrink-window'));
assert.deepEqual(windowProgress.solved,[]);assert.equal(windowProgress.money,100);
const windowFirst=windowOps.record([],0,'init-window');
const windowSecond=windowOps.record(windowFirst,1,'enumerate-right');
assert.deepEqual(Array.from(windowOps.retry(windowOps.record(windowSecond,2,'shrink-if'),2)),Array.from(windowSecond));
assert.equal(windowOps.retry(windowOps.record(windowSecond,2,'shrink-while'),2),null);

// Keep the original set approach (and its due source) intact, while
// the actual Assemble last-index technique gets a concrete stale-repeat test.
const lastIndexOps=approach.lastIndexWindowOps;
assert.ok(lastIndexOps,'Actual last-index Assemble algorithm needs its own practice');
assert.deepEqual(Array.from(lastIndexOps.steps,x=>x.correct),['empty-last','guarded-max','keep-left','remember-measure']);
const lastIndexSteps=lastIndexOps.steps.map(s=>({id:s.id,example:s.windowBoundary,options:Object.fromEntries(s.choices.map(c=>[c[0],c[1]])),correct:s.correct}));
const lastIndexOracle=spawnSync('python3',['-c',String.raw`
import json,sys,itertools
steps=json.loads(sys.argv[1])
setup,active,stale,remember=steps
def execute(snippet,before):
    ctx=dict(before);exec(snippet,ctx);return ctx
def body(update):
    def pad(x,n): return '\n'.join(' '*n+line for line in x.splitlines())
    return ('def solve(s):\n'+pad(setup['options'][setup['correct']],4)+'\n    for right,ch in enumerate(s):\n'+pad(update,8)+'\n'+pad(remember['options'][remember['correct']],8)+'\n    return best')
def brute(s):
    return max([0]+[j-i for i in range(len(s)) for j in range(i+1,len(s)+1) if len(set(s[i:j]))==j-i])
def compile_fn(update):
    ns={};exec(body(update),ns);return ns['solve']
solve=compile_fn(active['options'][active['correct']])
assert active['options'][active['correct']]==stale['options'][stale['correct']]
count=0
for n in range(9):
    for chars in itertools.product('abé',repeat=n):
        s=''.join(chars);assert solve(s)==brute(s),s;count+=1
for s in ['abba','abca','dvdf','é🙂é','a a','abc','bbbbb','']:
    assert solve(s)==brute(s)
for step,expected in [(active,2),(stale,2)]:
    v=step['example'];s=''.join(v['values']);right=v['right'];last={}
    for i,ch in enumerate(s[:right]):last[ch]=i
    assert last[s[right]]==v['previous']
    ctx={'s':s,'left':v['left'],'right':right,'last':last,'ch':s[right]}
    assert execute(step['options'][step['correct']],ctx)['left']==expected
    if step is stale:
        assert execute(step['options']['jump-back'],ctx)['left']==1
        assert compile_fn(step['options']['jump-back'])('abba')==3
    else:assert execute(step['options']['ignore-repeat'],ctx)['left']==0
assert solve('abba')==2
print(count,'independent brute substring cases, both visible checkpoints and backwards-boundary wrong variant')
`,JSON.stringify(lastIndexSteps)],{encoding:'utf8'});
assert.equal(lastIndexOracle.status,0,lastIndexOracle.stderr);console.log(lastIndexOracle.stdout.trim());
const lastFirst=lastIndexOps.record([],0,'empty-last');
const lastActive=lastIndexOps.record(lastFirst,1,'guarded-max');
assert.deepEqual(Array.from(lastIndexOps.retry(lastIndexOps.record(lastActive,2,'jump-back'),2)),Array.from(lastActive));

const coinBrief=approach.getForChallenge('coin-change',null);
assert.ok(coinBrief,'Coin Change needs ordinary Think first and concrete bottom-up Python operations');
assert.equal(coinBrief.correct,'best-smaller');
const coinOps=approach.coinOps;
assert.deepEqual(Array.from(coinOps.steps,s=>s.correct),['zero-base','inclusive-totals','guard-coin','minimum','unreachable-result']);
const coinSnippets=coinOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const coinOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
from collections import deque
a,b,c,d,e=json.loads(sys.argv[1])
body='def coin_change(coins, amount):\n'+'\n'.join('    '+line for line in a.splitlines())+'\n    '+b+'\n'+'\n'.join('        '+line for line in c.splitlines())+'\n                '+d+'\n    '+e
ns={};exec(body,ns)
def shortest(coins, amount):
    q=deque([(0,0)]);seen={0}
    while q:
        total,count=q.popleft()
        if total==amount: return count
        for coin in coins:
            nxt=total+coin
            if nxt<=amount and nxt not in seen:
                seen.add(nxt);q.append((nxt,count+1))
    return -1
for mask in product((0,1),repeat=5):
    coins=[i+1 for i,take in enumerate(mask) if take]
    for amount in range(13):
        saved=coins[:]
        assert ns['coin_change'](coins,amount)==shortest(coins,amount),(coins,amount)
        assert coins==saved
for coins,amount in [([4,3,1],6),([2,2],3),([3,3,5],11),([2,2],0)]:
    assert ns['coin_change'](coins,amount)==shortest(coins,amount)
`,JSON.stringify(coinSnippets)],{encoding:'utf8'});
assert.equal(coinOracle.status,0,coinOracle.stderr);
const coinProgress={money:100,solved:[]};
assert(approach.expose(coinProgress,'coin-change'));
assert(approach.choose(coinProgress,'coin-change','best-smaller'));
assert.deepEqual(coinProgress.solved,[]);
assert.equal(coinProgress.money,100);
const coinFirst=coinOps.record([],0,'zero-base');
const coinSecond=coinOps.record(coinFirst,1,'inclusive-totals');
assert.deepEqual(Array.from(coinOps.retry(coinOps.record(coinSecond,2,'negative-index'),2)),Array.from(coinSecond));
assert.equal(coinOps.retry(coinOps.record(coinSecond,2,'guard-coin'),2),null);

const courseBrief=approach.getForChallenge('course-schedule',null);
assert.ok(courseBrief,'Course Schedule needs ordinary Think first and concrete graph operations');
assert.equal(courseBrief.correct,'indegree-queue');
const courseOps=approach.courseOps;
assert.deepEqual(Array.from(courseOps.steps,s=>s.correct),['independent-lists','forward-edge','zero-ready','decrement','all-finished']);
const courseSnippets=courseOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const courseOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product,permutations
a,b,c,d,e=json.loads(sys.argv[1])
body='def can_finish(num_courses, prerequisites):\n    from collections import deque\n'
body+='\n'.join('    '+line for block in (a,b,c) for line in block.splitlines())
body+='\n    while ready:\n        course=ready.popleft()\n        finished+=1\n        for dependent in dependents[course]:\n'
body+='\n'.join('            '+line for line in d.splitlines())+'\n    '+e
ns={};exec(body,ns)
def oracle(n,edges):
    for order in permutations(range(n)):
        positions={value:i for i,value in enumerate(order)}
        if all(positions[pre]<positions[course] for course,pre in edges): return True
    return False
for n in range(5):
    possibilities=[(c,p) for c in range(n) for p in range(n) if n<4 or c!=p]
    for bits in product((0,1),repeat=len(possibilities)):
        edges=[list(edge) for edge,bit in zip(possibilities,bits) if bit]
        copy=[row[:] for row in edges]
        assert ns['can_finish'](n,edges)==oracle(n,edges),(n,edges)
        assert edges==copy
for n,edges in [(3,[[2,0],[2,0],[2,1]]),(3,[[1,0],[0,1],[2,0],[2,0]])]:
    assert ns['can_finish'](n,edges)==oracle(n,edges)
`,JSON.stringify(courseSnippets)],{encoding:'utf8'});
assert.equal(courseOracle.status,0,courseOracle.stderr);
const courseProgress={money:100,solved:[]};
assert(approach.expose(courseProgress,'course-schedule'));
assert(approach.choose(courseProgress,'course-schedule','indegree-queue'));
assert.deepEqual(courseProgress.solved,[]);
assert.equal(courseProgress.money,100);
const courseFirst=courseOps.record([],0,'independent-lists');
assert.deepEqual(Array.from(courseOps.retry(courseOps.record(courseFirst,1,'reversed-edge'),1)),Array.from(courseFirst));
assert.equal(courseOps.retry(courseOps.record(courseFirst,1,'forward-edge'),1),null);

const tempsBrief=approach.getForChallenge('daily-temperatures',null);
assert.ok(tempsBrief,'Daily Temperatures needs ordinary Think first and concrete monotonic stack operations');
assert.equal(tempsBrief.correct,'waiting-indices');
const tempsOps=approach.temperaturesOps;
assert.ok(tempsOps);
assert.deepEqual(Array.from(tempsOps.steps,s=>s.correct),['initialize','strict-warmer','distance','remember-index']);
const tempSnippets=tempsOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const tempsPython=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
a,b,c,d=json.loads(sys.argv[1])
body='def daily_temperatures(temperatures):\n'+'\n'.join('    '+line for line in a.splitlines())+'\n    for i,t in enumerate(temperatures):\n        '+b+'\n'+'\n'.join('            '+line for line in c.splitlines())+'\n        '+d+'\n    return out'
ns={};exec(body,ns)
for length in range(8):
    for seq in product(range(30,33),repeat=length):
        values=list(seq)
        expected=[next((j-i for j in range(i+1,len(values)) if values[j]>value),0) for i,value in enumerate(values)]
        assert ns['daily_temperatures'](values)==expected,(values,expected)
        assert values==list(seq),('input mutated',seq)
`,JSON.stringify(tempSnippets)],{encoding:'utf8'});
assert.equal(tempsPython.status,0,tempsPython.stderr);
const temperaturesProgress={money:100,solved:[]};
assert(approach.expose(temperaturesProgress,'daily-temperatures'));
assert(approach.choose(temperaturesProgress,'daily-temperatures','waiting-indices'));
assert.deepEqual(temperaturesProgress.solved,[]);
assert.equal(temperaturesProgress.money,100);
assert.equal(tempsOps.record([],1,'strict-warmer'),null);
const first=tempsOps.record([],0,'initialize');
assert.deepEqual(Array.from(tempsOps.retry(tempsOps.record(first,1,'equal-warmer'),1)),Array.from(first));
assert.equal(tempsOps.retry(tempsOps.record(first,1,'strict-warmer'),1),null);

const medianBrief=approach.getForChallenge('median-stream',null);
assert.ok(medianBrief,'Median Stream needs its own Think first and concrete Python heap balancing');
assert.equal(medianBrief.correct,'two-heaps');
const medianOps=approach.medianOps;
assert.ok(medianOps);
assert.deepEqual(Array.from(medianOps.steps,s=>s.correct),['lower-negative','move-largest','balance-size','median-sign']);
const medianSnippets=medianOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const medianPython=spawnSync('python3',['-c',String.raw`
import json,sys
from itertools import product
body='def median_stream(nums):\n    import heapq\n    lo=[]; hi=[]; out=[]\n    for x in nums:\n'+'\n'.join('        '+line for block in json.loads(sys.argv[1]) for line in block.splitlines())+'\n    return out'
ns={};exec(body,ns)
for length in range(6):
    for stream in product(range(-2,3),repeat=length):
        nums=list(stream);expected=[]
        for i in range(1,len(nums)+1):
            ordered=sorted(nums[:i]);m=i//2
            expected.append(float(ordered[m]) if i%2 else (ordered[m-1]+ordered[m])/2)
        assert ns['median_stream'](nums)==expected,(nums,expected)
        assert nums==list(stream),('input mutated',stream)
`,JSON.stringify(medianSnippets)],{encoding:'utf8'});
assert.equal(medianPython.status,0,medianPython.stderr);
const medianProgress={money:100,solved:[]};
assert(approach.expose(medianProgress,'median-stream'));
assert(approach.choose(medianProgress,'median-stream','two-heaps'));
assert.deepEqual(medianProgress.solved,[]);
assert.equal(medianProgress.money,100);
assert.equal(medianOps.record([],1,'move-largest'),null);
assert.deepEqual(Array.from(medianOps.retry(medianOps.record([],0,'positive'),0)),[]);
assert.equal(medianOps.retry(['lower-negative'],0),null);

const wildcardBrief=approach.getForChallenge('word-dictionary',null);
assert.ok(wildcardBrief,'Word Dictionary needs its own Think first and concrete Python wildcard DFS operations');
assert.equal(wildcardBrief.correct,'wildcard-dfs');
const wildcardOps=approach.wildcardOps;
assert.ok(wildcardOps);
assert.deepEqual(Array.from(wildcardOps.steps,s=>s.correct),['base-terminal','all-children','literal-child','root-start']);
const wildcardSnippets=wildcardOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const wildcardPython=spawnSync('python3',['-c',String.raw`
import json,sys,copy
from itertools import product
body='def search(root,w):\n'+'\n'.join('    '+line for block in json.loads(sys.argv[1]) for line in block.splitlines())
ns={};exec(body,ns)
def trie(words):
    root={}
    for w in words:
        node=root
        for ch in w:node=node.setdefault(ch,{})
        node['#']=True
    return root
def oracle(words,pattern):
    return any(len(w)==len(pattern) and all(p=='.' or p==c for p,c in zip(pattern,w)) for w in words)
words=['a','b','aa','ab','ba','bb','aba']
patterns=[''.join(chars) for k in range(1,4) for chars in product('ab.',repeat=k)]
for mask in range(1<<len(words)):
    stored=[w for i,w in enumerate(words) if mask>>i&1]
    root=trie(stored); before=copy.deepcopy(root)
    for pattern in patterns:
        assert ns['search'](root,pattern) is oracle(stored,pattern),(stored,pattern)
        assert root==before,('search mutated trie',stored,pattern)
assert ns['search'](trie(['bad','dog']),'.og') is True
assert ns['search'](trie(['bad','dog']),'.ox') is False
`,JSON.stringify(wildcardSnippets)],{encoding:'utf8'});
assert.equal(wildcardPython.status,0,wildcardPython.stderr);
const wildcardProgress={money:100,solved:[]};
assert(approach.expose(wildcardProgress,'word-dictionary'));
assert(approach.choose(wildcardProgress,'word-dictionary','wildcard-dfs'));
assert.deepEqual(wildcardProgress.solved,[]);
assert.equal(wildcardProgress.money,100);
assert.equal(wildcardOps.record([],1,'all-children'),null);
assert.deepEqual(Array.from(wildcardOps.retry(wildcardOps.record([],0,'path-only'),0)),[]);
assert.equal(wildcardOps.retry(['base-terminal'],0),null);

const trieBrief=approach.getForChallenge('trie-operations',null);
assert.ok(trieBrief,'Implement Trie needs its own Think first and concrete Python operations');
assert.equal(trieBrief.correct,'prefix-tree');
const trieOps=approach.trieOps;
assert.ok(trieOps);
assert.deepEqual(Array.from(trieOps.steps,s=>s.correct),['insert-path','terminal','read-path','exact']);
const trieSnippets=trieOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const triePython=spawnSync('python3',['-c',String.raw`
import json,sys,copy
from itertools import product
snips=json.loads(sys.argv[1])
def build(name, args, blocks):
    return 'def '+name+'('+args+'):\n'+'\n'.join('    '+line for block in blocks for line in block.splitlines())
ns={}
exec(build('insert','root,w',snips[:2])+'\n'+build('lookup','root,w,op',snips[2:]),ns)
words=['a','ab','ac','b','ba']
ops=list(product(('insert','search','startsWith'),words))
for seq in product(ops,repeat=3):
    root={}; seen=set()
    for op,w in seq:
        if op=='insert':
            ns['insert'](root,w);seen.add(w)
        else:
            before=copy.deepcopy(root)
            actual=ns['lookup'](root,w,op)
            expected=w in seen if op=='search' else any(x.startswith(w) for x in seen)
            assert actual is expected,(seq,op,w)
            assert root==before,('lookup changed trie',seq,op,w)
`,JSON.stringify(trieSnippets)],{encoding:'utf8'});
assert.equal(triePython.status,0,triePython.stderr);
const trieProgress={money:100,solved:[]};
assert(approach.expose(trieProgress,'trie-operations'));
assert(approach.choose(trieProgress,'trie-operations','prefix-tree'));
assert.deepEqual(trieProgress.solved,[]);
assert.equal(trieProgress.money,100);
assert.equal(trieOps.record([],1,'terminal'),null);
assert.deepEqual(Array.from(trieOps.retry(trieOps.record([],0,'overwrite'),0)),[]);
assert.equal(trieOps.retry(['insert-path'],0),null);

const schedulingBrief=approach.getForChallenge('task-scheduler',null);
assert.ok(schedulingBrief,'Task Scheduler needs its own Think first and Python operations');
assert.equal(schedulingBrief.correct,'frequency');
const scheduleOps=approach.scheduleOps;
assert.ok(scheduleOps);
assert.deepEqual(Array.from(scheduleOps.steps,s=>s.correct),['counter','max-default','all-ties','max-span']);
const scheduleSnippets=scheduleOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const schedulePython=spawnSync('python3',['-c',String.raw`
import json,sys
from functools import lru_cache
from itertools import product
body='def f(tasks,n):\n'+'\n'.join('    '+line for block in json.loads(sys.argv[1]) for line in block.splitlines())
ns={}; exec(body,ns)
# Independent scheduler: enumerate legal next tasks; idle only when blocked.
def optimum(counts,n):
    @lru_cache(None)
    def solve(left, cooldown):
        if not any(left): return 0
        choices=[i for i,c in enumerate(left) if c and cooldown[i]==0]
        tick=tuple(max(0,x-1) for x in cooldown)
        if not choices: return 1+solve(left,tick)
        results=[]
        for i in choices:
            rem=list(left); rem[i]-=1
            next_cd=list(tick); next_cd[i]=n
            results.append(1+solve(tuple(rem),tuple(next_cd)))
        return min(results)
    return solve(tuple(counts),(0,)*len(counts))
for counts in product(range(4),repeat=3):
    tasks=[chr(65+i) for i,c in enumerate(counts) for _ in range(c)]
    for n in range(4):
        assert ns['f'](tasks,n)==optimum(counts,n),(counts,n)
`,JSON.stringify(scheduleSnippets)],{encoding:'utf8'});
assert.equal(schedulePython.status,0,schedulePython.stderr);
const schedulingProgress={money:100,solved:[]};
assert(approach.expose(schedulingProgress,'task-scheduler'));
assert(approach.choose(schedulingProgress,'task-scheduler','frequency'));
assert.deepEqual(schedulingProgress.solved,[]);
assert.equal(schedulingProgress.money,100);
assert.equal(scheduleOps.record([],1,'max-default'),null);
assert.deepEqual(Array.from(scheduleOps.retry(scheduleOps.record([],0,'set'),0)),[]);
assert.equal(scheduleOps.retry(['counter'],0),null);

const removeBrief=approach.getForChallenge('remove-nth',null);
assert.ok(removeBrief,'Remove Nth needs its own Think first and Python operations');
assert.equal(removeBrief.correct,'gap');
const linkedOps=approach.linkedOps;
assert.ok(linkedOps);
assert.deepEqual(Array.from(linkedOps.steps,s=>s.correct),['dummy','gap','walk','return-dummy']);
const linkedSnippets=linkedOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const linkedPython=spawnSync('python3',['-c',String.raw`
import json,sys
class ListNode:
    def __init__(self,val=0,next=None):
        self.val=val
        self.next=next
body='def f(head,n):\n'+'\n'.join('    '+line for block in json.loads(sys.argv[1]) for line in block.splitlines())
ns={'ListNode':ListNode}
exec(body,ns)
for length in range(1,10):
    for n in range(1,length+1):
        nodes=[ListNode(i%3-1) for i in range(length)]
        for a,b in zip(nodes,nodes[1:]): a.next=b
        result=ns['f'](nodes[0],n)
        seen=[]
        while result is not None:
            assert result not in seen
            seen.append(result)
            result=result.next
        target=length-n
        assert seen==nodes[:target]+nodes[target+1:], (length,n)
`,JSON.stringify(linkedSnippets)],{encoding:'utf8'});
assert.equal(linkedPython.status,0,linkedPython.stderr);
const pointerProgress={money:100,solved:[]};
assert(approach.expose(pointerProgress,'remove-nth'));
assert(approach.choose(pointerProgress,'remove-nth','gap'));
assert.deepEqual(pointerProgress.solved,[]);
assert.equal(pointerProgress.money,100);
assert.equal(linkedOps.record([],1,'gap'),null);
assert.deepEqual(Array.from(linkedOps.retry(linkedOps.record([],0,'head-only'),0)),[]);
assert.equal(linkedOps.retry(['dummy'],0),null);

const heapBrief=approach.getForChallenge('k-closest', null);
assert.ok(heapBrief,'K Closest needs its own optional Think first');
assert.equal(heapBrief.correct,'bounded-heap');
const heapOps=approach.heapOps;
assert.ok(heapOps,'K Closest needs real Python heap operations');
assert.deepEqual(Array.from(heapOps.steps,s=>s.correct),['make-list','negative','trim','coordinates']);
const snippets=heapOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const pythonHeap=spawnSync('python3',['-c',String.raw`
import json,sys
make,push,trim,finish=json.loads(sys.argv[1])
ns={}
exec(make,ns)
assert ns['heap']==[]
ns.update(distance=4,x=2,y=0)
exec(push,ns)
ns.update(distance=1,x=1,y=0)
exec(push,ns)
ns.update(distance=9,x=-3,y=0)
exec(push,ns)
assert ns['heap'][0]==(-9,-3,0)
ns['k']=2
exec(trim,ns)
assert len(ns['heap'])==2 and set(ns['heap'])=={(-4,2,0),(-1,1,0)}
exec('def result(heap):\n    '+finish,ns)
assert {tuple(p) for p in ns['result'](ns['heap'])}=={(2,0),(1,0)}
`,JSON.stringify(snippets)],{encoding:'utf8'});
assert.equal(pythonHeap.status,0,pythonHeap.stderr);
const heapProgress={money:100,solved:[]};
assert(approach.expose(heapProgress,'k-closest'));
assert(approach.choose(heapProgress,'k-closest','bounded-heap'));
assert.deepEqual(heapProgress.solved,[]);
assert.equal(heapProgress.money,100);
assert.equal(heapOps.record([],1,'negative'),null);
assert.deepEqual(Array.from(heapOps.retry(heapOps.record([],0,'dict'),0)),[]);
assert.equal(heapOps.retry(['make-list'],0),null);

const threeSum = approach.getForChallenge('three-sum', null);
assert.ok(threeSum, '3Sum Think first must open its own approach even without a City job');
assert.equal(threeSum.title, '3Sum');
assert.equal(threeSum.correct, 'fix-and-sweep');
assert.match(threeSum.prompt, /three.*(zero|0)/i);
const threeSave = {money:100,solved:[]};
assert.equal(approach.seen(threeSave, 'three-sum'), false);
assert.equal(approach.expose(threeSave, 'three-sum'), true);
assert.equal(approach.choose(threeSave, 'three-sum', 'fix-and-sweep'), true);
assert.equal(approach.choose(threeSave, 'three-sum', 'all-three'), false);
assert.equal(threeSave.money, 100);
assert.equal(threeSave.solved.length, 0);
const threeOps = approach.threeSumOps;
assert.ok(threeOps, '3Sum has Python operations');
assert.deepEqual([...threeOps.steps.map(s=>s.correct)], ['sort-and-fix','raise-low','lower-high','take-and-skip','skip-anchor']);
const threePick=(i,key)=>threeOps.steps[i].choices.find(c=>c[0]===key);
const correctFragments=threeOps.steps.map((s,i)=>threePick(i,s.correct)[1]);
const verifyFragments=spawnSync('python3',['-c',String.raw`
import json,sys
sort, low, high, hit, anchor = json.loads(sys.argv[1])
ns={'nums':[2,-1,0,-1,-4,1], 'i':1}
exec(sort,ns)
assert ns['nums']==[-4,-1,-1,0,1,2] and (ns['lo'],ns['hi'])==(2,5)
ns['lo'],ns['hi']=2,5
exec(low,ns); assert (ns['lo'],ns['hi'])==(3,5)
exec(high,ns); assert (ns['lo'],ns['hi'])==(3,4)
ns={'nums':[-2,0,0,2,2], 'i':0,'a':-2,'lo':1,'hi':4,'out':[]}
exec(hit,ns)
assert ns['out']==[[-2,0,2]] and ns['lo']>=ns['hi']
ns={'nums':[-2,-2,0,2], 'out':[]}
exec('for i,a in enumerate(nums):\n'+'\n'.join('    '+l for l in anchor.splitlines())+'\n    out.append(i)',ns)
assert ns['out']==[0,2,3]
`,JSON.stringify(correctFragments)],{encoding:'utf8'});
assert.equal(verifyFragments.status,0,verifyFragments.stderr);
assert.deepEqual([...threeOps.retry(threeOps.record(['sort-and-fix'],1,'lower-high'),1)],['sort-and-fix']);
assert.equal(threeOps.record(['sort-and-fix'],0,'sort-and-fix'),null);
assert.equal(threeOps.record([],1,'raise-low'),null);
assert.equal(threeOps.retry(['sort-and-fix','raise-low'],1),null);
assert.match(readFileSync('src/game/game-ui.js','utf8'),/PRACTICE REVIEW/,'Normal repeat should not claim delayed spacing');
assert.doesNotMatch(readFileSync('src/game/game-ui.js','utf8'),/SPACED PRACTICE/);
assert.match(readFileSync('app.js','utf8'),/O\(n\) sort workspace/);
const dispatch = approach.variants.find(s => s.id === 'dispatch-removal');
assert.ok(dispatch, 'Mixed review must include an uncued dispatch output prediction');
assert.equal(approach.variants.indexOf(dispatch), 3, 'Keep the three original scenarios in order');
assert.equal(approach.get(dispatch.id), undefined, 'Dispatch is not a job prompt');
assert.equal(dispatch.retry, true);
assert.equal(dispatch.choices.length, 4);
assert.equal(new Set(dispatch.choices.map(([, label]) => label)).size, 4);
assert.match(dispatch.before, /from collections import deque/);
assert.equal((dispatch.before.match(/\.append\(/g) || []).length, 4);
assert.match(dispatch.before, /a\.pop\(\)/);
assert.match(dispatch.before, /b\.popleft\(\)/);
assert.doesNotMatch(dispatch.prompt, /LIFO|FIFO|left|right|newest|oldest/);
const dispatchRun = spawnSync('python3', ['-c', dispatch.before + "\nprint(list(a), list(b))"], {encoding:'utf8'});
assert.equal(dispatchRun.status, 0, dispatchRun.stderr);
const [outA, outB, remainder] = dispatchRun.stdout.trim().split('\n');
assert.deepEqual([outA, outB, remainder], ['Park', 'Depot', "['Depot'] ['Park']"]);
assert.equal(dispatch.choices.find(([key]) => key === dispatch.correct)[1], `A: ${outA} · B: ${outB}`);
assert.match(dispatch.trace, /A prints Park; Depot remains/);
assert.match(dispatch.trace, /B prints Depot; Park remains/);
const stackRep = approach.get('valid-parens');
assert.ok(stackRep, 'The real Valid Parentheses job needs an optional approach prompt');
assert.equal(stackRep.correct, 'stack');
assert.deepEqual([...stackRep.choices.map(([id]) => id)].sort(), ['queue', 'stack', 'totals']);
for (const [choice, , feedback] of stackRep.choices) {
  assert.ok(feedback.includes('([)]'), choice + ' explanation needs a crossed-order example');
  const save = {};
  assert.equal(approach.expose(save, 'valid-parens'), true);
  assert.equal(approach.choose(save, 'valid-parens', choice), true);
  assert.equal(approach.answer(save, 'valid-parens'), choice);
  assert.equal(approach.choose(save, 'valid-parens', 'stack'), false, 'Feedback cannot overwrite first recall');
}
const ops = approach.stackOps;
assert.ok(ops, 'The valid-parens approach needs a small real Python stack follow-up');
assert.equal(ops.steps.length, 3);
assert.equal(ops.steps[0].id, 'make');
assert.equal(ops.steps[1].id, 'push');
assert.equal(ops.steps[2].id, 'pop');
assert.equal(ops.steps[0].correct, 'list');
assert.equal(ops.steps[1].correct, 'append');
assert.equal(ops.steps[2].correct, 'pop');
assert.deepEqual([...ops.read(['list', 'not-python', 'pop'])], ['list'], 'invalid stored suffixes do not advance practice');
assert.deepEqual([...ops.read(null)], []);
assert.equal(ops.record(['list'], 0, 'set'), null, 'cannot overwrite an answer by replaying the click');
assert.equal(ops.record([], 1, 'append'), null, 'cannot skip the previous action');
assert.equal(ops.record([], 0, 'not-python'), null);
const choseList = ops.record([], 0, 'list');
const choseWrongInsert = ops.record(choseList, 1, 'push');
assert.deepEqual([...choseList], ['list'], 'prior answers stay immutable');
assert.deepEqual([...choseWrongInsert], ['list', 'push'], 'a wrong answer has its own real feedback');
assert.match(ops.steps[1].choices.find(c => c[0] === 'push')[2], /AttributeError|no push/);
assert.match(ops.steps[2].choices.find(c => c[0] === 'pop')[3], /'\['.*\['\('\]/);
assert.match(ops.steps[2].choices.find(c => c[0] === 'oldest')[3], /'\('.*\['\['\]/);
assert.equal(ops.record(['list', 'append', 'pop'], 3, 'pop'), null);
const finalStackOps = approach.finalStackOps;
assert.ok(finalStackOps, 'Valid Parentheses offers a separate final-stack prediction without extending the old stack steps');
assert.equal(finalStackOps.steps.length, 1);
const finalStack = finalStackOps.steps[0];
assert.match(finalStack.before, /s = '\(\[\]'/);
assert.ok(finalStack.before.includes("stack = ['(']") && finalStack.before.includes('return not stack'));
assert.deepEqual([...finalStack.choices.map(choice => choice[1])], ['True', 'False', 'None']);
assert.equal(finalStack.correct, 'false');
assert.match(finalStack.choices[1][2], /unmatched opener/);
assert.match(finalStack.note, /before .*pop/);
assert.deepEqual([...finalStackOps.retry(finalStackOps.record([], 0, 'true'), 0)], []);
assert.equal(finalStackOps.retry(['false'], 0), null);
const dictionaryOps = approach.dictionaryOps;
assert.ok(dictionaryOps, 'Two Sum offers a Python dictionary drill');
assert.deepEqual([...dictionaryOps.steps.map(step => step.correct)], ['dict', 'earlier-index', 'check-first']);
assert.equal(dictionaryOps.record([], 1, 'earlier-index'), null);
assert.equal(dictionaryOps.record(['dict'], 0, 'list'), null);
const dictionaryWrong = dictionaryOps.record([], 0, 'set');
assert.deepEqual([...dictionaryWrong], ['set']);
assert.deepEqual([...dictionaryOps.read(['set', 'not-an-answer', 'check-first'])], ['set']);
assert.match(dictionaryOps.steps[1].choices.find(c => c[0] === 'membership')[3], /True/);
assert.match(dictionaryOps.steps[2].choices.find(c => c[0] === 'check-first')[3], /0, 1/);
assert.match(dictionaryOps.steps[2].choices.find(c => c[0] === 'store-first')[3], /1, 1/);
const missedPair = ['dict', 'earlier-index', 'store-first'];
const retryPair = dictionaryOps.retry(missedPair, 2);
assert.deepEqual([...retryPair], ['dict', 'earlier-index'], 'retry keeps the two earlier answers');
assert.deepEqual(missedPair, ['dict', 'earlier-index', 'store-first'], 'retry must not mutate saved inputs');
assert.deepEqual([...dictionaryOps.record(retryPair, 2, 'check-first')], ['dict', 'earlier-index', 'check-first']);
assert.equal(dictionaryOps.retry(['dict', 'earlier-index', 'check-first'], 2), null, 'a correct choice cannot be retried');
assert.equal(dictionaryOps.retry(missedPair, 0), null, 'a retry cannot erase an earlier step');
assert.equal(dictionaryOps.retry(['dict', 'earlier-index'], 2), null, 'an unanswered step has nothing to retry');
assert.equal(dictionaryOps.retry(['dict', 'earlier-index', 'invalid'], 2), null, 'malformed answers cannot be retried');
assert.deepEqual([...ops.retry(['dict'], 0)], [], 'retry revisits the wrong list-construction choice');
assert.deepEqual([...ops.retry(['list', 'push'], 1)], ['list']);
assert.deepEqual([...ops.retry(['list', 'append', 'oldest'], 2)], ['list', 'append']);
assert.equal(ops.retry(['list', 'append', 'pop'], 2), null, 'correct stack answers cannot be retried');
assert.equal(ops.retry(['list', 'append', 'oldest'], 1), null, 'retry cannot erase earlier work');
const queueOps = approach.queueOps;
assert.equal(approach.getForChallenge('level-order', false)?.correct, 'fifo');
assert.ok(queueOps, 'Level Order Traversal offers real Python queue operations');
assert.deepEqual([...queueOps.steps.map(step => step.correct)], ['deque', 'append', 'popleft']);
assert.match(queueOps.steps[0].choices.find(c => c[0] === 'deque')[1], /from collections import deque.*deque\(\[root\]\)/s);
assert.match(queueOps.steps[1].choices.find(c => c[0] === 'append')[3], /\[9, 20\]/);
assert.match(queueOps.steps[2].choices.find(c => c[0] === 'pop')[3], /20.*\[9\]/s);
assert.match(queueOps.steps[2].choices.find(c => c[0] === 'popleft')[3], /9.*\[20\]/s);
assert.deepEqual([...queueOps.retry(queueOps.record(['deque', 'append'], 2, 'pop'), 2)], ['deque', 'append']);
assert.equal(queueOps.retry(['deque', 'append', 'popleft'], 2), null);
const recursionOps = approach.recursionOps;
assert.equal(approach.getForChallenge('max-depth-tree', false)?.correct, 'both-subtrees');
assert.ok(recursionOps, 'Maximum Depth offers executable Python recursion choices');
assert.deepEqual([...recursionOps.steps.map(step => step.correct)], ['zero', 'both', 'max-plus-one']);
assert.match(recursionOps.steps[0].choices.find(c => c[0] === 'zero')[1], /if root is None:\s+return 0/);
assert.match(recursionOps.steps[1].choices.find(c => c[0] === 'both')[1], /max_depth\(root.left\).*max_depth\(root.right\)/s);
assert.match(recursionOps.steps[2].choices.find(c => c[0] === 'sum')[3], /returns 5/);
assert.match(recursionOps.steps[2].choices.find(c => c[0] === 'max-plus-one')[3], /returns 4/);
assert.deepEqual([...recursionOps.retry(recursionOps.record(['zero', 'both'], 2, 'sum'), 2)], ['zero', 'both']);
assert.equal(recursionOps.retry(['zero', 'both', 'max-plus-one'], 2), null);


const islandOps = approach.islandOps;
assert.equal(approach.getForChallenge('num-islands', false)?.correct, 'stop');
assert.ok(islandOps, 'Number of Islands offers executable Python guard and visited practice');
assert.deepEqual([...islandOps.steps.map(step => step.correct)], ['bounds', 'water-or-seen', 'mark-first']);
const islandPick = (step, key) => islandOps.steps[step].choices.find(choice => choice[0] === key);
assert.match(islandPick(0, 'upper-only')[3], /-1.*last column/s);
assert.match(islandPick(0, 'index-first')[3], /IndexError/);
assert.match(islandPick(1, 'both')[3], /revisited land/);
assert.match(islandPick(2, 'mark-last')[3], /RecursionError/);
assert.deepEqual([...islandOps.retry(islandOps.record(['bounds'], 1, 'both'), 1)], ['bounds']);
assert.equal(islandOps.retry(['bounds', 'water-or-seen', 'mark-first'], 2), null);

const runIslandFragments = spawnSync('python3', ['-c', String.raw`
import json, sys
bounds, skip, mark = json.loads(sys.argv[1])
def make(lines, tail):
    return '\n'.join('    ' + line for line in (lines + '\n' + tail).splitlines())
ns = dict(grid=[['1', '0', '1']], rows=1, cols=3, seen={(0, 0)})
exec('def edge(r, c):\n' + make(bounds, 'return grid[r][c]'), ns)
assert [ns['edge'](*p) for p in [(0,-1),(-1,0),(0,3),(1,0),(0,2)]] == [None, None, None, None, '1']
exec('def eligible(r, c):\n' + make(skip, 'return True'), ns)
assert [ns['eligible'](0,c) for c in range(3)] == [None, None, True]
ns['grid'] = [['1', '1']]
ns['cols'] = 2
ns['seen'].clear()
exec('def visit(r, c):\n' + make('\n'.join([bounds, skip, mark]), 'return'), ns)
ns['visit'](0, 0)
assert ns['seen'] == {(0, 0), (0, 1)}
`, JSON.stringify([islandPick(0, 'bounds')[1], islandPick(1, 'water-or-seen')[1], islandPick(2, 'mark-first')[1]])], { encoding: 'utf8' });
assert.equal(runIslandFragments.status, 0, runIslandFragments.stderr);

const bfs = approach.islandBfsOps;
assert.ok(bfs, 'Number of Islands needs optional alternate BFS practice');
assert.deepEqual([...bfs.steps.map(step => step.correct)], ['init-queue','fifo','eligible','mark-enqueue','linear']);
const bfsPick = (step, key) => bfs.steps[step].choices.find(choice => choice[0] === key);
assert.match(bfsPick(3, 'mark-late')[3], /twice/);
assert.deepEqual([...bfs.retry(bfs.record(['init-queue','fifo','eligible'],3,'mark-late'),3)], ['init-queue','fifo','eligible']);
const bfsPython = spawnSync('python3', ['-c', String.raw`
import sys,json
init, pop, eligible, mark = json.loads(sys.argv[1])
ns = dict(grid=[['1','1'],['1','1']], rows=2, cols=2, r=0,c=0,seen=set())
exec(init, ns)
assert set(ns['seen']) == {(0,0)} and list(ns['q']) == [(0,0)]
counts = {}
while ns['q']:
    exec(pop, ns)
    r,c = ns['r'],ns['c']
    counts[(r,c)] = counts.get((r,c),0)+1
    for nr,nc in [(r-1,c),(r+1,c),(r,c-1),(r,c+1)]:
        ns.update(nr=nr,nc=nc)
        exec('def eligible():\n'+'\n'.join('    '+x for x in eligible.splitlines())+'\n    return False',ns)
        if ns['eligible']():
            exec(mark,ns)
assert counts == {(0,0):1,(1,0):1,(0,1):1,(1,1):1}
assert len(ns['seen']) == 4
`, JSON.stringify(bfs.steps.slice(0,4).map(step => step.choices.find(c => c[0]===step.correct)[1]))], {encoding:'utf8'});
assert.equal(bfsPython.status,0,bfsPython.stderr);
// Every graphic is the exact named Python snapshot, never an answered
// state on the initial prompt. Verify the displayed transitions in CPython.
const islandDiagrams=[...islandOps.steps,...bfs.steps].map((step,i)=>({i,diagram:step.gridTrace,code:step.choices.find(c=>c[0]===step.correct)[1]}));
assert.ok(islandDiagrams.every(d=>d.diagram?.before?.grid&&d.diagram?.after?.grid),'All eight existing recursive/BFS operations require indexed grid diagrams');
const gridOracle=spawnSync('python3',['-c',String.raw`
import json,sys
from collections import deque
cards=json.loads(sys.argv[1])
def pairs(xs):return [tuple(p) for p in xs]
def extract(ns,key):return [list(p) for p in ns[key]]
for card in cards:
    i,d,code=card['i'],card['diagram'],card['code'];before,after=d['before'],d['after']
    grid=before['grid'];rows,cols=len(grid),len(grid[0]);seen=set(pairs(before.get('seen',[])))
    ns=dict(grid=grid,rows=rows,cols=cols,seen=seen,deque=deque)
    assert after['grid']==grid
    if i in (0,1,5):
        # Correct fragment actually returns early or admits a probed coordinate.
        positive=i==5
        params='nr,nc' if positive else 'r,c'
        exec('def f('+params+'):\n'+'\n'.join('    '+line for line in code.splitlines())+'\n    return '+('False' if positive else 'True'),ns)
        results=[bool(ns['f'](*p)) for p in before['probes']]
        assert results==after['accepted'],(i,results,after)
    elif i==2:
        guard=cards[0]['code']+'\n'+cards[1]['code']
        exec('def visit(r,c):\n'+'\n'.join('    '+line for line in (guard+'\n'+code).splitlines()),ns)
        ns['visit'](*before['current'])
        assert sorted(map(list,ns['seen']))==after['seen']
    elif i==3:
        ns.update(r=before['current'][0],c=before['current'][1]);exec(code,ns)
        assert extract(ns,'q')==after['queue'] and sorted(map(list,ns['seen']))==after['seen']
    elif i==4:
        ns['q']=deque(pairs(before['queue']));exec(code,ns)
        assert [ns['r'],ns['c']]==after['current'] and extract(ns,'q')==after['queue']
    elif i==6:
        ns['q']=deque(pairs(before['queue']));nr,nc=before['neighbor'];ns.update(nr=nr,nc=nc);exec(code,ns)
        assert extract(ns,'q')==after['queue'] and sorted(map(list,ns['seen']))==after['seen']
    else:
        # Actual BFS over the shown grid: all four discovered exactly once.
        q=deque([(0,0)]);seen={(0,0)};pops=checks=0
        while q:
            r,c=q.popleft();pops+=1
            for nr,nc in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)):
                checks+=1
                if 0<=nr<rows and 0<=nc<cols and grid[nr][nc]=='1' and (nr,nc) not in seen:
                    seen.add((nr,nc));q.append((nr,nc))
        assert after['counts']==[rows*cols,pops,checks] and sorted(map(list,seen))==after['seen'] and after['queue']==[]
print('Number of Islands: eight exact recursive/BFS grid and frontier snapshots independently executed in CPython')
`,JSON.stringify(islandDiagrams)],{encoding:'utf8'});
assert.equal(gridOracle.status,0,gridOracle.stderr);
console.log(gridOracle.stdout.trim());
const coachSource = readFileSync('app.js','utf8').match(/function complexityCoach\(c,code\)\{[^\n]+/)[0];
const coach = vm.runInNewContext(coachSource+'; complexityCoach');
const explanation = coach({id:'num-islands',pattern:'DFS / BFS',complexity:'O(rows × cols) time · O(rows × cols) worst-case space'},'for r in rows:\n    for c in cols:\n        while q: pass');
assert.match(explanation,/each cell/i);
assert.match(explanation,/four/i);
assert.match(explanation,/worst.case/i);
assert.doesNotMatch(explanation,/Detected .* loop/);

const setOps = approach.setOps;
assert.ok(setOps, 'Contains Duplicate offers Python set practice');
assert.deepEqual([...setOps.steps.map(s => s.correct)], ['set', 'membership', 'check-first']);
const setWrong = setOps.record(['set', 'membership'], 2, 'add-first');
assert.deepEqual([...setOps.retry(setWrong, 2)], ['set', 'membership']);
assert.match(setOps.steps[2].choices.find(c => c[0] === 'add-first')[3], /8 in seen is True/);
assert.match(setOps.steps[2].choices.find(c => c[0] === 'check-first')[3], /False.*\{4, 8\}/);


const stockOps=approach.stockOps;
assert.ok(stockOps,'The actual depot running-minimum brief needs concrete Python operation practice');
assert.deepEqual(Array.from(stockOps.steps,s=>s.correct),['infinite-low','zero-profit','later-sale-days','earlier-price','max-difference','return-best']);
const stockParts=stockOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const stockOracle=spawnSync('python3',['-c',String.raw`
import json,sys,itertools
parts=json.loads(sys.argv[1]);body='def max_profit(prices):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['max_profit']
def oracle(a):return max([0]+[a[sell]-a[buy] for buy in range(len(a)) for sell in range(buy+1,len(a))])
checks=0
for n in range(8):
    for values in itertools.product(range(5),repeat=n):
        a=list(values);assert solve(a)==oracle(values) and a==list(values),values;checks+=1
for values in [[7,1,5,3,6,4],[7,6,4,3,1],[1,2],[2,4,1],[5],[0,0],[10**80,10**80+7],[-4,-2,-7]]:
    a=list(values);assert solve(a)==oracle(values) and a==values
# Distinct later sale excludes negative-index wraparound and lookahead.
def wrong(old,new,a):
    bad={};exec(body.replace(old,new),bad)
    try:actual=bad['max_profit'](a.copy())
    except (IndexError,TypeError,NameError):return
    assert actual!=oracle(a),(old,new,a,actual)
wrong('float("inf")','0',[4,5])
wrong('best = 0','best = -1',[7,6])
wrong('range(1, len(prices))','range(len(prices))',[7,1])
wrong('prices[day - 1]','prices[day]',[1,3])
wrong('low = min(low, prices[day - 1])','low = prices[day - 1]',[1,3,6])
wrong('max(best, prices[day] - low)','prices[day] - low',[2,6,3])
wrong('return best','return low',[7,6])
print(f'Stock independent all earlier-buy/later-sell pairs oracle: {checks} nonnegative arrays, empty/singleton/equal/descending and large integers, input preserved; seven faulty operations')
`,JSON.stringify(stockParts)],{encoding:'utf8'});
assert.equal(stockOracle.status,0,stockOracle.stderr);console.log(stockOracle.stdout.trim());
const stockBefore=stockOps.record([],0,'infinite-low');
assert.deepEqual(Array.from(stockOps.retry(stockOps.record(stockBefore,1,'negative-profit'),1)),Array.from(stockBefore));
assert.equal(stockOps.retry(stockOps.record(stockBefore,1,'zero-profit'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='max-profit'),'depot operation practice must not enter mixed review');

const stockRep = approach.get('max-profit');
assert.ok(stockRep, 'The depot job needs its running-minimum warm-up');
assert.equal(approach.getForChallenge('max-profit', null), undefined);
assert.equal(approach.getForChallenge('max-profit', 'Help the depot plan'), stockRep);
assert.equal(stockRep.correct, 'earlier-low');
assert.equal(stockRep.jobBrief, true);
assert.equal(stockRep.countsAsHint, false);
assert.equal(stockRep.revealFirst, true);
assert.ok(!approach.prompts.includes(stockRep), 'Keep city-specific recall out of generic examples');
assert.match(stockRep.prompt, /7, 1, 5/);
assert.match(stockRep.trace, /5 - 1/);
assert.match(stockRep.trace, /7, 6, 4.*0/);
const shelfOps=approach.shelfOps;
assert.ok(shelfOps,'Actual shelf boundary recall needs concrete Python operations');
assert.deepEqual(Array.from(shelfOps.steps,s=>s.correct),['inclusive-bounds','bounded-loop','integer-mid','return-index','singleton-miss','discard-mid','return-miss']);
const shelfParts=shelfOps.steps.map(step=>step.choices.find(c=>c[0]===step.correct)[1]);
const shelfOracle=spawnSync('python3',['-c',String.raw`
import itertools,json,sys
parts=json.loads(sys.argv[1]);body='def search(nums, target):\n'+'\n'.join('    '+line for part in parts for line in part.splitlines())
ns={};exec(body,ns);solve=ns['search'];checks=0
def oracle(a,t):return next((i for i,n in enumerate(a) if n==t),-1)
for n in range(11):
    for values in itertools.combinations(range(-5,6),n):
        for t in range(-7,8):
            a=list(values);assert solve(a,t)==oracle(a,t) and a==list(values),(a,t);checks+=1
for a,t in [([10**80],10**80),([-10**80,10**80],-10**80),([0,0,0],0),([1,1,2,2],2)]:
    r=solve(a,t);assert 0<=r<len(a) and a[r]==t
def wrong(old,new,a,t):
    bad={};exec(body.replace(old,new),bad)
    try:r=bad['search'](a.copy(),t)
    except (IndexError,TypeError):return
    assert r!=oracle(a,t),(old,new,a,t,r)
wrong('len(nums) - 1','len(nums)',[1,2],3)
wrong('len(nums).bit_length()','len(nums).bit_length() - 1',[2],2)
wrong('if lo > hi:','if lo >= hi:',[5],5)
wrong('(lo + hi) // 2','(lo + hi) / 2',[1,3],3)
wrong('return mid','return nums[mid]',[3],3)
wrong('if lo == hi:','if lo + 1 == hi:',[1,3],3)
wrong('lo = mid + 1','lo = mid',[1,3],3)
wrong('hi = mid - 1','hi = mid + 1',[1,3,5,7],1)
wrong('return -1','return lo',[],1)
print(f'Shelf search independent linear index oracle: {checks} distinct sorted arrays/targets, repeated-value membership, large integers and unchanged input; nine faulty boundaries')
`,JSON.stringify(shelfParts)],{encoding:'utf8'});
assert.equal(shelfOracle.status,0,shelfOracle.stderr);console.log(shelfOracle.stdout.trim());
const shelfBefore=shelfOps.record([],0,'inclusive-bounds');
assert.deepEqual(Array.from(shelfOps.retry(shelfOps.record(shelfBefore,1,'exclusive-guard'),1)),Array.from(shelfBefore));
assert.equal(shelfOps.retry(shelfOps.record(shelfBefore,1,'bounded-loop'),1),null);
assert.ok(!approach.variants.some(p=>p.id==='binary-search'),'Do not expose city-only shelf operations in mixed review');

const shelfRep = approach.get('binary-search');
assert.ok(shelfRep, 'Supply shelf lookup needs its own boundary-recall prompt');
assert.equal(shelfRep.correct, 'check-and-move');
assert.equal(shelfRep.jobBrief, true);
assert.equal(shelfRep.countsAsHint, false);
assert.equal(shelfRep.revealFirst, true, 'Let players recall an answer before showing choices');
assert.equal(approach.getForChallenge('binary-search', null), undefined, 'Ordinary Code has no shelf recall');
assert.equal(approach.getForChallenge('binary-search', 'Supply shelf lookup'), shelfRep);
assert.equal(approach.getForChallenge('valid-parens', null), stackRep);
assert.equal(approach.prompts.some(entry => entry.id === 'binary-search'), false, 'Not a generic practice-carousel item');
assert.match(shelfRep.prompt, /shelf 4/);
assert.ok(shelfRep.boundary,'The City shelf question needs an actual illustrative indexed range');
assert.deepEqual(Array.from(shelfRep.boundary.values),[-1,0,3,5,9,12]);
assert.deepEqual([shelfRep.boundary.lo,shelfRep.boundary.hi],[4,4]);
const {values,lo,hi}=shelfRep.boundary,mid=Math.floor((lo+hi)/2);
assert.equal(mid,4);assert.equal(values[mid],9);
for(const target of [8,9,10]){
  let left=lo,right=hi,found=-1;
  if(values[mid]===target)found=mid;
  else if(values[mid]<target)left=mid+1;
  else right=mid-1;
  assert.equal(found,values.indexOf(target));assert.equal(left>right,target!==9);
}

assert.deepEqual([...shelfRep.choices.map(([id]) => id)].sort(), ['check-and-move', 'keep-midpoint', 'stop-at-equal']);
for (const [choice, , feedback] of shelfRep.choices) {
  assert.match(feedback, /shelf 4|the same shelf/);
  const solve = { solved: [], money: 120, history: [], mastery: {}, attempts: { 'binary-search': 'draft' } };
  assert.equal(approach.seen(solve, 'binary-search'), false);
  assert.equal(approach.choose(solve, 'binary-search', choice), false, 'Must choose to see choices first');
  assert.equal(approach.expose(solve, 'binary-search'), true);
  assert.equal(approach.choose(solve, 'binary-search', choice), true);
  assert.equal(approach.choose(solve, 'binary-search', 'check-and-move'), false, 'Do not replace first response');
  const { approachPractice, ...unchanged } = solve;
  assert.equal(approachPractice['binary-search'], choice);
  assert.deepEqual(unchanged, { solved: [], money: 120, history: [], mastery: {}, attempts: { 'binary-search': 'draft' } });
}
const H = approach.scratch;
const [depot, permits, tunnels] = H.problems;
const street = H.problems.find(problem => problem.id === 'street-patrol');
assert.ok(street, 'from-scratch practice includes the independent Street patrol problem');
assert.equal(street.fn, 'first_revisit');
const packing = H.problems.find(problem => problem.id === 'packing-codes');
assert.ok(packing, 'from-scratch practice includes an independent Packing codes problem');
assert.equal(packing.fn, 'unpack_code');
assert.ok(!/stack|recurs|regex/i.test(packing.prompt), 'no technique cue in the exercise');
const service = H.problems.find(problem => problem.id === 'service-windows');
assert.ok(service, 'from-scratch practice includes a separate Service windows problem');
assert.equal(service.fn, 'peak_deliveries');
assert.equal(service.title, 'Service windows');
assert.ok(!/sliding|binary search|two pointers?|bisect/i.test(service.prompt), 'the task does not name a solution technique');
assert.ok(service.hidden.length >= 6, 'the judge must test beyond the two examples');
// Independently check the fixture outputs by counting every delivery for
// every possible starting minute, rather than repeating a candidate algorithm.
const serviceOracle = [
  'def oracle(arrivals, minutes):',
  '    return max((sum(start <= t <= start + minutes for t in arrivals) for start in arrivals), default=0)',
  ...[...service.public, ...service.hidden].map(([params, expected]) =>
    `assert oracle${params} == ${expected}, ${JSON.stringify(params)}`),
].join('\n');
const checkedService = spawnSync('python3',['-c',serviceOracle],{encoding:'utf8'});
assert.equal(checkedService.status,0,checkedService.stderr);
const tools = H.problems.find(problem => problem.id === 'tool-assignments');
assert.ok(tools, 'the delayed scratch picker includes Tool assignments');
assert.equal(tools.title, 'Tool assignments');
assert.equal(tools.starter, 'def first_conflict(log):\n    ');
assert.ok(!/dictionary|hash|sort| set |strategy/i.test(tools.prompt), 'no technique cues');
assert.ok(tools.hidden.length >= 6, 'verify more than the examples');
// Independent history scan verifies the fixtures without relying on the
// direct lookup or grouped-sort solutions used in browser acceptance.
const assignmentOracle = [
  'def oracle(log):',
  '    for i, (tool, crew) in enumerate(log):',
  '        if any(t == tool and c != crew for t, c in log[:i]):',
  '            return i + 1',
  '    return -1',
  ...[...tools.public, ...tools.hidden].map(([params, expected]) =>
    `assert oracle${params} == ${expected}, ${JSON.stringify(params)}`),
].join('\n');
const checkedTools = spawnSync('python3',['-c',assignmentOracle],{encoding:'utf8'});
assert.equal(checkedTools.status,0,checkedTools.stderr);
assert.equal(new Set(H.problems.map(problem => problem.id)).size, H.problems.length, 'problem drafts use distinct IDs');
const began = 1000000;
const later = began + 48 * 60 * 60 * 1000;
const wrong = depot.starter + 'return None';
const accepted = permits.starter + 'return []';
const secondEdit = permits.starter + 'return requests';
const scratchBucket = new Map();
const scratchStore = { getItem: key => scratchBucket.get(key), setItem: (key, value) => scratchBucket.set(key, value) };
assert.equal(H.opensAt(scratchStore), null, 'no deadline until a genuine answer');
H.begin(scratchStore, began);
assert.equal(H.opensAt(scratchStore), later, 'one absolute deadline, exactly 48 hours after the first answer');
H.begin(scratchStore, began + 1000);
assert.equal(H.opensAt(scratchStore), later, 're-answering never moves the deadline');
assert.equal(H.ready(scratchStore, later - 1), false);
assert.equal(H.ready(scratchStore, later), true);
assert.equal(H.resume(scratchStore, later), null, 'initial signatures are not drafts');
const stateOf = problem => H.draftStatus(problem, H.load(scratchStore, problem));
assert.ok(H.problems.every(problem => stateOf(problem) === 'new'), 'empty storage has no authored drafts');
assert.equal(H.draftStatus(depot, { draft: wrong, first: { outcome: 'passed' } }), 'draft', 'legacy receipt does not prove this source passed');
assert.equal(H.draftStatus(depot, { draft: depot.starter, passedDraft: depot.starter }), 'new', 'signature-only is not an accepted solution');

H.saveDraft(scratchStore, depot, wrong, later - 2);
H.saveDraft(scratchStore, permits, accepted, later - 2);
assert.equal(H.resume(scratchStore, later - 1), null, 'resume must respect the time gate');
assert.equal(H.resume(scratchStore, later), permits, 'equal timestamps still have an edit order');
H.finishCheck(scratchStore, permits, 'examples', accepted, later);
assert.equal(stateOf(permits), 'draft');
H.finishCheck(scratchStore, permits, 'passed', accepted, later + 1);
assert.equal(stateOf(permits), 'passed');
assert.equal(H.load(scratchStore, permits).first.outcome, 'examples', 'a later pass never rewrites the first receipt');
assert.equal(H.resume(scratchStore, later + 1), depot, 'skip the most recent draft when exactly that text passed');
H.saveDraft(scratchStore, permits, secondEdit, later + 2);
assert.equal(stateOf(permits), 'draft');
assert.equal(H.load(scratchStore, permits).passedDraft, accepted);
assert.equal(H.resume(scratchStore, later + 3), permits, 'editing an accepted solution reopens an unfinished attempt');
H.saveDraft(scratchStore, permits, accepted, later + 4);
assert.equal(stateOf(permits), 'passed');
assert.equal(H.resume(scratchStore, later + 4), depot, 'reverting to known accepted text keeps it completed');
H.saveDraft(scratchStore, depot, '  \n', later + 5);
H.saveDraft(scratchStore, tunnels, tunnels.starter + '  ', later + 5);
assert.equal(H.resume(scratchStore, later + 6), null, 'blank and signature-only text are not drafts');
assert.equal(stateOf(depot), 'new');
assert.equal(stateOf(tunnels), 'new');
const streetDraft = street.starter + 'return -1';
H.saveDraft(scratchStore, street, streetDraft, later + 7);
assert.equal(H.resume(scratchStore, later + 7), street, 'Street patrol drafts are resumable');
H.finishCheck(scratchStore, street, 'additional', streetDraft, later + 8);
assert.equal(H.load(scratchStore, street).first.outcome, 'additional');
assert.equal(H.load(scratchStore, permits).first.outcome, 'examples', 'Street patrol cannot overwrite another problem');
assert.equal(H.load(scratchStore, depot).began, began, 'Street patrol does not change the unlock');
const packingDraft = packing.starter + 'return code';
H.saveDraft(scratchStore, packing, packingDraft, later + 9);
assert.equal(H.resume(scratchStore, later + 9), packing);
H.finishCheck(scratchStore, packing, 'additional', packingDraft, later + 10);
const repaired = packing.starter + 'return code + code';
H.saveDraft(scratchStore, packing, repaired, later + 11);
H.finishCheck(scratchStore, packing, 'passed', repaired, later + 12);
assert.equal(stateOf(packing), 'passed');
assert.deepEqual({ ...H.load(scratchStore, packing).first }, { at: later + 10, outcome: 'additional' });
assert.equal(H.load(scratchStore, street).draft, streetDraft);
assert.equal(H.load(scratchStore, street).first.at, later + 8);
assert.equal(H.load(scratchStore, packing).began, null);
assert.equal(H.load(scratchStore, depot).began, began);

const serviceDraft = service.starter + 'return 0';
H.saveDraft(scratchStore, service, serviceDraft, later + 13);
assert.equal(H.resume(scratchStore, later + 13), service);
H.finishCheck(scratchStore, service, 'additional', serviceDraft, later + 14);
H.finishCheck(scratchStore, service, 'passed', service.starter + 'return len(arrivals)', later + 15);
assert.deepEqual({ ...H.load(scratchStore, service).first }, { at: later + 14, outcome: 'additional' });
assert.equal(H.load(scratchStore, street).draft, streetDraft);
assert.equal(H.load(scratchStore, packing).passedDraft, repaired);
assert.equal(H.load(scratchStore, depot).began, began);

const toolDraft = tools.starter + 'return -1';
const clockBeforeTools = scratchBucket.get('codeopolis.unaidedPython.v1');
const serviceBeforeTools = scratchBucket.get('codeopolis.unaidedPython.v1.service-windows');
H.saveDraft(scratchStore, tools, toolDraft, later + 16);
assert.equal(H.resume(scratchStore, later - 1), null, 'new draft cannot make the gate open early');
assert.equal(H.resume(scratchStore, later + 16), tools);
H.finishCheck(scratchStore, tools, 'additional', toolDraft, later + 17);
H.finishCheck(scratchStore, tools, 'passed', tools.starter + 'return 3', later + 18);
assert.deepEqual({ ...H.load(scratchStore, tools).first }, { at: later + 17, outcome: 'additional' });
assert.equal(scratchBucket.get('codeopolis.unaidedPython.v1'), clockBeforeTools);
assert.equal(scratchBucket.get('codeopolis.unaidedPython.v1.service-windows'), serviceBeforeTools);

const brokenStorage = { getItem: () => undefined, setItem() { throw new Error('quota'); } };
assert.equal(H.saveDraft(brokenStorage, depot, wrong, later), false);

// Delayed transfer is a separate local exercise, never a mission answer.
const T = window.CodeopolisApproachPractice.dispatchTransfer;
const transferBucket = new Map();
const transferStore = { getItem: k => transferBucket.get(k), setItem: (k,v) => transferBucket.set(k,v) };
const firstDispatch = 1789876500000;
assert.equal(T.load(transferStore).began, null);
assert.equal(T.begin(transferStore, 'other-scenario', firstDispatch), false);
assert.equal(T.begin(transferStore, 'dispatch-removal', firstDispatch), true);
assert.equal(T.begin(transferStore, 'dispatch-removal', firstDispatch + 300), false);
const opens = firstDispatch + 24 * 60 * 60 * 1000;
assert.equal(T.opensAt(transferStore), opens);
assert.equal(T.ready(transferStore, opens - 1), false);
assert.equal(T.choose(transferStore, T.scenario.correct, opens - 1), false);
assert.equal(T.ready(transferStore, opens), true);
assert.equal(T.choose(transferStore, 'not-a-choice', opens), false);
assert.equal(T.choose(transferStore, T.scenario.correct, opens), true);
assert.equal(T.load(transferStore).answer, T.scenario.correct);
assert.equal(T.choose(transferStore, 'bridge-pump', opens + 1), false, 'later taps cannot replace first answer');
const replay = spawnSync('python', ['-c', T.scenario.python], {encoding:'utf8'});
assert.equal(replay.status, 0, replay.stderr);
assert.equal(replay.stdout.trim(), 'Clinic Pump');
assert.equal(T.scenario.correct, 'clinic-pump');
assert.equal(T.ready(brokenStorage, opens), false);
console.log('Delayed dispatch learning: exact first-answer delay, one local answer and executable Python trace: OK');

// The true editor enhancement with a minimal DOM boundary. The editor
// simulates native setRangeText/selection; handlers and text changes are
// production code, and the dispatched input is the persistence signal.
function editorFixture(value,start,end=start,direction='none'){
  const nodes=[],handlers={},inputs=[];
  const editor={id:'editor',className:'',dataset:{},value,selectionStart:start,selectionEnd:end,selectionDirection:direction,
    matches:()=>true,parentNode:{insertBefore(bar){nodes.push(bar)}},
    addEventListener(n,f){handlers[n]=f},focus(){},
    setSelectionRange(a,b,d='none'){this.selectionStart=a;this.selectionEnd=b;this.selectionDirection=d},
    setRangeText(t,a,b,mode){this.value=this.value.slice(0,a)+t+this.value.slice(b);
      if(mode==='end')this.setSelectionRange(a+t.length,a+t.length);else if(mode==='select')this.setSelectionRange(a,a+t.length);
    },dispatchEvent(e){if(e.type==='input')inputs.push(this.value)}};
  const makeNode=()=>({className:'',classList:{add(){}},children:[],labels:{},setAttribute(k,v){this.labels[k]=v},append(...v){this.children.push(...v)},appendChild(v){this.children.push(v)},addEventListener(k,f){this[k]=f}});
  vm.runInNewContext(readFileSync('src/platform/phase43-p0-runtime.js','utf8'),{
    window:{},location:{search:''},URLSearchParams,document:{readyState:'complete',body:{},
       querySelectorAll:()=>[editor],querySelector:()=>null,createElement:makeNode},
    matchMedia:()=>({matches:false}),MutationObserver:class{observe(){}},Worker:class{},setTimeout(){},
    Event:class{constructor(type){this.type=type}}
  });
  const buttons=nodes.flatMap(n=>n.children.flatMap(v=>[v,...v.children]));
  return {editor,inputs,shiftTab:()=>handlers.keydown({key:'Tab',shiftKey:true,preventDefault(){}}),
    outdent:()=>{const b=buttons.find(x=>x.labels['aria-label']==='Outdent');assert.ok(b,'Outdent toolbar action');b.click()}};
}
{
  const a=editorFixture('    pass',6);
  a.shiftTab();assert.equal(a.editor.value,'pass');assert.equal(a.editor.selectionStart,2);
  assert.equal(a.inputs.length,1,'single-caret Shift+Tab persists via one input event');
  a.outdent();assert.equal(a.inputs.length,1,'outdenting an unindented line is a no-op');
  const b=editorFixture('    x\n        y\n    z',0,16,'backward');
  b.outdent();assert.equal(b.editor.value,'x\n    y\n    z','selected lines only (trailing newline excludes next line)');
  assert.deepEqual([b.editor.selectionStart,b.editor.selectionEnd,b.editor.selectionDirection],[0,8,'backward']);
  assert.equal(b.inputs.length,1);
  const c=editorFixture('    x',0);
  c.outdent();assert.equal(c.editor.value,'x');assert.equal(c.editor.selectionStart,0);
  assert.equal(c.inputs.length,1);
}

// A verdict belongs to the exact board and scope, not the mission's reward ledger.
const correctBoard = ['seen','loop','repeat','yes','remember','no'].reduce((d,id,index)=>M.change(dup,d,{type:'put',id,index}),M.fresh(dup));
const acceptedBoard = M.acceptedFingerprint(dup,correctBoard,'mission');
assert.ok(acceptedBoard);
assert.equal(M.acceptedFingerprint(dup,correctBoard,'library')===acceptedBoard,false);
assert.equal(M.acceptedFingerprint(dup,M.change(dup,correctBoard,{type:'move',id:'no',delta:-1}),'mission')===acceptedBoard,false);
assert.equal(M.acceptedFingerprint(dup,M.change(dup,correctBoard,{type:'indent',id:'no',delta:1}),'mission')===acceptedBoard,false);
assert.equal(M.acceptedFingerprint(dup,M.change(dup,correctBoard,{type:'remove',id:'no'}),'mission'),null);
assert.equal(M.canCelebrateAcceptance({newAcceptance:true,first:true}),true);
assert.equal(M.canCelebrateAcceptance({newAcceptance:true,first:false}),false);
assert.equal(M.canCelebrateAcceptance({newAcceptance:true,first:true,reducedMotion:true}),false);
assert.equal(M.canCelebrateAcceptance({newAcceptance:true,first:true,celebrations:false}),false);
assert.equal(M.canCelebrateAcceptance({newAcceptance:false,first:true}),false);

// Held-out transfer is separate from global scratch exposure. It is earned
// only from a verified first independent canonical stack-practice result.
{
 const U=approach.heldOutTransfer;
 assert.ok(U,'Delayed held-out Python transfer model is required');
 const at=Date.parse('2026-12-20T10:00:00Z'),iso=new Date(at).toISOString(),due=at+48*60*60*1000;
 const row={id:'valid-parens',passed:true,stage:'all',skillEvidence:'independent',at:iso};
 const state={solved:['valid-parens'],mastery:{'valid-parens':{passes:1}},history:[row],
   skillGraphEvidence:{version:1,challenges:{'valid-parens':{at:iso}}},money:25,attempts:{'valid-parens':'typed'}};
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 const coached={...state,history:[{...row,skillEvidence:'coached',approachAssisted:true}]};
 assert.equal(U.gate(coached,due),null);
 const assistedFirst={...state,mastery:{'valid-parens':{passes:2}},history:[row,{...row,at:new Date(at-1000).toISOString(),skillEvidence:'assisted',assemblyAssisted:true}]};
 assert.equal(U.gate(assistedFirst,due),null,'independent replay cannot upgrade assisted first acceptance');
 assert.equal(U.recordSource(assistedFirst,{id:'valid-parens'},row,false),false);
 assert.equal(U.gate({...state,history:[],mastery:{'valid-parens':{passes:2}}},due),null,'incomplete legacy history cannot establish first independent pass');
 assert.equal(U.recordSource(state,{id:'valid-parens'},row,true),true);
 assert.equal(U.summary(storage,coached,due).phase,'unearned');
 assert.equal(U.summary(storage,state,due-1).phase,'waiting');
 assert.equal(U.summary(storage,state,due-1).deadline,due);
 assert.equal(U.summary(storage,state,due).phase,'ready');
 assert.equal(data.size,0,'Progress evidence reads may never open or reserve a task');
 assert.equal(Object.hasOwn(U.summary(storage,state,due-1),'problem'),false);

 assert.equal(U.gate(state,due-1).ready,false);assert.equal(U.open(storage,state,due-1),null);assert.equal(data.size,0);
 assert.equal(U.gate(state,due).ready,true);
 const before=JSON.stringify(state),opened=U.open(storage,state,due);
 assert.equal(opened.openedAt,due);assert.equal(opened.first,null);assert.equal(opened.draft,U.problem.starter);
 assert.equal(U.summary(storage,state,due).phase,'draft');
 const source=U.problem.starter+'return s';
 assert.equal(U.saveDraft(storage,state,source,due),true);
 assert.equal(U.finishCheck(storage,state,'additional',source,due+1).first.outcome,'additional');
 assert.equal(U.saveDraft(storage,state,U.problem.starter+'return ""',due+2),true);
 assert.equal(U.finishCheck(storage,state,'passed',source,due+3),null,'stale draft may not record a result');
 const solved=U.problem.starter+'return ""';
 const second=U.finishCheck(storage,state,'passed',solved,due+3);
 assert.equal(second.first.outcome,'additional');assert.equal(second.first.at,due+1);assert.equal(second.passedDraft,solved);
 let progress=U.summary(storage,state,due+3);
 assert.equal(progress.phase,'checked');assert.equal(progress.first.outcome,'additional');assert.equal(progress.latest.outcome,'passed');assert.equal(progress.latest.at,due+3);assert.equal(progress.currentDraftAccepted,true);
 assert.equal(U.saveDraft(storage,state,source,due+4),true);
 progress=U.summary(storage,state,due+4);
 assert.equal(progress.latest.outcome,'passed');assert.equal(progress.currentDraftAccepted,false,'editing is not a new result');
 assert.equal(U.finishCheck(storage,state,'examples',source,due+5).first.outcome,'additional');
 progress=U.summary(storage,state,due+5);
 assert.equal(progress.latest.outcome,'examples');assert.equal(progress.latest.at,due+5);
 assert.equal(U.summary(storage,state,due+4).phase,'blocked','clock correction must not erase a later result');
 const key='codeopolis.heldOutPython.v1',old=JSON.parse(data.get(key));delete old.latest;data.set(key,JSON.stringify(old));
 const migrated=U.summary(storage,state,due+6);assert.equal(migrated.first.outcome,'additional');assert.equal(migrated.latest,null,'older passedDraft does not establish latest result chronology');
 assert.equal(migrated.latestUnknown,true);
 assert.equal(U.finishCheck(storage,state,'passed',source,due+7).first.outcome,'additional');
 assert.equal(U.summary(storage,state,due+7).latest.at,due+7);

 assert.equal(U.open(storage,state,due+10).openedAt,due);
 assert.equal(U.load(storage,{...state,solved:[]},due+10),null);assert.equal(JSON.stringify(state),before);
 assert.equal(U.load(storage,state,due-1),null,'clock rollback cannot reveal record before due');
 assert.equal(U.finishCheck(storage,state,'unavailable',solved,due+10),null);
 const task=U.problem;
 const probe=spawnSync('python3',['-c',String.raw`
import itertools,json,sys
task=json.loads(sys.argv[1])
def solve(s):
    out=[]
    for ch in s:
        if out and ch==out[-1]:out.pop()
        else:out.append(ch)
    return ''.join(out)
# Independent repeated string splicing, not a stack.
def oracle(s):
    while True:
        i=next((i for i in range(len(s)-1) if s[i]==s[i+1]),None)
        if i is None:return s
        s=s[:i]+s[i+2:]
checks=0
for n in range(8):
    for v in itertools.product('aBå🙂',repeat=n):
        s=''.join(v);assert solve(s)==oracle(s);checks+=1
for args,expected in task['public']+task['hidden']:
    s,=eval(args);assert oracle(s)==eval(expected),(s,expected)
for s,shortcut in [('abba',lambda s:s.replace('bb','')),('aaa',lambda s:''.join(ch for ch in s if s.count(ch)==1)),('aA',lambda s:'' if s.lower()[0]==s.lower()[1] else s),('abccba',lambda s:s.replace('cc','')),('aabbc',lambda s:''.join(dict.fromkeys(s)))]:
    assert shortcut(s)!=oracle(s),(s,shortcut(s),oracle(s))
print(f'Held-out adjacent-pair cancellation independent repeated-splice oracle: {checks} strings; public/hidden cases, five wrong variants')
`,JSON.stringify(task)],{encoding:'utf8'});
 assert.equal(probe.status,0,probe.stderr);console.log(probe.stdout.trim());
}

// A distinct second source may coexist with every existing stack record.
{
 const U=approach.heldOutTransfer,H=U.hash;
 assert.ok(H,'Independent Two Sum transfer track required');
 const at=Date.parse('2026-12-20T10:00:00Z'),iso=new Date(at).toISOString(),due=at+48*60*60*1000;
 const stack={id:'valid-parens',passed:true,stage:'all',skillEvidence:'independent',at:iso};
 const row={...stack,id:'two-sum'};
 const state={solved:['valid-parens','two-sum'],mastery:{'valid-parens':{passes:1},'two-sum':{passes:1}},history:[row,stack],
  skillGraphEvidence:{version:1,challenges:{'valid-parens':{at:iso},'two-sum':{at:iso}}}};
 const data=new Map(),store={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(H.gate({...state,history:[{...row,skillEvidence:'assisted',assemblyAssisted:true},stack]},due),null);
 assert.equal(H.gate({...state,history:[row,{...row,at:new Date(at-1).toISOString(),skillEvidence:'coached',approachAssisted:true},stack],mastery:{'two-sum':{passes:2}}},due),null);
 assert.equal(H.gate({...state,history:[]},due),null);
 assert.equal(H.recordSource(state,{id:'two-sum'},{...row,skillEvidence:'assisted',assemblyAssisted:true},true),false);
 assert.equal(H.recordSource(state,{id:'two-sum'},row,false),false);
 assert.equal(H.gate(state,due-1).ready,false);assert.equal(H.open(store,state,due-1),null);
 assert.equal(U.recordSource(state,{id:'valid-parens'},stack,true),true);
 assert.equal(U.recordSource(state,{id:'two-sum'},row,true),true);
 assert.equal(state.heldOutPythonSource.at,iso);assert.equal(state.heldOutPythonTwoSumSource.at,iso);
 assert.equal(H.summary(store,state,due).phase,'ready');assert.equal(data.size,0);
 const before=JSON.stringify(state),s=U.open(store,state,due),h=H.open(store,state,due);
 assert.notEqual(h.draft,s.draft);assert.equal(data.size,2);
 const a=s.draft+'return s',b=h.draft+'return 0',c=h.draft+'return 1';
 assert.equal(U.saveDraft(store,state,a,due),true);assert.equal(H.saveDraft(store,state,b,due),true);
 const stackReceipt=U.finishCheck(store,state,'passed',a,due);
 assert.equal(H.finishCheck(store,state,'additional',b,due).first.outcome,'additional');
 assert.equal(H.saveDraft(store,state,c,due+1),true);
 assert.equal(H.finishCheck(store,state,'passed',b,due+1),null);
 assert.equal(H.finishCheck(store,state,'unavailable',c,due+1),null);
 const result=H.finishCheck(store,state,'passed',c,due+1);
 assert.equal(result.first.outcome,'additional');assert.equal(result.latest.outcome,'passed');
 assert.equal(H.load(store,state,due+1).draft,c);assert.deepEqual(U.load(store,state,due+1),stackReceipt);
 assert.equal(H.summary(store,state,due).phase,'blocked');
 assert.equal(H.summary(store,state,due+1).phase,'checked');
 assert.equal(H.load(store,{...state,solved:['valid-parens']},due+1),null);
 assert.equal(JSON.stringify(state),before);
 const probe=spawnSync('python3',['-c',String.raw`
import itertools,json,sys
task=json.loads(sys.argv[1])
def solve(nums,target):
    counts={}
    total=0
    for x in nums:
        total+=counts.get(target-x,0)
        counts[x]=counts.get(x,0)+1
    return total
def oracle(nums,target):
    return sum(x+y==target for i,x in enumerate(nums) for y in nums[i+1:])
checks=0
for n in range(7):
    for a in itertools.product(range(-2,3),repeat=n):
        for t in range(-4,5):
            assert solve(a,t)==oracle(a,t);checks+=1
for args,expected in task['public']+task['hidden']:
    a,t=eval(args);assert oracle(a,t)==eval(expected)
assert oracle([1,1,4,4],5)==4
assert oracle([0,0,0],0)==3
assert oracle([-2,2,-2,2],0)==4
assert oracle([3],6)==0
assert oracle([2,3,2,3],5)==4
def distinct_only(a,t):
    return sum(x<t-x and t-x in set(a) for x in set(a))
def single_pair(a,t):
    return int(any(x+y==t for i,x in enumerate(a) for y in a[i+1:]))
def self_and_double(a,t):
    return sum(x+y==t for x in a for y in a)
def set_seen(a,t):
    seen=set();n=0
    for x in a:
        n+=t-x in seen;seen.add(x)
    return n
for a,t,wrong in [([1,1,4,4],5,distinct_only),([0,0,0],0,single_pair),([3],6,self_and_double),([-2,2,-2,2],0,set_seen)]:
    assert wrong(a,t)!=oracle(a,t)
print(f'Held-out all target index pairs: {checks} brute pair comparisons; duplicate multiplicity, equality, negatives, no self-pair, all public and hidden cases')
`,JSON.stringify(H.problem)],{encoding:'utf8'});
 assert.equal(probe.status,0,probe.stderr);console.log(probe.stdout.trim());
}

// Third actual source: sorted inclusive range is not returning a search index.
{
 const U=approach.heldOutTransfer,B=U.boundary;
 assert.ok(B,'Independent Binary Search transfer track required');
 const at=Date.parse('2026-12-21T10:00:00Z'),iso=new Date(at).toISOString(),due=at+48*60*60*1000;
 const stack={id:'valid-parens',passed:true,stage:'all',skillEvidence:'independent',at:iso},hash={...stack,id:'two-sum'},row={...stack,id:'binary-search'};
 const state={solved:[stack.id,hash.id,row.id],mastery:Object.fromEntries([stack,hash,row].map(r=>[r.id,{passes:1}])),
   history:[row,hash,stack],skillGraphEvidence:{version:1,challenges:Object.fromEntries([stack,hash,row].map(r=>[r.id,{at:iso}]))}};
 const data=new Map(),store={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(B.gate({...state,history:[{...row,skillEvidence:'coached',approachAssisted:true},hash,stack]},due),null);
 assert.equal(B.gate({...state,history:[row,{...row,at:new Date(at-1).toISOString(),skillEvidence:'assisted',assemblyAssisted:true},hash,stack],mastery:{'binary-search':{passes:2}}},due),null);
 assert.equal(B.gate({...state,history:[]},due),null);
 assert.equal(B.recordSource(state,{id:row.id},row,false),false);
 assert.equal(B.recordSource(state,{id:row.id},{...row,skillEvidence:'assisted'},true),false);
 assert.equal(B.gate(state,due-1).ready,false);assert.equal(B.open(store,state,due-1),null);
 assert.equal(Object.hasOwn(B.summary(store,state,due-1),'problem'),false);
 for(const r of [stack,hash,row])assert.equal(U.recordSource(state,{id:r.id},r,true),true);
 assert.equal(state.heldOutPythonBinarySearchSource.at,iso);
 assert.equal(B.summary(store,state,due).phase,'ready');assert.equal(data.size,0);
 const before=JSON.stringify(state);
 for(const track of [U,U.hash]){
   const draft=track.open(store,state,due).draft+'return 0';track.saveDraft(store,state,draft,due);
   assert.equal(track.finishCheck(store,state,'additional',draft,due).first.outcome,'additional');
 }
 const prior=new Map(data),opened=B.open(store,state,due);
 assert.equal(data.size,3);assert.equal(opened.draft,B.problem.starter);
 const wrong=opened.draft+'return 0',right=opened.draft+'return 1';
 assert.equal(B.saveDraft(store,state,wrong,due),true);
 assert.equal(B.finishCheck(store,state,'additional',wrong,due).first.outcome,'additional');
 assert.equal(B.saveDraft(store,state,right,due+1),true);
 assert.equal(B.finishCheck(store,state,'passed',wrong,due+1),null);
 assert.equal(B.finishCheck(store,state,'unavailable',right,due+1),null);
 const result=B.finishCheck(store,state,'passed',right,due+1);
 assert.equal(result.first.outcome,'additional');assert.equal(result.latest.outcome,'passed');
 assert.equal(B.summary(store,state,due).phase,'blocked');assert.equal(B.summary(store,state,due+1).currentDraftAccepted,true);
 assert.equal(B.load(store,{...state,solved:[stack.id,hash.id]},due+1),null);
 for(const [k,v] of prior)assert.equal(data.get(k),v,'older track bytes cannot change');
 assert.equal(JSON.stringify(state),before);
 const probe=spawnSync('python3',['-c',String.raw`
import itertools,json,sys
from bisect import bisect_left,bisect_right
task=json.loads(sys.argv[1])
def solve(a,lo,hi):
    return 0 if lo>hi else bisect_right(a,hi)-bisect_left(a,lo)
def oracle(a,lo,hi):
    return sum(lo<=v<=hi for v in a)
checks=0
for n in range(9):
    for values in itertools.combinations_with_replacement(range(-3,4), n):
        a=list(values)
        for lo in range(-4,5):
            for hi in range(-4,5):
                original=a[:];assert solve(a,lo,hi)==oracle(a,lo,hi) and a==original;checks+=1
for args,want in task['public']+task['hidden']:
    a,lo,hi=eval(args);assert oracle(a,lo,hi)==eval(want)
for a,lo,hi,wrong in [
 ([0,1,1,1,3],0,1,lambda a,l,h:bisect_left(a,h)-bisect_left(a,l)+int(h in a)),
 ([-2,-2,0,2],-2,2,lambda a,l,h:bisect_right(a,h)-bisect_right(a,l)),
 ([0,1,2],2,0,lambda a,l,h:bisect_right(a,h)-bisect_left(a,l)),
 ([1,1,1],1,1,lambda a,l,h:len(set(v for v in a if l<=v<=h))),
 ([],0,0,lambda a,l,h:bisect_left(a,h)-bisect_left(a,l)+1)]:
    assert wrong(a,lo,hi)!=oracle(a,lo,hi)
print(f'Held-out inclusive sorted range: {checks} brute count comparisons; duplicate endpoints, equal/reversed bounds, extremes, unchanged input, five wrong variants')
`,JSON.stringify(B.problem)],{encoding:'utf8'});
 assert.equal(probe.status,0,probe.stderr);console.log(probe.stdout.trim());
}

// Targeted operation recall is separate from the mission and mixed/scratch
// evidence; an immediate retry cannot erase its genuine earlier miss.
const missed=window.CodeopolisApproachPractice.missedOperations;
assert.ok(missed,'missed concrete operations need durable delayed practice');
const operationStorage=new Map([['unrelated','untouched']]);
const os={getItem:k=>operationStorage.get(k)??null,setItem:(k,v)=>operationStorage.set(k,v)};
const missedAt=1789876500000,reviewAt=missedAt+86400000;
assert.equal(missed.noteMiss(os,'dictionary','order','check-first',missedAt),false);
assert.equal(missed.noteMiss(os,'dictionary','order','not-a-choice',missedAt),false);
assert.equal(missed.noteMiss(os,'not-a-drill','order','store-first',missedAt),false);
assert.equal(missed.noteMiss(os,'dictionary','order','store-first',missedAt),true);
const card=missed.cards.find(c=>c.mode==='dictionary'&&c.step==='order');
assert.ok(card);
assert.equal(missed.noteMiss(os,'dictionary','order','store-first',missedAt+100),false);
assert.equal(missed.noteMiss(os,'dictionary','order','check-first',missedAt+200),false);
assert.equal(missed.load(os,card.id).sourceAt,missedAt);
assert.equal(missed.rows(os,reviewAt-1)[0].status,'waiting');
assert.deepEqual(plain(missed.summary(os,reviewAt-1)),{dueCount:0,next:null,opensAt:reviewAt});
assert.equal(missed.choose(os,card.id,card.correct,false,reviewAt-1),false);
assert.equal(missed.rows(os,reviewAt)[0].status,'ready');
assert.deepEqual(plain(missed.summary(os,reviewAt)),{dueCount:1,next:{id:card.id,title:card.title},opensAt:null});
const wrongRecall=card.choices.find(c=>c[0]!==card.correct)[0];
assert.equal(missed.choose(os,card.id,wrongRecall,false,reviewAt),true);
const firstRecall=plain(missed.load(os,card.id).first);
assert.equal(missed.choose(os,card.id,card.correct,false,reviewAt+1),false);
assert.equal(missed.choose(os,card.id,card.correct,true,reviewAt+1),true);
assert.deepEqual(plain(missed.load(os,card.id).first),firstRecall);
assert.equal(missed.load(os,card.id).latest.answer,card.correct);
assert.equal(missed.rows(os,reviewAt+1)[0].status,'reviewed');
assert.deepEqual(plain(missed.summary(os,reviewAt+1)),{dueCount:0,next:null,opensAt:null});
assert.equal(missed.choose(os,card.id,wrongRecall,true,reviewAt-1),false,'clock rollback cannot invent evidence');
assert.equal(operationStorage.get('unrelated'),'untouched');
const firstRaw=operationStorage.get(missed.keyFor(card.id));
assert.equal(missed.noteMiss(os,'stack','pop','oldest',missedAt+123),true);
assert.equal(operationStorage.get(missed.keyFor(card.id)),firstRaw,'distinct card preserves earlier record bytes');
const stackCard=missed.cards.find(c=>c.mode==='stack'&&c.step==='pop');
assert.deepEqual(plain(missed.summary(os,reviewAt+122)),{dueCount:0,next:null,opensAt:reviewAt+123});
assert.deepEqual(plain(missed.summary(os,reviewAt+123)),{dueCount:1,next:{id:stackCard.id,title:stackCard.title},opensAt:null});
assert.equal(missed.choose(os,card.id,'invalid',true,reviewAt+2),false);
assert.equal(missed.noteMiss(brokenStorage,'stack','push','push',missedAt),false);
const badCard=missed.cards.find(c=>c.mode==='stack'&&c.step==='push');
operationStorage.set(missed.keyFor(badCard.id),'unreadable');
assert.equal(missed.load(os,badCard.id),null);
assert.equal(missed.noteMiss(os,'stack','push','push',missedAt),false,'Do not silently replace an unreadable prior record');
assert.equal(operationStorage.get(missed.keyFor(badCard.id)),'unreadable');

// Append-only exact source mapping; legacy per-card storage remains unchanged.
const originalIds=['stack-push','stack-pop','dictionary-lookup','dictionary-order','set-remember','queue-dequeue','recursion-base','recursion-combine'];
const newSources=[
 ['minimum','smaller','minimumOps','discard-mid','keep-mid','0 2 2'],
 ['lastStone','negate','lastStoneOps','positive-copy','negative-copy','11 8 3'],
 ['lastStone','heapify','lastStoneOps','assign-heapify','heapify-copy','None -11'],
 ['containerWater','move','containerOps','move-taller','move-shorter','1 3 12'],
 ['window','shrink','windowOps','shrink-if','shrink-while','2 False 2'],
 ['uniquePaths','combine','pathsOps','overwrite','add-above-left','[1, 5, 15]'],
 ['oranges','wave','orangesOps','unbounded-wave','fixed-wave','[12, 15]']
];
assert.deepEqual(plain(missed.cards.slice(0,8).map(c=>c.id)),originalIds);
assert.equal(missed.cards.length,originalIds.length+newSources.length);
const oldBytes=new Map(operationStorage);
const expansionTime=reviewAt+10000;
for(const [index,[mode,step,model,wrong,correct,output]] of newSources.entries()){
  const c=missed.sourceCard(mode,step),id=mode+'-'+step,at=expansionTime+index*1000;
  assert.ok(c,id);assert.equal(c.id,id);assert.equal(c.model,window.CodeopolisApproachPractice[model]);
  const source=c.model.steps.find(s=>s.id===step);
  assert.equal(source.correct,correct);assert.ok(source.choices.some(ch=>ch[0]===wrong));
  assert.notEqual(c.before,source.before);assert.equal(c.choices.find(q=>q[0]===c.correct)[1],output);
  assert.equal(missed.noteMiss(os,mode,step,correct,at-1),false);
  assert.equal(missed.noteMiss(os,mode,step,'incorrect-unlisted',at-1),false);
  assert.equal(missed.noteMiss(os,mode,step,wrong,at),true);
  const sourceBytes=operationStorage.get(missed.keyFor(id));
  assert.equal(missed.noteMiss(os,mode,step,correct,at+1),false);
  assert.equal(missed.choose(os,id,c.correct,false,at+86400000-1),false);
  assert.equal(operationStorage.get(missed.keyFor(id)),sourceBytes);
}
for(const [k,v] of oldBytes)assert.equal(operationStorage.get(k),v,'Legacy record bytes were touched');
const allDue=expansionTime+86400000+6000;
assert.equal(missed.summary(os,allDue).dueCount,8,'one older Stack record plus seven separate new operations');
assert.equal(missed.summary(os,allDue).next.id,'stack-pop','oldest exact due record first');
assert.equal(missed.choose(os,'stack-pop',stackCard.correct,false,allDue),true);
for(const [mode,step] of newSources){
  const c=missed.sourceCard(mode,step);assert.equal(missed.summary(os,allDue).next.id,c.id);
  const incorrect=c.choices.find(choice=>choice[0]!==c.correct)[0];
  assert.equal(missed.choose(os,c.id,incorrect,false,allDue),true);
  const first=plain(missed.load(os,c.id).first);
  assert.equal(missed.choose(os,c.id,c.correct,false,allDue+1),false);
  assert.equal(missed.choose(os,c.id,c.correct,true,allDue+1),true);
  assert.deepEqual(plain(missed.load(os,c.id).first),first);
  assert.equal(missed.load(os,c.id).latest.answer,c.correct);
}
assert.deepEqual(plain(missed.summary(os,allDue+1)),{dueCount:0,next:null,opensAt:null});
assert.equal(operationStorage.get(missed.keyFor(card.id)),firstRaw,'old reviewed Dictionary bytes remained unchanged throughout');
for(const c of missed.cards){
  const result=spawnSync('python',['-c',c.before],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout.trim(),c.choices.find(q=>q[0]===c.correct)[1],c.id);
  assert.equal(new Set(c.choices.map(q=>q[1])).size,c.choices.length);
}
console.log('Missed Python operation recall: exact day gate, genuine wrong-only trigger, immutable first/latest, isolated card bytes and executable prediction snippets: OK');

// Anytime practice is separate from the due record and uses one novel trace
// for each real source-specific operation. No state/storage is supplied.
const freePractice=window.CodeopolisApproachPractice.anytimeOperations;
assert.ok(freePractice,'Learn must expose Python practice without an earlier miss');
const lookupSources=['list-enumerate','list-index-map','list-prior-index','list-seen-set','list-frequency'];
assert.deepEqual(plain(freePractice.round('list-lookups').map(c=>c.source)),lookupSources);
assert.equal(freePractice.variants.length,20);
assert.deepEqual(plain(freePractice.variants.map(v=>v.source).sort()),plain([...missed.cards.map(c=>c.id),...lookupSources].sort()));
const grouped=freePractice.topics.flatMap(t=>freePractice.round(t.id).map(v=>v.source));
assert.deepEqual(plain(grouped.slice().sort()),plain([...missed.cards.map(c=>c.id),...lookupSources].sort()));
const mixed=freePractice.round('mixed');
assert.equal(mixed.length,20);assert.equal(new Set(mixed.map(v=>v.source)).size,20);
assert.ok(mixed.slice(0,freePractice.topics.length).every((v,i,a)=>a.findIndex(w=>w.topic===v.topic)===i),'interleave distinct topic families before returning to a family');
assert.deepEqual(plain(freePractice.round('not-a-topic')),[]);
const practiceBytes=new Map(operationStorage);
for(const v of mixed){
  const old=missed.cards.find(c=>c.id===v.source),expected=v.choices.find(c=>c[0]===v.correct);
  assert.ok((old||lookupSources.includes(v.source))&&expected&&v.choices.length===3&&v.title&&v.before);
  if(old){assert.notEqual(v.before,old.before,'No exact due prediction exposed in free practice');
    assert.notEqual(expected[1],old.choices.find(c=>c[0]===old.correct)[1],'distinct actual output');}
  assert.equal(new Set(v.choices.map(c=>c[0])).size,3);
  assert.equal(new Set(v.choices.map(c=>c[1])).size,3);
  assert.ok(v.choices.every(c=>c[2].length>=20),'each choice gives actual Python explanation');
  const result=spawnSync('python',['-c',v.before],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),expected[1],v.source);
}
assert.deepEqual(operationStorage,practiceBytes,'Free registry never changes scheduled recall evidence');
console.log('Anytime Python Practice: 15 source-mapped plus 5 list-lookup executable snippets, interleaved mixed + eight complete topic families, exact output and unchanged due bytes: OK');

// Complete code: separate fixed templates; never evaluate submitted text.
const completion=window.CodeopolisApproachPractice.completionOperations;
assert.ok(completion,'Learn needs optional typed Python completion');
assert.equal(completion.variants.length,20);
assert.deepEqual(plain(completion.round('list-lookups').map(c=>c.source)),lookupSources);
assert.deepEqual(plain(completion.variants.map(c=>c.source).sort()),plain([...missed.cards.map(c=>c.id),...lookupSources].sort()));
for(const c of completion.round('mixed')){
  assert.equal(c.before.split('___').length,2,c.source);
  assert.notEqual(c.before,freePractice.variants.find(v=>v.source===c.source).before);
  assert.ok(c.goal.length>15&&c.explanation.length>20&&c.choices.length===3);
  for(const code of c.accepted){
    assert.equal(completion.check(c,code).correct,true,c.source);
    assert.equal(completion.check(c,'  '+code+'  ').correct,true,c.source);
    const r=spawnSync('python',['-c',c.before.replace('___',code)],{encoding:'utf8'});
    assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),c.output,c.source);
  }
  for(const wrong of c.choices.filter(o=>!c.accepted.includes(o[0]))){
    assert.equal(completion.check(c,wrong[0]).correct,false,c.source);
    const r=spawnSync('python',['-c',c.before.replace('___',wrong[0])],{encoding:'utf8'});
    assert.ok(r.status!==0||r.stdout.trim()!==c.output,'Misconception must change behavior: '+c.source+' '+wrong[0]);
  }
  assert.equal(completion.check(c,'__import__("os").system("echo nope")').correct,false);
  assert.equal(completion.check(c,c.accepted[0]+'\nprint(88)').correct,false);
}
// Run the actual five reference operations on bounded varied inputs, not
// just the displayed examples. Linear scans are an independent oracle for
// latest index, previous occurrence (None vs 0), membership and counts.
const lookupCases=[[]];
for(let n=1;n<=6;n++){const extend=(a)=>{if(a.length===n){lookupCases.push(a);return;}for(const x of [-1,0,1])extend([...a,x]);};extend([]);}
const templates=completion.round('list-lookups').map(c=>{
  let source=c.before.replace('___',c.accepted[0]).replace(/^nums = .*\n/,'nums = list(input_nums)\n');
  if(c.source==='list-enumerate')source=source.replace('for i, value','pairs = []\nfor i, value').replace('print(i, value)','pairs.append([i, value])')+'\nresult = pairs';
  else source=source.replace(/print\(.*\)$/,({ 'list-index-map':'result = positions',
    'list-prior-index':'result = earlier','list-seen-set':'result = sorted(seen)','list-frequency':'result = counts'})[c.source]);
  return source;
});
const lookupExecution=spawnSync('python',['-c',`import json,sys
payload=json.load(sys.stdin)
programs=[compile(s,"lookup","exec") for s in payload["templates"]]
out=[]
for a in payload["cases"]:
    row=[]
    for p in programs:
        scope={"input_nums":a}
        exec(p,scope)
        assert scope["nums"] == a
        row.append(scope["result"])
    out.append(row)
print(json.dumps(out))`],{input:JSON.stringify({templates,cases:lookupCases}),encoding:'utf8',maxBuffer:8*1024*1024});
assert.equal(lookupExecution.status,0,lookupExecution.stderr);
const lookupOracle=lookupCases.map(a=>{
  const pairs=[],latest={},previous=[],counts={},unique=[];
  for(let i=0;i<a.length;i++){
    const x=a[i];pairs.push([i,x]);let old=null;
    for(let j=i-1;j>=0;j--)if(a[j]===x){old=j;break;}
    previous.push(old);
    if(!unique.includes(x))unique.push(x);
    latest[x]=i;
    counts[x]=a.filter(y=>y===x).length;
  }
  return [pairs,latest,previous,unique.sort((x,y)=>x-y),counts];
});
assert.deepEqual(JSON.parse(lookupExecution.stdout),lookupOracle);
console.log('List-to-lookup: '+lookupCases.length+' bounded arrays × five actual reference operations; independent linear previous-index oracle including zero, repeated/negative/empty, original list preserved: OK');
assert.deepEqual(operationStorage,practiceBytes,'Completion never changes scheduled evidence');
console.log('Complete the code: 20 distinct operation templates, executable reference/equivalent/wrong-form oracle, pure bounded checker: OK');

// Match requirement to structure without revealing the code before answering.
const match=window.CodeopolisApproachPractice.structureOperations;
assert.ok(match,'Anytime practice must support need→structure selection');
assert.equal(match.variants.length,9);assert.equal(match.topics.length,6);
assert.equal(new Set(match.round('mixed').map(c=>c.source)).size,9);
assert.deepEqual(plain(match.topics.flatMap(t=>match.round(t.id).map(c=>c.source)).sort()),plain(match.variants.map(c=>c.source).sort()));
assert.equal(match.round('bogus').length,0);
for(const c of match.variants){
  assert.ok(c.goal.length>40&&c.explanation.length>25&&c.choices.length===3);
  assert.equal(new Set(c.choices.map(x=>x[0])).size,3);
  assert.ok(c.choices.every(x=>x[1].length>20));
  for(const answer of c.accepted)assert.equal(match.check(c,' '+answer.toUpperCase()+' ').correct,true,c.source);
  for(const [answer] of c.choices.filter(x=>!c.accepted.includes(x[0])))assert.equal(match.check(c,answer).correct,false,c.source);
  assert.equal(match.check(c,'__import__("os").system("echo nope")').correct,false);
  const r=spawnSync('python',['-c',c.before],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim(),c.output,c.source);
}
assert.deepEqual(operationStorage,practiceBytes,'Structure matching never changes scheduled evidence');
console.log('Structure matching: nine novel concrete needs, six topic groups, bounded typed aliases, plausible distractors, executable examples: OK');

// Strategy selection is separate from the nine data-structure cards and sampler.
const strategy=window.CodeopolisApproachPractice.strategyOperations;
assert.ok(strategy,'Match needs independent constraint-to-strategy practice');
const strategyOracle={
  'strategy-sorted-pair':['eliminate','2 4'],
  'strategy-positive-window':['shrink','2'],
  'strategy-signed-window':['keep-prefix','2'],
  'strategy-monotone':['first-true','8'],
  'strategy-shortest-road':['fifo-layers','2'],
  'strategy-reuse-state':['reuse','5']
};
assert.deepEqual(plain(strategy.round('mixed').map(c=>c.source)),Object.keys(strategyOracle));
assert.deepEqual(plain(strategy.topics.flatMap(t=>strategy.round(t.id).map(c=>c.source)).sort()),Object.keys(strategyOracle).sort());
assert.equal(strategy.round('unknown').length,0);
for(const c of strategy.variants){
  const [rule,output]=strategyOracle[c.source];
  assert.equal(c.checkpoints.length,2);
  assert.equal(c.checkpoints[0].marker,'Invariant');
  assert.equal(c.checkpoints[1].marker,'Counterexample');
  assert.equal(c.checkpoints[0].correct,rule);
  for(const q of c.checkpoints){
    assert.ok(q.prompt.length>25&&q.choices.length===3);
    assert.equal(new Set(q.choices.map(x=>x[0])).size,3);
    assert.equal(q.choices.filter(x=>x[0]===q.correct).length,1);
    assert.ok(q.choices.every(x=>x[2].length>22));
  }
  assert.equal(c.checkpoints[1].choices.find(x=>x[0]===c.checkpoints[1].correct)[1],output,c.source);
  assert.ok(!c.before.includes('def solve')&&!c.before.includes('print('));
  const actual=spawnSync('python',['-c',c.before+'\n'+c.example],{encoding:'utf8'});
  assert.equal(actual.status,0,actual.stderr);assert.equal(actual.stdout.trim(),output,c.source);
}
// A genuinely independent brute oracle for each shown input, with explicitly
// discriminating wrong strategies rather than only matching prewritten text.
const contrast=spawnSync('python',['-c',`from itertools import combinations, product
from collections import deque
# All pairs vs contiguous windows; all runs vs unsafe signed shrinking.
assert [(a,b) for a,b in combinations([1,2,4,8],2) if a+b==6]==[(2,4)]
def runs(a, pred):
    return [(i,j) for i in range(len(a)) for j in range(i+1,len(a)+1) if pred(sum(a[i:j]))]
assert min(j-i for i,j in runs([2,3,1],lambda s:s>=5))==2
assert runs([4,-3,5],lambda s:s==1)==[(0,2)]
def naive(a,target):
    l,total=0,0
    for r,x in enumerate(a):
        total+=x
        while l<=r and total>target:
            total-=a[l];l+=1
        if l<=r and total==target:return True
    return False
assert not naive([4,-3,5],1)
# Enumerate all contiguous split points, not the greedy capacity predicate.
a=[2,6,4]
assert min(max(sum(a[:i]),sum(a[i:])) for i in range(1,len(a)))==8
# Enumerate simple routes independently, in DFS order.
g={'A':['B','C'],'B':['D'],'D':['E'],'C':['E'],'E':[]}
def paths(path):
    if path[-1]=='E':return [path]
    return [p for n in g[path[-1]] if n not in path for p in paths(path+[n])]
p=paths(['A']);assert len(p[0])-1==3 and min(len(x)-1 for x in p)==2
# Enumerate full sequences independent of the DP recurrence.
assert sum(sum(seq)==4 for n in range(1,5) for seq in product((1,2),repeat=n))==5
`],{encoding:'utf8'});
assert.equal(contrast.status,0,contrast.stderr);
assert.deepEqual(operationStorage,practiceBytes,'Strategy practice never changes scheduled evidence');
console.log('Strategy match: six novel concrete situations, invariant and independently checked Python counterexample: OK');

// Debug the complete flawed program: actual Python executes original and
// every single-line candidate; only the intended repair meets the contract.
const debugging=window.CodeopolisApproachPractice.debuggingOperations;
assert.ok(debugging,'Learn needs independent one-line debugging cards');
assert.equal(debugging.variants.length,8);assert.equal(debugging.topics.length,4);
assert.equal(new Set(debugging.round('mixed').map(c=>c.source)).size,8);
assert.deepEqual(plain(debugging.topics.flatMap(t=>debugging.round(t.id).map(c=>c.source)).sort()),plain(debugging.variants.map(c=>c.source).sort()));
assert.equal(debugging.round('bogus').length,0);
for(const c of debugging.variants){
  assert.ok(c.goal.length>30&&c.choices.length===3&&c.brokenOutput!==c.output);
  assert.equal(new Set(c.choices.map(x=>x[0])).size,3);
  const original=spawnSync('python',['-c',c.before],{encoding:'utf8'});
  assert.equal(original.status,0,original.stderr);assert.equal(original.stdout.trim(),c.brokenOutput,c.source);
  for(const [id,label,feedback] of c.choices){
    assert.ok(label.includes('Line ')&&feedback.length>25);
    const repaired=debugging.repair(c,id);
    assert.ok(repaired&&repaired.split('\n').length===c.before.split('\n').length);
    assert.equal(repaired.split('\n').filter((line,i)=>line!==c.before.split('\n')[i]).length,1,c.source+' '+id);
    const execution=spawnSync('python',['-c',repaired],{encoding:'utf8'});
    assert.equal(execution.status,0,execution.stderr);
    if(id===c.correct)assert.equal(execution.stdout.trim(),c.output,c.source);
    else assert.notEqual(execution.stdout.trim(),c.output,c.source+' misleading wrong repair '+id);
  }
  assert.equal(debugging.repair(c,'arbitrary-code'),null);
}
assert.deepEqual(operationStorage,practiceBytes,'Debugging cards never mutate due evidence');
console.log('Debug the code: eight distinct full faulty Python examples, actual wrong and correct output, every one-line candidate executed and isolated: OK');

// Trace internal state, not a final-output prediction. Python independently
// instruments the listed checkpoints in actual snippets, no runtime user exec.
const tracing=window.CodeopolisApproachPractice.traceOperations;
assert.ok(tracing,'Learn needs multi-checkpoint code tracing');
assert.deepEqual(plain(tracing.variants.map(c=>c.source)),['trace-counts','trace-stack','trace-binary','trace-pointers','trace-recursion','trace-dp','trace-bfs','trace-heap']);
assert.equal(tracing.variants.length,8);
assert.equal(tracing.topics.length,4);
assert.deepEqual(plain(tracing.round('frontier-priority').map(c=>c.source)),['trace-bfs','trace-heap']);
assert.equal(new Set(tracing.round('mixed').map(c=>c.source)).size,8);
assert.deepEqual(plain(tracing.topics.flatMap(t=>tracing.round(t.id).map(c=>c.source)).sort()),plain(tracing.variants.map(c=>c.source).sort()));
assert.equal(tracing.round('bogus').length,0);
for(const c of tracing.variants){
  assert.equal(c.checkpoints.length,3);
  assert.equal(new Set(c.checkpoints.map(s=>s.line)).size,3);
  const lines=c.before.split('\n');
  for(const s of c.checkpoints){
    assert.ok(s.line>0&&s.line<=lines.length&&s.prompt.length>20&&s.choices.length===3);
    assert.equal(new Set(s.choices.map(x=>x[0])).size,3);
    assert.equal(new Set(s.choices.map(x=>x[1])).size,3);
    assert.ok(s.choices.every(x=>x[2].length>15));
    const marked=lines.slice(), original=marked[s.line-1];
    assert.ok(original.includes('# '+s.marker), c.source+' checkpoint location');
    marked[s.line-1]=original.replace('# '+s.marker,'print(repr('+s.expression+'))');
    const actual=spawnSync('python',['-c',marked.join('\n')],{encoding:'utf8'});
    assert.equal(actual.status,0,actual.stderr);
    assert.equal(actual.stdout.trim(),s.choices.find(x=>x[0]===s.correct)[1],c.source+' '+s.marker);
  }
}
// Confirm misconceptions independently using real altered Python, not just
// a different answer key. Shared neighbor D and unequal heap siblings matter.
const bfsTrace=tracing.variants.find(c=>c.source==='trace-bfs'),heapTrace=tracing.variants.find(c=>c.source==='trace-heap');
function traceProbe(card,marker,edit){
  const q=card.checkpoints.find(s=>s.marker===marker);
  const source=card.before.replace('# '+marker,'print(repr('+q.expression+'))');
  const actual=spawnSync('python',['-c',edit(source)],{encoding:'utf8'});
  assert.equal(actual.status,0,actual.stderr);
  return actual.stdout.trim();
}
assert.equal(traceProbe(bfsTrace,'B',s=>s.replace('q.popleft()','q.pop()')),"('C', ['B', 'D'], True)");
const lateMark=s=>s.replace('node = q.popleft()','node = q.popleft()\n    seen.add(node)').replace('            seen.add(nxt)\n','');
assert.equal(traceProbe(bfsTrace,'B',lateMark),"('B', ['C', 'D'], False)");
assert.equal(traceProbe(bfsTrace,'C',lateMark),"('C', ['D', 'D'])");
assert.equal(traceProbe(heapTrace,'A',s=>s.replace('heap = [2, 7, 4]','heap = [2, 4, 7]')),'(2, True)');
assert.equal(traceProbe(heapTrace,'B',s=>s.replace('heapq.heappush(heap, 1)','heapq.heapreplace(heap, 1)')),'(1, 3)');
assert.equal(traceProbe(heapTrace,'C',s=>s.replace('removed = heapq.heappop(heap)','removed = heap[0]')),'(1, 1, [1, 2, 4, 7])');
assert.deepEqual(operationStorage,practiceBytes,'Tracing must never mutate scheduled evidence');
console.log('Code tracing: eight novel snippets, 24 independently executed intermediate checkpoints and six verified misconception counterexamples: OK');

// Scale counted Python work first, then generalize. Execute the fixed
// snippets independently; the oracle does not read the answer choices.
const scaling=window.CodeopolisApproachPractice.scalingOperations;
assert.ok(scaling,'Learn needs concrete counted-work scaling practice');
const workOracle={
  'scale-scan':n=>n,
  'scale-sequential':n=>2*n,
  'scale-nested':n=>n*n,
  'scale-triangular':n=>n*(n+1)/2,
  'scale-halving':n=>n<=1?0:Math.floor(Math.log2(n)),
  'scale-dictionary':n=>[n,1]
};
const bounds={'scale-scan':'linear','scale-sequential':'linear','scale-nested':'quadratic',
  'scale-triangular':'quadratic','scale-halving':'logarithmic','scale-dictionary':'average-lookup-linear-build'};
assert.deepEqual(plain(scaling.variants.map(c=>c.source)),Object.keys(workOracle));
assert.equal(scaling.topics.length,3);
assert.deepEqual(plain(scaling.topics.flatMap(t=>scaling.round(t.id).map(c=>c.source)).sort()),Object.keys(workOracle).sort());
assert.equal(scaling.round('mixed').length,6);assert.equal(scaling.round('unknown').length,0);
const samples=[0,1,2,3,4,7,8,15,16,17,32,63,64,65,129];
for(const c of scaling.variants){
  assert.equal(c.checkpoints.length,2);assert.equal(c.checkpoints[0].marker,'Count');assert.equal(c.checkpoints[1].marker,'Growth');
  for(const q of c.checkpoints){assert.equal(q.choices.length,3);assert.equal(new Set(q.choices.map(x=>x[0])).size,3);
    assert.equal(new Set(q.choices.map(x=>x[1])).size,3);assert.ok(q.prompt.length>20&&q.choices.every(x=>x[2].length>18));}
  const actual=spawnSync('python',['-c',c.before],{encoding:'utf8'});
  assert.equal(actual.status,0,actual.stderr);assert.equal(actual.stdout.trim(),c.checkpoints[0].choices.find(x=>x[0]===c.checkpoints[0].correct)[1]);
  assert.equal(c.checkpoints[1].correct,bounds[c.source]);
  const observed=spawnSync('python',['-c',c.before+'\nimport json\nprint(json.dumps([work(n) for n in '+JSON.stringify(samples)+']))'],{encoding:'utf8'});
  assert.equal(observed.status,0,observed.stderr);
  assert.deepEqual(JSON.parse(observed.stdout.trim().split('\n').at(-1)),samples.map(workOracle[c.source]),c.source);
}
assert.deepEqual(operationStorage,practiceBytes,'Scaling practice never writes scheduled evidence');
console.log('Scale the code: six two-step counted work drills; 90 independent executable count cases including zero/power/nonpower, exact asymptotic classification and distinct distractors: OK');

// Five cards switch between the existing independently verified models.
// Three trace checkpoints stay explicit, rather than counting a trace as
// only one response or awarding unearned first-attempt credit.
const sampler=window.CodeopolisApproachPractice.practiceSampler;
assert.ok(sampler,'Learn needs a bounded interleaved five-card sampler');
const expected=['prediction','completion','structure','debugging','tracing'];
const sourceModels={prediction:window.CodeopolisApproachPractice.anytimeOperations,
  completion:window.CodeopolisApproachPractice.completionOperations,
  structure:window.CodeopolisApproachPractice.structureOperations,
  debugging:window.CodeopolisApproachPractice.debuggingOperations,
  tracing:window.CodeopolisApproachPractice.traceOperations};
let allSources=[];
for(let round=0;round<2;round++){
  const cards=sampler.round(round);
  assert.deepEqual(plain(cards.map(x=>x.mode)),expected);
  assert.equal(cards.length,5);
  assert.equal(new Set(cards.map(x=>x.card.source)).size,5);
  assert.equal(cards.reduce((n,x)=>n+(x.card.checkpoints?.length||1),0),7);
  for(const x of cards)assert.strictEqual(x.card,sourceModels[x.mode].variants.find(c=>c.source===x.card.source));
  allSources.push(...cards.map(x=>x.card.source));
}
assert.equal(new Set(allSources).size,10,'two sets no repeated source');
assert.deepEqual(plain(sampler.round(2).map(x=>x.card.source)),plain(sampler.round(0).map(x=>x.card.source)));
assert.deepEqual(plain(sampler.round(-1)),[]);
assert.deepEqual(plain(sampler.round(NaN)),[]);
let evidence={};
evidence=sampler.record(evidence,'0:0',false,true);
evidence=sampler.record(evidence,'0:0',true,true);
assert.deepEqual(plain(evidence['0:0']),{firstCorrect:false,firstUsedChoices:true,attempts:2,lastCorrect:true,usedChoices:true});
evidence=sampler.record(evidence,'1:0',true,false);
evidence=sampler.record(evidence,'2:0',false,false);
evidence=sampler.record(evidence,'2:0',true,true);
evidence=sampler.record(evidence,'4:0',true,true);
evidence=sampler.record(evidence,'4:1',false,true);
assert.deepEqual(plain(sampler.summary(evidence)),{attempted:5,firstCorrect:2,firstCorrectWithoutChoices:1,usedChoices:4,retried:2,latestCorrect:4});
assert.deepEqual(operationStorage,practiceBytes,'Mixed sampler does not write scheduled evidence');
console.log('Python practice sampler: two disjoint five-card mixed-mode sets, seven distinct response steps, immutable first attempt and honest choices/retry accounting: OK');

// Same-job Assemble/Write Python handoff: exact current board source, prior
// typed draft recoverable, no mutation until the UI's durable transaction.
{
  const exercise=M.get('binary-search');
  const partial=full(exercise,['bounds','mid']);
  const source=M.code(exercise,partial);
  const starter='def search(nums, target):\n    pass';
  const typed='def search(nums, target):\n    for i, n in enumerate(nums):\n        if n == target:\n            return i\n    return -1\n';
  const s={attempts:{'binary-search':typed,'max-profit':'other draft'},assemblyEditorSources:{'max-profit':'other source'},solved:[]};
  const bytes=JSON.stringify(s);
  const plan=M.editorPlan?.(s,exercise.id,starter,typed,{source});
  assert.ok(plan,'ordinary same-mission partial board must produce a recoverable editor plan');
  assert.deepEqual(plain(plan),{draft:source,source,backups:[typed]});
  assert.equal(JSON.stringify(s),bytes,'planning cannot mutate any save field');
  const imported={...s,attempts:{...s.attempts,'binary-search':source},assemblyEditorSources:{...s.assemblyEditorSources,'binary-search':source},assemblyTypedBackups:{'binary-search':plan.backups}};
  const nextSource=M.code(exercise,full(exercise,['bounds','loop','empty','mid']));
  const second=M.editorPlan(imported,exercise.id,starter,source,{source:nextSource});
  assert.deepEqual(plain(second.backups),[typed],'unchanged imported Python must not bury prior typed work');
  const edited=source+'# new typed edit\n';
  const third=M.editorPlan(imported,exercise.id,starter,edited,{source:nextSource});
  assert.deepEqual(plain(third.backups),[edited,typed]);
  const restore=M.editorPlan({...imported,assemblyTypedBackups:{'binary-search':third.backups}},exercise.id,starter,nextSource,{restore:typed});
  assert.equal(restore.draft,typed);assert.equal(restore.source,source,'restoring cannot clear assisted provenance');
  assert.ok(restore.backups.includes(edited)&&restore.backups.includes(typed),'recovery must retain earlier typed drafts');
  assert.equal(M.editorPlan(imported,exercise.id,starter,source,{restore:'unlisted'}),null);
  const blank=M.editorPlan(s,exercise.id,starter,'',{source});
  assert.deepEqual(plain(blank.backups),[''],'an intentional blank typed draft is still an exact recoverable version');
  const oldHistory=Array.from({length:6},(_,i)=>'draft-'+i);
  const bounded=M.editorPlan({...s,assemblyTypedBackups:{'binary-search':oldHistory}},exercise.id,starter,typed,{source});
  assert.deepEqual(plain(bounded.backups),[typed,...oldHistory.slice(0,5)]);
  assert.equal(M.editorPlan(s,'missing',starter,typed,{source}),null);
  assert.equal(M.editorPlan(s,exercise.id,starter,typed,{source:''}),null);
  const failed=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.notEqual(failed.status,0);assert.match(failed.stderr,/IndentationError/);
  assert.match(M.sourceAdvice?.(exercise.id,source,'IndentationError: unexpected indent')||'',/mid.*inside.*loop/i);
  const wrong=M.code(exercise,full(exercise,['bounds','loop','empty','mid','singleton','found','narrow','miss']));
  const bad=spawnSync('python3',['-c',wrong+'\nassert search([5],5)==-1'],{encoding:'utf8'});assert.equal(bad.status,0,bad.stderr);
  assert.match(M.sourceAdvice(exercise.id,wrong,'hidden'),/one.*index.*check/i);
  const correct=M.code(exercise,full(exercise,['bounds','loop','empty','mid','found','singleton','narrow','miss']));
  assert.equal(M.sourceAdvice(exercise.id,correct,'hidden'),'');
  assert.equal(M.sourceAdvice('max-profit',source,'IndentationError'),'');
  console.log('Ordinary exact partial board handoff, bounded typed recovery and durable provenance planning; Python-confirmed indentation/singleton misconceptions: OK');
}
