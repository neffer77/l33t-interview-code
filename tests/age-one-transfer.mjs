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
run(src('src/curriculum/challenge-pack.js'));
run(phase4.slice(0,phase4.indexOf('const baseSubmitCode')));
const open = id => run(`unlocked(CHALLENGES.find(c=>c.id===${JSON.stringify(id)}))`);
const transfer = ['group-anagrams','search-insert','contains-duplicate'];
context.state.r4Construction = {};
context.state.eraLevel = 1;
context.state.solved = ['two-sum','valid-parens','max-profit'];
for (const id of transfer) assert.equal(open(id),false,`${id} stays locked before Binary Search`);
context.state.solved.push('binary-search');
for (const id of transfer) {
  assert.equal(open(id),true,`${id} is available for novel Age I practice`);
  assert.equal(run(`playlistChallenges('foundations').some(c=>c.id===${JSON.stringify(id)})`),true,`${id} is findable in Foundations`);
}
for (const id of ['longest-substring','three-sum','num-islands','coin-change','daily-temperatures'])
  assert.equal(open(id),false,`${id} keeps its existing age gate`);
console.log('Age I transfer practice: three judged optional patterns, prerequisite, playlist and preserved age gates: OK');
// Existing advanced saves must not lose a challenge they could already play
// before the new optional early path. Real browser fixtures use these saves.
const legacyPrerequisites={'group-anagrams':'jump-game','search-insert':'min-subarray-len','contains-duplicate':'coin-change'};
for(const id of transfer){
  context.state.solved=[legacyPrerequisites[id]];
  context.state.eraLevel=3;
  assert.equal(open(id),true,`${id} preserves previous Age III availability without Binary Search`);
  context.state.eraLevel=2;
  assert.equal(open(id),false,`${id} remains locked without either qualifying path`);
}
context.state.eraLevel=1;
context.state.solved=['two-sum','valid-parens','max-profit','binary-search'];
console.log('Existing Age III prerequisites retained alongside the new early path: OK');

// Optional side jobs are not the main campaign's ordering. On the default
// campaign Next Mission, point back to its actual Age II gate, not the next
// unrelated Age III item in the appended challenge bank.
run("function showLockedNextMission(c){state.testGate=c.id} function selectChallenge(id){state.testSelection=id}");
run(section(app,'function nextChallenge(){','function buildingLockedReason'));
for (const id of transfer) {
  context.state.current=id;
  context.state.testGate=null;
  context.state.testSelection=null;
  run('nextChallenge()');
  assert.equal(context.state.testGate,'longest-substring',`${id} returns to the real main Age II gate`);
  assert.equal(context.state.testSelection,null);
}
context.state.eraLevel=2;
context.state.current='binary-search';
run('nextChallenge()');
assert.equal(context.state.testSelection,'longest-substring','normal main progression is retained');
console.log('Optional Age I transfer returns to the real main progression gate: OK');
context.state.eraLevel=1;
context.state.history=[];
context.state.districtXP={};
const recommendations=JSON.parse(run('JSON.stringify(adaptiveQueue(100).map(c=>c.id))'));
assert.equal(recommendations.filter(id=>id==='contains-duplicate').length,1,
  'duplicate historical definitions must not show the same early set job twice');
assert.equal(new Set(recommendations).size,recommendations.length,'all visible recommendations are unique');
