import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('src/platform/phone-practice-ui.js','utf8');
const restore=source.slice(source.indexOf('  function clearReturnFocus()'),source.indexOf('  function mount()'));
const boot=source.slice(source.indexOf('  function boot()'),source.indexOf("  if (document.readyState === 'loading')"));
function harness({sameBoard=true,enabled=true,view='challenge',userMoves=false}={}){
  const body={dataset:{codeopolisView:view}},doc={body,activeElement:body,querySelector:()=>null,addEventListener(){}};
  const mission={id:'two-sum'};
  const events=[];
  function createView(scope='starter',exercise='two-sum',runnable=true){
    const run={isConnected:true,disabled:!runnable,getClientRects:()=>[{}],focus(){if(!this.disabled)doc.activeElement=this}};
    const panel={hidden:false,isConnected:true,querySelector:s=>s.includes('"run"')?run:null};
    return {parent:mission,exercise:{id:exercise},scope,panel,editor:{},
      switcher:{hidden:true,querySelector:()=>null},run};
  }
  const old=createView(),next=createView(sameBoard?'starter':'library','two-sum',enabled);
  doc.activeElement=old.run;
  const ctx=vm.createContext({window:{addEventListener(){},renderChallenge(){
    old.run.isConnected=false;old.panel.isConnected=false;doc.activeElement=body;
    if(userMoves)doc.activeElement={other:true};
  }},document:doc,active:old,returnFocus:null,returnFrame:0,liveChallenge:()=>mission,performance:{now:()=>100},
    getComputedStyle:()=>({visibility:'visible'}),requestAnimationFrame:f=>{events.push(f);return events.length},cancelAnimationFrame(){},
    bindWriteTouch(){},mount(){},MutationObserver:class{observe(){}},queueMicrotask:f=>f()});
  vm.runInContext(restore+boot+';globalThis.restore=restoreReturnFocus;globalThis.setup=boot;',ctx);
  ctx.schedule=()=>{ctx.active=next;ctx.restore(next)};
  ctx.setup();
  ctx.window.renderChallenge();
  return {doc,next,body,ctx};
}
const same=harness();
assert.equal(same.doc.activeElement,same.next.run,'A same-mission redraw must restore the actual focused Run examples control');
const different=harness({sameBoard:false});
assert.equal(different.doc.activeElement,different.body,'A different Library board cannot steal focus');
const disabled=harness({enabled:false});
assert.equal(disabled.doc.activeElement,disabled.body,'A replacement disabled Run control cannot receive focus');
const city=harness({view:'city'});
assert.equal(city.doc.activeElement,city.body,'Do not move focus when the player leaves Code');
const move=harness({userMoves:true});
assert.equal(move.doc.activeElement.other,true,'Never steal deliberate focus from another element');
console.log('Same-board keyboard Run examples focus: retained across redraw, guarded by actual scope/view/focus.');

