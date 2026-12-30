import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const modules=new Map(), events=[];const values=new Map();
const C={register:(id,m)=>modules.set(id,m),get:id=>modules.get(id),events:{emit:(name,data)=>events.push([name,data])}};
const CHALLENGES=[{id:'two-sum',title:'Two Sum',district:'arrays',pattern:'Hash Map'},{id:'window',title:'Longest Substring',district:'arrays',pattern:'Sliding Window'}];
const ctx=vm.createContext({window:{Codeopolis:C},CHALLENGES,console,localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},document:{getElementById:()=>null}});
for(const f of ['src/interview/reasoning-evaluator.js','src/interview/ai-interviewer.js','src/game/system-design.js','src/interview/behavioral.js','src/interview/interview-day.js','src/interview/phase9-ui.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const state={solved:[],research:0}, evaluator=new (C.get('ReasoningEvaluator'))(), interviewer=new (C.get('AIInterviewer'))(state,evaluator),design=new (C.get('SystemDesignSystem'))(state),behavioral=new (C.get('BehavioralSystem'))(state), game={state,phase9:{evaluator,interviewer,design,behavioral}};
let day=new (C.get('InterviewDay'))(game);
assert(day.start('nova','practice').ok);day.beginRound();assert(day.onMastered({challenge:CHALLENGES[0]}));assert.equal(day.round().challengeId,'window');assert(day.launch().ok);
if (!day.practiceAttempt) { const turn=interviewer.submit('I use a sliding window and maintain a map. Assume empty input and duplicates. The invariant is always valid. Time O(n), space O(n). Alternative set is a memory tradeoff.'); assert(turn.result.score>=88); assert.equal(day.round().type,'design','Real high-scoring reasoning should advance, not wait for ordinary post-code finish'); }
const scope=day.practiceAttempt()?.scope;assert(scope,'Real deep dive must start an isolated practice attempt');
const low='Use a map.';const high='I use a sliding window and maintain a map of last seen indices. The invariant is always valid and contains no duplicates. Assume input can be empty, single, or repeated; abba is an edge case. Iterate once, time O(n), space O(n) memory. Alternative set shrinks while invalid, a tradeoff of extra operations.';
assert.equal(day.submitPractice({...scope,round:0},high),null);assert.equal(day.submitPractice(scope,'   '),null);
const ordinary=interviewer.start(CHALLENGES[1]);interviewer.submit(high);assert.equal(day.round().type,'reasoning');assert.equal(day.practiceAttempt().turns.length,0);
let res=day.submitPractice(scope,low);assert.equal(res.completed,false);assert.equal(res.score,evaluator.evaluate(low,CHALLENGES[1]).score);
assert.equal(day.practiceAttempt().turns.length,1);day.updatePractice(scope,{draft:'Draft after first attempt'});day=new (C.get('InterviewDay'))(game);assert(day.launch().ok);assert.equal(day.practiceAttempt().draft,'Draft after first attempt');assert.equal(day.practiceAttempt().turns.length,1);
res=day.submitPractice(scope,high);assert.equal(res.completed,true);assert.equal(res.score,Math.round((evaluator.evaluate(low,CHALLENGES[1]).score+evaluator.evaluate(high,CHALLENGES[1]).score)/2));assert.equal(day.round().type,'design');assert.equal(day.submitPractice(scope,high),null);
assert.equal(events.filter(([name])=>name==='interview-day:round-complete').length,2);assert.equal(events.filter(([name])=>name==='interviewer:finished').length,0);
assert(day.launch().ok);const ds=day.practiceAttempt().scope;day.updatePractice(ds,{component:'Scheduler'});day.updatePractice(ds,{component:'Durable Queue'});day.updatePractice(ds,{component:'Worker Pool'});day.updatePractice(ds,{component:'Database'});day.updatePractice(ds,{component:'Dead Letter Queue'});day.updatePractice(ds,{component:'Metrics'});
day=new (C.get('InterviewDay'))(game);assert(day.launch().ok);assert.equal(day.practiceAttempt().selected.length,6);const designText='Use durable queue, retry with exponential backoff, idempotent workers and backpressure. Dead letter failed jobs and metrics alert.';
res=day.submitPractice(ds,designText);assert.equal(res.completed,true);assert.equal(res.score,design.data.history[0].score);assert.equal(day.round().type,'behavioral');assert.equal(day.submitPractice(ds,designText),null);assert(day.launch().ok);const bs=day.practiceAttempt().scope;
// The actual Phase9 render wrapper calls refresh during a background economy
// tick. A scoped card with an identical authoritative round must retain its
// controls and input value; explicit scoring and round changes still redraw.
game.phase29={day};
const ui=Object.create(C.get('Phase9UI').prototype);Object.assign(ui,{game,behavioral,design,interviewer,practiceScope:{...bs}});
let patches=0;
const root={
 set innerHTML(html){this.html=html;patches++;this.nodes=new Map();
   const node=()=>({addEventListener(){},isConnected:true});
   this.nodes.set('.p29-practice',node());
   for(const selector of ['[data-day-back]','[data-day-practice]','[data-day-submit]','[data-day-error]'])this.nodes.set(selector,node());
   if(html.includes('<textarea'))this.nodes.set('textarea',{...node(),value:day.practiceAttempt()?.draft||''});
 },
 querySelector(selector){return this.nodes?.get(selector)||null},
 querySelectorAll(){return []}
};
ctx.document.getElementById=id=>id==='engineeringTab'?root:null;
vm.runInContext('var refreshingEconomy=false',ctx);
ui.refresh();const originalEditor=root.querySelector('textarea'),originalSubmit=root.querySelector('[data-day-submit]');
originalEditor.value='Keep typing through a tick';day.updatePractice(bs,{draft:originalEditor.value});
vm.runInContext('refreshingEconomy=true',ctx);ui.refresh();
assert.equal(patches,1,'same behavioral round must not replace physical touch target on economy tick');
assert.equal(root.querySelector('textarea'),originalEditor);assert.equal(root.querySelector('[data-day-submit]'),originalSubmit);
assert.equal(originalEditor.value,'Keep typing through a tick');
vm.runInContext('refreshingEconomy=false',ctx);ui.refresh();
assert.equal(patches,2,'explicit refresh must remain available');
const explicitSubmit=root.querySelector('[data-day-submit]');
vm.runInContext('refreshingEconomy=true',ctx);ui.refresh();assert.equal(root.querySelector('[data-day-submit]'),explicitSubmit);
// A changed prompt or detached node must not qualify as the same view.
day.practiceAttempt().prompt='Changed authoritative prompt';
ui.refresh();assert.notEqual(root.querySelector('[data-day-submit]'),explicitSubmit);
const changedSubmit=root.querySelector('[data-day-submit]');root.querySelector('textarea').value='uncommitted DOM value';
ui.refresh();assert.notEqual(root.querySelector('[data-day-submit]'),changedSubmit);
vm.runInContext('refreshingEconomy=false',ctx);
const answer='In a project team I was responsible for a goal. I proposed a test and I implemented the fix. The result reduced latency 35 percent. I learned next time to validate assumptions.';res=day.submitPractice(bs,answer);assert.equal(res.completed,true);assert.equal(res.score,behavioral.data.history[0].score);assert.equal(day.current(),null);assert.equal(day.data.history[0].rounds.length,4);assert.equal(day.data.history[0].rounds[3].meta.question,behavioral.data.history[0].question);assert.equal(day.submitPractice(bs,answer),null);
ui.refresh();assert.match(root.html,/View calibration scorecard/);const scoredBack=root.querySelector('[data-day-back]');const scoredPatches=patches;
vm.runInContext('refreshingEconomy=true',ctx);ui.refresh();assert.equal(patches,scoredPatches);assert.equal(root.querySelector('[data-day-back]'),scoredBack);
vm.runInContext('refreshingEconomy=false',ctx);assert.equal(events.filter(([name])=>name==='interview-day:finished').length,1);assert.equal(events.filter(([name])=>name==='interview-day:round-complete').length,4);
assert.equal(events.filter(([name])=>name==='design:finished'||name==='behavioral:evaluated').length,0);day=new (C.get('InterviewDay'))(game);assert.equal(day.data.history[0].summary.overall,res.day.summary.overall);assert.equal(state.solved.length,0);assert.equal(day.data.scorecardId,res.day.id);assert.equal(day.data.history[0].summary.verdict,'Below Bar');
// Ordinary scorers remain independent and preserve their original contracts.
assert(design.start('job-queue'));design.toggle('Scheduler');const ordinaryDesign=design.submit('retry queue');assert.equal(design.data.active,null);assert.equal(events.filter(([name])=>name==='design:finished').length,1);assert.equal(ordinaryDesign.id,'job-queue');const oq=behavioral.start(0);const ordinaryBehavioral=behavioral.evaluate(answer);assert.equal(ordinaryBehavioral.record.question,oq);assert.equal(behavioral.activeQuestion,null);assert.equal(day.data.history.length,1);
console.log('Interview Day progression: scoped real reasoning, design and behavioral scores, no duplicate or ordinary event, partial and final cold save: OK');
