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
