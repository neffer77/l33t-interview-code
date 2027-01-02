import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const s=fs.readFileSync('src/platform/city-hud-layout.js','utf8');
const i=s.indexOf('  function canClearMap('),j=s.indexOf('  function ensureMapClear(',i);
assert(i>=0&&j>i,'Player needs a guarded map-clear control');
const classes=new Set(['hud-dock-open']), hc=new Set();
const cls=set=>({toggle:(k,v)=>v?set.add(k):set.delete(k),contains:k=>set.has(k),remove:k=>set.delete(k)});
let mode='inspect',placed=1,modal=false;
const world={world:{tool:{get mode(){return mode}}},placedBuildings:()=>Array(placed).fill({})};
const h={classList:cls(hc),querySelector:()=>modal?{}:null};
const dock={classList:cls(classes)};
const restore={hidden:true,focus(){ctx.focused='restore'}};
const more={setAttribute(){},focus(){ctx.focused='more'}};
const ctx=vm.createContext({window:{Codeopolis:{game:{world}}},isMobile:()=>true,mapRestore:restore,more,schedule(){},focused:null});
vm.runInContext(s.slice(i,j)+';globalThis.can=canClearMap;globalThis.set=setClearMap;',ctx);
const stacks={dock};
assert(ctx.can(h,stacks));
assert(ctx.set(h,stacks,true));
assert(hc.has('hud-map-clear')&&!restore.hidden&&ctx.focused==='restore');
assert(!classes.has('hud-dock-open'),'fold expanded dock before clearing');
ctx.set(h,stacks,false,true);
assert(!hc.has('hud-map-clear')&&restore.hidden&&ctx.focused==='more');
mode='road';assert(!ctx.set(h,stacks,true),'never obscure active tools');
mode='inspect';modal=true;assert(!ctx.can(h,stacks));
modal=false;placed=0;assert(!ctx.can(h,stacks),'starter is not interrupted');
// Exercise the actual automatic mode boundary from the crowded-label
// inspector fallback. Existing clear/restore buttons are already mounted;
// opening an inspector must restore controls without stealing focus.
placed=1;ctx.mapClearControl={hidden:false,parentNode:dock};restore.parentNode=h;
const k=s.indexOf('  // Rail collapse toggle:',j);
assert(k>j);
vm.runInContext(s.slice(j,k)+';globalThis.syncClear=ensureMapClear;',ctx);
assert(ctx.set(h,stacks,true));assert(hc.has('hud-map-clear')&&!restore.hidden);
modal=true;ctx.focused='inspector-close';ctx.syncClear(h,stacks);
assert(!hc.has('hud-map-clear')&&restore.hidden&&ctx.mapClearControl.hidden,'real inspector automatically exits clear map');
assert.equal(ctx.focused,'inspector-close','automatic exit must not steal inspector focus');
modal=false;ctx.syncClear(h,stacks);
assert(!hc.has('hud-map-clear')&&restore.hidden&&!ctx.mapClearControl.hidden,'Close does not silently re-enter clear mode');
assert(ctx.set(h,stacks,true));assert(!restore.hidden);
ctx.set(h,stacks,false,true);assert(restore.hidden&&ctx.focused==='more');
console.log('Map clear: explicit guarded toggle, collapse and restore focus, no active tool or starter occlusion; actual automatic inspector exit and deliberate re-entry.');

// The actual #676 D screenshot showed the entire dock hidden with
// Show controls after the intended More/Less collapse. Give expanded Less
// its own stable row and reject a retargeted Clear touch between down/click.
// The desktop legacy toolbar is a sibling outside the isolated Phaser host.
// Reserve the toolbar row instead of increasing a nested z-index.
assert.match(s,/\.city-stage:has\(> #cityToolbar\)>\.phaser-city-host>\.p1-road-hud\s*\{[^}]*bottom:70px!important/,'desktop Road confirmation must clear the external legacy toolbar');
assert.match(s,/\.hud-dock\.hud-dock-open>\.hud-dock-more\s*\{[^}]*flex:0 0 100%[^}]*min-height:44px/,'expanded Less needs exclusive full-width 44px footer');
// A static flex item still forms a stacking context with its legacy z-index.
// Old Economy z75 and Buildings z72 were above sticky Less z3 at 320px.
// Neutralize standalone elevation on docked rows only, not their visibility.
assert.match(s,/\.hud-dock\.hud-dock-open>\*:not\(\.hud-dock-more\)\s*\{[^}]*z-index:auto!important/,'expanded dock rows must not paint above the sticky Less footer');
// The prior actual 320px Buildings target top y137 crossed Customize's
// native y102..144 lane. Even a compact label must not depend on font width.
assert.match(s,/\.phaser-city-host:has\(>\.r12-custom-fab\):not\(:has\(>\.p1-road-hud\.show\)\)>\.hud-dock-open\s*\{[^}]*box-sizing:border-box[^}]*max-height:calc\(100% - 116px\)/,'expanded short-phone dock needs a reserved native Customize lane');
const shortHost=287,footerInset=8,oldTop=shortHost-footerInset-(shortHost-96),newTop=shortHost-footerInset-(shortHost-116);
assert.ok(oldTop<54+44&&newTop>=62+44,'old lane overlaps even 44px Customize; corrected top clears both native offsets');

