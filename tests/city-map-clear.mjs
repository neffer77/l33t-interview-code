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
console.log('Map clear: explicit guarded toggle, collapse and restore focus, no active tool or starter occlusion.');

// The actual #676 D screenshot showed the entire dock hidden with
// Show controls after the intended More/Less collapse. Give expanded Less
// its own stable row and reject a retargeted Clear touch between down/click.
assert.match(s,/\.hud-dock\.hud-dock-open>\.hud-dock-more\s*\{[^}]*flex:0 0 100%[^}]*min-height:44px/,'expanded Less needs exclusive full-width 44px footer');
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
