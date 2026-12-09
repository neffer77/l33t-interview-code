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
assert.deepEqual([dup, lower, anagram, faded].map(e => e.mode), ['tiles', 'tiles', 'tiles', 'gap']);
assert.equal(M.get('nonexistent'), null);
assert.equal(M.get('constructor'), null);
assert.equal(dup.followUp, faded.id);
assert.deepEqual([...M.challengeIds], ['contains-duplicate', 'search-insert', 'valid-anagram']);
assert.notEqual(dup.tiles[0].id, 'seen');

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
console.log('Phone practice: model, executable Python, drafts and strict judge verdicts passed');
