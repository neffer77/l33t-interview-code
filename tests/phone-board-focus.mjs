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
    bindWriteTouch(){},bindApproachWriteTouch(){},captureMissedRetryAnchor(){return null},mount(){},MutationObserver:class{observe(){}},queueMicrotask:f=>f()});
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

// Run the actual approach/operation renderer and click dispatcher against the
// real curriculum models; text/route contracts should not first fail in CI.
for(const fixture of [
  {id:'num-islands',title:'Number of Islands',prompt:'Visit grid cells',approach:'stop',mode:'islandBfs',label:'Practice alternate BFS',choice:'islandBfsChoice',keys:['unmarked','init-queue','flat'],correct:'init-queue',trace:'islandBfsTrace'},
  {id:'longest-substring',title:'Longest Substring Without Repeating Characters',prompt:'Find a distinct window',approach:'shrink-window',mode:'lastIndexWindow',label:'Practice last-index window operations',choice:'lastIndexWindowChoice',keys:['empty-set','empty-last','past-first'],correct:'empty-last',trace:'lastIndexWindowTrace'},
  {id:'lca-bst',title:'Lowest Common Ancestor of a BST',prompt:'Find the ancestor',approach:'directed-walk',mode:'lca',label:'Practice BST ancestor node-walk operations',choice:'lcaChoice',keys:['while-value','while-node','while-index'],correct:'while-node',trace:'lcaTrace'},
  {id:'binary-search',title:'Binary Search',prompt:'Find the shelf index',approach:'check-and-move',mode:'shelf',label:'Practice shelf binary search operations',choice:'shelfChoice',keys:['past-end','inclusive-bounds','skip-first'],correct:'inclusive-bounds',trace:'shelfTrace',brief:'Supply shelf lookup'},
  {id:'max-profit',title:'Best Time to Buy and Sell Stock',prompt:'Find best later sale',approach:'earlier-low',mode:'stock',label:'Practice running minimum operations',choice:'stockChoice',keys:['zero-low','infinite-low','first-unchecked'],correct:'infinite-low',trace:'stockTrace',brief:'Help the depot plan'},
  {id:'valid-anagram',title:'Valid Anagram',prompt:'Compare exact character counts',approach:'signed-frequencies',mode:'anagram',label:'Practice signed frequency operations',choice:'anagramChoice',keys:['equal-length','unequal-length','same-string'],correct:'unequal-length',trace:'anagramTrace'},
  {id:'search-insert',title:'Search Insert Position',prompt:'Find an insertion slot',approach:'lower-bound-index',mode:'insert',label:'Practice lower-bound insertion operations',choice:'insertChoice',keys:['last-index','include-end-slot','skip-zero'],correct:'include-end-slot',trace:'insertTrace'},
  {id:'find-min-rotated',title:'Find Minimum in Rotated Sorted Array',prompt:'Find the lowest price',approach:'minimum-boundary',mode:'minimum',label:'Practice minimum-boundary binary search operations',choice:'minimumChoice',keys:['past-end','last-index','skip-first'],correct:'last-index',trace:'minimumTrace'},
  {id:'largest-rectangle',title:'Largest Rectangle in Histogram',prompt:'Find the largest skyline',approach:'monotonic-start-stack',mode:'histogram',label:'Practice monotonic histogram stack operations',choice:'histogramChoice',keys:['dict-stack','empty-stack-best','seed-first'],correct:'empty-stack-best',trace:'histogramTrace'},
  {id:'last-stone',title:'Last Stone Weight',prompt:'Smash heaviest stones',approach:'max-heap-smash',mode:'lastStone',label:'Practice heap smash operations',choice:'lastStoneChoice',keys:['import-deque','import-heapq','import-priority'],correct:'import-heapq',trace:'lastStoneTrace'},
  {id:'middle-list',title:'Middle of the Linked List',prompt:'Find the middle node',approach:'fast-slow',mode:'middleList',label:'Practice fast and slow pointer operations',choice:'middleListChoice',keys:['both-next','both-head','both-value'],correct:'both-head',trace:'middleListTrace'},
  {id:'reverse-list',title:'Reverse Linked List',prompt:'Reverse the chain',approach:'reverse-links',mode:'reverseList',label:'Practice linked list reversal operations',choice:'reverseListChoice',keys:['prefix-head','empty-prefix','prefix-zero'],correct:'empty-prefix',trace:'reverseListTrace'},
  {id:'merge-two-lists',title:'Merge Two Sorted Lists',prompt:'Merge sorted chains',approach:'compare-current',mode:'mergeLists',label:'Practice linked list merge operations',choice:'mergeListsChoice',keys:['alias-input','shared-sentinel','two-sentinels'],correct:'shared-sentinel',trace:'mergeListsTrace'},
  {id:'redundant-connection',title:'Redundant Connection',prompt:'Detect a cycle',approach:'compare-representatives',mode:'redundant',label:'Practice Union Find operations',choice:'redundantChoice',keys:['all-zero-parents','identity-parent','zero-index-short'],correct:'identity-parent',trace:'redundantTrace'},
  {id:'connected-components',title:'Number of Connected Components',prompt:'Count graph components',approach:'all-unseen-components',mode:'components',label:'Practice connected component DFS operations',choice:'componentsChoice',keys:['aliased-lists','separate-lists','empty-graph'],correct:'separate-lists',trace:'componentsTrace'},
  {id:'same-tree',title:'Same Tree',prompt:'Compare trees',approach:'matching-positions',mode:'sameTree',label:'Practice tree equality operations',choice:'sameTreeChoice',keys:['none-and','none-or-identity','any-absent-true'],correct:'none-or-identity',trace:'sameTreeTrace'},
  {id:'invert-tree',title:'Invert Binary Tree',prompt:'Mirror the tree',approach:'mirror-recursively',mode:'invertTree',label:'Practice tree mirror operations',choice:'invertTreeChoice',keys:['empty-zero','empty-none','empty-root-value'],correct:'empty-none',trace:'invertTreeTrace'},
  {id:'validate-bst',title:'Validate Binary Search Tree',prompt:'Validate the tree',approach:'ancestor-bounds',mode:'validateBst',label:'Practice BST inherited-bound operations',choice:'validateBstChoice',keys:['node-only','carry-bounds','one-bound'],correct:'carry-bounds',trace:'validateBstTrace'},
  {id:'kth-smallest-bst',title:'Kth Smallest Element in a BST',prompt:'Find the ranked key',approach:'inorder-stack',mode:'kthBst',label:'Practice BST inorder stack operations',choice:'kthBstChoice',keys:['none-stack','empty-stack','set-stack'],correct:'empty-stack',trace:'kthBstTrace'},
]){
  function element(tag){return {tag,dataset:{},children:[],textContent:'',disabled:false,
    get childElementCount(){return this.children.length},get firstElementChild(){return this.children[0]},
    append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},
    setAttribute(){},focus(){},scrollIntoView(){},closest(){return this}}}
  const doc={createElement:element},window={},state={},view={parent:{id:fixture.id,title:fixture.title,prompt:fixture.prompt},approach:element('section')};
  const flat=node=>[node,...(node?.children||[]).filter(x=>typeof x==='object'&&x!==null).flatMap(flat)];
  const ctx=vm.createContext({window,document:doc,state,active:view,
    paintPrep:(v,prep)=>{v.prep=prep},approachHeader:()=>({top:element('header'),heading:element('h2')}),
    prepNav:()=>element('nav'),approachFeedback:()=>element('p'),persist(){},
    approachJobBrief:()=>fixture.brief||null,construction:()=>null,city:()=>null});
  vm.runInContext(fs.readFileSync('src/curriculum/phone-practice.js','utf8'),ctx);
  vm.runInContext(fs.readFileSync('src/curriculum/approach-practice.js','utf8'),ctx);
  vm.runInContext('const M=window.CodeopolisPhonePractice,A=window.CodeopolisApproachPractice;const approachFor=id=>A.getForChallenge(id,approachJobBrief(id));'+
    source.slice(source.indexOf('  const drills ='),source.indexOf('  if (!M) return;'))+
    source.slice(source.indexOf('  function el('),source.indexOf('  const text ='))+
    source.slice(source.indexOf('  function optionButtons('),source.indexOf('  function showThinkFirst('))+
    source.slice(source.indexOf('  function showApproach('),source.indexOf('  function restorePrep('))+
    source.slice(source.indexOf('  function restorePrep('),source.indexOf('  function restorePrep(')+source.slice(source.indexOf('  function restorePrep(')).indexOf('\n  }')+4)+
    source.slice(source.indexOf('  function handleClick('),source.indexOf('  function clearReturnFocus('))+
    ';globalThis.show=showApproach;globalThis.restore=restorePrep;globalThis.click=handleClick;',ctx);
  const controls=()=>flat(view.approach).filter(n=>n.tag==='button');
  function press(node){assert.ok(node);ctx.click(view,{target:node})}
  ctx.show(view,view.parent.id);
  if(fixture.mode==='validateBst'){
    const fig=flat(view.approach).find(n=>Object.hasOwn(n.dataset||{},'bstPath'));
    assert.ok(fig,'Existing actual Validate BST prompt must show the real ancestor path');
    const nodes=flat(fig).filter(n=>Object.hasOwn(n.dataset||{},'bstNode'));
    assert.deepEqual(nodes.map(n=>n.dataset.bstValue),['10','15','6']);
    assert.deepEqual(flat(fig).filter(n=>Object.hasOwn(n.dataset||{},'bstBranch')).map(n=>n.dataset.bstBranch),['right','left']);
    assert.ok(!flat(view.approach).some(n=>Object.hasOwn(n.dataset||{},'bstPathOutcome')),'No computed bound result before response');
  }
  if(fixture.id==='binary-search'){
    const graphic=flat(view.approach).find(n=>Object.hasOwn(n.dataset||{},'shelfBoundary'));
    assert.ok(graphic,'The actual rendered shelf prompt must include a visual array');
    const cells=flat(graphic).filter(n=>Object.hasOwn(n.dataset||{},'shelfIndex'));
    assert.deepEqual(cells.map(n=>[n.dataset.shelfIndex,n.dataset.shelfState]),[['0','eliminated'],['1','eliminated'],['2','eliminated'],['3','eliminated'],['4','candidate'],['5','eliminated']]);
    assert.equal(flat(graphic).filter(n=>Object.hasOwn(n.dataset||{},'shelfPointer')).length,1);
    assert.ok(!flat(graphic).some(n=>Object.hasOwn(n.dataset||{},'shelfOutcome')),'Do not render answer before an attempt');
  }
  assert.equal(controls().filter(b=>b.dataset.ppAction==='operation-open').length,0,'Require approach answer first');
  press(controls().find(b=>b.dataset.ppAction==='approach-reveal'));
  press(controls().find(b=>b.dataset.approachChoice===fixture.approach));
  if(fixture.mode==='validateBst'){
    const outcome=flat(view.approach).find(n=>Object.hasOwn(n.dataset||{},'bstPathOutcome'));
    assert.deepEqual([outcome?.dataset.bstLo,outcome?.dataset.bstHi,outcome?.dataset.bstValid],['10','15','false']);
  }
  if(fixture.id==='binary-search'){
    const outcome=flat(view.approach).find(n=>Object.hasOwn(n.dataset||{},'shelfOutcome'));
    assert.ok(outcome,'Only an actual response produces worked conditional example');
    const lines=flat(outcome).map(n=>n.textContent||'').join(' ');
    for(const text of ['return 4','lo = 5','hi = 3','while lo <= hi'])assert.ok(lines.includes(text),text);
  }
  const launch=controls().find(b=>b.dataset.ppAction==='operation-open'&&b.dataset.ppId===fixture.mode);
  assert.equal(launch?.textContent,fixture.label,'Preserve readable BST acronym on actual accessible launch button');
  press(launch);
  assert.equal(view.prep.mode,fixture.mode);assert.equal(view.prep.index,0);assert.equal(view.prep.revealed,false);
  assert.equal(controls().filter(b=>b.dataset[fixture.choice]).length,0,'Do not reveal first answer by starting operations');
  if(fixture.mode==='islandBfs'){
    const before=flat(view.approach).find(n=>n.dataset.islandGridFigure==='before');
    assert.ok(before);
    assert.deepEqual(flat(before).filter(n=>Object.hasOwn(n.dataset,'islandCell')).map(n=>[n.dataset.islandCell,n.dataset.islandMark]),[['0,0','unseen'],['0,1','unseen'],['1,0','unseen'],['1,1','unseen']]);
    assert.ok(!flat(view.approach).some(n=>n.dataset.islandGridFigure==='after'));
  }
  press(controls().find(b=>b.dataset.ppAction==='operation-reveal'));
  assert.deepEqual(controls().filter(b=>b.dataset[fixture.choice]).map(b=>b.dataset[fixture.choice]),fixture.keys);
  press(controls().find(b=>b.dataset[fixture.choice]===fixture.correct));
  assert.equal(view.prep.answers[0],fixture.correct);assert.ok(flat(view.approach).some(n=>Object.hasOwn(n.dataset||{},fixture.trace)));
  if(fixture.mode==='histogram'){
    const figure=phase=>flat(view.approach).find(n=>n.dataset.histogramFigure===phase);
    const read=(phase,key)=>flat(figure(phase)).find(n=>Object.hasOwn(n.dataset,key))?.dataset[key];
    const next=()=>press(controls().find(b=>b.dataset.ppAction==='operation-next'));
    const reveal=()=>press(controls().find(b=>b.dataset.ppAction==='operation-reveal'));
    const choose=key=>press(controls().find(b=>b.dataset.histogramChoice===key));
    const retry=()=>press(controls().find(b=>b.dataset.ppAction==='operation-retry'));
    assert.equal(read('before','histogramStack'),undefined);
    assert.equal(read('after','histogramStack'),'[]');assert.equal(read('after','histogramVarBest'),'0');
    next();
    assert.ok(!figure('after'));assert.ok(!flat(figure('before')).some(n=>Object.hasOwn(n.dataset,'histogramSentinel')));
    // Physical bar height must not be mistaken for the Python local height.
    assert.equal(read('before','histogramHeight'),'2');
    assert.equal(read('before','histogramVarHeight'),undefined);
    reveal();choose('no-sentinel');
    const bars=flat(figure('after')).filter(n=>Object.hasOwn(n.dataset,'histogramValue'));
    assert.deepEqual(bars.map(n=>n.dataset.histogramValue),['2','4','4','0']);
    assert.equal(bars.find(n=>Object.hasOwn(n.dataset,'histogramSentinel')).dataset.histogramIndex,'3');
    retry();assert.ok(!figure('after'));choose('sentinel-copy');next();
    // Current index marker is an independent empty flag, not a scalar.
    assert.equal(read('before','histogramRight'),'');
    assert.equal(read('before','histogramVarRight'),'2');
    assert.equal(read('before','histogramVarHeight'),'3');
    assert.equal(read('before','histogramVarStart'),undefined);
    reveal();choose('start-zero');
    assert.equal(read('after','histogramStart'),'');
    assert.equal(read('after','histogramVarStart'),'2');
    retry();assert.ok(!figure('after'));choose('start-right');next();
    reveal();choose('pop-taller');assert.equal(read('after','histogramPopped'),'[[3,6],[2,5]]');next();
    reveal();choose('inherit-start');assert.equal(read('after','histogramVarStart'),'3');
    assert.equal(read('after','histogramVarTop'),'6');next();
    assert.ok(!figure('after'));assert.equal(read('before','histogramVarBest'),'6');reveal();choose('inclusive-width');
    assert.equal(read('after','histogramVarBest'),'10');
    const area=JSON.parse(read('after','histogramRectangle'));
    assert.deepEqual(area,{start:2,end:4,height:5,width:2,area:10});
    retry();assert.ok(!figure('after'));
  }
  if(fixture.mode==='islandBfs'){
    const figure=phase=>flat(view.approach).find(n=>n.dataset.islandGridFigure===phase);
    const read=(phase,key)=>flat(figure(phase)).find(n=>Object.hasOwn(n.dataset,key))?.dataset[key];
    assert.equal(read('after','islandQueue'),'[[0,0]]');
    assert.equal(read('after','islandSeenSet'),'[[0,0]]');
    press(controls().find(b=>b.dataset.ppAction==='operation-next'));
    assert.equal(read('before','islandQueue'),'[[1,0],[0,1]]');
    assert.ok(!figure('after'));
    press(controls().find(b=>b.dataset.ppAction==='operation-reveal'));
    press(controls().find(b=>b.dataset.islandBfsChoice==='lifo'));
    assert.equal(read('after','islandCurrentPair'),'[1,0]');
    assert.equal(read('after','islandQueue'),'[[0,1]]');
    press(controls().find(b=>b.dataset.ppAction==='operation-retry'));
    assert.ok(!figure('after'));
  }
  if(fixture.mode==='validateBst'){
    const diagram=()=>flat(view.approach).find(n=>Object.hasOwn(n.dataset||{},'bstPath'));
    const outcome=()=>flat(view.approach).find(n=>Object.hasOwn(n.dataset||{},'bstPathOutcome'));
    const next=()=>press(controls().find(b=>b.dataset.ppAction==='operation-next'));
    const answer=k=>{press(controls().find(b=>b.dataset.ppAction==='operation-reveal'));press(controls().find(b=>b.dataset.validateBstChoice===k));};
    next();answer('empty-valid');next();
    assert.ok(diagram()&&!outcome());
    answer('lower-equality');assert.deepEqual([outcome().dataset.bstLo,outcome().dataset.bstHi,outcome().dataset.bstValid],['10','15','false']);
    next();answer('strict-upper');next();assert.ok(diagram()&&!outcome());
    answer('drop-lower');assert.equal(outcome().dataset.bstValid,'false');
    press(controls().find(b=>b.dataset.ppAction==='operation-retry'));assert.ok(diagram()&&!outcome(),'Retry hides actual evaluated path again');
    press(controls().find(b=>b.dataset.validateBstChoice==='left-tighten'));next();
    const nodes=flat(diagram()).filter(n=>Object.hasOwn(n.dataset||{},'bstNode'));
    assert.deepEqual(nodes.map(n=>n.dataset.bstValue),['10','5','12']);assert.ok(!outcome());
    answer('right-tighten');assert.deepEqual([outcome().dataset.bstLo,outcome().dataset.bstHi,outcome().dataset.bstValid],['5','10','false']);
  }
  if(fixture.mode==='lastIndexWindow'){
    press(controls().find(b=>b.dataset.ppAction==='operation-next'));
    const check=(left,right,previous,roles)=>{
      const graphic=flat(view.approach).find(n=>Object.hasOwn(n.dataset||{},'windowBoundary'));
      assert.ok(graphic,'Render exact current window before revealing choices');
      const cells=flat(graphic).filter(n=>Object.hasOwn(n.dataset||{},'windowIndex'));
      assert.deepEqual(cells.map(n=>n.dataset.windowState),roles);
      for(const [marker,index] of [['windowLeft',left],['windowRight',right],['windowPrevious',previous]])assert.equal(cells.find(n=>Object.hasOwn(n.dataset,marker)).dataset.windowIndex,String(index));
      assert.equal(controls().filter(b=>b.dataset.lastIndexWindowChoice).length,0);
    };
    check(0,2,1,['active','active','incoming','future']);
    press(controls().find(b=>b.dataset.ppAction==='operation-reveal'));
    press(controls().find(b=>b.dataset.lastIndexWindowChoice==='guarded-max'));
    press(controls().find(b=>b.dataset.ppAction==='operation-next'));
    check(2,3,0,['outside','outside','active','incoming']);
    press(controls().find(b=>b.dataset.ppAction==='operation-reveal'));
    press(controls().find(b=>b.dataset.lastIndexWindowChoice==='jump-back'));
    assert.equal(view.prep.answers[2],'jump-back');
    press(controls().find(b=>b.dataset.ppAction==='operation-retry'));
    press(controls().find(b=>b.dataset.lastIndexWindowChoice==='keep-left'));
    assert.equal(view.prep.answers[2],'keep-left');
  }
  if(['max-profit','binary-search'].includes(fixture.id)){const prep=view.prep;ctx.approachJobBrief=()=>null;const cold={parent:view.parent,approach:element('section')};ctx.restore(cold,prep);assert.equal(cold.prep,undefined,'Unresolved/stale actual City origin must not expose gated operations');ctx.approachJobBrief=()=>fixture.brief;ctx.restore(cold,prep);assert.equal(cold.prep.mode,fixture.mode);assert.equal(cold.prep.answers[0],fixture.correct);}
  console.log(fixture.title+' actual rendered practice entry and click dispatcher: exact label, same-mission route, unrevealed first operation and actual answer/trace.');
}

