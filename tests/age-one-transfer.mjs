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

// A genuine Next Mission gate must survive unrelated replacement of the
// Challenge feedback node, without selecting or rewarding another problem.
const source={id:'contains-duplicate',public:[1],hidden:[1],hint:'Use a set'};
const target={id:'longest-substring',title:'Longest Substring Without Repeating Characters'};
const interactions=[];
function element(tag='div'){
  const e={tag,style:{},children:[],className:'',dataset:{},addEventListener(type,fn){this[type]=fn},
    append(...items){this.children.push(...items)},querySelector(sel){return this.children.find(c=>sel==='[data-next-city-loading]'&&Object.hasOwn(c.dataset,'nextCityLoading'))||null}};
  let value='';
  Object.defineProperty(e,'textContent',{get:()=>value,set(v){value=v;this.children=[]}});
  Object.defineProperty(e,'innerHTML',{get:()=>value,set(v){value=v;this.children=[]}});
  return e;
}
let feedback=element(), selected=source;
const save={eraLevel:1,solved:[source.id],current:source.id,hints:0};
const gateCtx=vm.createContext({state:save,CHALLENGES:[source,target],pyStatus:'ready',current:()=>selected,
  $:s=>s==='#feedback'?feedback:null,esc:x=>x,persist(){},
  challengeUnlockRequirements:()=>({age:2,previous:source}),unlocked:()=>gateCtx.state.eraLevel>=2,
  document:{createElement:element},window:{Codeopolis:{ionicShell:{go(view){interactions.push(view)}},phaserCity:{ages:{open(){interactions.push('town')}}}}}});
vm.runInContext(section(app,'let typedCheck','function renderChallenge()')+section(app,'function showHint()','function nextChallenge()'),gateCtx);
const gate=()=>feedback.children.find(x=>x.tag==='button');
vm.runInContext('showLockedNextMission(CHALLENGES[1])',gateCtx);
assert.match(feedback.textContent,/opens at Age II/);
assert.equal(gate()?.textContent,'See Town Center requirements');
feedback=element();
vm.runInContext('paintTypedFeedback(current())',gateCtx);
assert.equal(gate()?.textContent,'See Town Center requirements','the actual next-gate control survives a full feedback redraw');
assert.deepEqual(interactions,[]);
gate().click();
assert.deepEqual(interactions,['city','town'],'explicit click opens actual City route');
assert.equal(save.current,source.id);
// A new judged run, hint, other mission or unlocked target must retire the gate.
vm.runInContext('beginTypedCheck(current(),"draft","Running tests")',gateCtx);
assert.equal(gate(),undefined);assert.match(feedback.innerHTML,/Running tests/);
vm.runInContext('showLockedNextMission(CHALLENGES[1]);showHint()',gateCtx);
feedback=element();vm.runInContext('paintTypedFeedback(current())',gateCtx);assert.equal(gate(),undefined);
vm.runInContext('showLockedNextMission(CHALLENGES[1])',gateCtx);
selected={id:'other',public:[],hidden:[]};feedback=element();
vm.runInContext('paintTypedFeedback(current())',gateCtx);assert.equal(gate(),undefined);
selected=source;vm.runInContext('showLockedNextMission(CHALLENGES[1])',gateCtx);
save.eraLevel=2;feedback=element();vm.runInContext('paintTypedFeedback(current())',gateCtx);assert.equal(gate(),undefined);
assert.equal(save.current,source.id);
console.log('Age I explicit locked feedback survives same-mission redraw, retires on new intent, opens only by tap.');
save.eraLevel=1;
save.r4Construction={neighborhoodJob:{challengeId:source.id,buildingId:'house',x:2,y:3,placedAt:1}};
vm.runInContext('showLockedNextMission(CHALLENGES[1])',gateCtx);
save.r4Construction.neighborhoodJob.x=4;
feedback=element();vm.runInContext('paintTypedFeedback(current())',gateCtx);
assert.equal(gate(),undefined,'same problem on a different exact plot cannot inherit its gate');
vm.runInContext('showLockedNextMission(CHALLENGES[1])',gateCtx);
gateCtx.state={...save};feedback=element();vm.runInContext('paintTypedFeedback(current())',gateCtx);
assert.equal(gate(),undefined,'a replacement save cannot inherit a previous session gate');