// Run the actual Assemble mission submission and card replacement branch.
// The judge's delayed continuation is controlled here; hosted acceptance
// additionally replaces the actual card during real Python judging.
const missionRunSource=source.slice(source.indexOf('  function missionBoardMatches('),source.indexOf('  function finishStarter('));
const invalidateSource=source.slice(source.indexOf('  function invalidate('),source.indexOf('  function commit('));
const remountSource=source.slice(source.indexOf('    } else if (previous?.exercise) {')+'    } else if (previous?.exercise) {'.length,source.indexOf('    } else if (route?.parent === parent.id) {'));
function missionRunHarness({initialJob='',recorded=false}={}){
  const mission={id:'max-profit'},owner={solved:['max-profit']};let job=initialJob,tab='challenge',release,request,accepted=0;
  const createView=()=>({parent:mission,exercise:mission,scope:'mission',draft:['guard','scan'],history:[],ticket:0,busy:false,panel:{isConnected:true,hidden:false,querySelector:()=>null},editor:{isConnected:true}});
  const old=createView();
  const ctx=vm.createContext({active:old,state:owner,M:{code:(e,d)=>d.join('\n')},
    sameMission:v=>v?.scope==='mission'&&v.exercise?.id===mission.id,liveChallenge:()=>mission,
    prepContext:()=>job,construction:()=>({currentView:()=>tab}),
    setNotice:(v,message,tone='')=>{v.noticeValue=message;v.noticeTone=tone;},
    updateButtons(){},acceptBoard(v){accepted++;v.accepted=true;},
    start(v,e){ctx.invalidate(v);v.exercise=e;},draw(){},
    submitCode:r=>{request=r;return new Promise(resolve=>release=afterCommit=>{const valid=r.isCurrent();
      if(valid&&recorded)afterCommit?.();
      resolve(valid?{status:'passed',recorded,passed:true}:{status:'stale',recorded:false});});}});
  vm.runInContext(missionRunSource+invalidateSource+';function remount(previous,view){'+remountSource+'};globalThis.runMission=runMission;globalThis.remount=remount;globalThis.invalidate=invalidate;',ctx);
  const pending=ctx.runMission(old,mission,old.draft.join('\n'));
  assert.ok(request.isCurrent()&&old.busy);
  return {ctx,old,pending,release:afterCommit=>release(afterCommit),accepted:()=>accepted,request:()=>request,
    replace(){const previous=ctx.active,view=createView();ctx.active=view;previous.panel.isConnected=false;ctx.remount(previous,view);return view},
    edit(view){view.draft=['other'];ctx.invalidate(view)},job(value){job=value},tab(value){tab=value},resetOwner(){ctx.state={solved:['max-profit']}}};
}
{
  const h=missionRunHarness(),v=h.replace();
  assert.equal(v.busy,true,'A same-state, same-job, same-source render must not cancel a running Assemble replay');
  assert.equal(v.noticeValue,'Running Python…');
  assert.equal(h.request().isCurrent(),true);
  const second=h.replace();assert.equal(second.busy,true,'Multiple passive replacements retain the same unique run');
  h.release();await h.pending;
  assert.equal(second.noticeValue,'All Python tests passed. Replay complete. No Daily Quest credit.');
  assert.equal(second.busy,false);assert.equal(h.accepted(),1);
}
{
  const h=missionRunHarness();let next;
  h.old.panel.isConnected=false;
  h.ctx.mount=()=>{next=h.replace();};
  h.release();await h.pending;
  assert.ok(next,'Judge continuation before queued mount should reconcile only the matching detached board');
  assert.equal(next.noticeValue,'All Python tests passed. Replay complete. No Daily Quest credit.');
  assert.equal(h.accepted(),1);
}
for(const stale of ['edit','close','job','owner','tab']){
  const h=missionRunHarness(),v=h.replace();
  if(stale==='edit')h.edit(v);
  if(stale==='close'){h.ctx.invalidate(v);v.panel.hidden=true;}
  if(stale==='job')h.job('different:1:2:3');
  if(stale==='owner')h.resetOwner();
  if(stale==='tab')h.tab('city');
  assert.equal(h.request().isCurrent(),false,stale);
  h.release();await h.pending;
  assert.equal(h.accepted(),0,stale);
  assert.notEqual(v.noticeValue,'All Python tests passed. Replay complete. No Daily Quest credit.',stale);
}
for(const stale of ['edit','close','job','owner','tab']){
  const h=missionRunHarness();
  if(stale==='edit')h.edit(h.old);
  if(stale==='close'){h.ctx.invalidate(h.old);h.old.panel.hidden=true;}
  if(stale==='job')h.job('different:1:2:3');
  if(stale==='owner')h.resetOwner();
  if(stale==='tab')h.tab('city');
  const v=h.replace();
  assert.equal(v.busy,false,'Do not inherit invalidated judge across replacement: '+stale);
  assert.equal(h.request().isCurrent(),false,stale);
  h.release();await h.pending;assert.equal(h.accepted(),0,stale);
}
{
  const h=missionRunHarness({initialJob:'catalog:market',recorded:true});
  let display;
  h.release(()=>{h.job('');display=h.replace();assert.equal(h.request().isCurrent(),false,'Consumed job may not authorize another pending judge');});
  await h.pending;
  assert.equal(h.accepted(),1,'An authoritative recorded first solve may finish presenting after consuming its own job');
  assert.equal(display.noticeValue,'Mission cleared. This was an assisted solve.');
}
{
  const h=missionRunHarness({initialJob:'catalog:market',recorded:true});
  h.release(()=>h.job(''));await h.pending;
  assert.equal(h.old.noticeValue,'Mission cleared. This was an assisted solve.','Authoritative original card whose job was consumed retains its receipt');
  assert.equal(h.accepted(),1);
}
{
  const h=missionRunHarness({initialJob:'catalog:market'});h.job('');
  const display=h.replace();assert.equal(h.request().isCurrent(),false);
  h.release();await h.pending;assert.equal(h.accepted(),0,'A manually removed job cannot fabricate a recorded result');
  assert.notEqual(display.noticeValue,'Mission cleared. This was an assisted solve.');
}
console.log('Exact Assemble replay run survives legitimate card remount, rejects changed draft, close, job, owner and tab before/after replacement; only recorded completed catalog job can present after job consumption.');