// Exact runtime touch capture: Keep typed draft intentionally consumes
// the compatibility click at document capture before the button listener.
// A window capture observer sees the trusted gesture without changing it.
{
  const sourcePart=source.slice(source.indexOf('  function bindWriteTouch()'),source.indexOf('  // A genuine approach-return'));
  const handlers={},timers=new Map();let calls=0,copyArg=null,latest=0;
  const button={dataset:{ppAction:'write-no-copy'},disabled:false,isConnected:true,closest(){return this}};
  const mission={id:'longest-substring'},view={exercise:mission,parent:mission,
    editor:{isConnected:true},panel:{hidden:false,contains:n=>n===button}};
  const doc={addEventListener(type,fn){(handlers[type]||=[]).push(fn)}};
  const ctx=vm.createContext({document:doc,active:view,liveChallenge:()=>mission,
    performance:{now:()=>100},setTimeout(fn){timers.set(++latest,fn);return latest},clearTimeout(id){timers.delete(id)},
    writePython(v,force,copy){assert.equal(v,view);assert.equal(force,false);calls++;copyArg=copy}});
  vm.runInContext(sourcePart+';bindWriteTouch();',ctx);
  const observed=[],buttonClicks=[];
  const dispatch=type=>{
    const event={type,isTrusted:true,isPrimary:true,pointerType:'touch',pointerId:17,clientX:99,clientY:178,detail:1,target:button,
      preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){this.stopped=true}};
    // DOM capture order: window -> document -> target.
    observed.push({type:event.type,action:event.target.dataset.ppAction,trusted:event.isTrusted});
    for(const fn of handlers[type]||[]){fn(event);if(event.stopped)break}
    if(type==='click'&&!event.stopped)buttonClicks.push(event);
    return event;
  };
  dispatch('pointerdown');dispatch('pointerup');
  const click=dispatch('click');
  assert.equal(calls,1);assert.equal(copyArg,false,'Keep typed draft must not copy the board');
  assert.ok(click.stopped&&click.defaultPrevented,'Runtime deliberately consumes native compatibility click');
  assert.equal(buttonClicks.length,0,'RED historical target-only test observer misses real successful click');
  assert.deepEqual(observed.map(x=>x.type),['pointerdown','pointerup','click']);
  assert.ok(observed.every(x=>x.action==='write-no-copy'&&x.trusted),'GREEN window capture observes exact same-action native gesture');
  assert.equal(timers.size,0,'No duplicate fallback write');
}
console.log('Actual Keep typed draft touch dispatch: target-only capture cannot observe intentionally consumed native click; window capture sees exact trusted down/up/click once, no copy.');

