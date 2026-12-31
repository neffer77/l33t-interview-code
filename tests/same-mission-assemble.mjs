import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';

const file = f => fs.readFileSync(f, 'utf8');
const cut = (s, mark) => {
  const i = s.indexOf(mark);
  assert.ok(i >= 0, mark);
  return s.slice(0, i);
};
const run = (source, ctx) => vm.runInContext(source, ctx);
const app = file('app.js');
const regs = vm.createContext({ window: {} });
run(cut(app, 'const DISTRICTS='), regs);
const baseNumberOfIslands = run('CHALLENGES.find(c=>c.id==="num-islands")', regs);
const baseCoinChange = run('CHALLENGES.find(c=>c.id==="coin-change")', regs);
const baseLongestSubstring = run('CHALLENGES.find(c=>c.id==="longest-substring")', regs);
run(file('src/curriculum/challenge-pack.js'), regs);
run(cut(file('phase4.js'), 'const RECALL_QUESTIONS'), regs);
run(cut(file('phase5.js'), 'state.mock='), regs);
const registry = run('CHALLENGES', regs);
assert.ok(registry.length > 45 && registry.some(c => c.id === 'daily-temperatures'), 'Use base, Phase 4/5 and challenge pack registrations');
// Actual index order: Challenge Pack registers Contains Duplicate before the
// duplicate Phase 4 record. Never assume its legacy Age III route is free.
run('let state;',regs);
run(app.slice(app.indexOf('function isEarlyAgeTransfer('),app.indexOf('function eraName('))+';globalThis.fixtureGates=(s)=>{state=s;return ["binary-search","contains-duplicate","valid-anagram"].map(id=>{const c=CHALLENGES.find(q=>q.id===id),g=challengeUnlockRequirements(c);return [id,unlocked(c),g.previous?.id||null,g.legacy?.previous?.id||null]})};', regs);
const priorAgeThree={eraLevel:3,solved:['two-sum','valid-parens','max-profit']};
const gateRows=s=>JSON.parse(JSON.stringify(regs.fixtureGates(s)));
assert.deepEqual(gateRows(priorAgeThree),[['binary-search',true,'max-profit',null],['contains-duplicate',false,'binary-search','coin-change'],['valid-anagram',false,'contains-duplicate',null]]);
assert.deepEqual(gateRows({...priorAgeThree,solved:[...priorAgeThree.solved,'binary-search']}).map(r=>r[1]),[true,true,false]);
assert.deepEqual(gateRows({...priorAgeThree,solved:[...priorAgeThree.solved,'binary-search','contains-duplicate']}).map(r=>r[1]),[true,true,true]);
assert.equal(gateRows({eraLevel:2,solved:['binary-search','contains-duplicate']})[2][1],false,'Age III gate is still required for Valid Anagram');
console.log('Actual first-registered Valid Anagram gate chain: Binary Search then Contains Duplicate plus Age III, unchanged.');
run(file('src/curriculum/phone-practice.js'), regs);
const M = regs.window.CodeopolisPhonePractice;
const intervals = M.get('merge-intervals');
assert.ok(intervals?.mission && intervals.mode === 'tiles', 'The real current Merge Intervals mission needs a touch board');
assert.equal(registry.find(c=>c.id==='merge-intervals'), regs.window.PHASE26_CHALLENGES.find(c=>c.id==='merge-intervals'),
  'Test the first registered challenge, not the later Phase 4 alternate');
const product = M.get('product-except-self');
assert.ok(product?.mission && product.mode === 'tiles', 'The real Product of Array Except Self mission needs a touch board');
assert.equal(registry.find(c=>c.id==='product-except-self'), run('PHASE4_CHALLENGES.find(c=>c.id==="product-except-self")', regs));
assert.equal(M.resolveRoute(product,'product-except-self',true), null, 'The Product Code mission is not a Library board');
const meetings = M.get('meeting-rooms');
assert.ok(meetings?.mission && meetings.mode === 'tiles', 'The real Meeting Rooms mission needs a touch board');
const meetingTask = registry.find(c=>c.id==='meeting-rooms');
assert.equal(meetingTask, run('PHASE4_CHALLENGES.find(c=>c.id==="meeting-rooms")', regs));
assert.equal(M.resolveRoute(meetings,'meeting-rooms',true), null, 'Meeting Rooms is not a Library board');
const islands = M.get('num-islands');
assert.ok(islands?.mission && islands.mode === 'tiles', 'The real Number of Islands mission needs a touch board');
const islandTask = registry.find(c=>c.id==='num-islands');
assert.equal(islandTask, baseNumberOfIslands, 'Use the original base Number of Islands challenge');
assert.equal(M.resolveRoute(islands,'num-islands',true), null, 'Number of Islands is not a Library board');
const coinBoard = M.get('coin-change');
assert.ok(coinBoard?.mission && coinBoard.mode === 'tiles', 'The real Coin Change mission needs a touch board');
const coinTask = registry.find(c=>c.id==='coin-change');
assert.equal(coinTask, baseCoinChange, 'Use the original Code Coin Change challenge');
assert.equal(M.resolveRoute(coinBoard,'coin-change',true), null, 'Coin Change is not a Library board');
const substringBoard = M.get('longest-substring');
assert.ok(substringBoard?.mission && substringBoard.mode === 'tiles', 'The real Longest Substring mission needs a touch board');
const substringTask = registry.find(c=>c.id==='longest-substring');
assert.equal(substringTask, baseLongestSubstring, 'Use the original Code Longest Substring challenge');
assert.equal(M.resolveRoute(substringBoard,'longest-substring',true), null, 'Longest Substring is not a Library board');
const kthHeap = M.get('kth-largest');
assert.ok(kthHeap?.mission && kthHeap.mode === 'tiles', 'The real Kth Largest mission needs a touch board');
const kthTask = registry.find(c=>c.id==='kth-largest');
assert.equal(kthTask, regs.window.PHASE26_CHALLENGES.find(c=>c.id==='kth-largest'),
  'Use the first registered challenge-pack entry and its negative case');
