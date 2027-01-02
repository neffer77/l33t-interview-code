import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// The earned Park Move route measured the ordinary (non-preview) action at 43px.
const managerCSS=fs.readFileSync('src/civilization/building-management-ui.js','utf8');
assert.match(managerCSS,/}\.p1-manager-actions button\{[^}]*min-height:44px/,'ordinary inspector Move, Upgrade and Demolish need a 44px minimum even without tier preview');
assert.match(managerCSS,/}\.p1-manager-close\{[^}]*min-width:44px;min-height:44px/,'ordinary inspector Close needs 44px in both directions');

assert.match(managerCSS,/\.p1-plot-peek\.p1-plot-expanded:has\(\[data-street-activity\]\)>\.p1-manager-job-history,[\s\S]*?\.p1-plot-peek\.p1-plot-expanded:has\(\[data-street-activity\]\)>\.p1-manager-next-job\{display:none\}/,
  'Short phone Housing Details must give its real scroll region room; Less restores the intact fixed receipts');
assert.match(managerCSS,/\.p1-manager-has-preview:not\(\.p1-plot-peek\):has\(>\.p1-upgrade-quote\):has\(\[data-street-activity\]\) \.p1-plot-details-toggle\s*\{/,
  'Actual ordinary Housing fixed upgrade quote needs its existing Details toggle on short phones');
assert.match(managerCSS,/\.p1-manager-has-preview:not\(\.p1-plot-peek\)\.p1-plot-expanded:has\(>\.p1-upgrade-quote\):has\(\[data-street-activity\]\)>\.p1-upgrade-quote,[\s\S]*?\.p1-manager-has-preview:not\(\.p1-plot-peek\)\.p1-plot-expanded:has\(>\.p1-upgrade-quote\):has\(\[data-street-activity\]\)>\.p1-manager-actions\{display:none\}/,
  'Explicit ordinary Housing Details releases both fixed siblings; Less restores actual quote and actions');
const ionicCSS=fs.readFileSync('phase43-ionic.css','utf8');
assert.match(ionicCSS,/body:has\(#phaserCityHost > #cityBuildingsPanel:not\(\[hidden\]\)\) \.r4-start-panel\s*\{\s*visibility:hidden;\s*pointer-events:none;/,
  'A body-level starter receipt must not intercept the foreground directory while open');


const card = {innerHTML:'', contains:element=>element===oldAction, querySelector:()=>null};
let blurred = 0;
const oldAction = {blur:()=>blurred++};
const overlay = {
  inert:false, className:'reward-overlay show', attributes:new Map(),
  setAttribute(name,value){this.attributes.set(name,value)},
  removeAttribute(name){this.attributes.delete(name)},
  contains:element=>element===oldAction,
  classList:{add(){},toggle(){},contains:name=>overlay.className.split(" ").includes(name)}
};
const canvas = {getBoundingClientRect:()=>({left:0,right:390,top:48,bottom:445,width:390,height:397})};
const sheet = {top:295};
const camera = {
  width:390,height:397,zoom:1,scrollX:-293,scrollY:-5,
  panEffect:{isRunning:false},centers:[],
  centerOn(x,y){
    this.centers.push([x,y]);this.scrollX=x-this.width/2;this.scrollY=y-this.height/2;
  }
};
const scene = {cameras:{main:camera},game:{canvas},toWorld:()=>({x:195,y:199}),
  buildingRefs:new Map([['8,2',{image:{getBounds:()=>({centerX:195,centerY:198})}}]]),
  syncCameraBounds(){},persistCamera(){}
};
const game = {scene:{getScene:()=>scene}};
const controls=[];
const frames=[];
let activeView='city';
const doc = {
  createElement:tag=>{
    const node={setAttribute(){},append(){}};
    if(tag==='button')controls.push(node);
    return node;
  },
  activeElement:oldAction,
  getElementById:id=>({rewardOverlay:overlay,rewardCard:card,codeopolisIonicShell:{dataset:{view:activeView}}})[id]||null,
  querySelector:selector=>selector==='#codeopolisIonicShell'?{dataset:{view:'city'}}:null,
  documentElement:{clientWidth:390,clientHeight:500}
};
const window = {matchMedia:()=>({matches:true})};
const ctx = vm.createContext({window,document:doc,console,
  innerWidth:390,innerHeight:500,requestAnimationFrame:fn=>frames.push(fn),clearTimeout:()=>{}});
const load=f=>vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
load('src/core/namespace.js');
const C=window.Codeopolis;
C.phaserCity={game};
load('src/game/game-ui.js');
load('src/civilization/phaser/mobile-camera-controller.js');
load('src/civilization/building-management-ui.js');

const ui = Object.create(C.get('GameUI').prototype);
ui.world = {};
const reward = {challenge:{title:'Stock Prices',pattern:'Array'},assisted:true,first:true,intensity:1};
if (process.argv[2] !== 'camera') {
  ui.hideReward();
  assert.equal(overlay.inert,true,'the old receipt is inaccessible throughout its fade');
  assert.equal(overlay.attributes.get('aria-hidden'),'true');
  assert.equal(blurred,1,'the old receipt cannot hold keyboard focus');
  assert.equal(overlay.className,'reward-overlay','the existing fade remains intact');
  ui.showReward(reward);
  assert.equal(overlay.inert,false,'the next real reward can be used');
  assert.equal(overlay.attributes.has('aria-hidden'),false);
  assert.match(card.innerHTML,/ASSISTED SOLVE.*Stock Prices/);

  let focused=0;
  C.phaserCity.catalog={reviewId:'solar',isOrdinaryOpen:()=>true,focusReview:()=>focused++};
  C.game={state:{learningCity:{pending:{buildingId:'solar',windMaterials:{granted:10}}}}};
  overlay.className='reward-overlay show';
  ui.hideReward();
  assert.equal(focused,1,'a named Wind Farm return restores focus after dismissing its reward');
  ui.hideReward();
  assert.equal(focused,1,'a dismissed reward must not steal focus later');
  overlay.className='reward-overlay show';activeView='challenge';
  ui.hideReward();
  assert.equal(focused,1,'the receipt must not pull focus away from Code');
  overlay.className='reward-overlay show';activeView='city';
  C.phaserCity.catalog.reviewId='market';
  ui.hideReward();
  assert.equal(focused,1,'another reviewed card must not get farm focus');
  // Optional Build goal review belongs to the receipt's exact live goal
  // and current mission, never to the latest unrelated catalog intent.
  const goalOwner={buildingId:'house'},goalState={current:'goal-job',learningCity:{purchaseGoal:goalOwner,pending:{buildingId:'solar',returnPending:true}},attempts:{'goal-job':'draft'},buildings:[]};
  const goal={owner:goalOwner,id:'house',name:'Housing Block',challengeId:'goal-job',beforeMissing:'1 Trade',afterMissing:'Nothing missing',beforeStatus:'Need supplies',afterStatus:'Ready',newlyReady:true,payoutText:'3 Trade'};
  const calls=[];C.game={state:goalState};C.BuildingCatalogUI={currentGoalReceipt(s,w,r){return s.learningCity.purchaseGoal===r?.owner?{id:r.id}:null}};
  C.ionicShell={go(view){calls.push(['go',view]);activeView=view}};
  C.phaserCity.catalog={open(tile,opts){calls.push(['open',tile,opts.reviewId])}};
  window.requestAnimationFrame=fn=>frames.push(fn);
  const drain=()=>{while(frames.length)frames.shift()()};
  ui.showReward({...reward,challenge:{id:'goal-job',title:'Goal Job'},goalProgress:goal});
  assert.match(card.innerHTML,/data-build-goal-progress="house"/);
  assert.match(card.innerHTML,/1 Trade.*Nothing missing/);
  assert.match(card.innerHTML,/data-reward-build-goal="house"/);
  const exactState=JSON.stringify(goalState);
  assert.equal(ui.reviewGoalReward('house'),true);drain();
  assert.equal(JSON.stringify(calls),JSON.stringify([['go','city'],['open',null,'house']]));
  assert.equal(JSON.stringify(goalState),exactState,'review must not consume pending funding, drafts, goal or inventory');
  calls.length=0;
  ui.showReward({...reward,challenge:{id:'goal-job',title:'Goal Job'},goalProgress:goal});
  goalState.learningCity.purchaseGoal={buildingId:'house'};
  assert.equal(ui.reviewGoalReward('house'),false);drain();
  assert.equal(calls.length,0,'same ID replacement is stale, not a new catalog destination');
  goalState.learningCity.purchaseGoal=goalOwner;
  ui.showReward({...reward,challenge:{id:'goal-job',title:'Goal Job'},goalProgress:goal});
  assert.equal(ui.reviewGoalReward('house'),true);
  goalState.learningCity.purchaseGoal={buildingId:'house'};drain();
  assert.equal(JSON.stringify(calls),JSON.stringify([['go','city']]),'a replaced target during real navigation cannot open the stale card');
  goalState.learningCity.purchaseGoal=goalOwner;
  ui.showReward({...reward,challenge:{id:'goal-job',title:'Goal Job'},goalProgress:goal,catalogCompletion:{buildingId:'house',building:{name:'Housing Block'},returnPending:true,challengeId:'goal-job',purchaseFunding:true}});
  assert.match(card.innerHTML,/data-purchase-funding-receipt/);
  assert.match(card.innerHTML,/data-build-goal-progress="house"/);
  assert.doesNotMatch(card.innerHTML,/data-reward-build-goal=/,'existing exact funding review is reused, not duplicate CTA');
  ui.hideReward();
  delete C.BuildingCatalogUI;delete C.ionicShell;delete window.requestAnimationFrame;
  delete C.phaserCity.catalog;
  delete C.game;
}

if (process.argv[2] !== 'reward') {
  const frame = C.get('Phase44MobileCamera').frameUpgradeComparison;
  assert.equal(typeof frame,'function','earned comparison has a dedicated visibility check');
  // Short-phone failed placement x=488; it must be moved into the paintable area.
  const plot={x:8,y:2};
  assert.equal(frame(plot,sheet),true);
  assert.equal(camera.centers.length,1);
  const toScreen=(x,y)=>({x:x-camera.scrollX,y:y-camera.scrollY+48});
  const at=toScreen(195,199);
  assert.ok(at.x>20&&at.x<370&&at.y>64&&at.y<sheet.top-18,JSON.stringify(at));
  assert.equal(frame(plot,sheet),false,'checking a visible plot does not move it again');
  assert.equal(camera.centers.length,1);

  // Test the production compare action with the production namespace. It
  // should render and focus the actual sheet, then ask the registered camera
  // to frame the plot. A convenient fake register() would mask that wiring.
  const manager=Object.create(C.BuildingManagementUI.prototype);
  let renders=0,focuses=0;
  const heading={after(){}},comparePane={focus(){focuses++}};
  manager.el={
    classList:{contains:()=>false},getBoundingClientRect:()=>sheet,
    querySelector:selector=>selector==='.p1-manager-head'?heading:comparePane
  };
  manager.render=()=>renders++;
  const offer={...plot,id:'park',placedAt:42,level:3,toLevel:3,finished:true};
  camera.scrollX=-293;
  manager.describeCompletedJobs(['Depot supply prices checked'],offer);
  const compare=controls.find(control=>control.textContent==='See upgrades');
  assert.ok(compare,'the existing Park comparison control is rendered');
  compare.onclick();
  assert.equal(renders,1);
  assert.equal(focuses,1);
  assert.equal(camera.centers.length,1,'layout frames settle before the camera reads the sheet');
  while(frames.length)frames.shift()();
  assert.equal(camera.centers.length,2,'the real comparison handler frames with the registered mobile camera');
  assert.ok(toScreen(195,199).x>20&&toScreen(195,199).x<370);
}
// A bonus building can select an ordinary inspector while Code owns the
// viewport. A hidden renderer is not a valid phone fit measurement.
{
  const m=Object.create(C.BuildingManagementUI.prototype);
  const vars=new Map();
  m.el={classList:{contains:()=>false},style:{setProperty:(k,v)=>vars.set(k,v),removeProperty:k=>vars.delete(k)}};
  let box={width:320,height:287,top:48,bottom:335};
  m.host={getBoundingClientRect:()=>box};
  window.visualViewport={offsetTop:0,height:390};
  const priorQuery=doc.querySelector;
  doc.querySelector=s=>s.includes('ion-tab-bar')?{getBoundingClientRect:()=>({top:335,height:55})}:priorQuery(s);
  m.fitPeek();
  assert.equal(vars.get('--p1-preview-height'),'271px');
  assert.equal(vars.get('--p1-plot-bottom'),'8px');
  // Leaving City or opening a bonus inspector behind Code yields no layout.
  box={width:0,height:0,top:0,bottom:0};
  m.fitPeek();
  assert.equal(vars.has('--p1-preview-height'),false,'the zero-size hidden host must not clamp the next visible inspector to zero');
  assert.equal(vars.has('--p1-plot-bottom'),false,'hidden host must not cache a stale dock offset');
  // CSS has a valid relative fallback before the next real ResizeObserver.
  box={width:390,height:447,top:48,bottom:495};
  window.visualViewport.height=550;
  doc.querySelector=s=>s.includes('ion-tab-bar')?{getBoundingClientRect:()=>({top:495,height:55})}:priorQuery(s);
  m.fitPeek();
  assert.equal(vars.get('--p1-preview-height'),'431px');
  assert.equal(vars.get('--p1-plot-bottom'),'8px');
}
// The actual inspector's Close can race an economy/construction redraw
// between pointerdown and click; do not replace its pressed DOM target.
{
  const m=Object.create(C.BuildingManagementUI.prototype);
  let open=true,renders=0;const callbacks=[];
  ctx.setTimeout=fn=>{callbacks.push(fn);return callbacks.length};
  ctx.clearTimeout=()=>{};
  m.isOpen=()=>open;m.render=()=>renders++;
  assert.equal(m.deferCloseRedraw(),false);
  m.beginClosePress(7);
  let productionReads=0; m.selected=()=>null;m.el={querySelector:()=>{productionReads++;return null}};
  m.updateProductionReceipt();
  assert.equal(productionReads,0,'production receipt must not change sheet height during Close press');
  assert.equal(m.deferCloseRedraw(),true,'redraw is deferred while the real Close target is pressed');
  m.endClosePress(8);assert.equal(callbacks.length,0,'unrelated pointer cannot release the guard');
  m.endClosePress(7);assert.equal(callbacks.length,1);
  m.clearClosePress();open=false;callbacks.shift()();
  assert.equal(renders,0,'click Close cancels any deferred redraw');
  open=true;m.beginClosePress(9);assert.equal(m.deferCloseRedraw(),true);
  m.endClosePress(9);callbacks.shift()();
  assert.equal(renders,1,'an abandoned Close press safely refreshes an open receipt');
  assert.equal(m.deferCloseRedraw(),false);
}
console.log('Earned reward dismissal and visible plot comparison: passed');

// Ordinary building comparisons use exact live effects and keep the quote
// beside purchase controls, not behind the scrollable operation details.
{
  const m=Object.create(C.BuildingManagementUI.prototype);
  const nodes=[];
  const previous=doc.createElement, previousEconomy=C.MultiResourceEconomy;
  doc.createElement=tag=>({tag,dataset:{},children:[],setAttribute(){},
    append(...xs){this.children.push(...xs)}});
  const art={kind:'verified atlas comparison'}, upgrade={};
  const actions={querySelector:()=>upgrade};
  const cost={kind:'live cost'}, status={textContent:'Maximum tier reached',remove(){}};
  const details={querySelector:s=>({'.p1-manager-actions':actions,'.p2-upgrade-cost':cost,
    '[data-upgrade-status]':status})[s],after:(...xs)=>nodes.push(...xs)};
  m.el={classList:{remove(){},add(){},contains:()=>false},querySelector:()=>details};
  m.world={};
  m.upgradeArt=()=>art;
  C.MultiResourceEconomy={previewUpgrade:()=>({current:{happiness:5},next:{happiness:8}})};
  m.describeUpgradeArt({id:'park',x:3,y:2},{level:1,maxLevel:3},true);
  assert.equal(nodes[0].className,'p1-upgrade-quote');
  assert.equal(nodes[0].children[0],art);
  assert.equal(nodes[0].children[1].textContent,'Happiness 5 → 8');
  assert.equal(nodes[0].children[2],cost);
  assert.equal(nodes[1],actions);
  doc.createElement=previous;C.MultiResourceEconomy=previousEconomy;
}

// Unfunded quote has an additional 44px action and briefing. Keep them
// within the inspector's existing scroll region so Last production is never
// clipped to zero height by fixed children on a short phone.
{
  const m=Object.create(C.BuildingManagementUI.prototype);
  const fixed=[],scroll=[];
  const previous=doc.createElement,previousCampaign=C.InterviewCityCampaign,previousResources=C.ConceptResources;
  doc.createElement=tag=>({tag,dataset:{},children:[],setAttribute(){},
    append(...xs){this.children.push(...xs)}});
  const art={kind:'verified atlas comparison'}, actions={querySelector:()=>({})};
  const cost={kind:'live cost'},status={remove(){}};
  const details={querySelector:s=>({'.p1-manager-actions':actions,'.p2-upgrade-cost':cost,
    '[data-upgrade-status]':status})[s],after:(...xs)=>fixed.push(...xs),prepend:(...xs)=>scroll.push(...xs)};
  m.el={classList:{remove(){},add(){},contains:()=>false},querySelector:()=>details};
  m.world={};m.state={};m.upgradeArt=()=>art;
  C.ConceptResources={RESOURCE_DEFS:{trade:{name:'Trade'}}};
  C.InterviewCityCampaign={plotUpgradeOffer:()=>({level:1,need:{resource:'trade'},challenge:{id:'hash-job',title:'Hash job'}})};
  m.describeUpgradeArt({id:'market',x:1,y:1,placedAt:5},{level:1,maxLevel:3},true);
  assert.equal(scroll.length,1,'funding quote must share the bounded scrolling region; it cannot starve Last production');
  assert.equal(scroll[0].className,'p1-upgrade-quote');
  assert.equal(scroll[0].children[0],art);
  assert.ok(scroll[0].children.includes(cost));
  assert.equal(scroll[0].children.at(-1).dataset.upgradeFunding,'hash-job');
  assert.deepEqual(fixed,[actions],'purchase and edit controls stay fixed');
  doc.createElement=previous;C.InterviewCityCampaign=previousCampaign;C.ConceptResources=previousResources;
}

// Exercise the actual manager renderer for a completed 2×2 landmark.
// Footprint/edit guidance has one established selector; condition/upkeep
// is a separate readable row, not another matching footprint note.
{
  const m=Object.create(C.BuildingManagementUI.prototype),oldRegistry=C.BuildingRegistry;
  C.BuildingRegistry={definition:()=>({id:'lab',name:'Research Lab',icon:'🔬',district:'research',footprint:{w:2,h:2}})};
  const lot={x:2,y:3,tile:{buildingId:'lab',placedAt:42}},controls=new Map();
  const operation={dataset:{},hidden:true,textContent:''};
  m.el={innerHTML:'',classList:{toggle(){},contains:()=>false,remove(){}},querySelector(s){
    if(s==='[data-plot-operation]')return operation;
    if(!controls.has(s))controls.set(s,{});return controls.get(s);
  }};
  m.state={money:100};m.world={buildingEffects:()=>({level:1,maxLevel:2,researchRate:5}),upgradeCost:()=>50,
    constructionProgress:()=>1,buildingOperationStatus:()=>({operating:true,health:96,status:'healthy',upkeep:{money:3}})};
  m.selected=()=>lot;m.compareSamePlot=()=>false;m.isOpen=()=>true;
  for(const name of ['describeUpgradeArt','describeNextJob','describeCompletedJobs','describeSupplyShortage','updateProductionReceipt','describePlotService','fitPeek'])m[name]=()=>{};
  m.render();
  assert.equal((m.el.innerHTML.match(/class="p1-manager-note"/g)||[]).length,1,'actual 2×2 manager must have exactly one footprint note');
  assert.match(m.el.innerHTML,/class="p1-manager-note">2×2 footprint/);
  assert.match(m.el.innerHTML,/class="p1-plot-operation" data-plot-operation/);
  assert.equal(operation.hidden,false);assert.equal(operation.textContent,'Condition 96% · 3 Coins upkeep/min.');assert.equal(operation.dataset.operationState,'operating');
  C.BuildingRegistry=oldRegistry;
}

if(process.argv[2]!=='camera'){
  // The actual reward card names condition restoration and offers exact review;
  // a repair does not promise normal production or automatically move camera.
  const receipt={repairId:'exact-instance',buildingName:'Recovery Park',challengeId:'stock',healthBefore:47,healthAfter:100,repaired:true};
  let focused=0;ui.renderer={focus:()=>focused++};
  ui.showReward({challenge:{id:'stock',title:'Stock Prices',pattern:'Array'},first:true,intensity:1,x:1,y:2,repairCompletion:receipt});
  assert.match(card.innerHTML,/data-repair-receipt/);assert.match(card.innerHTML,/Condition 47% → 100%/);
  assert.match(card.innerHTML,/Other road, power and supply needs may remain/);assert.match(card.innerHTML,/Review repaired plot/);
  assert.equal(ui.repairReturn,receipt);assert.equal(focused,0,'review is deliberate, no automatic repair camera move');
  ui.hideReward();assert.equal(ui.repairReturn,null);
}

// At 320×390 the fixed quote/action rows can leave less than one touch
// target of scroll height. A commissioned producer's primary toggle must
// live inside the existing fixed ordinary header, not that clipped region.
{
 const m=Object.create(C.BuildingManagementUI.prototype),oldCreate=doc.createElement,oldStatus=C.PlotServiceStatus;
 const mk=()=>({children:[],dataset:{},setAttribute(){},addEventListener(){},append(...v){this.children.push(...v)},insertBefore(v,next){this.children.splice(this.children.indexOf(next),0,v)}});
 doc.createElement=()=>mk();
 const pane=mk(),actions=mk(),close=mk();actions.append(close);
 let peek=false,paused=true;
 const plot={id:'solar',x:2,y:3,placedAt:42},lot={x:2,y:3,tile:{buildingId:'solar',placedAt:42}};
 m.selected=()=>lot;m.isOpen=()=>true;m.state={};m.world={world:{tool:{mode:'inspect'}},constructionProgress:()=>1,
   buildingServiceStatus:()=>({}),buildingSupplyStatus:()=>({hasRecipe:true,canPause:true,plotPaused:paused,state:paused?'plot-paused':'running'})};
 C.PlotServiceStatus={describe:()=>({road:{label:'Road connected'},power:{label:'Power connected'},workers:100,service:100,issues:[]})};
 m.el={classList:{contains:()=>peek,add(){}},querySelector:k=>({'[data-plot-service]':pane,'.p1-plot-actions':actions,'.p1-manager-close':close})[k]};
 m.describePlotService(plot);
 assert.equal(actions.children.length,2,'ordinary producer action belongs in fixed header, before Close');
 assert.equal(actions.children[0].dataset.plotProductionToggle,'');
 assert.equal(actions.children[0].textContent,'Resume this recipe');
 assert.equal(actions.children[1],close);
 assert.ok(pane.children.some(n=>n.dataset.plotServiceSupply===''&&n.textContent==='Production: Paused at this plot'));
 assert.ok(!pane.children.some(n=>n.dataset.plotProductionToggle===''),'no competing duplicate action in scroll region');
 // A starter peek has an existing Details/Close header; keep its controls
 // and use the expanded detail region instead of squeezing four buttons.
 peek=true;actions.children=[close];pane.children=[];paused=false;m.describePlotService(plot);
 assert.deepEqual(actions.children,[close]);
 assert.ok(pane.children.some(n=>n.dataset.plotProductionToggle===''&&n.textContent==='Pause this recipe'));
 doc.createElement=oldCreate;C.PlotServiceStatus=oldStatus;
}
console.log('Exact plot recipe toggle fixed ordinary header, existing peek details and clear local status: OK');

// The actual selected housing inspector renders the read-only status in
// the existing scrollable Plot services section; renderer changes update the
// same DOM line, not replace the manager or invent a second road action.
{
 const m=Object.create(C.BuildingManagementUI.prototype),oldCreate=doc.createElement,oldLiving=C.LivingCityCitizens,oldStatus=C.PlotServiceStatus,oldPhaser=C.phaserCity;
 const mk=()=>({children:[],dataset:{},setAttribute(){},addEventListener(){},append(...v){this.children.push(...v)}});
 doc.createElement=()=>mk();const pane=mk();
 pane.querySelector=s=>pane.children.find(n=>s==='[data-street-activity]'&&Object.hasOwn(n.dataset,'streetActivity'));
 const exact={x:2,y:3,tile:{buildingId:'house',placedAt:42,constructionMs:0}};
 const snapshot={roads:[{x:3,y:3}],populationSummary:{population:4},buildings:[]};
 let reduced=false,road=true,modelCalls=0;
 m.selected=()=>exact;m.isOpen=()=>true;m.state={population:4};
 m.world={world:{tool:{mode:'inspect'}},constructionProgress:()=>1,constructionJobAt:()=>null,roadTiles:()=>snapshot.roads,
   buildingServiceStatus:()=>({housingCapacity:25,roadConnected:road}),buildingSupplyStatus:()=>null};
 C.PlotServiceStatus={describe:()=>({road:{label:'Road connected'},power:{label:'Power connected'},workers:100,service:100,issues:[]})};
 C.LivingCityCitizens={streetRoadSignature:()=> 'roads',populationFor:()=>1,reducedMotion:()=>reduced,
   streetActivity(s,lot,current,plans){modelCalls++;assert.equal(lot.placedAt,42);assert.equal(s,snapshot);assert.equal(current.projectionCurrent,true);
      return {kind:current.reduced?'comfort':current.roadConnected?'walking':'no-road',text:current.reduced?'Comfort':current.roadConnected?'Walking':'Connect road'};}};
 C.phaserCity={game:{scene:{getScene:()=>({world:m.world,streetActivityProjection:{snapshot,plans:[],roadSignature:'roads'}})}}};
 m.el={querySelector:s=>s==='[data-plot-service]'?pane:pane.querySelector(s)};
 m.describePlotService({id:'house',x:2,y:3,placedAt:42});
 const line=pane.querySelector('[data-street-activity]');assert.ok(line);assert.equal(line.dataset.streetActivity,'walking');
 reduced=true;m.updateStreetActivity();assert.equal(pane.querySelector('[data-street-activity]'),line);assert.equal(line.dataset.streetActivity,'comfort');
 assert.equal(modelCalls,2);assert.equal(pane.children.filter(n=>Object.hasOwn(n.dataset,'streetActivity')).length,1);
 doc.createElement=oldCreate;C.LivingCityCitizens=oldLiving;C.PlotServiceStatus=oldStatus;C.phaserCity=oldPhaser;
}
console.log('Exact housing street explanation renders once, refreshes same line, preserves inspector controls: OK');

// The capacity action is a read-only route and must not retarget when
// the exact selected plot or the actual capacity need changes mid-press.
{
 const m=Object.create(C.BuildingManagementUI.prototype),oldCreate=doc.createElement,oldStatus=C.PlotServiceStatus,oldPhaser=C.phaserCity;
 const mk=()=>({children:[],dataset:{},isConnected:true,handlers:{},setAttribute(){},addEventListener(k,f){this.handlers[k]=f},append(...v){this.children.push(...v)}});
 doc.createElement=()=>mk();const pane=mk();let lot={x:2,y:3,tile:{buildingId:'house',placedAt:42}},open=true,kind='workforce',calls=[];
 m.selected=()=>lot;m.isOpen=()=>open;m.close=()=>{open=false};m.render=()=>{};
 m.world={world:{tool:{mode:'inspect'}},constructionProgress:()=>1,tile:()=>lot.tile,buildingServiceStatus:()=>({}),buildingSupplyStatus:()=>null};
 m.el={querySelector:()=>pane};C.phaserCity={services:{openCapacity(k){calls.push(k);return true}}};
 C.PlotServiceStatus={describe:()=>({road:{label:'Road connected'},power:{label:'Powered'},workers:65,service:65,issues:[],
   breakdown:{text:'actual factors'},capacityReview:kind?{kind,text:'actual demand / availability'}:null})};
 m.describePlotService({id:'house',x:2,y:3,placedAt:42});
 const review=pane.children.find(n=>Object.hasOwn(n.dataset,'plotCapacityReview'));
 assert.equal(review.textContent,'Review workforce');
 review.handlers.pointerdown();kind='housing';review.onclick({detail:1,pointerType:'touch'});
 assert.deepEqual(calls,[],'changed capacity kind must not redirect stale press');
 kind='workforce';review.handlers.pointerdown();lot={...lot,tile:{...lot.tile,placedAt:43}};review.onclick({detail:1,pointerType:'touch'});
 assert.deepEqual(calls,[],'replacement instance must not inherit review action');
 lot={...lot,tile:{...lot.tile,placedAt:42}};review.handlers.pointerdown();review.onclick({detail:1,pointerType:'touch'});
 assert.deepEqual(calls,['workforce']);assert.equal(open,false);
 doc.createElement=oldCreate;C.PlotServiceStatus=oldStatus;C.phaserCity=oldPhaser;
}
console.log('Exact plot capacity review rejects stale need/instance press, only deliberate current route allowed: OK');

// The visible quote owner must be immutable through a press. A stale
// action is not permission to upgrade whatever happens to be selected.
{
  const m=Object.create(C.BuildingManagementUI.prototype);
  const a={id:'resilience-center',x:5,y:6,placedAt:100,level:1},b={id:'house',x:4,y:2,placedAt:200,level:1};
  let current=b,open=true;const debits=[],notices=[];
  m.isOpen=()=>open;m.selected=()=>({x:current.x,y:current.y,tile:{buildingId:current.id,placedAt:current.placedAt}});
  m.world={world:{tool:{mode:'inspect'}},buildingLevel:()=>current.level,upgradeBuilding(x,y){debits.push([x,y]);return{ok:true}}};
  m.haptic=()=>{};m.render=()=>{};m.notify=x=>notices.push(x);m.state={money:100};m.clearClosePress=()=>{};
  m.upgrade(a);
  assert.deepEqual(debits,[],'stale rendered landmark quote cannot debit a different selected House');
  let moved=0,demolished=0;
  m.world.beginRelocation=()=>{moved++;return{ok:false}};
  m.world.demolishBuilding=()=>{demolished++;return{ok:false}};
  m.move(a);m.removeArmed=true;m.remove(a);
  assert.equal(moved+demolished,0,'stale quote must not move or demolish another plot');
  // Same identity, but a new tier/replacement must also reject.
  current={...a,level:2};m.upgrade(a);current={...a,placedAt:101};m.upgrade(a);
  assert.deepEqual(debits,[]);
  current=a;m.upgrade(a);assert.deepEqual(debits,[[5,6]]);
  // Press A, change selection and replace the DOM with B before release.
  function btn(){return {isConnected:true,disabled:false,dataset:{}}}
  const first=btn(),second=btn(),intent={pointerId:4,pointerType:'touch',detail:1};
  m.el={contains:node=>node.isConnected};
  m.bindPlotAction(first,a,()=>m.upgrade(a));m.beginPlotPress(first,4);
  m.invalidatePlotPress();first.isConnected=false;current=b;
  m.bindPlotAction(second,b,()=>m.upgrade(b));
  second.onclick(intent);assert.deepEqual(debits,[[5,6]],'new target under old touch cannot purchase');
  // Fresh B press is meaningful. Stale detached keyboard target is not.
  first.onclick({detail:0});assert.deepEqual(debits,[[5,6]]);
  m.beginPlotPress(second,5);second.onclick({...intent,pointerId:5});assert.deepEqual(debits,[[5,6],[4,2]]);
  m.beginPlotPress(second,6);second.onclick({...intent,pointerId:5});
  assert.deepEqual(debits,[[5,6],[4,2]],'unrelated pointer release cannot purchase');
  m.beginPlotPress(second,6);m.invalidatePlotPress(6);second.onclick({...intent,pointerId:6});
  assert.deepEqual(debits,[[5,6],[4,2]],'cancelled touch cannot purchase');
  current={...b,level:2};second.onclick({detail:0});assert.deepEqual(debits,[[5,6],[4,2]],'stale tier keyboard action cannot purchase');
  assert.equal(notices.length>0,true);
}
console.log('Exact plot action ownership: stale quote, changed tier/placedAt, retargeted/cancelled pointer and detached key rejected; fresh intended upgrade allowed.');
