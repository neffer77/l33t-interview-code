import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const events = [];
let RewardEngine;
const C = {
  util: { clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)), hash: () => 999 },
  register: (key, value) => { if (key === 'RewardEngine') RewardEngine = value; },
  events: { emit: (name, value) => events.push({ name, value }) },
};
vm.runInNewContext(fs.readFileSync('src/game/reward-engine.js', 'utf8'), { window: {Codeopolis: C} });
const challenge = {id: 'graph-test', district: 'graphs', diff: 'Medium', pattern: 'BFS'};
const state = {solved: [], mastery: {}, history: Array.from({length: 60}, (_, i) => ({id: 'older-' + i, passed: true}))};
const engine = new RewardEngine(state, { districtTile: () => null });
function record(row) {
  // Same bounded newest-first insertion used by app.js.
  state.history.unshift(row);
  state.history = state.history.slice(0, 60);
}
const solved = () => events.filter(e => e.name === 'challenge:solved');
const before = engine.snapshot(challenge);
record({id: challenge.id, passed: true});
state.solved.push(challenge.id);
state.mastery[challenge.id] = {attempts: 1, passes: 1};
assert.equal(state.history.length, before.history);
assert.ok(engine.resolve(before, challenge), 'A real newly judged pass must still reach the city when history is full');
assert.equal(solved().length, 1, 'exactly one city-directed solve event');
assert.equal(solved()[0].value.firstSolve, true);
const unchanged = engine.snapshot(challenge);
assert.equal(engine.resolve(unchanged, challenge), null);
assert.equal(solved().length, 1, 'unchanged head must not mint another win');
const fail = engine.snapshot(challenge);
record({id: challenge.id, passed: false});
assert.equal(engine.resolve(fail, challenge), null);
assert.equal(solved().length, 1, 'a new failed attempt still earns nothing');
const unrelated = engine.snapshot(challenge);
record({id: 'other-challenge', passed: true});
assert.equal(engine.resolve(unrelated, challenge), null);
assert.equal(solved().length, 1, 'a pass on another challenge cannot earn this reward');
const retry = engine.snapshot(challenge);
record({id: challenge.id, passed: true});
state.mastery[challenge.id] = {attempts: 3, passes: 2};
assert.ok(engine.resolve(retry, challenge));
assert.equal(solved().length, 2);
assert.equal(solved()[1].value.repeat, true, 'the normal repeat rules still apply');
console.log('Real judge history-cap regression: new passes reach the city, stale/failed/unrelated attempts do not');
