import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync('app.js','utf8'), worker=fs.readFileSync('worker-bridge.js','utf8');
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
const currentMission={id:'two-sum',public:[1,2],hidden:[1]};
let mission=currentMission,fb={className:'',innerHTML:''};
const status={className:'',textContent:''},buttons=[{disabled:true},{disabled:true}];
const state={solved:[],attempts:{}};
const ctx=vm.createContext({state,current:()=>mission,$:selector=>selector==='#feedback'?fb:status,
  document:{querySelectorAll:()=>buttons},window:{},console,pyStatus:'loading',judgeWorkerStatus:'loading',
  renderChallenge(){throw new Error('Readiness must not replace the card/editor');}});
vm.runInContext(cut(app,'let typedCheck','function renderChallenge()')+
  cut(worker,'function syncPythonActionAvailability','const baseWorkerRenderChallenge'),ctx);
const call=s=>vm.runInContext(s,ctx);
call('paintTypedFeedback(current())');assert.match(fb.innerHTML,/loading/);
const original=fb;
call("judgeWorkerStatus='ready';syncPythonActionAvailability()");
assert.match(fb.innerHTML,/^Ready\. 2 visible tests \+ 1 hidden tests/,'ready real worker must replace passive loading feedback immediately');
assert.equal(fb,original);assert(buttons.every(b=>!b.disabled));
// A hint or other explicit text that replaced the passive status must remain.
fb.innerHTML='Hint: use a dictionary';
call("judgeWorkerStatus='error';syncPythonActionAvailability()");
assert.equal(fb.innerHTML,'Hint: use a dictionary');assert(buttons.every(b=>b.disabled));
fb={className:'',innerHTML:''};
call('paintTypedFeedback(current())');
assert.match(fb.innerHTML,/unavailable/i);assert.doesNotMatch(fb.innerHTML,/loading/i);
call("judgeWorkerStatus='loading';syncPythonActionAvailability()");
assert.match(fb.innerHTML,/loading/i);
call("beginTypedCheck(current(),'draft','Running real tests');judgeWorkerStatus='ready';syncPythonActionAvailability()");
assert.equal(fb.innerHTML,'Running real tests');
call("typedCheck=null;paintTypedFeedback(current());typedCheck={owner:state,id:current().id,job:typedJobKey(current()),pending:false,tone:'pass',html:'Accepted Python'};paintTypedFeedback(current())");
call("judgeWorkerStatus='error';syncPythonActionAvailability()");
assert.equal(fb.innerHTML,'Accepted Python');
call("typedCheck=null;judgeWorkerStatus='loading';syncPythonActionAvailability();paintTypedFeedback(current())");
mission={id:'other',public:[],hidden:[]};
call("judgeWorkerStatus='ready';syncPythonActionAvailability()");
assert.match(fb.innerHTML,/loading/,'late state must not rewrite old mission feedback');
console.log('Python status: real action availability and passive feedback synchronize; hint, judge receipt, stale mission and editor preserved.');

// A passive 30s economy tick must keep the live same-mission Code subtree.
// A deliberate render must still re-render it, and a changed mission or job
// must never inherit an old card. This exercises the actual render routine.
let codeRebuilds=0, cityRefreshes=0;
const draft='def two_sum(nums, target):\n    return []';
const editor={value:draft};
const card={};
const tickState={money:100,research:0,population:12,energy:5,happiness:72,level:1,streak:0,current:'two-sum',solved:[],attempts:{'two-sum':draft}};
const noop=()=>{};
const tickCtx=vm.createContext({state:tickState,typedJobKey:()=>tickState.job||'',current:()=>({id:tickState.current,starter:'pass'}),$:selector=>selector==='#editor'?editor:null,
  document:{querySelector:()=>card},window:{},console,Math,applyOfflineProduction:noop,ensureDaily:noop,maybeEvent:noop,eraName:()=> 'Age I',
  money:{},research:{},population:{},energy:{},happiness:{},level:{},streak:{},era:{},
  renderCityCanvas:()=>{cityRefreshes++},renderCitySummary:noop,renderChallenge:()=>{codeRebuilds++},renderCityTab:noop,renderBuild:noop,
  renderResearch:noop,renderEvents:noop,renderStats:noop,renderMission:noop,renderDaily:noop,renderBoss:noop,renderPythonStatus:noop,persist:noop});