const guardStart=s.indexOf('  function bindClearActivation('),guardEnd=s.indexOf('  function ensureMapClear(',guardStart);
assert(guardStart>=0&&guardEnd>guardStart,'Clear activation must verify the actual pointer press');
const guardCtx=vm.createContext({});
vm.runInContext(s.slice(guardStart,guardEnd)+';globalThis.bindClear=bindClearActivation;',guardCtx);
let rect={left:10,top:360,width:120,height:44},invoked=0;
const handlers={};
const button={getBoundingClientRect:()=>({...rect,right:rect.left+rect.width,bottom:rect.top+rect.height}),contains:t=>t===button,
  addEventListener:(type,fn)=>handlers[type]=fn};
guardCtx.bindClear(button,()=>invoked++);
const pointer=(x=40,y=380,detail=1)=>({target:button,clientX:x,clientY:y,detail,pointerId:7});
handlers.click(pointer());assert.equal(invoked,0,'a retargeted click without Clear pointerdown must not hide the dock');
handlers.pointerdown(pointer());rect={...rect,top:370};handlers.click(pointer());assert.equal(invoked,0,'a Clear target that moved during the press cannot hide the dock');
rect={...rect,top:360};handlers.pointerdown(pointer());handlers.pointercancel(pointer());handlers.click(pointer());assert.equal(invoked,0,'cancelled press cannot hide controls');
handlers.pointerdown(pointer());handlers.click(pointer());assert.equal(invoked,1,'normal owned stable native click hides controls');
handlers.click(pointer(0,0,0));assert.equal(invoked,2,'keyboard click remains accessible');