assert.equal(M.resolveRoute(kthHeap,'kth-largest',true), null, 'Kth Largest is not a Library board');
const frequentTask = registry.find(c=>c.id==='top-k-frequent');
assert.equal(frequentTask, regs.window.PHASE26_CHALLENGES.find(c=>c.id==='top-k-frequent'),
  'Use the first Top K Frequent entry rather than the alternate registration');
{
  const worker = vm.createContext({});
  run(cut(file('python-worker.js'), 'self.onmessage='), worker);
  const code = 'def top_k_frequent(nums, k):\n    from collections import Counter\n    return sorted((v for v, _ in Counter(nums).most_common(k)), reverse=True)';
  const job = {fn:frequentTask.fn, normalize:frequentTask.normalize, code,
    cases:[...frequentTask.public,...frequentTask.hidden]};
  const evaluate = candidate => {
    const py=run('harness('+JSON.stringify(candidate)+')',worker);
    const result=spawnSync('python3',['-c',py+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr||result.error?.message);
    return JSON.parse(result.stdout);
  };
  const result=evaluate(job);
  assert.equal(result.fatal,null);
  assert.ok(result.results.every(r=>r.ok), 'The real worker must accept every correct reversed Top K Frequent list: '+JSON.stringify(result.results));
  for(const invalid of ['[1,1]','[1]','[1,3]']){
    const bad=evaluate({...job,code:'def top_k_frequent(nums, k): return '+invalid,
      cases:frequentTask.public.slice(0,1)});
    assert.equal(bad.results[0]?.ok,false,'Unordered comparison must reject '+invalid);
  }
}
const frequent=M.get('top-k-frequent');
assert.ok(frequent?.mission && frequent.mode==='tiles','The real Top K Frequent mission needs a touch board');
assert.equal(M.resolveRoute(frequent,'top-k-frequent',true), null, 'It is not a paying/alternate Library board');
{
  const order=['counter','heapq','counts','empty','scan','push','over-limit','pop','values'];
  const draft=order.reduce((d,id,index)=>M.change(frequent,d,{type:'put',id,index}),M.fresh(frequent));
  assert.ok(M.ready(frequent,draft));
  const edge='([9,9,8,8,2,2,2,2,1,1,1],2)';
  assert.ok(frequentTask.hidden.some(([args,want])=>args===edge&&want==='[1,2]'));
  const checks=cases=>cases.map(([args,want])=>'assert sorted(top_k_frequent(*'+args+')) == '+want);
  const source=[
    'def top_k_frequent(nums, k):',
    '    from collections import Counter',
    '    return [v for v, _ in Counter(nums[:2*k]).most_common(k)]',
    ...checks(frequentTask.public),
    ...checks(frequentTask.hidden.filter(([args])=>args!==edge)),
    'assert sorted(top_k_frequent(*'+edge+')) == [8,9]',
    M.code(frequent,draft), ...checks([...frequentTask.public,...frequentTask.hidden]),
    'from itertools import product',
    'checked = 0',
    'for length in range(1, 8):',
    '    for nums in product((-2,-1,0,3), repeat=length):',
    '        ordered = sorted({v:nums.count(v) for v in nums}.items(), key=lambda pair: -pair[1])',
    '        for k in range(1, len(ordered) + 1):',
    '            if k < len(ordered) and ordered[k-1][1] == ordered[k][1]: continue',
    '            data = list(nums)',
    '            assert sorted(top_k_frequent(data, k)) == sorted(v for v, _ in ordered[:k])',
    '            assert data == list(nums)',
    '            checked += 1',
    'assert checked == 52084',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Top K Frequent Assemble: any-order worker, prefix-count hidden rejection and 52,084 unambiguous ranks: OK');
}
const course = M.get('course-schedule');
const courseTask = registry.find(c=>c.id==='course-schedule');
assert.equal(courseTask, regs.window.PHASE26_CHALLENGES.find(c=>c.id==='course-schedule'),
  'Use the canonical Course Schedule entry rather than the shorter alternate fixtures');
assert.equal(registry[registry.indexOf(courseTask) - 1].id, 'merge-intervals', 'Preserve the real unlock');
assert.ok(course?.mission && course.mode==='tiles', 'The real Course Schedule mission needs a touch board');
assert.equal(M.resolveRoute(course,'course-schedule',true), null, 'No alternate Course Schedule library');
{
  const order=['deque','setup','edges','ready','take','dependents','complete','unblock','finish'];
  const draft=order.reduce((d,id,index)=>M.change(course,d,{type:'put',id,index}),M.fresh(course));
  assert.ok(M.ready(course,draft));
  const disconnected='(7,[[3,1],[6,5],[1,4],[3,0],[4,3]])';
  const isolatedCycle='(3,[[1,0],[2,1],[0,2]])';
  assert.ok(courseTask.hidden.some(([args,want])=>args===disconnected&&want==='False'));
  assert.ok(courseTask.hidden.some(([args,want])=>args===isolatedCycle&&want==='False'));
  const checks=(cases,name)=>cases.map(([args,want])=>'assert '+name+'(*'+args+') is '+want);
  const assembled=M.code(course,draft);
  assert.match(assembled, /from collections import deque/);
  assert.match(assembled, /dependents\[prereq\]\.append\(course\)\n\s+indegree\[course\] \+= 1/);
  assert.match(assembled, /ready\.popleft\(\)/);
  assert.match(assembled, /if indegree\[dependent\] == 0:\n\s+ready\.append\(dependent\)/);
  const source=[
    'def reciprocal_only(n, pairs):',
    '    edges = {tuple(pair) for pair in pairs}',
    '    return all((b, a) not in edges for a, b in edges)',
    ...checks(courseTask.public,'reciprocal_only'),
    'assert reciprocal_only(*'+isolatedCycle+') is True',
    'assert reciprocal_only(*'+disconnected+') is True',
    'def any_queue_starter(n, pairs):',
    '    return n == 0 or len({course for course, prereq in pairs}) < n',
    ...checks([...courseTask.public,...courseTask.hidden.filter(([args])=>args!==disconnected)],'any_queue_starter'),
    'assert any_queue_starter(*'+disconnected+') is True',
    assembled, ...checks([...courseTask.public,...courseTask.hidden],'can_finish'),
    'from itertools import permutations, product',
    'checked = 0',
    'for n in range(5):',
    '    possible = list(product(range(n), repeat=2))',
    '    orders = []',
    '    for perm in permutations(range(n)):',
    '        pos = {course:i for i, course in enumerate(perm)}',
    '        orders.append(sum(1 << i for i,(c,p) in enumerate(possible) if pos[p] < pos[c]))',
    '    for mask in range(1 << len(possible)):',
    '        graph = [list(edge) for i, edge in enumerate(possible) if (mask >> i) & 1]',
    '        before = [row[:] for row in graph]',
    '        want = any((mask & allowed) == mask for allowed in orders)',
    '        assert can_finish(n, graph) is want, (n, graph, want)',
    '        assert graph == before',
    '        checked += 1',
    'assert checked == 66067',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Course Schedule Assemble: FIFO deque, disconnected cycle and 66,067 exhaustive directed graphs: OK');
}
const orange = M.get('rotting-oranges');
const orangeTask = registry.find(c=>c.id==='rotting-oranges');
assert.equal(orangeTask, regs.window.PHASE26_CHALLENGES.find(c=>c.id==='rotting-oranges'),
  'The ordinary phone mission must use the canonical graph challenge');
assert.equal(registry[registry.indexOf(orangeTask) - 1].id, 'course-schedule', 'Preserve the real unlock');
assert.ok(orange?.mission && orange.mode==='tiles', 'The real Rotting Oranges mission needs a touch board');
assert.equal(M.resolveRoute(orange,'rotting-oranges',true), null, 'No alternate Rotting Oranges library');
{
  const order=['setup','scan','seed','clock','layer','neighbors','bounds','spread','finish'];
  const draft=order.reduce((d,id,index)=>M.change(orange,d,{type:'put',id,index}),M.fresh(orange));
  assert.ok(M.ready(orange,draft));
  const corridor='([[2,1,1,1,1,1,2]],)';
  assert.ok(orangeTask.hidden.some(([args,want])=>args===corridor&&want==='3'));
  const checks=(cases,name)=>cases.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const assembled=M.code(orange,draft);
  assert.match(assembled, /from collections import deque/);
  assert.match(assembled, /for _ in range\(len\(ready\)\):\n\s+y, x = ready\.popleft\(\)/);
  assert.match(assembled, /grid\[row\]\[col\] = 2\n\s+fresh -= 1\n\s+ready\.append\(\(row, col\)\)/);
  const source=[
    'def minute_oracle(grid, first_only=False):',
    '    fresh = {(r,c) for r,row in enumerate(grid) for c,v in enumerate(row) if v == 1}',
    '    rotten = {(r,c) for r,row in enumerate(grid) for c,v in enumerate(row) if v == 2}',
    '    if first_only and rotten: rotten = {min(rotten)}',
    '    minutes = 0',
    '    while fresh:',
    '        hit = {a for a in fresh if any(abs(a[0]-b[0]) + abs(a[1]-b[1]) == 1 for b in rotten)}',
    '        if not hit: return -1',
    '        fresh -= hit',
    '        rotten |= hit',
    '        minutes += 1',
    '    return minutes',
    'def first_only(grid): return minute_oracle(grid, first_only=True)',
    ...checks([...orangeTask.public,...orangeTask.hidden.filter(([args])=>args!==corridor)],'first_only'),
    'assert first_only(*'+corridor+') == 5',
    assembled,...checks([...orangeTask.public,...orangeTask.hidden],'oranges_rotting'),
    'from itertools import product',
    'checked = 0',
    'for rows in range(1,4):',
    '    for cols in range(1,4):',
    '        for pattern in product(range(3), repeat=rows*cols):',
    '            grid = [list(pattern[i:i+cols]) for i in range(0,len(pattern),cols)]',
    '            want = minute_oracle(grid)',
    '            assert oranges_rotting([row[:] for row in grid]) == want, (grid,want)',
    '            checked += 1',
    'assert checked == 21297',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Rotting Oranges Assemble: multi-source FIFO, first-source hidden rejection and 21,297 synchronous grid checks: OK');
}
const wordBoard = M.get('word-search');
const wordTask = registry.find(c=>c.id==='word-search');
assert.equal(wordTask, run('PHASE4_CHALLENGES.find(c=>c.id==="word-search")',regs), 'Use the existing Phase 4 Word Search mission');
assert.equal(registry[registry.indexOf(wordTask) - 1].id, 'rotting-oranges', 'Preserve the actual unlock prerequisite');
assert.ok(wordBoard?.mission && wordBoard.mode==='tiles', 'The real Word Search mission needs a touch board');
assert.equal(M.resolveRoute(wordBoard,'word-search',true), null, 'No alternate Word Search library');
{
  const order=['setup','helper','done','bounds','match','mark','search','undo','start'];
  const draft=order.reduce((d,id,index)=>M.change(wordBoard,d,{type:'put',id,index}),M.fresh(wordBoard));
  assert.ok(M.ready(wordBoard,draft));
  const revisit="([['A','A','B'],['A','C','A']], 'CAAAB')";
  assert.ok(wordTask.hidden.some(([args,want])=>args===revisit&&want==='True'));
  const cases=[...wordTask.public,...wordTask.hidden];
  const checks=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') is '+want);
  const assembled=M.code(wordBoard,draft);
  assert.match(assembled, /if i == len\(word\):\n\s+return True/);
  assert.match(assembled, /dfs\(r \+ dr, c \+ dc, i \+ 1\)/);
  assert.match(assembled, /path\.remove\(\(r, c\)\)\n\s+return found/);
  const shortcut=assembled.replace('def exist(', 'def no_undo(').replace(/^[ \t]+path\.remove\(\(r, c\)\)\n/m,'');
  assert.notEqual(shortcut,assembled);
  const source=[
    shortcut,...checks(cases.filter(([args])=>args!==revisit),'no_undo'),
    'assert no_undo(*'+revisit+') is False',
    assembled,...checks(cases,'exist'),
    'from itertools import product',
    'def iterative_oracle(board, word):',
    '    if not word: return True',
    '    cells = {(r,c):v for r,row in enumerate(board) for c,v in enumerate(row)}',
    '    stack = [((cell,), 1) for cell,v in cells.items() if v == word[0]]',
    '    while stack:',
    '        path, used = stack.pop()',
    '        if used == len(word): return True',
    '        r,c = path[-1]',
    '        for next_cell, value in cells.items():',
    '            if value != word[used] or next_cell in path: continue',
    '            y,x = next_cell',
    '            if abs(r-y) + abs(c-x) == 1: stack.append((path + (next_cell,), used+1))',
    '    return False',
    'words = ["".join(w) for size in range(7) for w in product("AB",repeat=size)]',
    'checked = 0',
    'for rows,cols in ((1,1),(1,2),(2,1),(1,3),(3,1),(2,2),(2,3),(3,2)):',
    '    for letters in product("AB",repeat=rows*cols):',
    '        board = [list(letters[i:i+cols]) for i in range(0,len(letters),cols)]',
    '        original = [row[:] for row in board]',
    '        for word in words:',
    '            assert exist(board, word) is iterative_oracle(original, word), (board, word)',
    '            assert board == original',
    '            checked += 1',
    'assert checked == 21590',
    'assert exist([], "") is True and exist([], "A") is False',
    'assert exist([["#","A"]],"#A") is True',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Word Search Assemble: recursive stop and undo, failed-branch hidden rejection, and 21,590 iterative path checks: OK');
}
const robbery = M.get('house-robber');
const houseTask = registry.find(c=>c.id==='house-robber');
assert.equal(houseTask, regs.window.PHASE26_CHALLENGES.find(c=>c.id==='house-robber'),
  'Use the first registered House Robber mission and its original judge');
assert.equal(registry[registry.indexOf(houseTask) - 1].id, 'rotting-oranges', 'Preserve the actual unlock prerequisite');
assert.ok(robbery?.mission && robbery.mode==='tiles', 'The real House Robber mission needs a touch board');
assert.equal(M.resolveRoute(robbery,'house-robber',true), null, 'No alternate House Robber library');
{
  const order=['setup','scan','take','skip','choose','advance','finish'];
  const build=ids=>ids.reduce((d,id,index)=>M.change(robbery,d,{type:'put',id,index}),M.fresh(robbery));
  const draft=build(order);
  assert.ok(M.ready(robbery,draft));
  const actual=M.code(robbery,draft);
  const swap=M.code(robbery,build(['setup','scan','skip','take','choose','advance','finish']))
    .replace('def rob(', 'def rob_swapped(');
  assert.match(actual, /take = two_back \+ amount/);
  assert.match(actual, /skip = prev/);
  assert.match(actual, /two_back, prev = prev, best_here/);
  const mixed="([2,1,1,2],)";
  assert.ok(houseTask.hidden.some(([args,want])=>args===mixed&&want==='4'));
  const cases=[...houseTask.public,...houseTask.hidden];
  const checks=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    'def parity(nums): return max(sum(nums[::2]), sum(nums[1::2]))',
    ...checks(cases.filter(([args])=>args!==mixed),'parity'),
    'assert parity(*'+mixed+') == 3',
    actual,swap,...checks(cases,'rob'),...checks(cases,'rob_swapped'),
    'from itertools import product',
    'checked = 0',
    'for n in range(8):',
    '    selections = [[i for i in range(n) if mask & (1 << i)]',
    '                  for mask in range(1 << n) if not (mask & (mask << 1))]',
    '    for values in product((0, 1, 3), repeat=n):',
    '        original = list(values)',
    '        best = max(sum(values[i] for i in chosen) for chosen in selections)',
    '        assert rob(original) == rob_swapped(original) == best, values',
    '        assert original == list(values)',
    '        checked += 1',
    'assert checked == 3280',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('House Robber Assemble: existing mixed-parity hidden rejection, both candidate orders, 3,280 independent subset checks: OK');
}
const decoder = M.get('decode-ways');
const decodeTask = registry.find(c=>c.id==='decode-ways');
assert.equal(decodeTask, run('PHASE4_CHALLENGES.find(c=>c.id==="decode-ways")',regs),
  'Use the original Phase 4 Decode Ways mission');
assert.equal(registry[registry.indexOf(decodeTask) - 1].id, 'house-robber', 'Preserve the actual unlock prerequisite');
assert.ok(decoder?.mission && decoder.mode==='tiles', 'The real Decode Ways mission needs a touch board');
assert.equal(M.resolveRoute(decoder,'decode-ways',true), null, 'No alternate Decode Ways library');
{
  const build=ids=>ids.reduce((d,id,index)=>M.change(decoder,d,{type:'put',id,index}),M.fresh(decoder));
  const order=['guard','setup','scan','reset','single','pair','double','advance','finish'];
  const draft=build(order);
  assert.ok(M.ready(decoder,draft));
  const actual=M.code(decoder,draft);
  const swap=M.code(decoder,build(['guard','setup','scan','reset','pair','double','single','advance','finish']))
    .replace('def num_decodings(', 'def changed_order(');
  assert.match(actual, /if s\[i\] != "0":\n\s+ways \+= prev/);
  assert.match(actual, /if 10 <= pair <= 26:\n\s+ways \+= two_back/);
  assert.match(actual, /two_back, prev = prev, ways/);
  const shortcut=actual.replace('def num_decodings(', 'def shortcut(')
    .replace('if 10 <= pair <= 26:', 'if 10 <= pair <= 26 or s[i] == "0":');
  assert.ok(shortcut.includes('or s[i] == "0"'));
  const invalid="('230',)";
  assert.ok(decodeTask.hidden.some(([args,want])=>args===invalid&&want==='0'));
  const cases=[...decodeTask.public,...decodeTask.hidden];
  const checks=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    shortcut,...checks(cases.filter(([args])=>args!==invalid),'shortcut'),
    'assert shortcut(*'+invalid+') == 1',
    actual,swap,...checks(cases,'num_decodings'),...checks(cases,'changed_order'),
    'from functools import cache',
    'from itertools import product',
    'tokens = tuple(str(i) for i in range(1,27))',
    '@cache',
    'def split_suffix(s):',
    '    if not s: return 1',
    '    return sum(split_suffix(s[len(t):]) for t in tokens if s.startswith(t))',
    'checked = 0',
    'for n in range(6):',
    '    for digits in product("012367", repeat=n):',
    '        s = "".join(digits)',
    '        want = split_suffix(s) if s else 0',
    '        assert num_decodings(s) == changed_order(s) == want, s',
    '        checked += 1',
    'assert checked == 9331',
    'for s in ("1010", "2101", "999", "1002", "1"*45, "10"*40):',
    '    assert num_decodings(s) == changed_order(s) == split_suffix(s), s',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Decode Ways Assemble: invalid interior zero, both contribution orders and 9,331 independent token-split checks: OK');
}
const pathsBoard = M.get('unique-paths');
const pathsTask = registry.find(c=>c.id==='unique-paths');
assert.equal(pathsTask, regs.window.PHASE26_CHALLENGES.find(c=>c.id==='unique-paths'),
  'Use the first registered Unique Paths mission rather than the later Phase 4 duplicate');
assert.equal(registry[registry.indexOf(pathsTask) - 1].id, 'house-robber', 'Preserve the actual unlock prerequisite');
assert.ok(pathsBoard?.mission && pathsBoard.mode==='tiles', 'The real Unique Paths mission needs a touch board');
assert.equal(M.resolveRoute(pathsBoard,'unique-paths',true), null, 'No alternate Unique Paths library');
{
  const order=['setup','rows','cols','combine','finish'];
  const draft=order.reduce((d,id,index)=>M.change(pathsBoard,d,{type:'put',id,index}),M.fresh(pathsBoard));
  assert.ok(M.ready(pathsBoard,draft));
  const actual=M.code(pathsBoard,draft);
  assert.match(actual, /row = \[1\] \* n/);
  assert.match(actual, /for col in range\(1, n\):\n\s+row\[col\] \+= row\[col - 1\]/);
  const tall='(5,1)';
  assert.ok(pathsTask.hidden.some(([args,want])=>args===tall&&want==='1'));
  const cases=[...pathsTask.public,...pathsTask.hidden];
  const checks=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const shortcut=actual.replace('def unique_paths(m, n):', 'def shortcut(m, n):\n    if n == 1: return m');
  assert.notEqual(shortcut,actual);
  const source=[
    shortcut,...checks(cases.filter(([args])=>args!==tall),'shortcut'),
    'assert shortcut(*'+tall+') == 5',
    actual,...checks(cases,'unique_paths'),
    'from math import comb',
    'checked = 0',
    'for m in range(1, 26):',
    '    for n in range(1, 26):',
    '        assert unique_paths(m, n) == comb(m + n - 2, m - 1), (m, n)',
    '        checked += 1',
    'assert checked == 625',
    'for m,n in ((1,100), (100,1), (17,90), (90,17), (100,100)):',
    '    assert unique_paths(m, n) == comb(m + n - 2, n - 1), (m, n)',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Unique Paths Assemble: single-column hidden rejection and 630 independent binomial checks: OK');
}
const lisTask = registry.find(c=>c.id==='lis');
assert.equal(lisTask, run('PHASE4_CHALLENGES.find(c=>c.id==="lis")',regs),
  'Use the original Phase 4 Longest Increasing Subsequence mission');
assert.equal(registry[registry.indexOf(lisTask) - 1].id, 'decode-ways', 'Preserve the existing Phase 4 registry order');
const lisBoard = M.get('lis');
assert.ok(lisBoard?.mission && lisBoard.mode==='tiles', 'The real Longest Increasing Subsequence mission needs a touch board');
assert.equal(M.resolveRoute(lisBoard,'lis',true), null, 'No alternate LIS library board');
{
  const order=['import','setup','scan','find','grow','replace','finish'];
  const draft=order.reduce((d,id,index)=>M.change(lisBoard,d,{type:'put',id,index}),M.fresh(lisBoard));
  assert.ok(M.ready(lisBoard,draft));
  const actual=M.code(lisBoard,draft);
  const nondecreasing=actual.replace('def length_of_lis(', 'def nondecreasing(').replaceAll('bisect_left','bisect_right');
  assert.notEqual(nondecreasing,actual);
  const equal='([7,7,7,7],)';
  assert.ok(lisTask.hidden.some(([args,want])=>args===equal&&want==='1'));
  const checks=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,...checks([...lisTask.public,...lisTask.hidden],'length_of_lis'),
    nondecreasing,...checks(lisTask.public,'nondecreasing'),
    'assert nondecreasing(*'+equal+') == 4',
    'from itertools import combinations, product',
    'def enumerate_subsequences(nums):',
    '    for k in range(len(nums), 0, -1):',
    '        if any(all(x < y for x,y in zip(seq, seq[1:])) for seq in combinations(nums, k)):',
    '            return k',
    '    return 0',
    'checked = 0',
    'for n in range(8):',
    '    for nums in product((-1,0,1), repeat=n):',
    '        assert length_of_lis(nums) == enumerate_subsequences(nums), nums',
    '        checked += 1',
    'assert checked == 3280',
    'for nums in ([3,5,6,2,4,7,9], [1,2,6,4,4,7,3], [4,-2,-2,3,-1,0,2]):',
    '    assert length_of_lis(nums) == enumerate_subsequences(nums), nums',
    'assert length_of_lis(list(range(-1000,1000))) == 2000',
    'assert length_of_lis(list(range(1000,-1000,-1))) == 1',
    'assert length_of_lis([2]*1000+[3]*1000) == 2',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Longest Increasing Subsequence Assemble: all original cases, strict-duplicate rejection and 3,280 independent subsequence checks: OK');
}
const subsetTask = registry.find(c=>c.id==='partition-subset');
assert.equal(subsetTask, run('PHASE4_CHALLENGES.find(c=>c.id==="partition-subset")',regs),
  'Use the original Phase 4 Partition Equal Subset Sum mission');
assert.equal(registry.filter(c=>c.id==='partition-subset').length, 1);
assert.equal(registry[registry.indexOf(subsetTask) - 1].id, 'lis');
const subsetBoard = M.get('partition-subset');
assert.ok(subsetBoard?.mission && subsetBoard.mode==='tiles', 'The real Partition Equal Subset Sum mission needs a touch board');
assert.equal(M.resolveRoute(subsetBoard,'partition-subset',true), null, 'The scored board is not a Library exercise');
{
  const order=['total','odd','setup','scan','snapshot','merge','finish'];
  const draft=order.reduce((d,id,index)=>M.change(subsetBoard,d,{type:'put',id,index}),M.fresh(subsetBoard));
  assert.ok(M.ready(subsetBoard,draft));
  const actual=M.code(subsetBoard,draft);
  assert.deepEqual(JSON.parse(JSON.stringify(subsetTask.public)),
    [['([1,5,11,5],)','True'],['([1,2,3,5],)','False']]);
  assert.ok(subsetTask.hidden.some(([args,want])=>args==='([2,2,1,1],)'&&want==='True'));
  const reuse='([2,2,3,5],)';
  assert.ok(subsetTask.hidden.some(([args,want])=>args===reuse&&want==='False'), 'Include a hidden judge case for reusing one item');
  const checks=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,...checks([...subsetTask.public,...subsetTask.hidden],'can_partition'),
    'from itertools import combinations, product',
    'def forward_in_place(nums):',
    '    total = sum(nums)',
    '    if total % 2: return False',
    '    target = total // 2',
    '    possible = [True] + [False] * target',
    '    for value in nums:',
    '        for subtotal in range(value, target + 1):',
    '            possible[subtotal] |= possible[subtotal - value]',
    '    return possible[target]',
    ...checks([...subsetTask.public,...subsetTask.hidden.filter(([args])=>args!==reuse)],'forward_in_place'),
    'assert forward_in_place(*'+reuse+') is True',
    'def two_equal_groups(nums):',
    '    for n in range(len(nums)+1):',
    '        if any(sum(group)*2 == sum(nums) for group in combinations(nums,n)):',
    '            return True',
    '    return False',
    'checked = 0',
    'for n in range(7):',
    '    for nums in product(range(1,5), repeat=n):',
    '        assert can_partition(nums) == two_equal_groups(nums), nums',
    '        checked += 1',
    'assert checked == 5461',
    'for values in ([101,102,103,104], [1], [2], [2,2], [100,1,1]):',
    '    old = list(values)',
    '    assert can_partition(values) == two_equal_groups(values), values',
    '    assert values == old',
    'assert can_partition([100] * 200) is True',
    'assert can_partition([100] * 199 + [2]) is False',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Partition Equal Subset Sum Assemble: original cases, item-reuse rejection and 5,461 independent subset checks: OK');
}
const jumpTask = registry.find(c=>c.id==='jump-game');
assert.equal(jumpTask, run('PHASE4_CHALLENGES.find(c=>c.id==="jump-game")',regs),
  'Use the original Phase 4 Jump Game mission');
assert.equal(registry.filter(c=>c.id==='jump-game').length, 1);
assert.equal(registry[registry.indexOf(jumpTask) - 1].id, 'unique-paths', 'Preserve the canonical ordering');
const jumpBoard = M.get('jump-game');
assert.ok(jumpBoard?.mission && jumpBoard.mode==='tiles', 'The real Jump Game mission needs a touch board');
assert.equal(M.resolveRoute(jumpBoard,'jump-game',true), null, 'Jump Game is not a Library exercise');
{
  const order=['setup','scan','blocked','extend','reached','finish'];
  const draft=order.reduce((d,id,index)=>M.change(jumpBoard,d,{type:'put',id,index}),M.fresh(jumpBoard));
  assert.ok(M.ready(jumpBoard,draft));
  const actual=M.code(jumpBoard,draft);
  assert.deepEqual(JSON.parse(JSON.stringify(jumpTask.public)),
    [['([2,3,1,1,4],)','True'],['([3,2,1,0,4],)','False']]);
  assert.ok(jumpTask.hidden.some(([args,want])=>args==='([0],)'&&want==='True'));
  const skipZero='([2,0,0],)';
  assert.ok(jumpTask.hidden.some(([args,want])=>args===skipZero&&want==='True'), 'Score skipping a reachable zero correctly');
  const checks=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,...checks([...jumpTask.public,...jumpTask.hidden],'can_jump'),
    'from collections import deque',
    'from itertools import product',
    'def stops_on_zero(nums):',
    '    return all(nums[:-1])',
    ...checks([...jumpTask.public,...jumpTask.hidden.filter(([args])=>args!==skipZero)],'stops_on_zero'),
    'assert stops_on_zero(*'+skipZero+') is False',
    'def reachable_by_traversal(nums):',
    '    visited = {0}',
    '    pending = deque([0])',
    '    while pending:',
    '        i = pending.popleft()',
    '        if i == len(nums)-1: return True',
    '        destinations = range(i+1, min(len(nums), i+nums[i]+1))',
    '        for j in destinations:',
    '            if j not in visited:',
    '                visited.add(j)',
    '                pending.append(j)',
    '    return False',
    'assert can_jump([1,0,2]) is False',
    'assert can_jump([2,0,0,8]) is False',
    'assert can_jump([3,0,0,1,0]) is True',
    'checked = 0',
    'for n in range(1,9):',
    '    for nums in product(range(4), repeat=n):',
    '        assert can_jump(nums) == reachable_by_traversal(nums), nums',
    '        checked += 1',
    'assert checked == 87380',
    'assert can_jump([1] * 10000) is True',
    'assert can_jump([1] * 4999 + [0,101]) is False',
    'assert can_jump([10000] + [0] * 10000) is True',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Jump Game Assemble: original cases, reachable-zero shortcut rejection and 87,380 explicit reachability checks: OK');
}
const anagramsTask = registry.find(c=>c.id==='group-anagrams');
assert.equal(anagramsTask, run('PHASE4_CHALLENGES.find(c=>c.id==="group-anagrams")',regs),
  'Use the original Phase 4 Group Anagrams mission');
assert.equal(registry.filter(c=>c.id==='group-anagrams').length, 1);
assert.equal(anagramsTask.normalize, 'groups', 'Keep the existing order-insensitive groups judge');
const anagramsBoard = M.get('group-anagrams');
assert.ok(anagramsBoard?.mission && anagramsBoard.mode==='tiles', 'The real Group Anagrams mission needs a touch board');
assert.equal(M.resolveRoute(anagramsBoard,'group-anagrams',true), null, 'The scored board is not a Library exercise');
{
  const order=['setup','scan','key','bucket','finish'];
  const draft=order.reduce((d,id,index)=>M.change(anagramsBoard,d,{type:'put',id,index}),M.fresh(anagramsBoard));
  assert.ok(M.ready(anagramsBoard,draft));
  const actual=M.code(anagramsBoard,draft);
  assert.deepEqual(JSON.parse(JSON.stringify(anagramsTask.public)),
    [["(['eat','tea','tan','ate','nat','bat'],)","[['eat','tea','ate'],['tan','nat'],['bat']]"], ["([''],)","[['']]"]]);
  assert.ok(anagramsTask.hidden.some(([args,want])=>args==='([],)'&&want==='[]'));
  assert.ok(anagramsTask.hidden.some(([args,want])=>args==="(['a'],)"&&want==="[['a']]"));
  const multiplicity="(['abb','aab','bab'],)";
  assert.ok(anagramsTask.hidden.some(([args,want])=>args===multiplicity&&want==="[['abb','bab'],['aab']]"));
  const norm=(rows,name)=>rows.map(([args,want])=>'assert normalized('+name+'(*'+args+')) == normalized('+want+')');
  const source=[
    actual,
    'from collections import Counter',
    'from itertools import product',
    'def normalized(groups):',
    '    return sorted(tuple(sorted(group)) for group in groups)',
    ...norm([...anagramsTask.public,...anagramsTask.hidden],'group_anagrams'),
    'def drops_counts(strs):',
    '    groups = {}',
    '    for word in strs: groups.setdefault(frozenset(word), []).append(word)',
    '    return list(groups.values())',
    ...norm([...anagramsTask.public,...anagramsTask.hidden.filter(([a])=>a!==multiplicity)],'drops_counts'),
    'assert normalized(drops_counts(*'+multiplicity+')) != normalized(group_anagrams(*'+multiplicity+'))',
    'def group_by_counts(words):',
    '    bins = []',
    '    for word in words:',
    '        counts = Counter(word)',
    '        for signature, bucket in bins:',
    '            if counts == signature:',
    '                bucket.append(word)',
    '                break',
    '        else:',
    '            bins.append((counts, [word]))',
    '    return normalized(bucket for _, bucket in bins)',
    'checked = 0',
    'for size in range(5):',
    "    for words in product(('', 'a', 'b', 'ab', 'ba', 'abb', 'bab', 'aab'), repeat=size):",
    '        assert normalized(group_anagrams(words)) == group_by_counts(words), words',
    '        checked += 1',
    'assert checked == 4681',
    "words = ['éa','aé','éá','éa','','','Ā','A']",
    'saved = words[:]',
    'assert normalized(group_anagrams(words)) == group_by_counts(words)',
    'assert words == saved',
    "assert len(group_anagrams(['aab']*4000 + ['abb']*4000)) == 2",
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Group Anagrams Assemble: original cases, multiplicity shortcut rejection and 4,681 independent count-based checks: OK');
}
const rotatedTask = registry.find(c=>c.id==='search-rotated');
assert.equal(rotatedTask, run('PHASE4_CHALLENGES.find(c=>c.id==="search-rotated")',regs),
  'Use the original Phase 4 Search in Rotated Sorted Array mission');
assert.equal(registry.filter(c=>c.id==='search-rotated').length, 1);
assert.equal(rotatedTask.district,'search');
assert.equal(rotatedTask.money,320);
assert.equal(rotatedTask.rp,58);
const rotatedBoard = M.get('search-rotated');
assert.ok(rotatedBoard?.mission && rotatedBoard.mode==='tiles', 'The real rotated search mission needs a touch board');
assert.equal(M.resolveRoute(rotatedBoard,'search-rotated',true), null, 'Scored search is not a Library exercise');
{
  const order=['setup','scan','match','left-sorted','right-sorted','finish'];
  const draft=order.reduce((d,id,index)=>M.change(rotatedBoard,d,{type:'put',id,index}),M.fresh(rotatedBoard));
  assert.ok(M.ready(rotatedBoard,draft));
  const actual=M.code(rotatedBoard,draft);
  assert.deepEqual(JSON.parse(JSON.stringify(rotatedTask.public)),[["([4,5,6,7,0,1,2], 0)",'4'],["([4,5,6,7,0,1,2], 3)",'-1']]);
  const oldHidden=[['([1], 0)','-1'],['([1],1)','0']];
  const wrongHalf='([6,7,0,1,2,3,4,5], 7)';
  assert.deepEqual(JSON.parse(JSON.stringify(rotatedTask.hidden)),[...oldHidden,[wrongHalf,'1']]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,
    'from itertools import combinations',
    ...assertCases([...rotatedTask.public,...rotatedTask.hidden],'search_rotated'),
    'def left_range_only(nums, target):',
    '    lo, hi = 0, len(nums) - 1',
    '    while lo <= hi:',
    '        mid = (lo + hi) // 2',
    '        if nums[mid] == target: return mid',
    '        if nums[lo] <= target < nums[mid]: hi = mid - 1',
    '        else: lo = mid + 1',
    '    return -1',
    ...assertCases([...rotatedTask.public,...oldHidden],'left_range_only'),
    'assert left_range_only(*'+wrongHalf+') == -1',
    'checked = 0',
    'for size in range(8):',
    '    for ordered in combinations(range(-4, 5), size):',
    '        for pivot in range(max(size, 1)):',
    '            nums = list(ordered[pivot:] + ordered[:pivot])',
    '            before = nums[:]',
    '            for target in range(-5, 6):',
    '                expected = next((i for i, value in enumerate(nums) if value == target), -1)',
    '                assert search_rotated(nums, target) == expected, (nums, target, expected)',
    '                checked += 1',
    '            assert nums == before',
    'assert checked == 24464',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Rotated Search Assemble: all original cases, sorted-half shortcut rejection and 24,464 independent linear-oracle checks: OK');
}
const invertTask = registry.find(c=>c.id==='invert-tree');
assert.equal(invertTask,run('PHASE5_CHALLENGES.find(c=>c.id==="invert-tree")',regs),
  'Use the original Phase 5 Invert Binary Tree mission');
assert.equal(registry.filter(c=>c.id==='invert-tree').length,1);
assert.equal(registry[registry.indexOf(invertTask)-1].id,'remove-nth');
assert.equal(invertTask.fn,'invert_tree');
assert.equal(invertTask.district,'graphs');
assert.equal(invertTask.money,190);
assert.equal(invertTask.rp,30);
assert.equal(invertTask.inputAdapter,'tree_first');
assert.equal(invertTask.outputAdapter,'treenode');
const invertBoard=M.get('invert-tree');
assert.ok(invertBoard?.mission && invertBoard.mode==='tiles','The real Invert Binary Tree mission needs a touch board');
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("invert-tree")',regs));
assert.equal(M.resolveRoute(invertBoard,'invert-tree',true),null,'Scored Invert Binary Tree is not a Library exercise');
{
  const order=['base','right-to-left','left-to-right','swap','finish'];
  const draft=order.reduce((d,id,index)=>M.change(invertBoard,d,{type:'put',id,index}),M.fresh(invertBoard));
  assert.ok(M.ready(invertBoard,draft));
  const actual=M.code(invertBoard,draft);
  const publicCases=[['([4,2,7,1,3,6,9],)','[4,7,2,9,6,3,1]'],['([2,1,3],)','[2,3,1]']];
  const oldHidden=[['([],)', '[]']];
  const sparse=['([1,2,3,None,4],)','[1,3,2,None,None,4]'];
  assert.deepEqual(JSON.parse(JSON.stringify(invertTask.public)),publicCases);
  assert.deepEqual(JSON.parse(JSON.stringify(invertTask.hidden)),[...oldHidden,sparse]);
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(code,cases)=>{
    const job={fn:invertTask.fn,inputAdapter:invertTask.inputAdapter,outputAdapter:invertTask.outputAdapter,code,cases};
    const py=run('harness('+JSON.stringify(job)+')',worker);
    const result=spawnSync('python3',['-c',py+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr||result.error?.message);
    const payload=JSON.parse(result.stdout);
    assert.equal(payload.fatal,null);
    assert.equal(payload.results.length,cases.length);
    assert.ok(payload.results.every(row=>!row.error),result.stdout);
    return payload.results;
  };
  const shortcut=['def invert_tree(root):','    if root is None or root.left is None or root.right is None:',
    '        return root','    root.left, root.right = invert_tree(root.right), invert_tree(root.left)','    return root'].join('\n');
  const rows=evaluate(shortcut,[...publicCases,...oldHidden,sparse]);
  assert.deepEqual(rows.map(r=>r.ok),[true,true,true,false]);
  assert.equal(rows.at(-1).actual,'[1, 3, 2, None, None, None, 4]');
  assert.ok(evaluate(actual,[...invertTask.public,...invertTask.hidden,
    ['([5],)','[5]'],['([7,7,None,None,7],)','[7,None,7,7]']]).every(r=>r.ok));
  const oracle=`
from functools import lru_cache

class TreeNode:
    def __init__(self, val):
        self.val, self.left, self.right = val, None, None

@lru_cache(None)
def shapes(n):
    if n == 0:
        return (None,)
    return tuple((left, right) for i in range(n)
                 for left in shapes(i) for right in shapes(n - 1 - i))

def from_shape(shape, depth=0):
    if shape is None:
        return None
    root = TreeNode(depth % 3)  # Different positions can share a value.
    root.left = from_shape(shape[0], depth + 1)
    root.right = from_shape(shape[1], depth + 1)
    return root

def nodes_by_path(root):
    seen, stack = {}, [(root, '')]
    while stack:
        node, path = stack.pop()
        if node is not None:
            seen[path] = node
            stack.extend(((node.left, path + 'L'), (node.right, path + 'R')))
    return seen

flip = str.maketrans('LR', 'RL')
count = 0
for size in range(9):
    for shape in shapes(size):
        original = from_shape(shape)
        before = nodes_by_path(original)
        old_values = {path: node.val for path, node in before.items()}
        expected = {path.translate(flip): node for path, node in before.items()}
        result = invert_tree(original)
        assert result is original and nodes_by_path(result) == expected, shape
        assert all(node.val == old_values[path] for path, node in before.items()), shape
        assert invert_tree(result) is original and nodes_by_path(original) == before, shape
        count += 1
assert count == 2056
`;
  const independent=spawnSync('python3',['-c',actual+'\n'+oracle],{encoding:'utf8'});
  assert.equal(independent.status,0,independent.stderr||independent.error?.message);
  console.log('Invert Binary Tree Assemble: real TreeNode adapters, sparse shortcut rejection, 2,056 independent shape checks and double inversion: OK');
}
const depthTask = registry.find(c=>c.id==='max-depth-tree');
assert.equal(depthTask,run('PHASE5_CHALLENGES.find(c=>c.id==="max-depth-tree")',regs),
  'Use the original Phase 5 Maximum Depth of Binary Tree mission');
assert.equal(registry.filter(c=>c.id==='max-depth-tree').length,1);
assert.equal(registry[registry.indexOf(depthTask)-1].id,'invert-tree');
assert.equal(depthTask.fn,'max_depth');
assert.equal(depthTask.diff,'Easy');
assert.equal(depthTask.district,'graphs');
assert.equal(depthTask.money,180);
assert.equal(depthTask.rp,28);
assert.equal(depthTask.inputAdapter,'tree_first');
assert.equal(depthTask.outputAdapter,undefined,'Return a number, not a TreeNode');
const depthBoard=M.get('max-depth-tree');
assert.ok(depthBoard?.mission && depthBoard.mode==='tiles','The real Maximum Depth mission needs a touch board');
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("max-depth-tree")',regs));
assert.equal(M.resolveRoute(depthBoard,'max-depth-tree',true),null,'Scored Maximum Depth is not a Library exercise');
{
  const orders=[['base','left','right','combine'],['base','right','left','combine']];
  const programs=orders.map(order=>{
    const draft=order.reduce((d,id,index)=>M.change(depthBoard,d,{type:'put',id,index}),M.fresh(depthBoard));
    assert.ok(M.ready(depthBoard,draft));
    return M.code(depthBoard,draft);
  });
  const publicCases=[['([3,9,20,None,None,15,7],)','3'],['([1,None,2],)','2']];
  const oldHidden=[['([],)', '0']];
  const uneven=['([1,2,3,4,None,None,None,5],)','4'];
  assert.deepEqual(JSON.parse(JSON.stringify(depthTask.public)),publicCases);
  assert.deepEqual(JSON.parse(JSON.stringify(depthTask.hidden)),[...oldHidden,uneven]);
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(code,cases)=>{
    const job={fn:depthTask.fn,inputAdapter:depthTask.inputAdapter,code,cases};
    const py=run('harness('+JSON.stringify(job)+')',worker);
    const result=spawnSync('python3',['-c',py+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr||result.error?.message);
    const payload=JSON.parse(result.stdout);
    assert.equal(payload.fatal,null);
    assert.equal(payload.results.length,cases.length);
    assert.ok(payload.results.every(row=>!row.error),result.stdout);
    return payload.results;
  };
  const shortcut=['def max_depth(root):','    if root is None:','        return 0',
    '    return 1 + max_depth(root.right or root.left)'].join('\n');
  const rows=evaluate(shortcut,[...publicCases,...oldHidden,uneven]);
  assert.deepEqual(rows.map(r=>r.ok),[true,true,true,false]);
  assert.equal(rows.at(-1).actual,'2');
  for(const actual of programs){
    const cases=[...depthTask.public,...depthTask.hidden,['([0],)','1'],['([7,7,7,None,7],)','3']];
    assert.ok(evaluate(actual,cases).every(r=>r.ok));
  }
  const oracle=`
from functools import lru_cache

class TreeNode:
    def __init__(self, val, left, right):
        self.val, self.left, self.right = val, left, right

@lru_cache(None)
def shapes(n):
    if n == 0:
        return (None,)
    return tuple((left, right) for i in range(n)
                 for left in shapes(i) for right in shapes(n - 1 - i))

def from_shape(shape, depth=0):
    if shape is None:
        return None
    return TreeNode(depth % 2, from_shape(shape[0], depth + 1), from_shape(shape[1], depth + 1))

def level_order(root):
    level, levels, links = [root] if root is not None else [], 0, []
    while level:
        links.extend((node, node.left, node.right, node.val) for node in level)
        level = [child for node in level for child in (node.left, node.right) if child is not None]
        levels += 1
    return levels, links

checked = 0
for size in range(9):
    for shape in shapes(size):
        root = from_shape(shape)
        before = level_order(root)
        assert max_depth(root) == before[0], shape
        assert level_order(root) == before, (shape, 'measuring depth changed the tree')
        checked += 1
assert checked == 2056
`;
  const independent=spawnSync('python3',['-c',programs[0]+'\n'+oracle],{encoding:'utf8'});
  assert.equal(independent.status,0,independent.stderr||independent.error?.message);
  console.log('Maximum Depth of Binary Tree Assemble: real TreeNode adapter, right-first shortcut rejection, both child orders and 2,056 independent level-order shape checks without mutation: OK');
}
const sameTask=registry.find(c=>c.id==='same-tree');
assert.equal(sameTask,run('PHASE5_CHALLENGES.find(c=>c.id==="same-tree")',regs),'Use the original Phase 5 Same Tree');
assert.equal(registry.filter(c=>c.id==='same-tree').length,1);
assert.equal(registry[registry.indexOf(sameTask)-1].id,'max-depth-tree');
assert.deepEqual([sameTask.fn,sameTask.inputAdapter,sameTask.diff,sameTask.district,sameTask.money,sameTask.rp],
  ['is_same_tree','two_trees','Easy','graphs',180,28]);
const sameBoard=M.get('same-tree');
assert.ok(sameBoard?.mission && sameBoard.mode==='tiles','The real Same Tree mission needs a touch board');
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("same-tree")',regs));
assert.equal(M.resolveRoute(sameBoard,'same-tree',true),null,'The scored board is not a Library exercise');
{
  const order=['missing','value','left','right','combine'];
  const draft=order.reduce((d,id,index)=>M.change(sameBoard,d,{type:'put',id,index}),M.fresh(sameBoard));
  assert.ok(M.ready(sameBoard,draft));
  const code=M.code(sameBoard,draft);
  const publicCases=[['([1,2,3],[1,2,3])','True'],['([1,2],[1,None,2])','False']];
  const empty=['([],[])','True'];
  const changed=['([1,2,3,None,4],[1,2,3,None,9])','False'];
  assert.deepEqual(JSON.parse(JSON.stringify(sameTask.public)),publicCases);
  assert.deepEqual(JSON.parse(JSON.stringify(sameTask.hidden)),[empty,changed]);
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(source,cases)=>{
    const job={fn:sameTask.fn,inputAdapter:sameTask.inputAdapter,code:source,cases};
    const py=run('harness('+JSON.stringify(job)+')',worker);
    const result=spawnSync('python3',['-c',py+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr||result.error?.message);
    const out=JSON.parse(result.stdout);
    assert.equal(out.fatal,null);
    assert.equal(out.results.length,cases.length);
    assert.ok(out.results.every(row=>!row.error),result.stdout);
    return out.results;
  };
  const shortcut=['def is_same_tree(p, q):','    if p is None or q is None:','        return p is q',
    '    return is_same_tree(p.left, q.left) and is_same_tree(p.right, q.right)'].join('\n');
  const rows=evaluate(shortcut,[...publicCases,empty,changed]);
  assert.deepEqual(rows.map(row=>row.ok),[true,true,true,false]);
  assert.equal(rows.at(-1).actual,'True');
  const cases=[...sameTask.public,...sameTask.hidden,['([],[0])','False'],['([0],[])','False'],
    ['([0,None,1],[0,1])','False'],['([0,None,0,None,-1],[0,None,0,None,-1])','True']];
  for(const actual of [code,sameTask.solution]) assert.ok(evaluate(actual,cases).every(row=>row.ok));
  const oracle=`
from functools import lru_cache
class Node:
    def __init__(self, val, left, right):
        self.val, self.left, self.right = val, left, right

@lru_cache(None)
def trees(n):
    if n == 0:
        return (None,)
    return tuple(Node(value, left, right) for i in range(n) for left in trees(i)
                 for right in trees(n - i - 1) for value in (-1, 0))

def paths(root):
    pending = [(root, '')]
    result = {}
    while pending:
        node, path = pending.pop()
        if node is not None:
            result[path] = node.val
            pending.extend(((node.left, path + 'L'), (node.right, path + 'R')))
    return result

samples = [(t, paths(t)) for size in range(5) for t in trees(size)]
checked = 0
for p, a in samples:
    for q, b in samples:
        assert is_same_tree(p, q) is (a == b), (a, b)
        checked += 1
    assert paths(p) == a, 'The comparison mutated its inputs'
assert checked == 75625
`;
  const independent=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(independent.status,0,independent.stderr||independent.error?.message);
  console.log('Same Tree Assemble: real two_trees adapter, nested value shortcut rejected, and 75,625 independent path/value checks without mutation: OK');
}
const levelTask=registry.find(c=>c.id==='level-order');
assert.equal(levelTask,run('PHASE5_CHALLENGES.find(c=>c.id==="level-order")',regs),'Use the existing Phase 5 Level Order mission');
assert.equal(registry.filter(c=>c.id==='level-order').length,1);
assert.equal(registry[registry.indexOf(levelTask)-1].id,'same-tree');
assert.deepEqual([levelTask.fn,levelTask.inputAdapter,levelTask.diff,levelTask.district,levelTask.money,levelTask.rp],
  ['level_order','tree_first','Medium','graphs',310,55]);
const levelBoard=M.get('level-order');
assert.ok(levelBoard?.mission && levelBoard.mode==='tiles','The original Level Order Traversal needs a touch board');
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("level-order")',regs));
assert.ok(!M.challengeIds.includes('level-order'));
assert.equal(M.resolveRoute(levelBoard,'level-order',true),null);
{
  const order=['prepare','queue','level','visit','left','right','record','done'];
  const draft=order.reduce((d,id,index)=>M.change(levelBoard,d,{type:'put',id,index}),M.fresh(levelBoard));
  assert.ok(M.ready(levelBoard,draft));
  const code=M.code(levelBoard,draft);
  for(const source of [code, levelTask.solution]){
    for(const syntax of ['from collections import deque','deque([root])','range(len(queue))','queue.popleft()','queue.append(node.left)','queue.append(node.right)']) assert.ok(source.includes(syntax),syntax);
    assert.doesNotMatch(source,/\.pop\(0\)/);
  }
  const publicCases=[['([3,9,20,None,None,15,7],)','[[3],[9,20],[15,7]]'],['([1],)','[[1]]']];
  assert.deepEqual(JSON.parse(JSON.stringify(levelTask.public)),publicCases);
  assert.deepEqual(JSON.parse(JSON.stringify(levelTask.hidden)),[['([],)', '[]'],['([4,4,5,None,4,5,None],)','[[4],[4,5],[4,5]]']]);
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(source,cases)=>{
    const job={fn:levelTask.fn,inputAdapter:levelTask.inputAdapter,code:source,cases};
    const python=run('harness('+JSON.stringify(job)+')',worker);
    const result=spawnSync('python3',['-c',python+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr||result.error?.message);
    const out=JSON.parse(result.stdout);
    assert.equal(out.fatal,null);
    assert.equal(out.results.length,cases.length);
    assert.ok(out.results.every(row=>!row.error),result.stdout);
    return out.results;
  };
  const dfs=[
    'def level_order(root):',
    '    levels = []',
    '    def walk(node, depth):',
    '        if node is None:',
    '            return',
    '        if depth == len(levels):',
    '            levels.append([])',
    '        levels[depth].append(node.val)',
    '        walk(node.left, depth + 1)',
    '        walk(node.right, depth + 1)',
    '    walk(root, 0)',
    '    return levels',
  ].join('\n');
  const shortcut=dfs.replace('    def walk', '    seen = set()\n    def walk')
    .replace('node is None:', 'node is None or node.val in seen:')
    .replace('        if depth', '        seen.add(node.val)\n        if depth');
  const actualCases=[...levelTask.public,...levelTask.hidden];
  assert.deepEqual(evaluate(shortcut,actualCases).map(row=>row.ok),[true,true,true,false]);
  for(const source of [code,levelTask.solution,dfs])assert.ok(evaluate(source,actualCases).every(row=>row.ok));
  const oracle=`
from functools import lru_cache

class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

@lru_cache(None)
def trees(n):
    if not n:
        return (None,)
    return tuple(Node(value, left, right) for i in range(n) for left in trees(i)
                 for right in trees(n - i - 1) for value in (-1, 0))

def dfs_levels(root):
    levels = []
    def visit(node, depth):
        if node is None:
            return
        if depth == len(levels):
            levels.append([])
        levels[depth].append(node.val)
        visit(node.left, depth + 1)
        visit(node.right, depth + 1)
    visit(root, 0)
    return levels

n = 0
for size in range(7):
    for root in trees(size):
        expected = dfs_levels(root)
        assert level_order(root) == expected
        assert dfs_levels(root) == expected
        n += 1
assert n == 10067, n
for side in ("left", "right"):
    root = None
    for _ in range(700):
        parent = Node(7)
        setattr(parent, side, root)
        root = parent
    assert level_order(root) == [[7]] * 700
`;
  for(const source of [code,levelTask.solution]){
    const independent=spawnSync('python3',['-c',source+'\n'+oracle],{encoding:'utf8'});
    assert.equal(independent.status,0,independent.stderr||independent.error?.message);
  }
  console.log('Level Order Assemble: real judge rejects deduplicating values and accepts DFS; 10,067 independent shapes/value cases and both 700-node chains pass: OK');
}
const bstTask=registry.find(c=>c.id==='validate-bst');
assert.equal(bstTask,run('PHASE5_CHALLENGES.find(c=>c.id==="validate-bst")',regs),'Use the original Phase 5 Validate BST');
assert.equal(registry.filter(c=>c.id==='validate-bst').length,1);
assert.equal(registry[registry.indexOf(bstTask)-1].id,'level-order');
assert.deepEqual([bstTask.fn,bstTask.inputAdapter,bstTask.diff,bstTask.district,bstTask.money,bstTask.rp],
  ['is_valid_bst','tree_first','Medium','search',320,58]);
const bstBoard=M.get('validate-bst');
assert.ok(bstBoard?.mission && bstBoard.mode==='tiles','The original Validate BST needs a touch board');
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("validate-bst")',regs));
assert.ok(!M.challengeIds.includes('validate-bst'));
assert.equal(M.resolveRoute(bstBoard,'validate-bst',true),null);
{
  const order=['helper','missing','lower','upper','left','right','start'];
  const draft=order.reduce((d,id,index)=>M.change(bstBoard,d,{type:'put',id,index}),M.fresh(bstBoard));
  assert.ok(M.ready(bstBoard,draft));
  const code=M.code(bstBoard,draft);
  const publicCases=[['([2,1,3],)','True'],['([5,1,4,None,None,3,6],)','False']];
  const oldHidden=['([2,2,2],)','False'];
  const deep=['([10,5,15,None,None,6,20],)','False'];
  assert.deepEqual(JSON.parse(JSON.stringify(bstTask.public)),publicCases);
  assert.deepEqual(JSON.parse(JSON.stringify(bstTask.hidden)),[oldHidden,deep]);
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(source,cases)=>{
    const job={fn:bstTask.fn,inputAdapter:bstTask.inputAdapter,code:source,cases};
    const generated=run('harness('+JSON.stringify(job)+')',worker);
    const proc=spawnSync('python3',['-c',generated+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
    const out=JSON.parse(proc.stdout);
    assert.equal(out.fatal,null);
    assert.equal(out.results.length,cases.length);
    assert.ok(out.results.every(row=>!row.error),proc.stdout);
    return out.results;
  };
  const shortcut=[
    'def is_valid_bst(root):',
    '    if root is None: return True',
    '    if root.left is not None and root.left.val >= root.val: return False',
    '    if root.right is not None and root.right.val <= root.val: return False',
    '    return is_valid_bst(root.left) and is_valid_bst(root.right)',
  ].join('\n');
  const cases=[...bstTask.public,...bstTask.hidden];
  assert.deepEqual(evaluate(shortcut,cases).map(row=>row.ok),[true,true,true,false]);
  const alt=[
    'def is_valid_bst(root):',
    '    stack, values = [], []',
    '    while root is not None or stack:',
    '        while root is not None:',
    '            stack.append(root)',
    '            root = root.left',
    '        root = stack.pop()',
    '        values.append(root.val)',
    '        root = root.right',
    '    return all(a < b for a, b in zip(values, values[1:]))',
  ].join('\n');
  const extra=[
    ['([],)', 'True'], ['([-2,-5,0,None,-3,-1,3],)', 'True'],
    ['([10,5,15,2,12],)', 'False'], ['([10,5,15,None,10],)', 'False'],
  ];
  for(const source of [code,bstTask.solution,alt])assert.ok(evaluate(source,[...cases,...extra]).every(row=>row.ok));
  const oracle=`
from functools import lru_cache

class Node:
    def __init__(self, val, left, right):
        self.val, self.left, self.right = val, left, right

@lru_cache(None)
def trees(size):
    if size == 0:
        return (None,)
    return tuple(Node(v, l, r) for i in range(size) for l in trees(i)
                 for r in trees(size - 1 - i) for v in (-2, 0, 3))

def inorder(root):
    if root is None:
        return ()
    return inorder(root.left) + (root.val,) + inorder(root.right)

checked = 0
for size in range(6):
    for root in trees(size):
        values = inorder(root)
        assert is_valid_bst(root) is all(a < b for a, b in zip(values, values[1:]))
        assert inorder(root) == values
        checked += 1
assert checked == 11497, checked
`;
  for(const source of [code,bstTask.solution]){
    const proc=spawnSync('python3',['-c',source+'\n'+oracle],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
  }
  console.log('Validate BST Assemble: ancestor-only violation catches parent-only checks, strict duplicates and valid sparse trees, inorder alternative and 11,497 independent tree cases: OK');
}
const kthBstTask=registry.find(c=>c.id==='kth-smallest-bst');
assert.equal(kthBstTask,run('PHASE5_CHALLENGES.find(c=>c.id==="kth-smallest-bst")',regs),'Use the original Phase 5 BST rank mission');
assert.equal(registry.filter(c=>c.id==='kth-smallest-bst').length,1);
assert.equal(registry[registry.indexOf(kthBstTask)-1].id,'validate-bst');
assert.deepEqual([kthBstTask.fn,kthBstTask.inputAdapter,kthBstTask.diff,kthBstTask.district,kthBstTask.money,kthBstTask.rp],
  ['kth_smallest','tree_first','Medium','search',320,58]);
const kthBstBoard=M.get('kth-smallest-bst');
assert.ok(kthBstBoard?.mission && kthBstBoard.mode==='tiles','The original Kth Smallest in BST needs its touch board');
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("kth-smallest-bst")',regs));
assert.ok(!M.challengeIds.includes('kth-smallest-bst'));
assert.equal(M.resolveRoute(kthBstBoard,'kth-smallest-bst',true),null);
{
  const order=['stack','walk','left','visit','rank','found','right'];
  const draft=order.reduce((d,id,index)=>M.change(kthBstBoard,d,{type:'put',id,index}),M.fresh(kthBstBoard));
  assert.ok(M.ready(kthBstBoard,draft));
  const code=M.code(kthBstBoard,draft);
  const publicCases=[['([3,1,4,None,2],1)','1'],['([5,3,6,2,4,None,None,1],3)','3']];
  const oldHidden=['([2,1,3],2)','2'];
  const rightLeft=['([8,3,12,1,6,10,14,None,None,4,7,9,11,13,15],3)','4'];
  assert.deepEqual(JSON.parse(JSON.stringify(kthBstTask.public)),publicCases);
  assert.deepEqual(JSON.parse(JSON.stringify(kthBstTask.hidden)),[oldHidden,rightLeft]);
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(source,cases)=>{
    const job={fn:kthBstTask.fn,inputAdapter:kthBstTask.inputAdapter,code:source,cases};
    const generated=run('harness('+JSON.stringify(job)+')',worker);
    const proc=spawnSync('python3',['-c',generated+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
    const out=JSON.parse(proc.stdout);
    assert.equal(out.fatal,null);
    assert.equal(out.results.length,cases.length);
    assert.ok(out.results.every(row=>!row.error),proc.stdout);
    return out.results;
  };
  const shortcut=[
    'def kth_smallest(root, k):',
    '    stack = []',
    '    while root is not None:',
    '        stack.append(root)',
    '        root = root.left',
    '    while stack:',
    '        node = stack.pop()',
    '        k -= 1',
    '        if k == 0: return node.val',
    '        if node.right is not None: stack.append(node.right)',
  ].join('\n');
  const cases=[...kthBstTask.public,...kthBstTask.hidden];
  const wrong=evaluate(shortcut,cases);
  assert.deepEqual(wrong.map(row=>row.ok),[true,true,true,false]);
  assert.equal(wrong.at(-1).actual,'6');
  const alternative=[
    'def kth_smallest(root, k):',
    '    def ordered(node):',
    '        if node is not None:',
    '            yield from ordered(node.left)',
    '            yield node.val',
    '            yield from ordered(node.right)',
    '    for rank, value in enumerate(ordered(root), 1):',
    '        if rank == k: return value',
  ].join('\n');
  const extra=[['([-10],1)','-10'],['([3,1,4,None,2],4)','4'],['([0,-5,10,None,-1,7,13],4)','7']];
  for(const source of [code,kthBstTask.solution,alternative])assert.ok(evaluate(source,[...cases,...extra]).every(row=>row.ok));
  const oracle=`
from functools import lru_cache

class Node:
    def __init__(self, val, left, right):
        self.val, self.left, self.right = val, left, right

@lru_cache(None)
def shapes(size):
    if size == 0:
        return (None,)
    return tuple((l,r) for i in range(size) for l in shapes(i) for r in shapes(size - 1 - i))

def shape_with_values(shape, values):
    if shape is None:
        return None
    left = shape_with_values(shape[0], values)
    val = next(values)
    return Node(val, left, shape_with_values(shape[1], values))

def collect(root):
    pending, values = [root], []
    while pending:
        node = pending.pop()
        if node is not None:
            values.append(node.val)
            pending.extend((node.left, node.right))
    return sorted(values)

checked = 0
for size in range(1, 8):
    for shape in shapes(size):
        for start, step in ((-23, 3), (-2, 7)):
            root = shape_with_values(shape, iter(start + step*i for i in range(size)))
            expected = collect(root)
            for k, value in enumerate(expected, 1):
                assert kth_smallest(root, k) == value
                checked += 1
            assert collect(root) == expected
assert checked == 8162, checked

class StopAtFirst:
    val = -4
    left = None

    @property
    def right(self):
        raise AssertionError("Visited a branch after reaching the requested rank")

assert kth_smallest(StopAtFirst(), 1) == -4
`;
  for(const source of [code,kthBstTask.solution]){
    const proc=spawnSync('python3',['-c',source+'\n'+oracle],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
  }
  console.log('Kth Smallest in BST Assemble: shortcut returns 6 instead of 4, generator alternative accepted, 8,162 independent sorted ranks and early stop: OK');
}
const redundant = registry.find(c=>c.id==='redundant-connection');
assert.equal(redundant,run('PHASE4_CHALLENGES.find(c=>c.id==="redundant-connection")',regs),
  'Use the original Phase 4 Redundant Connection mission');
assert.equal(registry.filter(c=>c.id==='redundant-connection').length,1);
assert.equal(redundant.fn,'find_redundant_connection');
assert.equal(redundant.diff,'Medium');
assert.equal(redundant.district,'graphs');
assert.equal(redundant.money,360);
assert.equal(redundant.rp,70);
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("redundant-connection")',regs));
const redundantBoard=M.get('redundant-connection');
assert.ok(redundantBoard?.mission && redundantBoard.mode==='tiles','The real Redundant Connection mission needs a touch board');
assert.equal(M.resolveRoute(redundantBoard,'redundant-connection',true),null,'Scored Redundant Connection is not a Library exercise');
{
  const order=['setup','find','climb','representative','edges','roots','cycle','by-size','join'];
  const draft=order.reduce((d,id,index)=>M.change(redundantBoard,d,{type:'put',id,index}),M.fresh(redundantBoard));
  assert.ok(M.ready(redundantBoard,draft));
  const actual=M.code(redundantBoard,draft);
  assert.deepEqual(JSON.parse(JSON.stringify(redundant.public)),[
    ['([[1,2],[1,3],[2,3]],)','[2,3]'], ['([[1,2],[2,3],[3,4],[1,4],[1,5]],)','[1,4]']
  ]);
  const oldHidden=[['([[1,2],[2,3],[1,3]],)','[1,3]']];
  const separateGroups='([[1,2],[3,4],[2,3],[1,4]],)';
  assert.deepEqual(JSON.parse(JSON.stringify(redundant.hidden)),[...oldHidden,[separateGroups,'[1,4]']]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,
    'from itertools import combinations',
    ...assertCases([...redundant.public,...redundant.hidden],'find_redundant_connection'),
    'def seen_only(edges):',
    '    seen = set()',
    '    for a, b in edges:',
    '        if a in seen and b in seen: return [a, b]',
    '        seen.update((a, b))',
    ...assertCases([...redundant.public,...oldHidden],'seen_only'),
    'assert seen_only(*'+separateGroups+') == [2, 3]',
    'def reachable(edges, start):',
    '    found = {start}',
    '    queue = [start]',
    '    for node in queue:',
    '        for a, b in edges:',
    '            neighbor = b if node == a else a if node == b else None',
    '            if neighbor is not None and neighbor not in found:',
    '                found.add(neighbor)',
    '                queue.append(neighbor)',
    '    return found',
    'def removal_oracle(edges):',
    '    for i in range(len(edges) - 1, -1, -1):',
    '        a, b = edges[i]',
    '        if b in reachable(edges[:i] + edges[i + 1:], a):',
    '            return [a, b]',
    'graphs = checked = 0',
    'for n in range(3, 7):',
    '    for edges in combinations(combinations(range(1, n + 1), 2), n):',
    '        if len(reachable(edges, 1)) != n: continue',
    '        graphs += 1',
    '        for order in (edges, edges[::-1], edges[1:] + edges[:1]):',
    '            attempt = [list(edge) for edge in order]',
    '            expected = removal_oracle(order)',
    '            assert find_redundant_connection(attempt) == expected, (order, expected)',
    '            assert tuple(tuple(edge) for edge in attempt) == order',
    '            checked += 1',
    'assert graphs == 3898 and checked == 11694',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Redundant Connection Assemble: original cases, endpoint-only shortcut rejection and 11,694 independent edge-order checks: OK');
}
const minPath = registry.find(c=>c.id==='min-path-sum');
assert.equal(minPath,run('PHASE4_CHALLENGES.find(c=>c.id==="min-path-sum")',regs),
  'Use the original Phase 4 Minimum Path Sum mission');
assert.equal(registry.filter(c=>c.id==='min-path-sum').length,1);
assert.equal(minPath.fn,'min_path_sum');
assert.equal(minPath.diff,'Medium');
assert.equal(minPath.district,'dp');
assert.equal(minPath.money,330);
assert.equal(minPath.rp,62);
assert.ok(run('PRACTICE_PLAYLISTS.dp.ids.includes("min-path-sum")',regs));
const minPathBoard=M.get('min-path-sum');
assert.ok(minPathBoard?.mission && minPathBoard.mode==='tiles','The real Minimum Path Sum mission needs a touch board');
assert.equal(M.resolveRoute(minPathBoard,'min-path-sum',true),null,'Scored Minimum Path Sum is not a Library exercise');
{
  const order=['setup','rows','cells','above','left','cost','finish'];
  const draft=order.reduce((d,id,index)=>M.change(minPathBoard,d,{type:'put',id,index}),M.fresh(minPathBoard));
  assert.ok(M.ready(minPathBoard,draft));
  const actual=M.code(minPathBoard,draft);
  assert.deepEqual(JSON.parse(JSON.stringify(minPath.public)),[
    ['([[1,3,1],[1,5,1],[4,2,1]],)','7'], ['([[1,2,3],[4,5,6]],)','12']
  ]);
  const oldHidden=[['([[5]],)','5']];
  const greedyTrap='([[1,9,9],[1,8,1],[1,2,1]],)';
  assert.deepEqual(JSON.parse(JSON.stringify(minPath.hidden)),[...oldHidden,[greedyTrap,'6']]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,
    'from itertools import product',
    ...assertCases([...minPath.public,...minPath.hidden],'min_path_sum'),
    'def greedy_backward(grid):',
    '    r, c = len(grid) - 1, len(grid[0]) - 1',
    '    total = grid[r][c]',
    '    while r or c:',
    '        if r and (not c or grid[r - 1][c] < grid[r][c - 1]):',
    '            r -= 1',
    '        else:',
    '            c -= 1',
    '        total += grid[r][c]',
    '    return total',
    ...assertCases([...minPath.public,...oldHidden],'greedy_backward'),
    'assert greedy_backward(*'+greedyTrap+') == 12',
    'def route_costs(grid, r=0, c=0, total=0):',
    '    total += grid[r][c]',
    '    if r == len(grid) - 1 and c == len(grid[0]) - 1:',
    '        yield total',
    '    if r + 1 < len(grid): yield from route_costs(grid, r + 1, c, total)',
    '    if c + 1 < len(grid[0]): yield from route_costs(grid, r, c + 1, total)',
    'checked = 0',
    'for rows in range(1, 4):',
    '    for cols in range(1, 4):',
    '        for weights in product(range(3), repeat=rows * cols):',
    '            grid = [list(weights[r * cols:(r + 1) * cols]) for r in range(rows)]',
    '            expected = min(route_costs(grid))',
    '            assert min_path_sum(grid) == expected, (grid, expected)',
    '            assert tuple(w for row in grid for w in row) == weights',
    '            checked += 1',
    'assert checked == 21297',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Minimum Path Sum Assemble: original cases, neighbor-greedy shortcut rejection and 21,297 independent grid-path checks: OK');
}
const components = registry.find(c=>c.id==='connected-components');
assert.equal(components,run('PHASE4_CHALLENGES.find(c=>c.id==="connected-components")',regs),
  'Use the original Phase 4 Number of Connected Components mission');
assert.equal(registry.filter(c=>c.id==='connected-components').length,1);
assert.equal(components.fn,'count_components');
assert.equal(components.diff,'Medium');
assert.equal(components.district,'graphs');
assert.equal(components.money,350);
assert.equal(components.rp,68);
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("connected-components")',regs));
const componentsBoard=M.get('connected-components');
assert.ok(componentsBoard?.mission && componentsBoard.mode==='tiles','The real Number of Connected Components mission needs a touch board');
assert.equal(M.resolveRoute(componentsBoard,'connected-components',true),null,'Scored Components is not a Library exercise');
{
  const order=['adjacency','edges','setup','starts','seed','visit','enqueue','finish'];
  const draft=order.reduce((d,id,index)=>M.change(componentsBoard,d,{type:'put',id,index}),M.fresh(componentsBoard));
  assert.ok(M.ready(componentsBoard,draft));
  const actual=M.code(componentsBoard,draft);
  assert.deepEqual(JSON.parse(JSON.stringify(components.public)),[
    ['(5, [[0,1],[1,2],[3,4]])','2'], ['(5, [[0,1],[1,2],[2,3],[3,4]])','1']
  ]);
  const oldHidden=[['(3, [])','3']];
  const isolated='(5, [[0,1],[2,3]])';
  assert.deepEqual(JSON.parse(JSON.stringify(components.hidden)),[...oldHidden,[isolated,'3']]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,
    'from itertools import combinations',
    ...assertCases([...components.public,...components.hidden],'count_components'),
    'def endpoints_only(n, edges):',
    '    if not edges: return n',
    '    groups = [{node} for node in {x for edge in edges for x in edge}]',
    '    for a, b in edges:',
    '        left = next(g for g in groups if a in g)',
    '        right = next(g for g in groups if b in g)',
    '        if left is not right:',
    '            groups.remove(right)',
    '            left.update(right)',
    '    return len(groups)',
    ...assertCases([...components.public,...oldHidden],'endpoints_only'),
    'assert endpoints_only(*'+isolated+') == 2',
    'def merge_oracle(n, edges):',
    '    groups = [{node} for node in range(n)]',
    '    for a, b in edges:',
    '        pair = {a, b}',
    '        groups = [g for g in groups if g.isdisjoint(pair)] + [set().union(*(g for g in groups if not g.isdisjoint(pair)))]',
    '    return len(groups)',
    'checked = 0',
    'for n in range(7):',
    '    pairs = list(combinations(range(n), 2))',
    '    for mask in range(1 << len(pairs)):',
    '        original = [edge for bit, edge in enumerate(pairs) if mask >> bit & 1]',
    '        for arrangement in (original, [(b, a) for a, b in reversed(original)]):',
    '            edges = [list(edge) for edge in arrangement]',
    '            expected = merge_oracle(n, original)',
    '            assert count_components(n, edges) == expected, (n, edges, expected)',
    '            assert [tuple(edge) for edge in edges] == arrangement',
    '        checked += 1',
    'assert checked == 33868',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Connected Components Assemble: original cases, endpoint-only shortcut rejection and 33,868 independent graph checks in both orientations: OK');
}
const validPalindrome = registry.find(c=>c.id==='valid-palindrome');
assert.equal(validPalindrome,run('PHASE4_CHALLENGES.find(c=>c.id==="valid-palindrome")',regs),
  'Use the original Phase 4 Valid Palindrome mission');
assert.equal(registry.filter(c=>c.id==='valid-palindrome').length,1);
assert.equal(validPalindrome.district,'arrays');
assert.equal(validPalindrome.money,130);
assert.equal(validPalindrome.rp,20);
const palindromeBoard=M.get('valid-palindrome');
assert.ok(palindromeBoard?.mission && palindromeBoard.mode==='tiles','The real Valid Palindrome mission needs a touch board');
assert.equal(M.resolveRoute(palindromeBoard,'valid-palindrome',true),null,'Scored palindrome is not a Library exercise');
{
  const order=['bounds','scan','skip-left','skip-right','match','move','finish'];
  const draft=order.reduce((d,id,index)=>M.change(palindromeBoard,d,{type:'put',id,index}),M.fresh(palindromeBoard));
  assert.ok(M.ready(palindromeBoard,draft));
  const actual=M.code(palindromeBoard,draft);
  assert.match(actual,/not s\[left\]\.isalnum\(\)/);
  assert.match(actual,/s\[left\]\.lower\(\) != s\[right\]\.lower\(\)/);
  assert.deepEqual(JSON.parse(JSON.stringify(validPalindrome.public)),[
    ["('A man, a plan, a canal: Panama',)",'True'], ["('race a car',)",'False']
  ]);
  const oldHidden=[["(' ',)",'True']];
  const digits="('0P',)";
  assert.deepEqual(JSON.parse(JSON.stringify(validPalindrome.hidden)),[...oldHidden,[digits,'False']]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const shortcut=actual.replace('is_palindrome(s)','letters_only(s)').replaceAll('.isalnum()','.isalpha()');
  const source=[
    actual, shortcut,
    'from itertools import product',
    ...assertCases([...validPalindrome.public,...validPalindrome.hidden],'is_palindrome'),
    ...assertCases([...validPalindrome.public,...oldHidden],'letters_only'),
    'assert letters_only(*'+digits+') is True',
    'checked = 0',
    'for size in range(6):',
    "    for chars in product(('A', 'a', 'b', '0', '1', '!', ' ', 'é', 'É'), repeat=size):",
    "        text = ''.join(chars)",
    '        normalized = tuple(ch.lower() for ch in text if ch.isalnum())',
    '        assert is_palindrome(text) == (normalized == normalized[::-1]), text',
    '        checked += 1',
    'assert checked == 66430',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Valid Palindrome Assemble: original cases, letters-only shortcut rejection and 66,430 independent normalized-sequence checks: OK');
}
const findMinimum = registry.find(c=>c.id==='find-min-rotated');
assert.equal(findMinimum,run('PHASE4_CHALLENGES.find(c=>c.id==="find-min-rotated")',regs),
  'Use the original Phase 4 Find Minimum in Rotated Sorted Array mission');
assert.equal(registry.filter(c=>c.id==='find-min-rotated').length,1);
assert.equal(findMinimum.district,'search');
assert.equal(findMinimum.money,300);
assert.equal(findMinimum.rp,54);
const minimumBoard=M.get('find-min-rotated');
assert.ok(minimumBoard?.mission && minimumBoard.mode==='tiles', 'The real Find Minimum mission needs a touch board');
assert.equal(M.resolveRoute(minimumBoard,'find-min-rotated',true),null,'Scored Find Minimum is not a Library exercise');
assert.ok(run(`(() => {
  const {ids, visibleLimit=10}=PRACTICE_PLAYLISTS.foundations;
  const buttons=ids.slice(0,visibleLimit);
  return buttons.includes('find-min-rotated') && buttons.includes('valid-anagram');
})()`,regs), 'Show Find Minimum without displacing Valid Anagram in Learn → Foundations Mix');
{
  const order=['bounds','loop','mid','compare','keep','answer'];
  const draft=order.reduce((d,id,index)=>M.change(minimumBoard,d,{type:'put',id,index}),M.fresh(minimumBoard));
  assert.ok(M.ready(minimumBoard,draft));
  const actual=M.code(minimumBoard,draft);
  assert.match(actual,/^ +right = mid$/m);
  assert.deepEqual(JSON.parse(JSON.stringify(findMinimum.public)),[
    ['([3,4,5,1,2],)','1'], ['([4,5,6,7,0,1,2],)','0']
  ]);
  const oldHidden=[['([11,13,15,17],)','11']];
  const midpoint='([5,6,1,2,3],)';
  assert.deepEqual(JSON.parse(JSON.stringify(findMinimum.hidden)),[...oldHidden,[midpoint,'1']]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,
    'from itertools import combinations',
    ...assertCases([...findMinimum.public,...findMinimum.hidden],'find_min'),
    'def drop_midpoint(nums):',
    '    left, right = 0, len(nums) - 1',
    '    while left < right:',
    '        if nums[left] < nums[right]: return nums[left]',
    '        mid = (left + right) // 2',
    '        if nums[mid] > nums[right]: left = mid + 1',
    '        else: right = mid - 1',
    '    return nums[left]',
    ...assertCases([...findMinimum.public,...oldHidden],'drop_midpoint'),
    'assert drop_midpoint(*'+midpoint+') == 5',
    'checked = 0',
    'for size in range(1, 9):',
    '    for ordered in combinations(range(-5, 6), size):',
    '        for pivot in range(size):',
    '            nums = list(ordered[pivot:] + ordered[:pivot])',
    '            before = nums[:]',
    '            expected = min(nums)',
    '            assert find_min(nums) == expected, (nums, expected)',
    '            assert nums == before',
    '            checked += 1',
    'assert checked == 10648',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Find Minimum Assemble: original cases, midpoint shortcut rejection and 10,648 independent minimum-oracle rotations: OK');
}
const histogram = registry.find(c=>c.id==='largest-rectangle');
assert.equal(histogram,run('PHASE4_CHALLENGES.find(c=>c.id==="largest-rectangle")',regs),
  'Use the original Phase 4 Largest Rectangle in Histogram mission');
assert.equal(registry.filter(c=>c.id==='largest-rectangle').length,1);
assert.deepEqual([histogram.district,histogram.diff,histogram.money,histogram.rp],['structures','Hard',540,105]);
const histogramBoard=M.get('largest-rectangle');
assert.ok(histogramBoard?.mission && histogramBoard.mode==='tiles',
  'The real Largest Rectangle in Histogram mission needs a touch board');
assert.equal(M.resolveRoute(histogramBoard,'largest-rectangle',true),null,
  'The scored histogram board cannot be opened from the Library');
{
  const order=['setup','scan','start','taller','pop','area','push','finish'];
  const draft=order.reduce((d,id,index)=>M.change(histogramBoard,d,{type:'put',id,index}),M.fresh(histogramBoard));
  assert.ok(M.ready(histogramBoard,draft));
  const actual=M.code(histogramBoard,draft);
  const given=[["([2,1,5,6,2,3],)","10"],["([2,4],)","4"]];
  const oldHidden=[["([],)","0"],["([1],)","1"]];
  const carry="([2,1,2],)", flush="([2,4,4],)";
  assert.deepEqual(JSON.parse(JSON.stringify(histogram.public)),given);
  assert.deepEqual(JSON.parse(JSON.stringify(histogram.hidden)),[...oldHidden,[carry,"3"],[flush,"8"]]);
  const withNoCarry=actual.replace('start, top = stack.pop()', 'left, top = stack.pop()')
    .replace('top * (right - start)', 'top * (right - left)');
  const withNoFlush=actual.replace('enumerate(heights + [0])','enumerate(heights)')
    .replace('return best','return max(best, max(heights, default=0))');
  assert.notEqual(withNoCarry,actual);
  assert.notEqual(withNoFlush,actual);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const python=[
    actual,
    withNoCarry.replace('largest_rectangle_area','no_carry'),
    withNoFlush.replace('largest_rectangle_area','no_flush'),
    'from itertools import product',
    ...assertCases([...histogram.public,...histogram.hidden],'largest_rectangle_area'),
    ...assertCases([...given,...oldHidden],'no_carry'),
    ...assertCases([...given,...oldHidden],'no_flush'),
    'assert no_carry(*'+carry+') == 2 and no_carry(*'+flush+') == 8',
    'assert no_flush(*'+flush+') == 4',
    'checked = 0',
    'for n in range(8):',
    '    for heights in product(range(4), repeat=n):',
    '        expected = max((min(heights[i:j]) * (j-i) for i in range(n) for j in range(i+1,n+1)), default=0)',
    '        candidate = list(heights)',
    '        assert largest_rectangle_area(candidate) == expected, (heights, expected)',
    '        assert tuple(candidate) == heights',
    '        checked += 1',
    'assert checked == 21845',
  ].join('\n');
  const result=spawnSync('python3',['-c',python],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Histogram Assemble: both independent shortcuts rejected, all original cases and 21,845 brute-force interval checks passed: OK');
}
const minWindowTask = registry.find(c=>c.id==='min-window');
assert.equal(minWindowTask,run('PHASE4_CHALLENGES.find(c=>c.id==="min-window")',regs),
  'Use the original Phase 4 Minimum Window Substring mission');
assert.equal(registry.filter(c=>c.id==='min-window').length,1);
assert.equal(minWindowTask.district,'arrays');
assert.equal(minWindowTask.money,520);
assert.equal(minWindowTask.rp,100);
const minWindowBoard=M.get('min-window');
assert.ok(minWindowBoard?.mission && minWindowBoard.mode==='tiles',
  'The real minimum window mission needs a touch board');
assert.equal(M.resolveRoute(minWindowBoard,'min-window',true),null,
  'The scored minimum window mission is not a Library exercise');
{
  const order=['empty','need','setup','scan','add','meet','shrink','best','release','advance','finish'];
  const draft=order.reduce((d,id,index)=>M.change(minWindowBoard,d,{type:'put',id,index}),M.fresh(minWindowBoard));
  assert.ok(M.ready(minWindowBoard,draft));
  const actual=M.code(minWindowBoard,draft);
  const given=[["('ADOBECODEBANC', 'ABC')","'BANC'"],["('a','a')","'a'"]];
  const oldHidden=[["('a','aa')","''"],["('aa','aa')","'aa'"]];
  const bothAs="('ABBCBA', 'AABC')";
  assert.deepEqual(JSON.parse(JSON.stringify(minWindowTask.public)),given);
  assert.deepEqual(JSON.parse(JSON.stringify(minWindowTask.hidden)),[...oldHidden,[bothAs,"'ABBCBA'"]]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,
    'from itertools import product',
    'from collections import Counter',
    ...assertCases([...minWindowTask.public,...minWindowTask.hidden],'min_window'),
    'def presence_only(s, t):',
    '    if not t or len(s) < len(t):',
    '        return ""',
    '    needed = set(t)',
    '    for size in range(len(t), len(s) + 1):',
    '        for left in range(len(s) - size + 1):',
    '            part = s[left:left + size]',
    '            if needed.issubset(part):',
    '                return part',
    '    return ""',
    ...assertCases([...given,...oldHidden],'presence_only'),
    'assert presence_only(*'+bothAs+') == "ABBC"',
    'checked = 0',
    'targets = ["".join(p) for n in range(4) for p in product("ABC", repeat=n)]',
    'for n in range(7):',
    '    for letters in product("ABC", repeat=n):',
    '        s = "".join(letters)',
    '        candidates = [(s[i:i+size], Counter(s[i:i+size]))',
    '            for size in range(1, n + 1) for i in range(n - size + 1)]',
    '        for t in targets:',
    '            required = Counter(t)',
    '            expected = next((part for part, counts in candidates if required <= counts), "") if t else ""',
    '            assert min_window(s, t) == expected, (s, t, expected)',
    '            checked += 1',
    'assert checked == 43720',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Minimum Window Assemble: all original cases, presence-only shortcut rejection and 43,720 independent multiset-oracle checks: OK');
}
const replacementTask = registry.find(c=>c.id==='character-replacement');
assert.equal(replacementTask,run('PHASE4_CHALLENGES.find(c=>c.id==="character-replacement")',regs),
  'Use the original Phase 4 Longest Repeating Character Replacement mission');
assert.equal(registry.filter(c=>c.id==='character-replacement').length,1);
assert.equal(replacementTask.district,'arrays');
assert.equal(replacementTask.money,310);
assert.equal(replacementTask.rp,55);
const replacementBoard=M.get('character-replacement');
assert.ok(replacementBoard?.mission && replacementBoard.mode==='tiles',
  'The real character replacement mission needs a touch board');
assert.equal(M.resolveRoute(replacementBoard,'character-replacement',true),null,
  'The scored replacement mission is not a Library exercise');
{
  const order=['setup','scan','count','remember','budget','drop','best','finish'];
  const draft=order.reduce((d,id,index)=>M.change(replacementBoard,d,{type:'put',id,index}),M.fresh(replacementBoard));
  assert.ok(M.ready(replacementBoard,draft));
  const actual=M.code(replacementBoard,draft);
  const given=[["('ABAB', 2)",'4'],["('AABABBA', 1)",'4']];
  const oldHidden=[["('', 2)",'0'],["('AAAA', 0)",'4']];
  const dropLeft="('AABBB', 1)";
  assert.deepEqual(JSON.parse(JSON.stringify(replacementTask.public)),given);
  assert.deepEqual(JSON.parse(JSON.stringify(replacementTask.hidden)),[...oldHidden,[dropLeft,'4']]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,
    'from itertools import product',
    ...assertCases([...replacementTask.public,...replacementTask.hidden],'character_replacement'),
    'def prefix_only(s, k):',
    '    counts = {}',
    '    for right, ch in enumerate(s):',
    '        counts[ch] = counts.get(ch, 0) + 1',
    '        if right + 1 - max(counts.values()) > k:',
    '            return right',
    '    return len(s)',
    ...assertCases([...given,...oldHidden],'prefix_only'),
    'assert prefix_only(*'+dropLeft+') == 3',
    'checked = 0',
    'for size in range(8):',
    '    for chars in product("ABC", repeat=size):',
    '        s = "".join(chars)',
    '        candidates = [(len(sub), len(sub) - max(sub.count(ch) for ch in "ABC"))',
    '            for i in range(size + 1) for j in range(i, size + 1) for sub in [s[i:j]]]',
    '        for k in range(4):',
    '            expected = max(n for n, edits in candidates if edits <= k)',
    '            assert character_replacement(s, k) == expected, (s, k, expected)',
    '            checked += 1',
    'assert checked == 13120',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Character Replacement Assemble: all original cases, prefix-only shortcut rejection and 13,120 independent substring-oracle checks: OK');
}
const waterTask = registry.find(c=>c.id==='container-water');
assert.equal(waterTask, run('PHASE4_CHALLENGES.find(c=>c.id==="container-water")',regs),
  'Use the original Phase 4 Container With Most Water mission');
assert.equal(registry.filter(c=>c.id==='container-water').length,1);
assert.equal(waterTask.district,'arrays');
assert.equal(waterTask.money,300);
assert.equal(waterTask.rp,52);
const waterBoard=M.get('container-water');
assert.ok(waterBoard?.mission && waterBoard.mode==='tiles', 'The real water container mission needs a touch board');
assert.equal(M.resolveRoute(waterBoard,'container-water',true),null,'The scored water mission is not a Library exercise');
{
  const order=['setup','scan','shorter','area','best','move','finish'];
  const draft=order.reduce((d,id,index)=>M.change(waterBoard,d,{type:'put',id,index}),M.fresh(waterBoard));
  assert.ok(M.ready(waterBoard,draft));
  const actual=M.code(waterBoard,draft);
  const given=[['([1,8,6,2,5,4,8,3,7],)','49'],['([1,1],)','1']];
  const oldHidden=['([4,3,2,1,4],)','16'];
  const moveShorter='([5,4,3,2,1],)';
  assert.deepEqual(JSON.parse(JSON.stringify(waterTask.public)),given);
  assert.deepEqual(JSON.parse(JSON.stringify(waterTask.hidden)),[oldHidden,[moveShorter,'6']]);
  const assertCases=(rows,name)=>rows.map(([args,want])=>'assert '+name+'(*'+args+') == '+want);
  const source=[
    actual,
    'from itertools import combinations, product',
    ...assertCases([...waterTask.public,...waterTask.hidden],'max_area'),
    'def always_left(height):',
    '    left, right = 0, len(height) - 1',
    '    best = 0',
    '    while left < right:',
    '        area = (right - left) * min(height[left], height[right])',
    '        best = max(best, area)',
    '        left += 1',
    '    return best',
    ...assertCases([...given,oldHidden],'always_left'),
    'assert always_left(*'+moveShorter+') == 4',
    'checked = 0',
    'for size in range(2, 7):',
    '    for heights in product(range(5), repeat=size):',
    '        expected = max((j - i) * min(heights[i], heights[j]) for i, j in combinations(range(size), 2))',
    '        candidate = list(heights)',
    '        assert max_area(candidate) == expected, (heights, expected)',
    '        assert tuple(candidate) == heights',
    '        checked += 1',
    'assert checked == 19525',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Container With Most Water Assemble: all original cases, always-left shortcut rejection and 19,525 independent all-pairs checks: OK');
}
const board = M.get('valid-parens');
assert.ok(board?.mission && board.mode === 'tiles', 'The real current Valid Parentheses mission has an Assemble board');
assert.equal(M.challengeIds.includes('valid-parens'), false, 'The scored board cannot be opened from another mission’s library');

const lcaTask=registry.find(c=>c.id==='lca-bst');
assert.equal(lcaTask,run('PHASE5_CHALLENGES.find(c=>c.id==="lca-bst")',regs));
assert.equal(registry.filter(c=>c.id==='lca-bst').length,1);
assert.equal(registry[registry.indexOf(lcaTask)-1].id,'kth-smallest-bst');
assert.deepEqual([lcaTask.fn,lcaTask.inputAdapter,lcaTask.outputAdapter,lcaTask.diff,lcaTask.district,lcaTask.money,lcaTask.rp],
  ['lowest_common_ancestor','tree_pq','nodeval','Medium','search',310,55]);
const lcaBoard=M.get('lca-bst');
assert.ok(lcaBoard?.mission && lcaBoard.mode==='tiles','The original Lowest Common Ancestor needs its touch board');
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("lca-bst")',regs));
assert.ok(!M.challengeIds.includes('lca-bst'));
assert.equal(M.resolveRoute(lcaBoard,'lca-bst',true),null);
{
  const draft=['walk','left','right','found'].reduce((d,id,index)=>M.change(lcaBoard,d,{type:'put',id,index}),M.fresh(lcaBoard));
  assert.ok(M.ready(lcaBoard,draft));
  const code=M.code(lcaBoard,draft);
  const oldCases=[['([6,2,8,0,4,7,9,None,None,3,5],2,8)','6'],['([6,2,8,0,4,7,9,None,None,3,5],2,4)','2'],['([2,1],2,1)','2']];
  const rightAncestor=['([6,2,8,0,4,7,9,None,None,3,5],8,9)','8'];
  const shortcut=[
    'def lowest_common_ancestor(root, p, q):',
    '    while root is not None:',
    '        if p.val < root.val and q.val < root.val:',
    '            root = root.left',
    '        else:',
    '            return root',
  ].join('\n');
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(source,cases)=>{
    const job={fn:lcaTask.fn,inputAdapter:lcaTask.inputAdapter,outputAdapter:lcaTask.outputAdapter,code:source,cases};
    const generated=run('harness('+JSON.stringify(job)+')',worker);
    const proc=spawnSync('python3',['-c',generated+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
    const out=JSON.parse(proc.stdout);
    assert.equal(out.fatal,null);
    assert.equal(out.results.length,cases.length);
    return out.results;
  };
  const cases=[...lcaTask.public,...lcaTask.hidden];
  assert.deepEqual(JSON.parse(JSON.stringify(cases)),[...oldCases,rightAncestor]);
  const wrong=evaluate(shortcut,cases);
  assert.deepEqual(wrong.map(row=>row.ok),[true,true,true,false]);
  assert.equal(wrong.at(-1).actual,'6');
  const alternative=[
    'def lowest_common_ancestor(root, p, q):',
    '    if root is None or root is p or root is q: return root',
    '    left = lowest_common_ancestor(root.left, p, q)',
    '    right = lowest_common_ancestor(root.right, p, q)',
    '    return root if left and right else left or right',
  ].join('\n');
  const extra=[['([6,2,8,0,4,7,9,None,None,3,5],9,8)','8'],['([6,2,8,0,4,7,9,None,None,3,5],7,9)','8'],['([0,-5,10,None,-1],-1,-5)','-5']];
  for(const source of [code,lcaTask.solution,alternative]) assert.ok(evaluate(source,[...cases,...extra]).every(row=>row.ok));
  const oracle="\nfrom functools import lru_cache\n\nclass Node:\n    def __init__(self, v, left, right):\n        self.val, self.left, self.right = v, left, right\n\n@lru_cache(None)\ndef trees(lo, hi):\n    if lo > hi:\n        return (None,)\n    return tuple(Node(3*v-8, left, right)\n                 for v in range(lo, hi+1)\n                 for left in trees(lo,v-1)\n                 for right in trees(v+1,hi))\n\ndef paths(root, trail=()):\n    if root is not None:\n        trail = (*trail, root)\n        yield trail\n        yield from paths(root.left, trail)\n        yield from paths(root.right, trail)\n\ncount = 0\nfor n in range(2, 8):\n    for root in trees(0,n-1):\n        options = list(paths(root))\n        for a in options:\n            for b in options:\n                if a[-1] is b[-1]:\n                    continue\n                want = [x for x,y in zip(a,b) if x is y][-1]\n                assert lowest_common_ancestor(root,a[-1],b[-1]) is want\n                count += 1\nprint(count)\n";
  const proc=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(proc.status,0,proc.stderr||proc.error?.message);
  console.log('Lowest Common Ancestor Assemble: right ancestor rejection, reversed targets, general traversal accepted, '+proc.stdout.trim()+' independent path-identity checks: OK');
}


const subsetsTask=registry.find(c=>c.id==='subsets');
assert.equal(subsetsTask,run('PHASE5_CHALLENGES.find(c=>c.id==="subsets")',regs));
assert.equal(registry.filter(c=>c.id==='subsets').length,1);
assert.equal(registry[registry.indexOf(subsetsTask)-1].id,'word-dictionary');
assert.deepEqual([subsetsTask.fn,subsetsTask.normalize,subsetsTask.diff,subsetsTask.district,subsetsTask.money,subsetsTask.rp],
  ['subsets','groups','Medium','graphs',310,56]);
const subsetsBoard=M.get('subsets');
assert.ok(subsetsBoard?.mission && subsetsBoard.mode==='tiles','The original Subsets mission needs its own touch board');
assert.ok(run('PRACTICE_PLAYLISTS.graphs.ids.includes("subsets")',regs));
assert.ok(!M.challengeIds.includes('subsets'));
assert.equal(M.resolveRoute(subsetsBoard,'subsets',true),null);
{
  const draft=['seed','loop','copies','extend','done'].reduce((d,id,index)=>M.change(subsetsBoard,d,{type:'put',id,index}),M.fresh(subsetsBoard));
  assert.ok(M.ready(subsetsBoard,draft));
  const code=M.code(subsetsBoard,draft);
  const oldCases=[['([1,2,3],)','[[],[1],[2],[3],[1,2],[1,3],[2,3],[1,2,3]]'],['([],)','[[]]']];
  const edge=['([4,-2,0],)','[[],[4],[-2],[4,-2],[0],[4,0],[-2,0],[4,-2,0]]'];
  const cases=[...subsetsTask.public,...subsetsTask.hidden];
  assert.deepEqual(JSON.parse(JSON.stringify(cases)),[...oldCases,edge]);
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(source,input)=>{
    const job={fn:subsetsTask.fn,normalize:subsetsTask.normalize,code:source,cases:input};
    const stmt=run('harness('+JSON.stringify(job)+')',worker);
    const proc=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
    const out=JSON.parse(proc.stdout);
    assert.equal(out.fatal,null);
    assert.equal(out.results.length,input.length);
    assert.ok(out.results.every(r=>!r.error),proc.stdout);
    return out.results;
  };
  const shortcut=['def subsets(nums):','    out = [[]]','    for i in range(1, len(nums) + 1):','        out += [part + [i] for part in out]','    return out'].join('\n');
  assert.deepEqual(evaluate(shortcut,cases).map(r=>r.ok),[true,true,false]);
  const recursive=[
    'def subsets(nums):','    out, path = [], []',
    '    def visit(i):','        if i == len(nums):',
    '            out.append(path[::-1])','            return',
    '        path.append(nums[i])','        visit(i+1)',
    '        path.pop()','        visit(i+1)',
    '    visit(0)','    return out',
  ].join('\n');
  for(const source of [code,subsetsTask.solution,recursive])assert.ok(evaluate(source,cases).every(row=>row.ok));
  const oracle="from itertools import permutations\ndef canon(groups):\n    return sorted(tuple(sorted(group)) for group in groups)\ncount=0\nfor n in range(7):\n    for vals in permutations([-7,-2,0,3,6,9],n):\n        expected=[[v for i,v in enumerate(vals) if mask & (1<<i)] for mask in range(1<<n)]\n        result=subsets(list(vals))\n        assert canon(result)==canon(expected)\n        assert len({id(group) for group in result})==len(result)\n        count+=1\nprint(count)\n";
  for(const source of [code,subsetsTask.solution]){
    const proc=spawnSync('python3',['-c',source+'\n'+oracle],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
    assert.equal(proc.stdout.trim(),'1957');
  }
  console.log('Subsets Assemble: real order-independent judge, index/value shortcut caught, recursive alternate and 1,957 independent bit-mask inputs: OK');
}


const comboTask=registry.find(c=>c.id==='combination-sum');
assert.equal(comboTask,run('PHASE5_CHALLENGES.find(c=>c.id==="combination-sum")',regs));
assert.equal(registry.filter(c=>c.id==='combination-sum').length,1);
assert.equal(registry[registry.indexOf(comboTask)-1].id,'subsets');
assert.deepEqual([comboTask.fn,comboTask.normalize,comboTask.diff,comboTask.district,comboTask.money,comboTask.rp],
  ['combination_sum','groups','Medium','dp',340,62]);
const comboBoard=M.get('combination-sum');
assert.ok(comboBoard?.mission && comboBoard.mode==='tiles','The original Combination Sum mission needs its own touch board');
assert.ok(run('PRACTICE_PLAYLISTS.dp.ids.includes("combination-sum")',regs));
assert.ok(!M.challengeIds.includes('combination-sum'));
assert.equal(M.resolveRoute(comboBoard,'combination-sum',true),null);
{
  const order=['setup','helper','target','stop','take','skip','start','done'];
  const draft=order.reduce((d,id,index)=>M.change(comboBoard,d,{type:'put',id,index}),M.fresh(comboBoard));
  assert.ok(M.ready(comboBoard,draft));
  const code=M.code(comboBoard,draft);
  const oldCases=[['([2,3,6,7],7)','[[2,2,3],[7]]'],['([2,3,5],8)','[[2,2,2,2],[2,3,3],[3,5]]'],['([2],1)','[]']];
  const edge=['([9,2],4)','[[2,2]]'];
  const cases=[...comboTask.public,...comboTask.hidden];
  assert.deepEqual(JSON.parse(JSON.stringify(cases)),[...oldCases,edge]);
  const worker=vm.createContext({});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const evaluate=(source,input)=>{
    const job={fn:comboTask.fn,normalize:comboTask.normalize,code:source,cases:input};
    const stmt=run('harness('+JSON.stringify(job)+')',worker);
    const proc=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
    const out=JSON.parse(proc.stdout);
    assert.equal(out.fatal,null);
    assert.equal(out.results.length,input.length);
    assert.ok(out.results.every(row=>!row.error),proc.stdout);
    return out.results;
  };
  const loop=[
    '    out = []',
    '    def visit(start, remaining, path):',
    '        if remaining == 0:',
    '            out.append(path[::-1])',
    '            return',
    '        for j in range(start, len(candidates)):',
    '            value = candidates[j]',
    '            if value > remaining: break',
    '            visit(j, remaining - value, path + [value])',
    '    visit(0, target, [])',
    '    return out[::-1]',
  ];
  const signature='def combination_sum(candidates, target):';
  const shortcut=[signature,...loop].join('\n');
  assert.deepEqual(evaluate(shortcut,cases).map(r=>r.ok),[true,true,true,false]);
  const alternative=[signature,'    candidates = sorted(candidates)',...loop].join('\n');
  for(const source of [code,comboTask.solution,alternative])assert.ok(evaluate(source,cases).every(r=>r.ok));
  const oracle="from itertools import permutations, product\ndef canon(groups):\n    return sorted(tuple(sorted(group)) for group in groups)\nchecks=0\nfor length in range(1,5):\n    for values in permutations((1,2,3,5,9), length):\n        for target in range(1,13):\n            possible = product(*(range(target // v + 1) for v in values))\n            expected = [[v for v, n in zip(values, counts) for _ in range(n)]\n                        for counts in possible\n                        if sum(v*n for v,n in zip(values,counts)) == target]\n            actual = combination_sum(list(values),target)\n            assert canon(actual)==canon(expected)\n            assert len({id(row) for row in actual})==len(actual)\n            checks += 1\nprint(checks)\n";
  for(const source of [code,comboTask.solution]){
    const proc=spawnSync('python3',['-c',source+'\n'+oracle],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr||proc.error?.message);
    assert.equal(proc.stdout.trim(),'2460');
  }
  console.log('Combination Sum Assemble: real groups judge, unsorted premature-break rejection, sorted-loop alternate and 2,460 count-vector cases: OK');
}

{
  const board=M.get('min-subarray-len'),task=registry.find(x=>x.id==='min-subarray-len');
  assert.ok(board?.mission&&board.mode==='tiles','Minimum Size Subarray Sum needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.ok(run("PRACTICE_PLAYLISTS.arrays.ids.includes('min-subarray-len')",regs),'Reach the unlocked job from Arrays & Windows');
  const order=['setup','scan','add','shrink','measure','drop','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  assert.match(code,/while total >= target:/);
  assert.match(code,/best = min\(best, right - left \+ 1\)/);
  const cases=[...task.public,...task.hidden];
  assert.ok(task.hidden.some(([args,want])=>args==='(8,[1,1,1,8])'&&want==='1'),'A long valid window must keep shrinking');
  assert.ok(task.hidden.some(([args,want])=>args==='(5,[])'&&want==='0'),'No valid window is zero, including empty input');
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,input)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases:input})+')',worker);
    const proc=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr);
    const result=JSON.parse(proc.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(judge(code,cases).every(Boolean),'Actual canonical Python public and hidden cases pass');
  const single=code.replace('while total >= target:','if total >= target:');
  assert.ok(judge(single,[['(8,[1,1,1,8])','1']]).every(x=>!x),'One shrink is not enough');
  const noResult=code.replace('return 0 if best > len(nums) else best','return best');
  assert.ok(judge(noResult,task.public).every(Boolean));assert.ok(judge(noResult,task.hidden).some(x=>!x));
  const oracle=`from itertools import product
checks=0
for n in range(6):
    for xs in product(range(1,5),repeat=n):
        for t in range(1,18):
            want=min([j-i for i in range(n) for j in range(i+1,n+1) if sum(xs[i:j])>=t] or [0])
            assert min_subarray_len(t,list(xs))==want,(t,xs,want)
            checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'23205');
  console.log('Minimum Size Subarray Sum: actual same-job judge, repeated-shrink and no-solution cases, 23,205 brute-force oracle cases: OK');
}

{
  const board=M.get('last-stone'),task=registry.find(x=>x.id==='last-stone');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='last-stone')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'lca-bst','Preserve the actual Age III predecessor');
  assert.ok(board?.mission&&board.mode==='tiles','Last Stone Weight needs same-job Assemble');
  // The actual app awards 100 XP for an Easy first solve, not the Medium 150 default.
  assert.equal(task.diff,'Easy');
  const fixture=spawnSync('python3',['-c',`import ast
from pathlib import Path
tree=ast.parse(Path("scripts/advanced-assemble-acceptance.py").read_text())
boards=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=="BOARDS" for t in n.targets))
print(boards["last-stone"].get("xp",150))
`],{encoding:'utf8'});
  assert.equal(fixture.status,0,fixture.stderr);
  assert.equal(Number(fixture.stdout.trim()),100,'Easy Last Stone must prove the actual first-solve XP amount');

  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.ok(run("PRACTICE_PLAYLISTS.amazon.ids.includes('last-stone')",regs),'Reach the unlocked job from Amazon-style Practice');
  const order=['import','negate','heapify','loop','take','repeat','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const cases=[...task.public,...task.hidden];
  assert.ok(task.hidden.some(([args,want])=>args==='([4,4],)'&&want==='0'),'Equal stones must both disappear');
  assert.ok(task.hidden.some(([args,want])=>args==='([9,7,6],)'&&want==='4'),'Smashing unequal stones requires reinserting the difference');
  assert.ok(task.hidden.some(([args,want])=>args==='([10,6,4],)'&&want==='0'),'The final cancellation can follow a reinsertion');
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,input)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases:input})+')',worker);
    const proc=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(proc.status,0,proc.stderr);
    const result=JSON.parse(proc.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(judge(code,cases).every(Boolean),'Actual Python judge accepts all canonical cases');
  const wrong=code.replace('return -heap[0] if heap else 0','return -heap[0] if heap else max(stones, default=0)');
  assert.ok(judge(wrong,task.public).every(Boolean),'Typical cases pass before hidden cancellation rejects');
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,2);
  const oracle=`from itertools import product
checks=0
for n in range(8):
    for xs in product(range(1,5),repeat=n):
        a=sorted(xs)
        while len(a)>1:
            y,x=a.pop(),a.pop()
            if y!=x:
                a.append(y-x)
                a.sort()
        want=a[0] if a else 0
        stones=list(xs)
        assert last_stone_weight(stones)==want,(xs,want)
        assert stones==list(xs)
        checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'21845');
  console.log('Last Stone Weight: canonical judge, equal cancellation, repeated heap insertion, 21,845 sorted-list oracle cases: OK');
}

{
  const board=M.get('reverse-list'),task=registry.find(x=>x.id==='reverse-list');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='reverse-list')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'word-search','Preserve actual Age III predecessor');
  assert.ok(board?.mission&&board.mode==='tiles','Reverse Linked List needs same-job Assemble');
  assert.equal(task.diff,'Easy');
  const fixture=spawnSync('python3',['-c',`import ast
from pathlib import Path
tree=ast.parse(Path("scripts/advanced-assemble-acceptance.py").read_text())
boards=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=="BOARDS" for t in n.targets))
print(boards["reverse-list"].get("xp",150))
`],{encoding:'utf8'});
  assert.equal(fixture.status,0,fixture.stderr);
  assert.equal(Number(fixture.stdout.trim()),100,'Easy Reverse Linked List must prove actual first-solve XP');

  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.inputAdapter,'list_first');
  assert.equal(task.outputAdapter,'listnode');
  assert.ok(run("PRACTICE_PLAYLISTS.meta.ids.includes('reverse-list')",regs),'Reach unlocked job from Meta-style Practice');
  const order=['seed','loop','save','reverse','previous','advance','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases,inputAdapter:task.inputAdapter,outputAdapter:task.outputAdapter})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(task.hidden.some(([args,want])=>args==='([3,-1,3,2],)'&&want==='[2,3,-1,3]'));
  assert.ok(task.hidden.some(([args,want])=>args==='([0,2,0,-2],)'&&want==='[-2,0,2,0]'));
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Real ListNode adapter canonical tests pass');
  const wrong='def reverse_list(head):\n    values = []\n    while head is not None:\n        values.append(head.val)\n        head = head.next\n    out = None\n    for value in sorted(values):\n        out = ListNode(value, out)\n    return out';
  assert.ok(judge(wrong,task.public).every(Boolean),'Sorted shortcut passes the increasing examples');
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,2,'Hidden arbitrary order rejects sorting');
  const broken=code.replace('next_node = head.next','next_node = None');
  assert.ok(judge(broken,task.public).every(x=>!x),'Losing the next pointer destroys the list');
  const oracle=`from itertools import product
class Node:
    def __init__(self,v):
        self.val=v
        self.next=None
checks=0
for n in range(8):
    for xs in product((-1,0,1,2),repeat=n):
        nodes=[Node(x) for x in xs]
        for i in range(n-1):
            nodes[i].next=nodes[i+1]
        result=reverse_list(nodes[0] if nodes else None)
        for node in reversed(nodes):
            assert result is node,(xs,node.val)
            result=result.next
        assert result is None
        checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'21845');
  console.log('Reverse Linked List: actual ListNode judge, hidden arbitrary-order cases, exact original node identity and no cycles in 21,845 oracle cases: OK');
}

{
  const board=M.get('merge-two-lists'),task=registry.find(x=>x.id==='merge-two-lists');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='merge-two-lists')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'reverse-list','Preserve actual Age III predecessor');
  assert.ok(board?.mission&&board.mode==='tiles','Merge Two Sorted Lists needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.diff,'Easy');
  const fixture=spawnSync('python3',['-c',`import ast
from pathlib import Path
tree=ast.parse(Path("scripts/advanced-assemble-acceptance.py").read_text())
boards=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=="BOARDS" for t in n.targets))
print(boards["merge-two-lists"].get("xp",150))
`],{encoding:'utf8'});
  assert.equal(fixture.status,0,fixture.stderr);
  assert.equal(Number(fixture.stdout.trim()),100,'Easy Merge Two Lists fixture exact first-solve XP');
  assert.equal(task.inputAdapter,'two_lists');
  assert.equal(task.outputAdapter,'listnode');
  assert.ok(run("PRACTICE_PLAYLISTS.amazon.ids.includes('merge-two-lists')",regs),'Reach unlocked job from Amazon-style Practice');
  const order=['dummy','loop','left','right','advance','remaining','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases,inputAdapter:task.inputAdapter,outputAdapter:task.outputAdapter})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(task.hidden.some(([args,want])=>args==='([-3,-1],[0,0,4])'&&want==='[-3,-1,0,0,4]'));
  assert.ok(task.hidden.some(([args,want])=>args==='([1,2],[0])'&&want==='[0,1,2]'));
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Real two_lists canonical adapter cases pass');
  const wrong='def merge_two_lists(list1, list2):\n    dummy = tail = ListNode()\n    while list1 and list2:\n        tail.next = list1\n        list1 = list1.next\n        tail = tail.next\n        tail.next = list2\n        list2 = list2.next\n        tail = tail.next\n    tail.next = list1 or list2\n    return dummy.next';
  assert.ok(judge(wrong,task.public).every(Boolean),'Alternating shortcut passes original symmetric examples');
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,2,'Hidden uneven lists reject alternating shortcut');
  const broken=code.replace('tail.next = list1 or list2','tail.next = None');
  assert.ok(judge(broken,task.public).some(x=>!x),'Remaining chain is indispensable');
  const oracle=`from itertools import combinations_with_replacement
class ListNode:
    def __init__(self,val=0,next=None):
        self.val=val
        self.next=next
def link(values):
    nodes=[ListNode(v) for v in values]
    for i in range(len(nodes)-1): nodes[i].next=nodes[i+1]
    return nodes
cases=[xs for n in range(5) for xs in combinations_with_replacement((-2,0,1,3),n)]
checks=0
for xs in cases:
    for ys in cases:
        a,b=link(xs),link(ys)
        want=sorted(a+b,key=lambda node:node.val)
        result=merge_two_lists(a[0] if a else None,b[0] if b else None)
        for node in want:
            assert result is node,(xs,ys,node.val)
            result=result.next
        assert result is None
        checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'4900');
  console.log('Merge Two Sorted Lists: real two_lists worker, alternating shortcut rejected, 4,900 stable original-node oracle pairs: OK');
}

{
  const board=M.get('middle-list'),task=registry.find(x=>x.id==='middle-list');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='middle-list')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'merge-two-lists','Preserve actual Age III predecessor');
  assert.ok(board?.mission&&board.mode==='tiles','Middle of the Linked List needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.diff,'Easy');
  const fixture=spawnSync('python3',['-c',`import ast
from pathlib import Path
tree=ast.parse(Path("scripts/advanced-assemble-acceptance.py").read_text())
boards=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=="BOARDS" for t in n.targets))
print(boards["middle-list"].get("xp",150))
`],{encoding:'utf8'});
  assert.equal(fixture.status,0,fixture.stderr);
  assert.equal(Number(fixture.stdout.trim()),100,'Easy Middle List fixture exact first-solve XP');
  assert.equal(task.inputAdapter,'list_first');
  assert.equal(task.outputAdapter,'listnode');
  assert.ok(run("PRACTICE_PLAYLISTS.meta.ids.includes('middle-list')",regs),'Reach unlocked job from Meta-style Practice');
  const order=['seed','loop','slow','fast','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases,inputAdapter:task.inputAdapter,outputAdapter:task.outputAdapter})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(task.hidden.some(([args,want])=>args==='([],)'&&want==='[]'));
  assert.ok(task.hidden.some(([args,want])=>args==='([-2,0,0,3],)'&&want==='[0,3]'));
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Real ListNode suffix adapter canonical cases pass');
  const wrong='def middle_node(head):\n    slow = fast = head\n    while fast.next is not None:\n        slow = slow.next\n        fast = fast.next.next\n        if fast is None:\n            break\n    return slow';
  assert.ok(judge(wrong,task.public).every(Boolean),'Missing initial None guard passes original nonempty examples');
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,1,'Empty list rejects dereference');
  const firstMiddle=code.replace('while fast is not None and fast.next is not None:','while fast is not None and fast.next is not None and fast.next.next is not None:');
  assert.deepEqual(judge(firstMiddle,task.public),[true,false],'Even length requires second middle');
  const oracle=`from itertools import product
class Node:
    def __init__(self,v):
        self.val=v
        self.next=None
checks=0
for n in range(8):
    for xs in product((-2,0,1,3),repeat=n):
        nodes=[Node(x) for x in xs]
        for i in range(n-1):
            nodes[i].next=nodes[i+1]
        expected=nodes[n//2] if n else None
        result=middle_node(nodes[0] if nodes else None)
        assert result is expected,xs
        assert all(node.next is (nodes[i+1] if i+1<n else None) for i,node in enumerate(nodes)),xs
        checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'21845');
  console.log('Middle of Linked List: real suffix adapter judge, empty guard and second-middle checks, 21,845 identity/nonmutation oracle lists: OK');
}

{
  const board=M.get('remove-nth'),task=registry.find(x=>x.id==='remove-nth');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='remove-nth')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'middle-list','Preserve actual Age III predecessor');
  assert.ok(board?.mission&&board.mode==='tiles','Remove Nth Node needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.diff,'Medium');
  assert.equal(task.inputAdapter,'list_first');
  assert.equal(task.outputAdapter,'listnode');
  assert.ok(run("PRACTICE_PLAYLISTS.meta.ids.includes('remove-nth')",regs));
  const order=['dummy','seed','gap','advance','together','skip','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases,inputAdapter:task.inputAdapter,outputAdapter:task.outputAdapter})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(task.hidden.some(([args,want])=>args==='([1,2,3],3)'&&want==='[2,3]'));
  assert.ok(task.hidden.some(([args,want])=>args==='([-2,0,0,3],2)'&&want==='[-2,0,3]'));
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Actual ListNode judge passes valid n cases');
  const wrong=code.replace('    dummy = ListNode(0, head)','    if head.next is None:\n        return None\n    dummy = ListNode(0, head)').replace('return dummy.next','return head');
  assert.ok(judge(wrong,task.public).every(Boolean),'Returning old head shortcut passes original public cases');
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,1,'Hidden removal of original head rejects returning old head');
  const oracle=`from itertools import product
class ListNode:
    def __init__(self, val=0, next=None):
        self.val=val
        self.next=next
checks=0
for length in range(1,7):
    for xs in product((-2,0,3),repeat=length):
        for n in range(1,length+1):
            nodes=[ListNode(x) for x in xs]
            for i in range(length-1):
                nodes[i].next=nodes[i+1]
            expected=nodes[:length-n]+nodes[length-n+1:]
            actual=remove_nth_from_end(nodes[0],n)
            got=[]
            while actual is not None:
                assert actual not in got,(xs,n,'cycle')
                got.append(actual)
                actual=actual.next
            assert got==expected,(xs,n)
            checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(Number(p.stdout.trim()),6015);
  console.log('Remove Nth Node: real list_first/listnode worker, hidden head removal, and 6,015 original-node identity/cycle checks: OK');
}

{
  const board=M.get('k-closest'),task=registry.find(x=>x.id==='k-closest');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='k-closest')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'last-stone','Preserve existing Age III predecessor');
  assert.ok(board?.mission&&board.mode==='tiles','K Closest needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.normalize,'unordered');
  assert.equal(task.diff,'Medium');
  assert.ok(run("PRACTICE_PLAYLISTS.google.ids.includes('k-closest')",regs));
  const order=['import','seed','loop','distance','push','limit','pop','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases,normalize:task.normalize})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Actual unordered point judge');
  const wrong='def k_closest(points,k):\n    return sorted(points,key=lambda p:p[0])[:k]';
  assert.ok(judge(wrong,task.public).every(Boolean));
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,1,'Hidden distant negative x rejects coordinate-sort shortcut');
  const oracle=`from itertools import product
from collections import Counter
checks=0
choices=((-2,0),(-1,1),(0,0),(1,-1),(1,2))
for n in range(1,7):
    for seq in product(choices,repeat=n):
        points=[list(p) for p in seq]
        for k in range(1,n+1):
            result=k_closest(points,k)
            assert len(result)==k
            assert not (Counter(map(tuple,result))-Counter(seq)),(seq,k,result)
            assert sorted(x*x+y*y for x,y in result)==sorted(x*x+y*y for x,y in seq)[:k],(seq,k,result)
            assert points==[list(p) for p in seq]
            checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(Number(p.stdout.trim()),112305);
  console.log('K Closest Points: actual unordered worker, x-sort rejected, 112,305 independent distance/multiplicity/input checks: OK');
}

{
  const board=M.get('task-scheduler'),task=registry.find(x=>x.id==='task-scheduler');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='task-scheduler')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'k-closest','Preserve existing Age III prerequisite');
  assert.ok(board?.mission&&board.mode==='tiles','Task Scheduler needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.diff,'Medium');
  assert.ok(run("PRACTICE_PLAYLISTS.amazon.ids.includes('task-scheduler')",regs));
  const order=['import','counts','maximum','ties','span','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Actual task scheduler judge');
  const wrong=code.replace('ties = sum(count == most for count in counts.values())','ties = min(2, sum(count == most for count in counts.values()))');
  assert.notEqual(wrong,code);
  assert.ok(judge(wrong,task.public).every(Boolean));
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,1,'Three equally frequent labels need three final slots');
  const oracle=`from itertools import product
from collections import deque
def optimal(counts,n):
    start=(counts,(0,)*len(counts))
    queue=deque([(start,0)]); visited={start}
    while queue:
        (remaining,cool),time=queue.popleft()
        if not any(remaining):
            return time
        options=[i for i,r in enumerate(remaining) if r and cool[i]==0]+[-1]
        for i in options:
            left=list(remaining); waits=[max(0,c-1) for c in cool]
            if i>=0:
                left[i]-=1; waits[i]=n
            state=(tuple(left),tuple(waits))
            if state not in visited:
                visited.add(state); queue.append((state,time+1))
checks=0
for types,limit in [(3,4),(4,3)]:
    for counts in product(range(limit),repeat=types):
        tasks=[chr(65+i) for i,count in enumerate(counts) for _ in range(count)]
        for n in range(4):
            expected=optimal(counts,n)
            assert least_interval(tasks,n)==expected,(tasks,n,expected)
            assert least_interval(tasks[::-1],n)==expected,(tasks,n)
            checks+=2
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(Number(p.stdout.trim()),1160);
  console.log('Task Scheduler: actual judge rejects capped ties, exhaustive shortest-path scheduling oracle on 1,160 input order/cooldown pairs: OK');
}

{
  const board=M.get('trie-operations'),task=registry.find(x=>x.id==='trie-operations');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='trie-operations')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'task-scheduler','Preserve existing Age III prerequisite');
  assert.ok(board?.mission&&board.mode==='tiles','Implement Trie needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.diff,'Medium');
  assert.ok(run("PRACTICE_PLAYLISTS.google.ids.includes('trie-operations')",regs));
  const order=['seed','loop','insert','build','mark','else','walk','result','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Actual trie operations judge');
  const wrong=code.replace('        else:\n            for ch in word:','        else:\n            if op == "startsWith" and word:\n                word = word[:1]\n            for ch in word:');
  assert.notEqual(wrong,code);
  assert.ok(judge(wrong,task.public).every(Boolean));
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,1,'Matching only first prefix character is not sufficient');
  const oracle=`from itertools import product
options=list(product(("insert","search","startsWith"),("a","ab","ba")))
checks=0
for count in range(5):
    for seq in product(options,repeat=count):
        words=set(); expected=[]
        for op,w in seq:
            if op=="insert": words.add(w)
            elif op=="search": expected.append(w in words)
            else: expected.append(any(word.startswith(w) for word in words))
        ops=[op for op,w in seq]; vals=[w for op,w in seq]
        assert trie_operations(ops,vals)==expected,(seq,expected)
        checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(Number(p.stdout.trim()),7381);
  console.log('Implement Trie: exact judge rejects first-character prefix shortcut; 7,381 independent operation traces against set oracle: OK');
}

{
  const board=M.get('word-dictionary'),task=registry.find(x=>x.id==='word-dictionary');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='word-dictionary')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'trie-operations','Preserve existing Age III prerequisite');
  assert.ok(board?.mission&&board.mode==='tiles','Word Dictionary needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.diff,'Medium');
  assert.ok(run("PRACTICE_PLAYLISTS.meta.ids.includes('word-dictionary')",regs));
  const order=['seed','search','base','character','wildcard','literal','start','loop','add','query','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Actual word dictionary judge');
  const wrong=code.replace('any(dfs(i+1, child) for key, child in node.items() if key != "#")','next((dfs(i+1, child) for key, child in node.items() if key != "#"), False)');
  assert.notEqual(wrong,code);
  assert.ok(judge(wrong,task.public).every(Boolean));
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,1,'Wildcard must consider every child until a match');
  const oracle=`from itertools import product
options=[("add",w) for w in ("a","ab","ba","bb")]+[("search",p) for p in ("a","ab","ba",".","a.",".a","..","...")]
checks=0
for count in range(5):
    for seq in product(options,repeat=count):
        words=set(); expected=[]
        for op,p in seq:
            if op=="add": words.add(p)
            else: expected.append(any(len(w)==len(p) and all(c=="." or c==d for c,d in zip(p,w)) for w in words))
        assert word_dictionary([op for op,p in seq],[p for op,p in seq])==expected,(seq,expected)
        checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(Number(p.stdout.trim()),22621);
  console.log('Word Dictionary: actual judge rejects first-branch wildcard shortcut; 22,621 independent exact length/wildcard operation traces: OK');
}

{
  const board=M.get('median-stream'),task=registry.find(x=>x.id==='median-stream');
  assert.equal(task,run("PHASE5_CHALLENGES.find(c=>c.id==='median-stream')",regs));
  assert.equal(registry[registry.indexOf(task)-1].id,'combination-sum','Preserve existing Age III prerequisite');
  assert.ok(board?.mission&&board.mode==='tiles','Median Stream needs same-job Assemble');
  assert.equal(M.resolveRoute(board,task.id,false),'mission');
  assert.equal(M.resolveRoute(board,task.id,true),null);
  assert.equal(task.diff,'Hard');
  assert.ok(run("PRACTICE_PLAYLISTS.google.ids.includes('median-stream')",regs));
  const fixture=spawnSync('python3',['-c',`import ast
from pathlib import Path
tree=ast.parse(Path("scripts/advanced-assemble-acceptance.py").read_text())
boards=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=="BOARDS" for t in n.targets))
print(boards["median-stream"].get("xp",150))
`],{encoding:'utf8'});
  assert.equal(fixture.status,0,fixture.stderr);
  assert.equal(Number(fixture.stdout.trim()),100,'Existing shared judge gives Hard 100 XP, not the Medium 150 bonus');
  const order=['import','seed','loop','lower','partition','balance','odd','even','finish'];
  const draft=order.reduce((d,id,index)=>M.change(board,d,{type:'put',id,index}),M.fresh(board));
  assert.ok(M.ready(board,draft));
  const code=M.code(board,draft);
  const worker=vm.createContext({self:{}});
  run(cut(file('python-worker.js'),'self.onmessage='),worker);
  const judge=(source,cases)=>{
    const stmt=run('harness('+JSON.stringify({fn:task.fn,code:source,cases})+')',worker);
    const p=spawnSync('python3',['-c',stmt+'\nprint(_result)'],{encoding:'utf8'});
    assert.equal(p.status,0,p.stderr);
    const result=JSON.parse(p.stdout);assert.equal(result.fatal,null);
    return result.results.map(row=>row.ok);
  };
  assert.ok(judge(code,[...task.public,...task.hidden]).every(Boolean),'Actual median after each insertion judge');
  const wrong=code.replace('float(-lo[0])','float(abs(lo[0]))').replace('(-lo[0] + hi[0]) / 2','(abs(lo[0]) + hi[0]) / 2');
  assert.notEqual(wrong,code);
  assert.ok(judge(wrong,task.public).every(Boolean));
  assert.equal(judge(wrong,task.hidden).filter(x=>!x).length,1,'Abs cannot restore signed values from a negated heap');
  const oracle=`from itertools import product
checks=0
for n in range(8):
    for xs in product((-3,-1,0,2),repeat=n):
        nums=list(xs); expected=[]
        for i in range(1,n+1):
            data=sorted(xs[:i])
            expected.append(float(data[i//2]) if i%2 else (data[i//2-1]+data[i//2])/2)
        assert median_stream(nums)==expected,(xs,expected)
        assert nums==list(xs)
        checks+=1
print(checks)
`;
  const p=spawnSync('python3',['-c',code+'\n'+oracle],{encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);assert.equal(Number(p.stdout.trim()),21845);
  console.log('Median Stream: actual worker rejects abs sign shortcut, 21,845 independent sorted-prefix medians and input-preservation checks: OK');
}

const coverage = M.coverage(registry);
assert.equal(coverage.missing.length,0,"Every canonical Code mission now has an Assemble route");
const formerLibrary = ['contains-duplicate','valid-anagram','search-insert'];
assert.deepEqual(new Set(coverage.canonical), new Set(['valid-parens','max-profit','binary-search','three-sum','daily-temperatures','merge-intervals','product-except-self','meeting-rooms','num-islands','coin-change','longest-substring','kth-largest','top-k-frequent','course-schedule','rotting-oranges','word-search','house-robber','decode-ways','unique-paths','lis','partition-subset','jump-game','group-anagrams','search-rotated','container-water','character-replacement','min-window','largest-rectangle','find-min-rotated','valid-palindrome','connected-components','min-path-sum','redundant-connection','invert-tree','max-depth-tree','same-tree','level-order','validate-bst','kth-smallest-bst','lca-bst','subsets','combination-sum','min-subarray-len','last-stone','reverse-list','merge-two-lists','middle-list','remove-nth','k-closest','task-scheduler','trie-operations','word-dictionary','median-stream', ...formerLibrary]));
for(const id of ['max-profit','binary-search','three-sum','daily-temperatures','merge-intervals','product-except-self','meeting-rooms','num-islands','coin-change','longest-substring','kth-largest','top-k-frequent','course-schedule','rotting-oranges','word-search','house-robber','decode-ways','unique-paths','lis','partition-subset','jump-game','group-anagrams','search-rotated','container-water','character-replacement','min-window','largest-rectangle','find-min-rotated','valid-palindrome','connected-components','min-path-sum','redundant-connection','invert-tree','max-depth-tree','same-tree','level-order','validate-bst','kth-smallest-bst']){
  const mission=M.get(id);
  assert.ok(mission?.mission && mission.mode==='tiles',id);
  assert.ok(!M.challengeIds.includes(id),'A city mission cannot be launched as library practice');
}
assert.match(M.get('three-sum').hiddenCheck, /repeated triplets/i);
assert.match(M.get('daily-temperatures').hiddenCheck, /equal temperatures/i);
assert.deepEqual([...coverage.starter], ['two-sum']);
assert.deepEqual([...coverage.practiceOnly], []);
for(const id of formerLibrary) assert.ok(M.challengeIds.includes(id), 'Preserve the separate practice picker: '+id);
for(const id of ['binary-search','max-profit','three-sum','daily-temperatures','merge-intervals','product-except-self','meeting-rooms','num-islands','coin-change','longest-substring','kth-largest','top-k-frequent','course-schedule','rotting-oranges','word-search','house-robber','decode-ways','unique-paths','lis','partition-subset','jump-game','group-anagrams','search-rotated','container-water','character-replacement','min-window','largest-rectangle','find-min-rotated','valid-palindrome','connected-components','min-path-sum','redundant-connection','invert-tree','max-depth-tree','same-tree','level-order','validate-bst','kth-smallest-bst','lca-bst','subsets','combination-sum']) assert.ok(!coverage.missing.includes(id), id);
assert.equal(Object.values(coverage).flat().length, new Set(registry.map(c => c.id)).size);

{
  const order=['heapq','empty','scan','push','over-limit','pop','finish'];
  const draft=order.reduce((d,id,index)=>M.change(kthHeap,d,{type:'put',id,index}),M.fresh(kthHeap));
  assert.ok(M.ready(kthHeap,draft));
  const originalNegative='([-1,-2,-3],2)';
  const cutoff='([4,-5,-5,0,-9],4)';
  assert.ok(kthTask.hidden.some(([args,want])=>args===originalNegative&&want==='-2'));
  assert.ok(kthTask.hidden.some(([args,want])=>args===cutoff&&want==='-5'));
  const checks=cases=>cases.map(([args,want])=>'assert find_kth_largest(*'+args+') == '+want);
  const source=[
    'def find_kth_largest(nums, k):',
    '    import heapq',
    '    heap = [0] * k',
    '    for value in nums:',
    '        if value > heap[0]:',
    '            heapq.heapreplace(heap, value)',
    '    return heap[0]',
    ...checks(kthTask.public),
    'assert find_kth_largest(*'+originalNegative+') == 0',
    'assert find_kth_largest(*'+cutoff+') == 0',
    M.code(kthHeap,draft), ...checks([...kthTask.public,...kthTask.hidden]),
    'from itertools import product',
    'for length in range(1, 7):',
    '    for nums in product(range(-2, 3), repeat=length):',
    '        for k, want in enumerate(sorted(nums, reverse=True), 1):',
    '            assert find_kth_largest(nums, k) == want, (nums, k, want)',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr || result.error?.message);
  console.log('Kth Largest Assemble: same canonical cases, zero-filled heap rejects negatives and 112,305 sorted-oracle ranks: OK');
}

const order = ['pairs','stack','scan','opener','empty','match','finish'];
const build = (ids) => ids.reduce((draft,id,index) => M.change(board,draft,{ type:'put',id,index }), M.fresh(board));
const good = build(order), early = M.change(board, good, {type:'indent',id:'finish',delta:1});
const challenge = registry.find(c=>c.id==='valid-parens');
assert.ok(M.ready(board,good));
const py = [M.code(board,early), ...challenge.public.map(([args,want]) => 'assert is_valid(*'+args+') == '+want),
  'assert is_valid("([{}])") is False and is_valid("") is None',
  M.code(board,good), ...[...challenge.public,...challenge.hidden].map(([args,want]) => 'assert is_valid(*'+args+') == '+want)
].join('\n');
const actual = spawnSync('python3',['-c',py],{encoding:'utf8'});
assert.equal(actual.status,0,actual.stderr || actual.error?.message);

// Execute the actual assembled programs against the game's judge cases and
// an independent oracle. The tempting orders pass every visible example.
for(const spec of [
  {id:'max-profit',order:['floor','best','scan','buy','profit','finish'],
    tempting:['floor','best','scan','profit','buy','finish'],miss:'assert max_profit([1,2]) == 0',
    extra:`from itertools import product
for length in range(6):
    for prices in product(range(4), repeat=length):
        expected = max([0] + [prices[j]-prices[i] for i in range(length) for j in range(i+1,length)])
        assert max_profit(prices) == expected
`},
  {id:'binary-search',order:['bounds','loop','empty','mid','found','singleton','narrow','miss'],
    tempting:['bounds','loop','empty','mid','singleton','found','narrow','miss'],miss:'assert search([5],5) == -1',
    extra:`from itertools import combinations
for length in range(7):
    for nums in combinations(range(-4,5), length):
        for target in range(-5,6):
            assert search(nums,target) == (nums.index(target) if target in nums else -1)
`},
  {id:'three-sum',order:['setup','anchor','unique','ends','sweep','steer','take','skip-repeat','finish'],
    outdent:'skip-repeat', edge:['([-2,0,0,2,2],)','[[-2,0,2]]'],
    miss:'assert three_sum([-2,0,0,2,2]) == [[-2,0,2],[-2,0,2]]',
    extra:`from itertools import product, combinations
for length in range(7):
    for nums in product(range(-2,3), repeat=length):
        expected = sorted({tuple(sorted(p)) for p in combinations(nums, 3) if sum(p) == 0})
        assert list(map(tuple, three_sum(list(nums)))) == expected
`},
  {id:'merge-intervals',
    order:['setup','scan','start','extend','commit','finish'],
    tempting:['setup','scan','start','commit','extend','finish'],
    edge:['([[1,10],[2,3],[7,8]],)','[[1,10]]'],
    miss:'assert merge_intervals([[1,10],[2,3],[7,8]]) == [[1,3],[7,8]]',
    extra:`from itertools import product
bounds = [(a, b) for a in range(-2, 3) for b in range(a, 3)]
for length in range(4):
    for windows in product(bounds, repeat=length):
        # Half-steps distinguish a one-integer gap from touching endpoints.
        covered = sorted({i for a,b in windows for i in range(2*a, 2*b+1)})
        segments = []
        for i in covered:
            if not segments or i > segments[-1][1]+1:
                segments.append([i,i])
            else:
                segments[-1][1] = i
        assert merge_intervals(windows) == [[a//2,b//2] for a,b in segments]
`},
  {id:'daily-temperatures',
    order:['waits','stack','scan','unresolved','equal','resolve','remember','finish'],
    tempting:['waits','stack','scan','unresolved','resolve','equal','remember','finish'],
    edge:['([73,72,73,75],)','[3,1,1,0]'],
    miss:'assert daily_temperatures([73,72,73,75]) == [2,1,1,0]',
    extra:`from itertools import product
for length in range(8):
    for temperatures in product(range(3), repeat=length):
        expected = [next((j-i for j in range(i+1,length) if temperatures[j] > t),0)
                    for i,t in enumerate(temperatures)]
        assert daily_temperatures(temperatures) == expected
`},
]){
  const task=registry.find(c=>c.id===spec.id);
  const mission=M.get(spec.id);
  const built=order=>order.reduce((draft,id,index)=>M.change(mission,draft,{type:'put',id,index}),M.fresh(mission));
  const correct=built(spec.order);
  const wrong=spec.outdent?M.change(mission, correct, {type:'indent',id:spec.outdent,delta:-1}):built(spec.tempting);
  if(spec.edge) assert.ok(task.hidden.some(row=>row[0]===spec.edge[0]&&row[1]===spec.edge[1]), 'Both Code modes must judge the edge case for '+spec.id);
  assert.ok(M.ready(mission,correct)&&M.ready(mission,wrong));
  const lines=cases=>cases.map(([args,want])=>'assert '+task.fn+'(*'+args+') == '+want);
  const source=[M.code(mission,wrong),...lines(task.public),spec.miss,M.code(mission,correct),
    ...lines([...task.public,...task.hidden]),spec.extra].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message||spec.id);
}

{
  const task=registry.find(c=>c.id==='product-except-self');
  const order=['setup','forward','store-left','advance-left','reset-right','backward','apply-right','advance-right','finish'];
  const draft=order.reduce((d,id,index)=>M.change(product,d,{type:'put',id,index}),M.fresh(product));
  const edge=['([0,4,0],)','[0,0,0]'];
  assert.ok(task.hidden.some(([args,want])=>args===edge[0]&&want===edge[1]), 'Two zero inputs need canonical hidden coverage');
  assert.ok(task.hidden.some(([args,want])=>args==='([7],)'&&want==='[1]'), 'The product of an empty selection is one');
  assert.ok(M.ready(product,draft));
  const code=M.code(product,draft);
  const checks=cases=>cases.map(([args,want])=>'assert product_except_self(*'+args+') == '+want);
  const tempting=[
    'from math import prod',
    'def product_except_self(nums):',
    '    if 0 not in nums:',
    '        return [prod(nums[:i] + nums[i+1:]) for i in range(len(nums))]',
    '    out = [0] * len(nums)',
    '    out[nums.index(0)] = prod(x for x in nums if x != 0)',
    '    return out',
  ];
  const oracle=[
    'from itertools import product',
    'for length in range(6):',
    '    for nums in product(range(-2,3), repeat=length):',
    '        assert product_except_self(nums) == [prod(nums[:i] + nums[i+1:]) for i in range(length)]',
  ];
  const source=[
    ...tempting,...checks(task.public),'assert product_except_self([0,4,0]) == [4,0,0]',
    'import ast','source = '+JSON.stringify(code),
    'assert not any(isinstance(n,(ast.Div,ast.FloorDiv)) for n in ast.walk(ast.parse(source)))',
    code,...checks([...task.public,...task.hidden]),...oracle,
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
}

{
  const order=['sort','scan','bounds','overlap','reject','finish'];
  const draft=order.reduce((d,id,index)=>M.change(meetings,d,{type:'put',id,index}),M.fresh(meetings));
  const touching='([[2,5],[0,2]],)';
  assert.ok(meetingTask.hidden.some(([args,want])=>args===touching&&want==='True'),
    'The canonical judge must accept unsorted back-to-back meetings');
  assert.ok(M.ready(meetings,draft));
  const testCases = cases => cases.map(([args,want]) => 'assert can_attend_meetings(*'+args+') is '+want);
  const wrong = [
    'def can_attend_meetings(intervals):',
    '    ordered = sorted(intervals)',
    '    return all(ordered[i-1][1] < ordered[i][0] for i in range(1, len(ordered)))',
  ];
  const source = [
    ...wrong, ...testCases(meetingTask.public),
    ...testCases(meetingTask.hidden.filter(([args])=>args!==touching)),
    'assert can_attend_meetings(*'+touching+') is False',
    M.code(meetings,draft), ...testCases([...meetingTask.public,...meetingTask.hidden]),
    'from itertools import combinations, product',
    'slots = [(a,b) for a in range(-2, 3) for b in range(a+1, 3)]',
    'for length in range(5):',
    '    for schedule in product(slots, repeat=length):',
    '        occupied = [set(range(a,b)) for a,b in schedule]',
    '        assert can_attend_meetings(schedule) is all(not a & b for a,b in combinations(occupied,2))',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
}

{
  const order=['setup','helper','bounds','mark','scan','start','pop','neighbors','finish'];
  const draft=order.reduce((d,id,index)=>M.change(islands,d,{type:'put',id,index}),M.fresh(islands));
  const turn="([['1','0','1'],['1','1','1']],)";
  assert.ok(islandTask.hidden.some(([args,want])=>args===turn&&want==='1'),
    'The canonical judge must count land connected through a turn back up');
  assert.ok(M.ready(islands,draft));
  const testCases = cases => cases.map(([args,want]) => 'assert num_islands(*'+args+') == '+want);
  const shortcut = [
    'def num_islands(grid):',
    '    seen = set()',
    '    islands = 0',
    '    for r, row in enumerate(grid):',
    '        for c, cell in enumerate(row):',
    '            if cell != "1" or (r, c) in seen:',
    '                continue',
    '            islands += 1',
    '            pending = [(r, c)]',
    '            while pending:',
    '                y, x = pending.pop()',
    '                if y >= len(grid) or x >= len(grid[y]):',
    '                    continue',
    '                if grid[y][x] != "1" or (y, x) in seen:',
    '                    continue',
    '                seen.add((y, x))',
    '                pending.extend([(y + 1, x), (y, x + 1)])',
    '    return islands',
  ];
  const source = [
    ...shortcut, ...testCases(islandTask.public),
    ...testCases(islandTask.hidden.filter(([args])=>args!==turn)),
    'assert num_islands(*'+turn+') == 2',
    M.code(islands,draft), ...testCases([...islandTask.public,...islandTask.hidden]),
    "assert num_islands([['1'] * 1500]) == 1",
    "assert num_islands([[]]) == 0",
    'from itertools import product',
    'def expected(grid):',
    '    parent = {}',
    '    def root(cell):',
    '        while parent[cell] != cell:',
    '            cell = parent[cell]',
    '        return cell',
    '    for r, row in enumerate(grid):',
    '        for c, value in enumerate(row):',
    '            if value != "1": continue',
    '            cell = (r, c)',
    '            parent[cell] = cell',
    '            for earlier in ((r - 1, c), (r, c - 1)):',
    '                if earlier in parent: parent[root(cell)] = root(earlier)',
    '    return len({root(cell) for cell in parent})',
    'for rows in range(1, 4):',
    '    for cols in range(1, 5):',
    '        for cells in product("01", repeat=rows * cols):',
    '            grid = [list(cells[r*cols:(r+1)*cols]) for r in range(rows)]',
    '            untouched = [row[:] for row in grid]',
    '            assert num_islands(grid) == expected(untouched) and grid == untouched, grid',
  ].join('\n');
  const result=spawnSync('python3',['-c',source],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr||result.error?.message);
}

{
  const order=['limit','table','base','totals','coins','fits','choose','unreachable','answer'];
  const draft=order.reduce((d,id,index)=>M.change(coinBoard,d,{type:'put',id,index}),M.fresh(coinBoard));
  const greedyTrap='([1,3,4], 6)';
  assert.ok(coinTask.hidden.some(([args,want])=>args===greedyTrap&&want==='2'));
  assert.ok(coinTask.hidden.some(([args,want])=>args==='([4,6], 7)'&&want==='-1'));
  assert.ok(M.ready(coinBoard,draft));
  const cases = list => list.map(([args,want])=>'assert coin_change(*'+args+') == '+want);
  const source=[
    'def coin_change(coins, amount):',
    '    used = 0',
    '    for coin in sorted(coins, reverse=True):',
    '        count, amount = divmod(amount, coin)',
    '        used += count',
    '    return used if amount == 0 else -1',
    ...cases([...coinTask.public,...coinTask.hidden.filter(([args])=>args!==greedyTrap)]),
    'assert coin_change(*'+greedyTrap+') == 3',
    M.code(coinBoard,draft), ...cases([...coinTask.public,...coinTask.hidden]),
    'from collections import deque',
    'from itertools import combinations',
    'def shortest_path(coins, target):',
    '    pending = deque([(0, 0)])',
    '    seen = {0}',
    '    while pending:',
    '        total, steps = pending.popleft()',
    '        if total == target: return steps',
    '        for coin in coins:',
    '            nxt = total + coin',
    '            if nxt <= target and nxt not in seen:',
    '                pending.append((nxt, steps + 1))',
    '                seen.add(nxt)',
    '    return -1',
    'count = 0',
    'for length in range(1, 9):',
    '    for denominations in combinations(range(1, 9), length):',
    '        for amount in range(31):',
    '            coins = list(reversed(denominations))',
    '            expected = shortest_path(coins, amount)',
    '            assert coin_change(coins, amount) == expected, (coins, amount, expected)',
    '            assert coins == list(reversed(denominations))',
    '            count += 1',
    'assert count == 7905',
  ].join('\n');
  const result=spawnSync('python3',['-c',source], { encoding:'utf8' });
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Coin Change Assemble: all original cases, greedy hidden rejection, impossible/duplicate cases and 7,905 shortest-path oracle checks: OK');
}

{
  const order=['setup','scan','repeat','advance','remember','width','record','finish'];
  const draft=order.reduce((d,id,index)=>M.change(substringBoard,d,{type:'put',id,index}),M.fresh(substringBoard));
  const staleRepeat="('abba',)";
  assert.ok(substringTask.hidden.some(([args,want])=>args===staleRepeat&&want==='2'));
  assert.ok(M.ready(substringBoard,draft));
  const cases = list => list.map(([args,want])=>'assert length_of_longest_substring(*'+args+') == '+want);
  const source=[
    'def length_of_longest_substring(s):',
    '    last = {}',
    '    left = best = 0',
    '    for right, ch in enumerate(s):',
    '        if ch in last:',
    '            left = last[ch] + 1',
    '        last[ch] = right',
    '        best = max(best, right - left + 1)',
    '    return best',
    ...cases([...substringTask.public,...substringTask.hidden.filter(([args])=>args!==staleRepeat)]),
    'assert length_of_longest_substring(*'+staleRepeat+') == 3',
    M.code(substringBoard,draft), ...cases([...substringTask.public,...substringTask.hidden]),
    'from itertools import product',
    'def brute(s):',
    '    return max([0] + [b-a for a in range(len(s)) for b in range(a+1,len(s)+1) if len(set(s[a:b])) == b-a])',
    'count = 0',
    'for size in range(8):',
    '    for chars in product("abé🙂", repeat=size):',
    '        s = "".join(chars)',
    '        assert length_of_longest_substring(s) == brute(s), s',
    '        count += 1',
    'assert count == 21845',
  ].join('\n');
  const result=spawnSync('python3',['-c',source], { encoding:'utf8' });
  assert.equal(result.status,0,result.stderr||result.error?.message);
  console.log('Longest Substring Assemble: stale repeat, spaces, Unicode and 21,845 independent brute-force strings: OK');
}

// The original library pieces are still the general solution on real mission
// cases. Typed examples-only alternatives demonstrate the same hidden gate
// without adding misleading or required distractor pieces to those boards.
for (const spec of [
  {id:'contains-duplicate',order:['seen','loop','repeat','yes','remember','no'],
    wrong:'def contains_duplicate(nums):\n    return bool(nums) and nums[0] == nums[-1]',
    extra:'assert contains_duplicate([1,2,2,3]) and not contains_duplicate([1,2,3])'},
  {id:'search-insert',order:['bounds','loop','mid','step','answer'],
    wrong:'def search_insert(nums, target):\n    return 2 if target == 5 else 1',
    extra:'assert search_insert([-4,0,7,11], 6) == 2 and search_insert([-4,0,7,11], 11) == 3'},
  {id:'valid-anagram',order:['length','counts','count-s','count-t','answer'],
    wrong:'def is_anagram(s, t):\n    return set(s) == set(t)',
    extra:'assert not is_anagram("aab","abb") and is_anagram("奶茶","茶奶")'},
]) {
  const task = registry.find(c => c.id === spec.id);
  const exercise = M.get(spec.id);
  const draft = spec.order.reduce((state, id, index) =>
    M.change(exercise, state, {type:'put', id, index}), M.fresh(exercise));
  const checks = cases => cases.map(([args,want]) => 'assert '+task.fn+'(*'+args+') == '+want);
  assert.ok(M.ready(exercise,draft));
  const correct = spawnSync('python3', ['-c', [M.code(exercise,draft), ...checks([...task.public,...task.hidden]), spec.extra].join('\n')], {encoding:'utf8'});
  assert.equal(correct.status, 0, correct.stderr||spec.id);
  const examples = spawnSync('python3', ['-c', [spec.wrong, ...checks(task.public)].join('\n')], {encoding:'utf8'});
  assert.equal(examples.status, 0, examples.stderr||spec.id);
  const hidden = spawnSync('python3', ['-c', [spec.wrong, ...checks(task.hidden)].join('\n')], {encoding:'utf8'});
  assert.equal(hidden.status, 1, 'a plausible shortcut must fail a hidden semantic case on '+spec.id);
  assert.match(hidden.stderr,/AssertionError/);
}

const snippet = app.slice(app.indexOf('let typedCheck'),app.indexOf('function renderChallenge()'))
  + app.slice(app.indexOf('function testRows('),app.indexOf('function showHint('));
assert.match(snippet,/function submitCode\(/);
const context = (judge, withMock=false) => {
  const ledger = {attempts:{'valid-parens':'typed draft'},mastery:{},solved:[],history:[],money:0,research:0,xp:0,streak:0,daily:{progress:0,target:5},districtXP:{structures:0}};
  const editor={value:'typed draft'}, fb={className:'',innerHTML:''};
  const ctx = vm.createContext({window:{CodeopolisPhonePractice:M},state:ledger,judge,current:()=>challenge,
    $:s=>s==='#editor'?editor:fb,masteryFor:id=>ledger.mastery[id]||{attempts:0,passes:0,bestMs:null},
    persist(){},render(){},renderStats(){},esc:x=>x,pyStatus:'ready',complexityCoach:()=>''});
  run(snippet,ctx);
  const mock={problemIds:[challenge.id],attempts:{},passed:{},runtime:{}};
  if(withMock){
    ctx.currentMock=()=>mock;
    const phase5=file('phase5.js');
    run(cut(phase5.slice(phase5.indexOf('const phase5RecordHistory=')),'function renderMock('),ctx);
  }
  return {submit:ctx.submitCode,ledger,editor,fb,mock};
};
const ok = cases => ({elapsed:1,results:cases.map((_,index)=>({index,ok:true}))});
let release, started=0;
const appSafe=context(async(_c,_code,cases)=>{started++;if(started===1)await new Promise(r=>{release=r;});return ok(cases);});
let valid=true;
const req={kind:'assemble',challengeId:challenge.id,source:M.code(board,good),isCurrent:()=>valid};
const pending=appSafe.submit(req);
assert.equal((await appSafe.submit()).status,'busy','Do not double judge typed and assembled simultaneously');
valid=false;release();
assert.equal((await pending).status,'stale');
assert.equal(started,1,'Stale visible result cannot enter hidden scoring');
assert.deepEqual(appSafe.ledger.history,[]);
assert.equal(appSafe.ledger.money,0);
valid=true;
const won=await appSafe.submit(req);
assert.equal(won.status,'passed');assert.equal(won.recorded,true);assert.equal(won.coinPayout.base,challenge.money);assert.equal(won.coinPayout.daily,0);assert.equal(won.coinPayout.total,challenge.money);
assert.equal(appSafe.ledger.history[0].assemblyAssisted,true);
assert.equal(appSafe.ledger.mastery[challenge.id].passes,1);
assert.equal(appSafe.ledger.attempts[challenge.id],'typed draft');
assert.equal(appSafe.editor.value,'typed draft');
const again=await appSafe.submit(req);
assert.equal(again.status,'passed');assert.equal(again.recorded,false);assert.equal(again.coinPayout,undefined);
assert.equal(appSafe.ledger.money,challenge.money);
assert.equal(appSafe.ledger.mastery[challenge.id].passes,1);
assert.equal(started,5,'An assembled accepted attempt or ordinary practice repeat has exactly one visible and hidden run');
const dailyPanel={innerHTML:''};
const dailyCtx=vm.createContext({state:{daily:{target:2,progress:0,completed:false}},dailyQuest:dailyPanel,ensureDaily(){}});
const dailySource=app.split('\n').find(line=>line.startsWith('function renderDaily()'));
assert.ok(dailySource);
run(dailySource+'\nrenderDaily()',dailyCtx);
assert.match(dailyPanel.innerHTML,/assisted starter and assisted replays do not count/i,'The Daily Quest names both non-credit assisted paths');
const dq=context(async(_c,_src,cases)=>ok(cases));
await dq.submit(req);
assert.equal(dq.ledger.daily.progress,1,'Ordinary first-time Assemble advances the Daily Quest');
const beforeReplay={...dq.ledger.daily};
await dq.submit(req);
assert.deepEqual(dq.ledger.daily,beforeReplay,'Assisted replay must remain practice-only');
dq.ledger.daily.target=2;
dq.ledger.happiness=72;
const priorMoney=dq.ledger.money,priorResearch=dq.ledger.research;
const dailyPaid=await dq.submit();
assert.equal(dailyPaid.coinPayout.base,0);assert.equal(dailyPaid.coinPayout.daily,150);assert.equal(dailyPaid.coinPayout.total,150);
assert.equal(dq.ledger.daily.progress,2);
assert.equal(dq.ledger.daily.completed,true);
assert.equal(dq.ledger.money,priorMoney+150);
assert.equal(dq.ledger.research,priorResearch+25);
const noDaily=await dq.submit();
assert.equal(noDaily.coinPayout.total,0);
assert.equal(dq.ledger.daily.progress,2);
assert.equal(dq.ledger.money,priorMoney+150,'The daily reward never pays twice');
assert.equal(dq.ledger.research,priorResearch+25);
console.log('Daily Quest credit: terms explicit, first ordinary Assemble counts, replay does not, typed completion pays once: OK');

let paused, jumped=false;
const later=context(async(_c,_code,cases)=>{if(cases===challenge.hidden)await new Promise(r=>{paused=r;});return ok(cases);});
const late=later.submit({...req,isCurrent:()=>!jumped});
while(!paused) await Promise.resolve();
jumped=true;paused();
assert.equal((await late).status,'stale');
assert.equal(later.ledger.history.length,0);
assert.equal(later.ledger.money,0);

for(const replace of [
  app=>{app.editor.value='a different draft';},
  app=>{app.ledger.r4Construction.neighborhoodJob={challengeId:challenge.id,buildingId:'house',x:4,y:4,placedAt:2};},
]){
  let resolve;
  const app=context(async(_c,_code,cases)=>{await new Promise(r=>{resolve=r;});return ok(cases);});
  app.ledger.r4Construction={neighborhoodJob:{challengeId:challenge.id,buildingId:'house',x:3,y:3,placedAt:1}};
  const waiting=app.submit();
  replace(app);resolve();
  assert.equal((await waiting).status,'stale','A typed result belongs to the checked draft and exact plot');
  assert.equal(app.ledger.history.length,0);
  assert.equal(app.ledger.money,0);
  assert.match(app.fb.innerHTML,/Ready/);
}
const privateDetails=context(async(_c,_code,cases)=>({elapsed:1,results:cases.map((_,index)=>({
  index,ok:cases!==challenge.hidden,expected:'private-expected',actual:'private-actual',error:'private-input via error',
}))}));
assert.equal((await privateDetails.submit()).status,'hidden');
assert.match(privateDetails.fb.innerHTML,/hidden test/);
assert.doesNotMatch(privateDetails.fb.innerHTML,/private-(expected|actual|input)/i);
let passes=0;
const reject=context(async(_c,_src,cases)=>{passes++;const o=ok(cases);
  if(cases===challenge.hidden)o.results[0].ok=false;return o;});
const bad=await reject.submit({...req,source:M.code(board,early)});
assert.equal(bad.status,'hidden');assert.equal(passes,2);assert.equal(reject.ledger.money,0);
assert.equal(reject.ledger.attempts[challenge.id],'typed draft');
const malformed=context(async()=>({elapsed:1,results:[]}));
assert.equal((await malformed.submit(req)).recorded,false);
assert.equal(malformed.ledger.money,0);
const mockAssembly=context(async(_c,_src,cases)=>ok(cases),true);
await mockAssembly.submit(req);
assert.equal(mockAssembly.ledger.history[0].assemblyAssisted,true,'The Phase 5 history wrapper must not drop the assisted flag');
assert.deepEqual(mockAssembly.mock.attempts,{},'Assisted City practice must not count as a timed mock attempt');
const mockTyped=context(async(_c,_src,cases)=>ok(cases),true);
await mockTyped.submit();
assert.equal(mockTyped.ledger.history[0].assemblyAssisted,undefined);
assert.equal(mockTyped.mock.passed[challenge.id],true,'Unassisted timed mock scoring still works');

const env = vm.createContext({window:{},console,setTimeout:()=>0,clearTimeout(){}});
for (const f of ['src/core/namespace.js','src/progression/concept-resources.js','src/progression/coding-reward-pipeline.js',
  'src/progression/interview-readiness.js','src/progression/transfer-generalization.js','src/game/reward-engine.js']) run(file(f),env);
const C=env.window.Codeopolis;
const makeState=()=>({history:[],money:0,research:0,xp:0,solved:[],mastery:{},streak:1,level:1,districtXP:{structures:0}});
const assisted=makeState(), typed=makeState();
const signal={id:'stack-proof',pattern:'Stack',district:'structures',diff:'Medium'};
for(const [player,assist] of [[assisted,true],[typed,false]]){
  env.window.state=player;
  C.ConceptResources.install(player);
  C.CodingRewardPipeline.install(player);
  const engine=new(C.get('RewardEngine'))(player,{districtTile:()=>null},null);
  const snapshot=engine.snapshot(signal);
  player.history.unshift({id:signal.id,passed:true,assemblyAssisted:assist});
  player.solved.push(signal.id);
  player.mastery[signal.id]={attempts:1,passes:1};
  let emitted;
  const unsubscribe=C.events.on('coding:rewarded',e=>{emitted=e;});
  const celebration=engine.resolve(snapshot,signal);
  if(typeof unsubscribe==='function')unsubscribe();
  assert.equal(celebration.assisted,assist);
  const history=player.codingRewards.history.at(-1);
  assert.equal(history.assisted===true,assist);
  assert.equal(history.hintsUsed,0,'Assistance is not a paid hint');
  assert.equal(C.InterviewReadiness.record(player,emitted).verified,!assist,'Tiles do not verify unaided reasoning');
  assert.equal(C.TransferGeneralization.record(player,emitted).entry.eligible,!assist,'Tiles do not verify novel transfer');
}
assert.equal(assisted.codingRewards.history.at(-1).granted,typed.codingRewards.history.at(-1).granted,'Same ordinary earned payout, no hint penalty');
console.log('Loaded Code challenge coverage: '+JSON.stringify(Object.fromEntries(Object.entries(coverage).map(([k,v])=>[k,v.length]))));
console.log('Same-mission Assemble: loaded registry coverage, executable nested/empty cases, shared judge and idempotent/stale typed-draft-safe payout: OK');
