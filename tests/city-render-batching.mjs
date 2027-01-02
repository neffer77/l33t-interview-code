import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
let tasks=[],map=0,catalog=0,districts=0,age=0,citizens=0;
const state={eraLevel:2},scene={refresh(){map++}};
const C={register(){},game:{state},phaserCity:{active:true,game:{scene:{getScene:()=>scene}},catalog:{render(){catalog++}},districts:{render(){districts++}}},AgeVisualEvolution:{apply(s,sc){assert.equal(s,state);assert.equal(sc,scene);age++}},LivingCityCitizens:{refresh(){citizens++}}};
const ctx=vm.createContext({window:{Codeopolis:C},setTimeout(fn){tasks.push(fn);return tasks.length},console});
vm.runInContext(fs.readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8'),ctx);
assert.ok(C.CityVisualRefresh,'City needs one deferred visual refresh queue for resource and age bursts');
const Q=C.CityVisualRefresh;
Q.request({map:true,catalog:true,districts:true,citizens:true});
Q.request({map:true,catalog:true,districts:true,citizens:true});
Q.request({map:true,age:true});Q.request({map:true,age:true});
assert.equal(map,0,'never repaint synchronously during the model reward event stack');
assert.equal(tasks.length,1,'one pending visual task per burst');
tasks.shift()();assert.deepEqual([map,catalog,districts,age,citizens],[1,1,1,1,1]);
C.phaserCity.active=false;
Q.request({map:true,age:true});Q.request({map:true,citizens:true});
assert.equal(tasks.length,0,'dormant map must retain dirtiness without scheduling hidden repaint');
C.phaserCity.active=true;Q.resume();assert.equal(tasks.length,1);tasks.shift()();
assert.deepEqual([map,catalog,districts,age,citizens],[2,1,1,2,2]);
Q.resume();assert.equal(tasks.length,0);
console.log('City visual burst: model stack has zero redraws; one map/age refresh, dormant work retained, no duplicate or lost visual requests');

// Exercise the real published resize callback and ResizeObserver through
// Phaser bootstrap. The boundary below reproduces Phaser 3.90's RESIZE
// semantics, not a generic fake resize: refresh first applies cached
// parentSize, then measures and updates it. scale.resize() is NONE-only.
async function hostResizeFixture({deviceTouch=true,mobile=false}={}){
  const frames=new Map(),timers=[],calls=[];let next=0,observer,disconnected=false;
  const host={clientWidth:770,clientHeight:464,style:{},remove(){},getBoundingClientRect(){return {width:this.clientWidth,height:this.clientHeight}}};
  const legacy={style:{},insertAdjacentElement(){}};
  const events=new Map(),listen=(target,type,fn,options)=>events.set(target+':'+type,{fn,options}),
    unlisten=(target,type,fn)=>{if(events.get(target+':'+type)?.fn===fn)events.delete(target+':'+type)};
  let left=12,top=66,offsetY=0,updates=0;
  const canvas={width:770,height:464,addEventListener(t,f,o){listen('canvas',t,f,o)},removeEventListener(t,f){unlisten('canvas',t,f)},
    getBoundingClientRect(){return {left,top,width:host.clientWidth,height:host.clientHeight}}};
  const parentSize={width:770,height:464};
  let duringRefresh=null;
  const scale={width:770,height:464,parentSize,baseSize:parentSize,
    canvasBounds:{left,top,width:770,height:464},
    displayScale:{x:1,y:1,set(x,y){this.x=x;this.y=y}},
    updateBounds(){updates++;Object.assign(this.canvasBounds,canvas.getBoundingClientRect(),{top:top+offsetY})},
    transformX(x){return (x-this.canvasBounds.left)*this.displayScale.x},
    transformY(y){return (y-this.canvasBounds.top)*this.displayScale.y},
    getParentBounds(){const changed=parentSize.width!==host.clientWidth||parentSize.height!==host.clientHeight;
      parentSize.width=host.clientWidth;parentSize.height=host.clientHeight;return changed},
    refresh(){calls.push('refresh');this.width=canvas.width=parentSize.width;this.height=canvas.height=parentSize.height;
      if(duringRefresh){const change=duringRefresh;duringRefresh=null;change()}this.getParentBounds()},
    resize(w,h){calls.push('resize');this.width=canvas.width=w;this.height=canvas.height=h;this.refresh()}
  };
  // Pinned Phaser 3.90 allocates a pointer for every bubbled window
  // touchstart outside canvas; end/cancel finds the active identifier.
  const pointers=Array.from({length:4},(_,id)=>({id,active:id===0,isDown:false,identifier:0,
    reset(){this.active=this.id===0;this.isDown=false;this.identifier=0;this.events=(this.events||0)+1}}));
  const startTouch=e=>{for(const touch of e.changedTouches){const pointer=pointers.find(p=>p.id&&!p.active);
    if(pointer){pointer.active=pointer.isDown=true;pointer.identifier=touch.identifier;pointer.target=touch.target}}};
  const endTouch=e=>{for(const touch of e.changedTouches){const pointer=pointers.find(p=>p.id&&p.active&&p.identifier===touch.identifier);
    if(pointer){pointer.active=pointer.isDown=false}}};
  const touchManager={isTop:true,onTouchStartWindow:e=>{if(e.target!==canvas)startTouch(e)}};
  let sleeping=false;
  const scene={layout:{},input:{manager:{pointers}},cameras:{main:{}},scene:{isSleeping:()=>sleeping,isPaused:()=>false,isActive:()=>!sleeping,sleep(){sleeping=true},wake(){sleeping=false}}};
  const game={canvas,scale,input:{touch:touchManager,pointers},scene:{add(){},start(){},getScene:()=>scene},loop:{wake(){},sleep(){}},destroy(){}};
  scene.sys={game};listen('window','touchstart',touchManager.onTouchStartWindow,{passive:false});
  function Module(){}
  Module.install=()=>{};
  const modules=['R1ProductionAudit','ManualConstructionLoop','Phase44Diagnostics','BuildingRegistry','BuildingCatalogUI','ConceptResources','CodingRewardPipeline','MultiResourceEconomy','CurriculumDistricts','ResourceGatedBuildings','BuildingManagementUI','CityBuildingsUI','CityEditingUI','BuildingSpecializationUI','ConstructionQueueUI','CityServicesUI','PlanningOverlayUI','Phase1GuideUI','ConceptResourceUI','CurriculumDistrictUI','Phase44Assets','BuildingAssetSystem','PhaserCityScene','LivingCityCitizens','BuildingTierVisuals','AdjacencyVisuals','ServiceVisuals','SpecializationVisuals','CurriculumDistrictVisuals','PlacementController','RoadPlannerUI'];
  let boot;
  const C={events:{on(){},emit(){}},game:{state:{}},register(_key,m){boot=m},get(k){return k==='CivilizationWorldAdapter'?Module:{install(){}}}};
  for(const name of modules)C[name]=Module;
  Module.refresh=()=>{};
  let gameOptions;
  // The pinned engine creates TouchManager from explicit config first,
  // otherwise its cached device feature bit. No touch capability is faked.
  const Phaser={AUTO:0,CANVAS:1,Scale:{RESIZE:5},VERSION:'3.90.0',Device:{input:{touch:deviceTouch}},
    Game:function(options){gameOptions=options;game.input.touch=(options.input?.touch??deviceTouch)?touchManager:null;
      if(!game.input.touch)unlisten('window','touchstart',touchManager.onTouchStartWindow);return game}};

  const window={Codeopolis:C,Phaser,matchMedia:()=>({matches:mobile}),get pageYOffset(){return offsetY},
    addEventListener(t,f,o){listen('window',t,f,o)},removeEventListener(t,f){unlisten('window',t,f)}};
  window.top=window;

  const document={documentElement:{clientLeft:0,clientTop:0},hidden:false,
    addEventListener(t,f,o){listen('document',t,f,o)},removeEventListener(t,f){unlisten('document',t,f)},
    getElementById:id=>id==='cityCanvas'?legacy:null,querySelector:()=>null,createElement:()=>host};
  const ctx=vm.createContext({window,document,Phaser,console,Date,
    setTimeout(fn,ms){timers.push({fn,ms});return timers.length},clearTimeout(){},clearInterval(){},
    requestAnimationFrame(fn){frames.set(++next,fn);return next},cancelAnimationFrame(id){frames.delete(id)},
    ResizeObserver:class{constructor(fn){observer=fn}observe(){}disconnect(){disconnected=true}}
  });
  vm.runInContext(fs.readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8'),ctx);
  assert.equal(await boot.start({},C.game.state),true,'actual bootstrap must publish renderer');
  return {C,boot,host,game,gameOptions,scale,calls,frames,notify:()=>observer(),events,scene,pointers,canvas,document,window,
    fire(target,type,e){events.get(target+':'+type)?.fn(e)},
    startTouch,endTouch,flushTimers(){const batch=timers.splice(0);batch.filter(v=>v.ms===0).forEach(v=>v.fn())},
    translate(y,offset=0){top=y;offsetY=offset},get updates(){return updates},
    capture(target,type){const e=events.get(target+':'+type);assert.ok(e?.options?.capture,'native capture before Phaser input');e.fn({target:canvas})},
    during(fn){duringRefresh=fn},tick(){const batch=[...frames.values()];frames.clear();batch.forEach(fn=>fn())},get disconnected(){return disconnected}};
}
{
  const f=await hostResizeFixture(),{host,game,calls}=f;
  host.clientWidth=1256;host.clientHeight=713;
  f.notify();
  // Phaser's ordinary step won't repair an already consumed parent change.
  if(f.scale.getParentBounds())f.scale.refresh();
  assert.deepEqual([game.canvas.width,game.canvas.height,f.scale.width,f.scale.height],[1256,713,1256,713],
    'real published resize must update backing and scale on the first parent change, not consume new parent bounds while using old cached size');
  assert.ok(!calls.includes('resize'),'RESIZE-mode must never call the NONE-only resize API');
  const stable=calls.length;
  f.notify();f.C.phaserCity.resize();assert.equal(calls.length,stable,'stable host must not reallocate a healthy drawing buffer');
  host.clientWidth=0;host.clientHeight=0;f.notify();
  assert.deepEqual([game.canvas.width,game.canvas.height],[1256,713],'hidden parent must never allocate zero backing');
  assert.equal(calls.length,stable);
  host.clientWidth=1000;host.clientHeight=600;f.during(()=>{host.clientWidth=1100;host.clientHeight=640});
  f.notify();assert.equal(f.frames.size,1,'responsive reflow during refresh schedules one bounded follow-up');
  f.notify();f.C.phaserCity.resize();assert.equal(f.frames.size,1,'concurrent requests share pending follow-up');
  f.tick();assert.deepEqual([game.canvas.width,game.canvas.height],[1100,640]);
  assert.equal(f.frames.size,0,'healthy final backing stops retrying');
  host.clientWidth=1150;host.clientHeight=650;
  const churn=()=>{host.clientWidth+=10;host.clientHeight+=5;f.during(churn)};
  f.during(churn);f.notify();f.tick();f.tick();
  assert.equal(f.frames.size,0,'continuously changing layout stops at two follow-up frames, not a permanent retry loop');
  f.during(null);f.notify();
  assert.deepEqual([game.canvas.width,game.canvas.height],[host.clientWidth,host.clientHeight],'new ordinary observer request can recover settled layout');

  host.clientWidth=1200;host.clientHeight=650;f.during(()=>{host.clientWidth=1250;host.clientHeight=660});f.notify();
  assert.equal(f.frames.size,1);
  f.boot.fallback('unit cleanup');
  assert.equal(f.frames.size,0,'renderer fallback cancels stale frame callback');
  assert.equal(f.disconnected,true,'renderer fallback disconnects host resize observer');
}
console.log('Phaser RESIZE-mode: initial host reflow, stable frame, hidden guard, coalesced retry and cleanup');

// Nested scroll changes the canvas's client origin without changing its
// width/height or the camera. The observed hosted Park was 144px off when
// the scale input cache lagged. Real bootstrap must update input geometry
// before Phaser reads it, not resize the healthy drawing buffer.
{
  const f=await hostResizeFixture(),{scale,calls}=f;
  const before=calls.length;
  f.translate(-78);
  f.capture('window','scroll');
  assert.equal(scale.transformY(312),390,'scroll moves canvas origin immediately');
  f.translate(-94); // direct layout change before the scroll event dispatch
  f.capture('canvas','mousedown');
  assert.equal(scale.transformY(312),406,'native capture corrects the same trusted press');
  f.translate(-78,144); // document scroll: DOM pageY includes page offset
  f.capture('canvas','touchstart');
  assert.equal(scale.transformY(312+144),390);
  assert.equal(calls.length,before,'translation must not resize or refresh a healthy backing');
  const updates=f.updates;f.capture('canvas','mouseup');assert.equal(f.updates,updates,'unchanged bounds do not repeat work');
  f.boot.fallback('input cleanup');
  assert.equal(f.events.has('window:scroll'),false);
  assert.equal(f.events.has('canvas:mousedown'),false);
}

// Hosted real TouchEvents reached the Canvas while Phaser's one-time
// capability probe had left InputManager.touch null after cold re-entry.
// Exercise that exact config boundary, not fabricated native browser events.
for(const mobile of [true,false]){
  const f=await hostResizeFixture({deviceTouch:false,mobile});
  assert.equal(f.gameOptions.input?.touch,true,'late real touch must be accepted even if cached device feature detection says false');
  assert.ok(f.game.input.touch,'pinned config creates a TouchManager even with cached feature false');
  assert.notEqual(f.gameOptions.input?.mouse,false,'desktop mouse remains available');
  assert.equal(f.gameOptions.type,mobile?1:0,'render backend unchanged');
  assert.equal(f.events.has('window:touchstart'),true,'native reconciliation still installed');
  f.boot.fallback('explicit hybrid input cleanup');
}
console.log('Phaser explicit hybrid input: false cached device feature cannot disable actual touch manager on mobile or desktop; mouse/backend unchanged');

// The detached inspector touch previously left Phaser pointer 2 active.
// Window UI starts must never allocate map pointers. If a map end is lost,
// the next genuine native start reconciles identifiers, without fake ending
// a stroke or dropping a still-live finger in a legitimate pinch.
{
  const f=await hostResizeFixture(),{canvas,pointers,scene,C}=f;
  const ui={tagName:'BUTTON'},a={identifier:7,target:canvas},b={identifier:8,target:canvas},
    outside={identifier:9,target:ui};
  const event=(type,changed,touches,target=canvas)=>({type,target,changedTouches:changed,touches,isTrusted:true});
  const fire=(type,changed,touches,target=canvas,deliver=true)=>{
    const e=event(type,changed,touches,target);f.fire('window',type,e);
    // Native pointer delivery to pinned engine's canvas target.
    if(target===canvas&&deliver){
      if(type==='touchstart')f.startTouch(e);else if(['touchend','touchcancel'].includes(type))f.endTouch(e);
    }
    return e;
  };
  const active=()=>pointers.filter(p=>p.id&&p.isDown).map(p=>p.identifier);
  fire('touchstart',[outside],[outside],ui);
  assert.deepEqual(active(),[],'DOM controls must not start a Phaser map pointer (no off-canvas phantom finger)');
  // The original DOM target disappears before end; no window release is delivered.
  fire('touchstart',[a],[a]);
  assert.deepEqual(active(),[7]);
  let roadAborts=0,placementAborts=0;
  C.phaserCity.roads.down={id:1};C.phaserCity.roads.stroke={cells:new Map()};
  C.phaserCity.roads.cancelStroke=()=>{roadAborts++;C.phaserCity.roads.down=C.phaserCity.roads.stroke=null};
  C.phaserCity.placement.down={id:1};C.phaserCity.placement.abortPress=()=>{placementAborts++;C.phaserCity.placement.down=null};
  scene.drag={id:1,moved:true};scene.groundTap=true;
  // Exact prior native ID reused after a lost release. A reset is an abort,
  // not a fake pointerup that could spend from the road/placement preview.
  fire('touchstart',[a],[a]);
  assert.deepEqual(active(),[7],'single new touch may not create a false two-finger gesture');
  assert.equal(scene.drag,null);assert.equal(scene.groundTap,false);
  assert.equal(roadAborts,1);assert.equal(placementAborts,1);
  // A real second finger remains legitimate; unrelated DOM touch cannot
  // replace the live map drag or allocate a third phantom pointer.
  scene.drag={id:1,moved:false};fire('touchstart',[b],[a,b]);
  assert.deepEqual(active(),[7,8]);assert.equal(roadAborts,1);
  fire('touchstart',[outside],[a,b,outside],ui);
  assert.deepEqual(active(),[7,8]);
  // Actual canvas end is delivered normally before deferred reconciliation.
  fire('touchend',[b],[a,outside]);f.flushTimers();
  assert.deepEqual(active(),[7]);assert.equal(roadAborts,1);
  scene.drag={id:1,moved:false};scene.pinch={distance:20};
  // Delivered cancel must abort gestures BEFORE Phaser dispatches its
  // cancellation as a scene pointerup, rather than selecting the map.
  const cancelled=event('touchcancel',[a],[outside]);
  f.fire('window','touchcancel',cancelled);
  assert.equal(scene.drag,null);assert.equal(scene.pinch,null);
  f.endTouch(cancelled);f.flushTimers();assert.deepEqual(active(),[]);
  // An end whose target was detached/default prevented cannot commit;
  // reconcile after event delivery instead.
  fire('touchstart',[b],[b]);
  scene.drag={id:1,moved:true};
  fire('touchend',[b],[],canvas,false);f.flushTimers();
  assert.deepEqual(active(),[]);assert.equal(scene.drag,null);
  fire('touchstart',[a],[a]);
  f.fire('window','blur',{});assert.deepEqual(active(),[]);
  fire('touchstart',[a],[a]);scene.drag={id:1,moved:false};
  f.boot.setActive(false);assert.deepEqual(active(),[]);assert.equal(scene.drag,null);assert.equal(scene.scene.isSleeping(),true);
  f.boot.fallback('native input ownership cleanup');
  for(const key of ['window:touchstart','window:touchmove','window:touchend','window:touchcancel','window:blur','document:visibilitychange'])
    assert.equal(f.events.has(key),false,key);
}
console.log('Phaser touch lifecycle: DOM starts excluded, lost/reused IDs aborted safely, true pinch preserved, normal end/cancel and blur cleanup');