// A real press on the approach Write Python button must survive an exact
// passive replacement; the release point still belongs to the same action.
const approachTouchSource=source.slice(source.indexOf('  function approachWriteIdentity('),source.indexOf('  function boot()'));
assert.ok(approachTouchSource.includes('function bindApproachWriteTouch'),'Approach Write Python requires a bounded trusted return handoff');
function approachTouchHarness(action='approach-write'){
  let owner={},mission='two-sum',job='',tab='challenge',hit=null,finishes=0,retries=0,clock=0,mock=false;
  let record={sourceAt:100,first:{at:86500100,answer:'two-two'},latest:{at:86500100,answer:'two-two'}};
  const handlers={},timers=new Map(),doc={body:{dataset:{codeopolisView:'challenge'}},
    addEventListener(type,f){(handlers[type]||=[]).push(f)},querySelector(){return {dataset:{view:tab}}},elementFromPoint(){return hit}};
  const createView=(prep={mode:'missed-card',id:'dictionary-order',revealed:true,retry:false})=>{
    const button={dataset:{ppAction:action},disabled:false,isConnected:true,closest(selector){return selector.includes(action)||selector==='button'?this:null}};
    const approach={hidden:false,isConnected:true,contains:b=>b===button,querySelector(){return button}};
    return {parent:{id:mission},prep,prepContext:job,approach,editor:{isConnected:true,focus(){}},button};
  };
  const original=createView();hit=original.button;
  const ctx=vm.createContext({document:doc,state:owner,active:original,liveChallenge:()=>({id:mission}),prepContext:()=>job,
    performance:{now:()=>clock},setTimeout:f=>{timers.set(++clock,f);return clock},clearTimeout:id=>timers.delete(id),
    storage:()=>null,R:{load:()=>record},timedMockActive:()=>mock,
    showMissedCard(v,id,revealed,retry){assert.equal(id,'dictionary-order');assert.equal(revealed,false);assert.equal(retry,true);retries++;v.prep={mode:'missed-card',id,revealed,retry}},
    closeApproach(v){finishes++;v.prep=null;v.approach.hidden=true;}});
  vm.runInContext(approachTouchSource+';bindApproachWriteTouch();',ctx);
  const fire=(type,target=hit,extra={})=>{const e={target,isTrusted:true,isPrimary:true,pointerType:'touch',pointerId:1,clientX:10,clientY:10,detail:1,
    preventDefault(){},stopImmediatePropagation(){},...extra};for(const f of handlers[type]||[])f(e)};
  return {original,fire,replace(prep){ctx.active.button.isConnected=false;ctx.active.approach.isConnected=false;ctx.active.editor.isConnected=false;ctx.active=createView(prep);hit=ctx.active.button;return ctx.active},
    changeJob(){job='other'},changeTab(){tab='city'},changeOwner(){ctx.state={}},changeMission(){mission='valid-parens'},wrongHit(){hit={closest(){return null}}},
    tick(){for(const f of [...timers.values()])f()},finishCount:()=>finishes,retryCount:()=>retries,record:()=>JSON.stringify(record),
    changeRecord(){record={...record,latest:{at:86500101,answer:'zero-two'}}},enterMock(){mock=true},differentAction(){hit.dataset.ppAction='missed-reveal'}};
}
{
  const h=approachTouchHarness();h.fire('pointerdown');const next=h.replace();
  h.fire('pointerup',h.original.button);h.fire('click',next.button);h.tick();
  assert.equal(h.finishCount(),1,'same exact prep/native release commits once after passive DOM replacement');
}
for(const stale of ['different-prep','job','tab','owner','mission','different-point','cancel','drag']){
  const h=approachTouchHarness();h.fire('pointerdown');h.replace(stale==='different-prep'?{mode:'job'}:undefined);
  if(stale==='job')h.changeJob();if(stale==='tab')h.changeTab();if(stale==='owner')h.changeOwner();
  if(stale==='mission')h.changeMission();if(stale==='different-point')h.wrongHit();
  if(stale==='cancel')h.fire('pointercancel');if(stale==='drag')h.fire('pointermove',undefined,{clientX:80});
  h.fire('pointerup');h.tick();assert.equal(h.finishCount(),0,'stale/cancelled press cannot return: '+stale);
}
console.log('Approach Write Python native press: exact same owner/job/prep, actual release hit, redraw and one-shot; stale route/cancel/drag rejected.');

