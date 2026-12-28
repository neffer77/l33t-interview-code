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
