import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src = file => fs.readFileSync(file, 'utf8');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  assert.ok(start >= 0 && text.indexOf(to, start + from.length) >= 0);
  return text.slice(start, text.indexOf(to, start + from.length));
};
const app = src('app.js'), phase4 = src('phase4.js');
const context = vm.createContext({
  window: {}, state: {eraLevel: 1, solved: []}, persist() {}, masteryFor() { return {}; },
  pythonHarness() {}, switchTab() {}, render() {}, renderMission() {}, nextChallenge() {}, renderStats() {}
});
const run = code => vm.runInContext(code, context);
run(app.slice(0, app.indexOf('const DISTRICTS=')));
run(section(app, 'function masteryFor', 'function eraName'));
context.state.mastery = {};
run(phase4.slice(0,phase4.indexOf('const baseSubmitCode')));
assert.equal(run('typeof playlistUnlockGate'), 'function', 'Learn must expose the actual first unlock requirements');
const gate = mix => JSON.parse(run(`JSON.stringify(playlistUnlockGate('${mix}'))`));
for (const age of [1,2]) {
  context.state.eraLevel = age;
  assert.deepEqual(gate('graphs'), {age:2, prerequisite:'3Sum', problem:'Number of Islands'});
  assert.deepEqual(gate('dp'), {age:3, prerequisite:null, problem:'House Robber'});
  assert.equal(run('playlistChallenges("graphs").length'),0);
  assert.equal(run('playlistChallenges("dp").length'),0);
}
context.state.solved=['three-sum'];
assert.ok(run('playlistChallenges("graphs").length > 0'),'real 3Sum solve makes Graphs available in Age II');
assert.equal(gate('graphs'),null);
assert.equal(gate('dp').age,3);
context.state.eraLevel=3;
for (const mix of ['graphs','dp']) {
  assert.equal(gate(mix),null);
  assert.ok(run(`playlistChallenges('${mix}').length > 0`));
}
context.state.eraLevel=1;
for (const mix of ['foundations','adaptive','typo','arrays']) assert.equal(gate(mix),null);
assert.equal(run('unlocked(CHALLENGES.find(c=>c.id==="valid-parens"))'),false);
context.state.r4Construction={starterSuppliesIssued:true,starterAssisted:true};
assert.equal(run('unlocked(CHALLENGES.find(c=>c.id==="valid-parens"))'),true,'keep assisted starter unlock exception');
console.log('Learn playlist first unlock: true ages, 3Sum prerequisite, existing choices and starter exception: OK');