// A delayed Retry uses a disposable button too. It must hide all choices
// only after the same live card, durable answer and native release match.
{
  const h=approachTouchHarness('missed-retry'),before=h.record();
  h.fire('pointerdown');const next=h.replace();
  h.fire('pointerup',h.original.button);h.fire('click',next.button);h.tick();
  assert.equal(h.retryCount(),1,'same exact missed Retry survives detached same-card native release exactly once');
  assert.equal(h.finishCount(),0);assert.equal(h.record(),before);
}
for(const stale of ['different-prep','job','tab','owner','mission','record','mock','different-point','different-action','cancel','drag']){
  const h=approachTouchHarness('missed-retry');h.fire('pointerdown');h.replace(stale==='different-prep'?{mode:'job'}:undefined);
  if(stale==='job')h.changeJob();if(stale==='tab')h.changeTab();if(stale==='owner')h.changeOwner();if(stale==='mission')h.changeMission();
  if(stale==='record')h.changeRecord();if(stale==='mock')h.enterMock();if(stale==='different-point')h.wrongHit();if(stale==='different-action')h.differentAction();
  if(stale==='cancel')h.fire('pointercancel');if(stale==='drag')h.fire('pointermove',undefined,{clientX:80});
  h.fire('pointerup');h.tick();assert.equal(h.retryCount(),0,'stale/cancelled missed Retry cannot activate: '+stale);
}
console.log('Missed Retry native handoff: same route and first/latest record, actual release action, one-shot; stale/mock/retarget/cancel rejected.');