// Move is the exclusive City interaction, even on a cold resume. The
// canvas and its exact Move HUD are exempt; overlay descendants cannot
// regain hit testing via their own visibility rules.
assert.match(s,/\.phaser-city-host\.p1-moving-building>\s*:not\(canvas\):not\(\.p1-placement-hud--move\),[\s\S]*?\.phaser-city-host\.p1-moving-building>\s*:not\(canvas\):not\(\.p1-placement-hud--move\)\s+\*\s*\{\s*visibility:hidden!important;pointer-events:none!important/);

// The cold restored City host may extend under a hydrated tab bar. Keep
// the actual Cancel strip inside the visible host rather than just raising z.
const placementSource=fs.readFileSync('src/civilization/phaser/placement-controller.js','utf8');
const vars=new Map();let hostRect={width:390,height:447,top:48,bottom:495},tabRect={top:445,height:55};
const doc={querySelector:()=>({getBoundingClientRect:()=>tabRect})};
const pctx=vm.createContext({window:{Codeopolis:{},visualViewport:{offsetTop:0,height:500},matchMedia:()=>({matches:true})},document:doc,innerHeight:500});
vm.runInContext(placementSource,pctx);
const placement=Object.create(pctx.window.Codeopolis.PlacementController.prototype);
placement.hud={classList:{contains:()=>true},parentElement:{getBoundingClientRect:()=>hostRect},style:{setProperty:(k,v)=>vars.set(k,v),removeProperty:k=>vars.delete(k)}};
placement.fitMoveHud();assert.equal(vars.get('--city-move-clipped-bottom'),'50px');
hostRect={width:390,height:397,top:48,bottom:445};placement.fitMoveHud();assert.equal(vars.get('--city-move-clipped-bottom'),'0px');
hostRect={width:0,height:0,top:0,bottom:0};placement.fitMoveHud();assert.equal(vars.has('--city-move-clipped-bottom'),false);

// A Move begins on the already-visible City. Redundant navigation rewrites
// hidden classes/data-view and schedules lifecycle resize, which is a real
// cancellation boundary for any newly held dry pointer. Do not navigate
// there again; a genuine non-City paid placement still needs the handoff.
{
  let view='city',legacy='city',shellPresent=true,nav=0,frames=[];
  const shell={dataset:{get view(){return view},set view(v){view=v}}};
  const oldQuery=doc.querySelector;
  doc.querySelector=q=>q==='#codeopolisIonicShell'?(shellPresent?shell:null):q.includes('button.active')?{dataset:{tab:legacy}}:null;
  pctx.switchTab=()=>{nav++;view='city';legacy='city'};
  pctx.requestAnimationFrame=f=>frames.push(f);
  placement.world={world:{tool:{mode:'building',buildingId:'park'}}};
  placement.showCityForPlacement();
  assert.equal(nav,0,'City Move must not enqueue a redundant navigation/lifecycle resize');
  assert.equal(frames.length,0,'no redundant shell data-view write');
  shellPresent=false;placement.showCityForPlacement();assert.equal(nav,0,'desktop current City also remains stable');
  shellPresent=true;view='challenge';placement.showCityForPlacement();assert.equal(nav,1,'actual Code-to-City route preserved');
  for(const f of frames.splice(0))f();assert.equal(view,'city');
  doc.querySelector=oldQuery;
}
// Actual placement controller input callbacks must draw a dry footprint on
// press, not wait for a hover that a touchscreen does not have.
{
  const callbacks=new Map(),events=new Map(),scale=new Map(),sceneEvents=new Map(),calls=[];
  const C=pctx.window.Codeopolis;C.events={on:(k,f)=>events.set(k,f)};
  pctx.window.addEventListener=()=>{};pctx.document.addEventListener=()=>{};
  const world={world:{tool:{mode:'building',buildingId:'solar'}}};
  const scene={input:{on:(k,f)=>callbacks.set(k,f),manager:{pointers:[]}},
    scale:{on:(k,f)=>scale.set(k,f)},events:{on:(k,f)=>sceneEvents.set(k,f)}};
  const ctrl=Object.assign(Object.create(C.PlacementController.prototype),{world,scene,
    pointerTile:p=>({x:p.x,y:p.y}),drawPreview:(x,y,id)=>calls.push(['preview',x,y,id]),
    clearPreview(){this.stagedPlacement=null;calls.push(['clear'])},setHudStatus(){},confirm:p=>calls.push(['commit',p.x,p.y]),confirmTile:p=>calls.push(['commit',p.x,p.y]),
    stagePlacement:(x,y,id)=>calls.push(['stage',x,y,id])});
  ctrl.bind();
  const p=(id,x,y,extra={})=>({id,x,y,wasTouch:true,isDown:true,...extra});
  const a=p(1,4,5);
  scene.input.manager.pointers=[a];callbacks.get('pointerdown')(a);
  assert.deepEqual(calls.at(-1),['preview',4,5,'solar'],'touch press must show exact dry preview immediately');
  assert.equal(calls.some(c=>c[0]==='commit'),false);
  callbacks.get('pointerup')(p(1,4,5,{isDown:false}));
  assert.deepEqual(calls.at(-1),['stage',4,5,'solar'],'same release stages but cannot commit');
  assert.equal(calls.filter(c=>c[0]==='commit').length,0,'tap is selection only');
  callbacks.get('pointerup')(p(1,4,5,{isDown:false}));
  assert.equal(calls.filter(c=>c[0]==='commit').length,0);
  callbacks.get('pointerdown')(a);callbacks.get('pointerup')(p(1,5,5,{isDown:false}));
  assert.equal(calls.filter(c=>c[0]==='commit').length,0,'different tile cannot confirm unseen target');
  callbacks.get('pointerdown')(a);callbacks.get('pointermove')(p(1,20,5));
  callbacks.get('pointerup')(p(1,20,5,{isDown:false}));
  assert.equal(calls.filter(c=>c[0]==='commit').length,0,'pan cannot place');
  callbacks.get('pointerdown')(a);const b=p(2,7,8);scene.input.manager.pointers=[a,b];
  callbacks.get('pointerdown')(b);callbacks.get('pointerup')(p(2,7,8,{isDown:false}));
  callbacks.get('pointerup')(p(1,4,5,{isDown:false}));
  assert.equal(calls.filter(c=>c[0]==='commit').length,0,'pinch cannot place either finger');
  scene.input.manager.pointers=[a];callbacks.get('pointerdown')(a);
  callbacks.get('pointerup')(p(1,4,5,{event:{type:'touchcancel'},isDown:false}));
  assert.equal(calls.filter(c=>c[0]==='commit').length,0,'native touchcancel cannot place');
  // Phaser's window mouseup emits pointerupoutside even for a DOM
  // button press with no active map contact. Staged Build must remain
  // stable through the separate native button press/up/click.
  const selected={x:4,y:5,id:'solar'};ctrl.stagedPlacement=selected;
  callbacks.get('pointerupoutside')(p(0,4,5,{isDown:false,wasTouch:false}));
  assert.equal(ctrl.stagedPlacement,selected,'unrelated desktop DOM button release must not cancel staged selection');
  callbacks.get('pointerdown')(a);callbacks.get('pointerupoutside')(p(1,4,5,{isDown:false}));
  assert.equal(ctrl.down,null);assert.equal(ctrl.stagedPlacement,null);

  assert.equal(calls.filter(c=>c[0]==='commit').length,0,'outside release cannot place');
  callbacks.get('pointerdown')(a);scale.get('resize')();
  callbacks.get('pointerup')(p(1,4,5,{isDown:false}));
  assert.equal(calls.filter(c=>c[0]==='commit').length,0,'resize invalidates dry target');
  console.log('Placement dry press, exact release, pan, pinch, native cancel/outside and resize: OK');
}


// Format the actual completed-site projection without claiming new people,
// guaranteed production or full power merely from a connected component.
{
  const format=pctx.window.Codeopolis.PlacementController.impactText;
  assert.equal(typeof format,'function','paid location choice needs a readable model-derived result');
  assert.equal(format({kind:'move',before:{roadConnected:true,powerConnected:true,powerSupply:20,powerDemand:1},
    after:{roadConnected:false,powerConnected:false,powerSupply:10,powerDemand:1},gridSupplyDelta:-20,
    lostPower:[{name:'Housing Block'},{name:'Recovery Park'}],gainedPower:[]}),
    'Road access lost · Powered road lost · -20 grid power · 2 other plots lose powered-road access');
  assert.equal(format({kind:'move',before:{roadConnected:false,powerConnected:false,powerDemand:2},
    after:{roadConnected:true,powerConnected:true,powerDemand:2,powerRatio:.5},gridSupplyDelta:0,
    lostPower:[],gainedPower:[{name:'Housing Block'}]}),
    'Road access gained · Powered road gained · Grid constrained · Housing Block gains powered-road access');
  assert.equal(format({id:'solar',dedicatedSupply:9,roadConnected:false,gridSupplyDelta:0,newlyPowered:[]}),
    'No road · 0 grid power');
  assert.equal(format({id:'solar',dedicatedSupply:18,roadConnected:true,gridSupplyDelta:18,newlyPowered:[{},{}],powerRatio:.5,powerDemand:1}),
    'Road connected · +18 grid power · 2 more plots with powered-road access · grid constrained');
  assert.equal(format({id:'house',roadConnected:false,housingCapacity:15,powerDemand:2,powerConnected:false,workerDemand:1}),
    'No road · +15 housing capacity · 2 power demand · 1 worker demand');
  assert.equal(format({id:'park',roadConnected:true,happiness:2,powerDemand:2,powerConnected:false,workerDemand:2}),
    'Road connected · +2 happiness contribution · no powered road · 2 power demand · 2 worker demand');
}

// The exact staged paid identity, current owner, count and legality are
// rechecked independently of the pointer that originally chose the ghost.
{
  const C=pctx.window.Codeopolis;C.events={emit:()=>{}};
  const owner={},model={tool:{mode:'building',buildingId:'solar'}};
  let count=1,legal=true,placed=[];
  const world={world:model,state:owner,inventory:()=>[{id:'solar',count}],
    canPlaceBuilding:()=>({ok:legal,reason:legal?null:'Occupied'})};
  const ctrl=Object.assign(Object.create(C.PlacementController.prototype),{world,drawPreview(){},syncConfirm(){},
    haptic(){},setHudStatus(){},confirmTile(p){placed.push([p.x,p.y]);count--}});
  assert.equal(ctrl.stagePlacement(4,5,'solar'),true);
  const first=ctrl.stagedPlacement;
  assert.equal(placed.length,0);assert.equal(count,1);
  ctrl.stagePlacement(6,7,'solar');
  assert.equal(ctrl.confirmStaged(first),false,'a stale press cannot confirm a different ghost');
  assert.equal(placed.length,0);
  legal=false;assert.equal(ctrl.confirmStaged(),false);assert.equal(placed.length,0);
  legal=true;ctrl.stagePlacement(4,5,'solar');count=2;
  assert.equal(ctrl.confirmStaged(),false);assert.equal(placed.length,0);
  ctrl.stagePlacement(4,5,'solar');assert.equal(ctrl.confirmStaged(),true);
  assert.deepEqual(placed,[[4,5]]);assert.equal(count,1);
  assert.equal(ctrl.confirmStaged(),false);assert.equal(placed.length,1);
  console.log('Exact paid staged identity, changed inventory and blocked revalidation, one explicit Build only: OK');
}