vm.runInContext(cut(app,'function render(){','function renderCitySummary()').split('\n')[0],tickCtx);
if (app.includes('function refreshEconomyTick()')) vm.runInContext(cut(app,'// Economy ticks must not replace','function render(){'),tickCtx);
vm.runInContext("typeof rememberRenderedCode==='function'&&rememberRenderedCode(current())",tickCtx);
vm.runInContext("typeof refreshEconomyTick==='function'?refreshEconomyTick():render()",tickCtx);
assert.equal(codeRebuilds,0,'passive economy render must preserve the exact live Code card during a tap');
assert.equal(cityRefreshes,1,'economy still refreshes City');
vm.runInContext('render()',tickCtx);
assert.equal(codeRebuilds,1,'explicit render still rebuilds Code');
tickState.current='valid-parens';
vm.runInContext('refreshEconomyTick()',tickCtx);
assert.equal(codeRebuilds,2,'changed mission cannot retain previous card');
tickState.current='two-sum';
vm.runInContext('rememberRenderedCode(current())',tickCtx);
tickState.job='different-paid-plot';
vm.runInContext('refreshEconomyTick()',tickCtx);
assert.equal(codeRebuilds,3,'changed job cannot retain previous card');
vm.runInContext('rememberRenderedCode(current())',tickCtx);
tickState.attempts['two-sum']='changed elsewhere';
vm.runInContext('refreshEconomyTick()',tickCtx);
assert.equal(codeRebuilds,4,'changed saved source must not hide the new draft');
tickState.attempts['two-sum']=draft;
vm.runInContext('rememberRenderedCode(current())',tickCtx);
tickState.solved.push('two-sum');
vm.runInContext('refreshEconomyTick()',tickCtx);
assert.equal(codeRebuilds,5,'newly solved state still updates its mission controls');
console.log('Economy tick keeps exact Code controls, explicit render and changed job/draft/solved state still rebuild: OK');

// Real neighborhood launch ordering: selectChallenge renders with no origin;
// only after that explicit selection is the verified paid plot attached.
// The origin attachment is not an unexpected job mutation; it must update
// the live card's identity without replacing the physical submit control.
const loop=fs.readFileSync('src/civilization/manual-construction-loop.js','utf8');
tickCtx.neighborhoodContract=()=>({challengeId:'valid-parens',buildingId:'house',x:2,y:7,placedAt:12345});
tickCtx.selectChallenge=id=>{
  delete tickState.r4Construction.neighborhoodJob;
  tickState.current=id;
  vm.runInContext('rememberRenderedCode(current())',tickCtx);
};
tickState.r4Construction={};
tickState.attempts['valid-parens']=draft;
vm.runInContext(cut(app,'function typedJobKey(c)','function typedFeedbackFor(c)')+
  cut(loop,'function launchNeighborhoodJob(state','// Learn uses the same')+
  cut(loop,'function rememberNeighborhoodJob(state','function liveJobPlot('),tickCtx);
assert.equal(vm.runInContext('launchNeighborhoodJob(state,{})',tickCtx),true);
assert.equal(vm.runInContext('typedJobKey(current())',tickCtx),'["house",2,7,12345]');
const beforeLaunchTick=codeRebuilds;
vm.runInContext('refreshEconomyTick()',tickCtx);
assert.equal(codeRebuilds,beforeLaunchTick,'verified launch attaches origin after rendering; the subsequent economy tick must keep the same Code card');
assert.equal(vm.runInContext('renderedCode.job',tickCtx),'["house",2,7,12345]');
// An unverified later origin change still forces an explicit correction.
tickState.r4Construction.neighborhoodJob.x=4;
vm.runInContext('refreshEconomyTick()',tickCtx);
assert.equal(codeRebuilds,beforeLaunchTick+1,'a changed unverified origin must not reuse the previous card');