// Same-card missed feedback lives in a scrolling Code panel. A short
// intermediate typed card clamps its scrollTop during a full redraw. The
// replacement must keep the visible Retry anchored, not retarget the touch.
{
  const chunk=source.slice(source.indexOf('  function approachWriteIdentity('),source.indexOf('  function bindApproachWriteTouch('));
  function make(){
    const owner={},parent={id:'two-sum'},prep={mode:'missed-card',id:'dictionary-order',revealed:true,retry:false};
    let tab='challenge',record={sourceAt:100,first:{at:86500100,answer:'wrong'},latest:{at:86500100,answer:'wrong'}};
    const scroll={isConnected:true,scrollTop:470,clientWidth:300,clientHeight:280,getBoundingClientRect:()=>({left:4,top:50,width:300,height:280})};
    const create=()=>{const button={isConnected:true,disabled:false,dataset:{ppAction:'missed-retry'},getBoundingClientRect:()=>({left:20,top:650-scroll.scrollTop,width:200,height:44})};
      return {parent,prep,prepContext:'',approach:{hidden:false,isConnected:true,querySelector:()=>button},editor:{isConnected:true},button};};
    const doc={body:{dataset:{codeopolisView:'challenge'}},querySelector:s=>s==='#challengeTab'?scroll:{dataset:{view:tab}},elementFromPoint:(x,y)=>ctx.active.button};
    const ctx=vm.createContext({document:doc,state:owner,active:create(),liveChallenge:()=>parent,prepContext:()=>'',R:{load:()=>record},storage:()=>null,timedMockActive:()=>false});
    vm.runInContext(chunk+';globalThis.capture=captureMissedRetryAnchor;globalThis.restore=restoreMissedRetryAnchor;',ctx);
    return {ctx,scroll,replace(){ctx.active=create();scroll.scrollTop=120;},tab:()=>{tab='city'},record:()=>{record={...record,latest:{at:86500101,answer:'changed'}}},owner:()=>{ctx.state={}}};
  }
  for(const stale of ['none','tab','record','owner','viewport']){
    const h=make(),anchor=h.ctx.capture(h.ctx.active);
    assert.ok(anchor,'visible same-card Retry must capture an exact anchor before short intermediate card clamps scroll');
    h.replace();
    if(stale==='tab')h.tab();
    if(stale==='record')h.record();
    if(stale==='owner')h.owner();
    if(stale==='viewport')h.scroll.clientHeight=240;
    h.ctx.restore(anchor,h.ctx.active);
    assert.equal(h.scroll.scrollTop,stale==='none'?470:120,'only exact unchanged card and viewport restore visible anchor: '+stale);
  }
  console.log('Same-card missed Retry anchor: exact scroll restoration after short-card clamp; stale tab, record, owner and resized viewport rejected.');
}


{
  const chunk=source.slice(source.indexOf('  function applyEditorPlan('),source.indexOf('  function syncEditorRecovery('));
  const make=(fail=false)=>{
    const original={attempts:{'binary-search':'typed','other':'other'},assemblyEditorSources:{other:'other'},money:123,solved:[]};
    let saved=null,events=0;
    const editor={isConnected:true,value:'typed',dispatchEvent(){events++}};
    const view={parent:{id:'binary-search'},editor};
    const ctx=vm.createContext({state:original,active:view,liveChallenge:()=>view.parent,persist:()=>{if(fail)throw Error('quota');saved=JSON.stringify(original)},Event:class{}});
    vm.runInContext(chunk+';globalThis.apply=applyEditorPlan;',ctx);
    return {original,view,ctx,saved:()=>saved,events:()=>events};
  };
  const plan={draft:'invalid partial',source:'invalid partial',backups:['typed']};
  const denied=make(true),before=JSON.stringify(denied.original);
  assert.equal(denied.ctx.apply(denied.view,plan),false);
  assert.equal(JSON.stringify(denied.original),before);assert.equal(denied.view.editor.value,'typed');assert.equal(denied.events(),0);
  const ok=make();
  assert.equal(ok.ctx.apply(ok.view,plan),true);
  assert.equal(ok.view.editor.value,plan.draft);assert.equal(ok.events(),1);
  assert.deepEqual(JSON.parse(ok.saved()),{attempts:{'binary-search':plan.draft,other:'other'},assemblyEditorSources:{other:'other','binary-search':plan.source},money:123,solved:[],assemblyTypedBackups:{'binary-search':['typed']}});
  assert.equal(ok.ctx.apply({...ok.view},plan),false,'stale replaced card cannot transport another editor draft');
  assert.equal(ok.events(),1);
  console.log('Exact handoff persists draft, recoverable backup and assisted provenance together before editor input; quota rollback and stale-card rejection: OK');
}
