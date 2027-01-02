import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const camera=readFileSync('src/civilization/phaser/mobile-camera-controller.js','utf8');
const phaserBootstrap=readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8');
const phase44Runtime=readFileSync('src/civilization/phaser/phase44-runtime.js','utf8');
const coreViewport=readFileSync('phase43-core-viewport.css','utf8');
const acceptance=readFileSync('src/quality/r14-player-acceptance.js','utf8');
const harness=readFileSync('scripts/r14-browser-acceptance.py','utf8');
const ionicShell=readFileSync('src/platform/ionic-shell.js','utf8');
const ionicView=readFileSync('src/platform/ionic-view-state.js','utf8');
const ionicCss=readFileSync('phase43-ionic.css','utf8');
const worldFirst=readFileSync('src/integration/world-first-ux.js','utf8');
const economyUi=readFileSync('src/civilization/city-economy-ui.js','utf8');
const customizationUi=readFileSync('src/civilization/world-customization-ui.js','utf8');

assert.match(camera,/fromWorld/,'mobile double-tap must invert the isometric projection');
assert.match(camera,/toWorld/,'mobile focus must use projected world coordinates');
assert.match(camera,/syncBounds/,'camera bounds must be synchronized to the isometric world');
assert.match(camera,/world:expanded/,'expanded territory must refresh mobile camera bounds');
assert.match(camera,/r14-player-acceptance\.js/,'runtime must load the R14 player acceptance auditor');
assert.match(camera,/developedBounds/,'responsive camera must measure the authored city rather than only the full map');
assert.match(camera,/fitDeveloped/,'responsive camera must fit the developed city footprint');
assert.match(camera,/framingMetrics/,'developed-city screen coverage must be observable to acceptance');
assert.match(camera,/maxZoom=mobile\?1\.55:2\.15/,'desktop city framing must be allowed to zoom beyond the old conservative cap');
assert.match(camera,/world:building-placed.*scheduleResponsiveFit/s,'new authored construction must refresh responsive framing on desktop');
assert.match(phaserBootstrap,/mobileRenderer\?Phaser\.CANVAS:Phaser\.AUTO/,'mobile 2D city must avoid unstable WebGL framebuffer transitions');
assert.match(phaserBootstrap,/rendererBackend:mobileRenderer\?'canvas':'auto'/,'renderer backend must be observable in runtime state');
assert.match(phase44Runtime,/function wrapSwitchTab\(\)/,'Phaser lifecycle must wrap programmatic legacy tab navigation');
assert.match(phase44Runtime,/window\.switchTab=wrapped/,'desktop programmatic tab changes must flow through the lifecycle wrapper');
assert.match(phase44Runtime,/phase44-city-active/,'active City state must be exposed to the fixed-height desktop shell');
assert.match(phase44Runtime,/requestAnimationFrame\(syncLifecycle\)/,'programmatic City return must synchronize Phaser after the tab DOM updates');
assert.match(phase44Runtime,/C\.Phase44Lifecycle=/,'renderer lifecycle must be observable for QA and integration');
assert.match(coreViewport,/body\.phase44-city-active main\.app\{max-width:none!important;width:100%!important/,'wide desktop City must not remain capped by the legacy 1240px app shell');
assert.match(coreViewport,/phase44-city-active #phase29InterviewDay.*phase44-city-active #phase30Remediation\{display:none!important/s,'Interview Day and remediation must not consume neutral City viewport');
assert.match(coreViewport,/phase44-learning-objectives.*phase44-interleaving.*phase44-ages.*phase44-p2-integration-panel.*p6-civ-status\{display:none!important/s,'persistent learning/status dashboard cards must be retired from the neutral world surface');
assert.match(coreViewport,/body\.phase44-city-active \.layout\{grid-template-columns:minmax\(0,1fr\)!important/,'desktop City must stop reserving a Mission Control column');
assert.match(coreViewport,/phase44-city-active.*\.city-stage\{[^}]*flex:1 1 auto!important[^}]*height:100%!important[^}]*overflow:hidden!important/s,'desktop City stage must own the available viewport rather than clip a tall Phaser canvas');
assert.match(coreViewport,/phase44-city-active.*\.phaser-city-host\{[^}]*height:100%!important[^}]*min-height:0!important[^}]*max-height:none!important/s,'desktop Phaser host must fit its visible City stage');
assert.match(coreViewport,/phase44-city-active.*#cityTab.*display:none!important/s,'legacy desktop City dashboard rows must not consume world space');
assert.match(coreViewport,/body\.r14-view-challenge #phase29InterviewDay,body\.r14-view-challenge #phase30Remediation\{display:none!important/,'Interview Day and remediation must yield to the active coding surface');
assert.match(coreViewport,/body\.r14-view-challenge \.layout>section\.panel>#challengeTab\{[^}]*flex:1 1 auto!important[^}]*min-height:0!important[^}]*overflow:auto!important/s,'desktop Challenge must own remaining play-surface height');
assert.match(coreViewport,/body\.r14-view-challenge \.layout>section\.panel>\.city-stage.*display:none!important.*height:0!important/s,'sleeping City stage must not leave a blank desktop band above coding');
assert.match(coreViewport,/textarea\[data-phase43-editor\].*min-height:clamp\(300px,48dvh,720px\)!important/s,'desktop editor must keep a useful responsive minimum height');
assert.match(coreViewport,/@media\(min-width:900px\) and \(max-width:1180px\).*r14-view-challenge \.layout>\.sidebar\{display:none!important\}/s,'Mission Control must yield before coding becomes too narrow');

for(const size of ['390,height:844','844,height:390','834,height:1112','1440,height:1000','1920,height:1080'])assert.ok(acceptance.includes(size),`missing canonical viewport ${size}`);
assert.match(acceptance,/const VERSION=10/,'R14 play-surface acceptance contract must be current');
assert.match(acceptance,/Legacy Canvas2D renderer is visible/);
assert.match(acceptance,/Document overflows viewport/);
assert.match(acceptance,/Touch target too small/);
assert.match(acceptance,/r14-first-run/);
assert.match(acceptance,/closeCompetingPanel/);
assert.match(acceptance,/cityViewportHealthy/,'city viewport acceptance must be explicit and testable');
assert.match(acceptance,/mode==='phone_landscape'.*hostRect\.width>=vp\.width\*\.9.*hostRect\.height>=vp\.height\*\.6/s,'landscape acceptance must require world-first viewport coverage');
assert.match(acceptance,/hostRect\.width>=vp\.width\*\.85&&hostRect\.height>=vp\.height\*\.7/,'portrait, tablet and desktop must devote most of the viewport to the city');
assert.match(acceptance,/City does not own enough of .* viewport/,'world-coverage failure must be explicit in audit diagnostics');
assert.match(acceptance,/Persistent dashboard cards cover the city/,'neutral City clutter must fail acceptance');
assert.match(acceptance,/Non-city panels consume City viewport/,'external interview/remediation panels must fail if visible during City');
assert.match(acceptance,/Economy status renders an object instead of a numeric warning count/,'object-string economy regressions must fail player acceptance');
assert.match(acceptance,/r14-empty-land > :not\(canvas\)/,'empty-land City must suppress every non-renderer Phaser overlay');
assert.match(acceptance,/r14-build-ready > :not\(canvas\):not\(\.p1-catalog\)/,'build-ready City must keep only the renderer and Build catalog');
// An ordinary paid inventory tool can legitimately coexist with the first
// build-ready shell (e.g. a legacy save or the explicit R14 geometry fixture).
// Never hide its only confirmation action or falsely classify it as a
// judged starter. The empty land and unrelated HUD guards stay unchanged.
assert.match(acceptance,/r14-build-ready > :not\(canvas\):not\(\.p1-catalog\):not\(\.p1-placement-hud--starter\):not\(\.p1-placement-hud--paid\)\s*\{display:none!important\}/,'build-ready must allow the active paid placement HUD');
assert.match(acceptance,/r14-first-run \[class\*="-hud"\]:not\(\.p1-placement-hud--starter\):not\(\.p1-placement-hud--paid\)/,'first-run guard must not override paid placement visibility');
assert.match(acceptance,/r14-first-run-state/,'first-run state must suppress migrated legacy City chrome');
assert.match(acceptance,/codingViewportHealthy/,'coding viewport acceptance must be explicit and reusable');
assert.match(acceptance,/Coding surface is too small for/,'undersized code/editor surfaces must fail acceptance');
assert.match(acceptance,/Secondary interview\/remediation panels compete with coding/,'secondary dashboards must not crowd active coding');
assert.match(acceptance,/Dormant City stage consumes desktop coding space/,'blank sleeping City space must fail desktop coding acceptance');
assert.match(acceptance,/Developed city is framed too small/,'tiny authored city presentation must fail desktop City acceptance');
assert.match(acceptance,/framing\.widthRatio<\.46&&framing\.heightRatio<\.34/,'desktop developed-city framing must have a minimum perceptual size');
assert.match(acceptance,/r14-play-surface-active/,'City and Challenge must be exposed as protected play surfaces');
assert.match(acceptance,/installViewObserver/,'responsive play-surface classes must follow both desktop and Ionic navigation');

assert.match(economyUi,/budgetBlocked=\(s\.rows\|\|\[\]\)\.filter\(r=>r\.state==='budget'\)\.length/,'economy warning count must count budget-blocked rows numerically');
assert.doesNotMatch(economyUi,/s\.shortage\+s\.disconnected\+s\.budget/,'economy UI must never add the budget object to a numeric warning count');
assert.match(customizationUi,/this\.summary\.style\.display=showSummary\?'block':'none'/,'customization summary must be contextual rather than permanently covering the city');

for(const shot of ['01-empty-land.png','02-coding-mission.png','03-build-ready.png','04-operating-city.png','05-interview-campaign.png','06-customization.png','07-expanded-city.png'])assert.ok(harness.includes(shot),`missing screenshot state ${shot}`);
assert.match(harness,/manual_first_build/,'browser acceptance must exercise a manual first placement');
assert.match(harness,/placedBuildings\(\)\.length===1/);
assert.match(harness,/visible_map_points/,'pointer acceptance must drive real visible map screen points');
assert.match(harness,/tap_build\(page,pt,mouse=True,allow_rejection=True\)/,'first construction must still be pointer-driven and explicitly confirmed');
const mapConfirm=readFileSync('scripts/map_confirmation.py','utf8');
assert.match(mapConfirm,/page\.mouse\.click\(point\['px'\],point\['py'\]\)/);
assert.match(mapConfirm,/owned_confirm\(page,'\[data-placement-confirm\]',mouse\)/);
assert.match(mapConfirm,/unchanged_selection\(before,durable\(page\)\)/);
assert.match(harness,/expandCity/);
assert.match(harness,/camera bounds stale after expansion/);
assert.match(harness,/service_workers='block'/,'acceptance must not pass because of a stale service-worker cache');
assert.match(harness,/elementFromPoint/,'first-run CTA must be hit-testable, not merely present');
assert.match(harness,/R4 onboarding covers coding workspace/,'coding workspace must stay unobscured by city onboarding');
assert.match(harness,/coding_audit/,'browser acceptance must inspect coding geometry, not only take a screenshot');
assert.match(harness,/coding surface audit failed/,'browser acceptance must fail when the coding play surface collapses');
assert.match(harness,/wait_for_selector\('#challengeTab textarea'/,'browser acceptance must wait for the actual editor before accepting the coding state');
assert.match(harness,/ionicCss/,'browser failures must preserve live Ionic stylesheet diagnostics');

assert.match(ionicShell,/mountLiveCityRenderer/,'mobile shell must explicitly mount the live renderer');
assert.match(ionicShell,/querySelector\('#phaserCityHost'\)/,'mobile shell must move the Phaser host, not only the legacy canvas');
assert.match(ionicShell,/civilization:phaser-ready/,'mobile shell must reconcile renderer placement when Phaser boots after Ionic');
assert.match(ionicShell,/city\.appendChild\(host\)/,'Phaser host must live inside the visible mobile City surface');
assert.match(ionicShell,/activateCityRenderer/,'mobile City must explicitly wake renderer after its surface is visible');
assert.match(ionicShell,/hasGeometry\(city\).*hasGeometry\(host\)/s,'Phaser resize must be gated on nonzero visible City geometry');
assert.match(ionicShell,/if\(tab==='city'\)scheduleCityActivation\(\)/,'City activation must run after the shell switches to City');
assert.match(ionicShell,/else root\.phaserCity\?\.setActive\?\.\(false\)/,'non-City views must sleep Phaser without resizing hidden renderer');
assert.match(ionicView,/ensureShellStyles/,'mobile view controller must ensure the canonical shell stylesheet is present');
assert.match(ionicView,/phase43-ionic\.css/,'production runtime must load the world-first Ionic stylesheet');
assert.match(ionicView,/syncRenderer\(active\)/,'legacy tab observer must hand renderer state to the mobile shell');
assert.match(ionicView,/scheduleCityActivation/,'legacy switchTab City return must schedule visible Phaser activation');
assert.match(ionicCss,/#phaserCityHost\{[^}]*height:100%!important/s,'mobile Phaser host must receive explicit full-height geometry');
assert.match(ionicCss,/data-view="city"[^}]*codeopolis-mobile-workspace\{display:none!important/s,'mobile City must not reserve screen space for the old dashboard workspace');
assert.match(ionicCss,/data-view="city"[^}]*codeopolis-mobile-city-peek>\.section-title.*display:none!important/s,'mobile City must not spend world space on the migrated legacy title row');
assert.match(ionicCss,/data-view="city"[^}]*codeopolis-mobile-city-peek>\.city-summary.*display:none!important/s,'mobile City must not spend world space on the migrated legacy stat row');
assert.match(ionicCss,/challengeTab textarea\[data-phase43-editor\].*height:clamp\(300px,52dvh,620px\)!important/s,'mobile portrait/tablet editor must retain useful height');
assert.match(ionicCss,/data-view="challenge"\]>ion-header.*display:none!important/s,'short landscape coding must reclaim header space before shrinking the editor');
assert.match(ionicCss,/height:clamp\(170px,48dvh,260px\)!important/,'short landscape editor must remain usable without overflowing the screen');

assert.match(worldFirst,/const VERSION=2/,'P6N world-first bridge must declare the reconstructed mobile presentation contract');
assert.match(worldFirst,/codeopolis-mobile-city-peek>\.section-title.*codeopolis-mobile-city-peek>\.city-summary.*p6n-manage-city\{display:none!important/s,'legacy P6N title, stat row, and Manage City chrome must remain retired on mobile City');
assert.match(worldFirst,/#phaserCityHost\{[^}]*grid-row:1!important[^}]*height:100%!important[^}]*min-height:0!important/s,'P6N bridge must yield the full mobile City surface to Phaser');
assert.doesNotMatch(worldFirst,/min-height:52dvh!important/,'legacy P6N minimum-height split must not return');
assert.doesNotMatch(worldFirst,/grid-template-rows:auto minmax\(0,1fr\) auto!important/,'legacy P6N three-row City layout must not return');

console.log('R14 clean visual/mobile/deployment acceptance regression passed');

// Exercise the production header logic at the DOM boundary. The ongoing
// app navigation and actual touch geometry are checked in the startup route.
let view='city',calls=[];
const icon={name:'',setAttribute(k,v){this[k]=v;}},label={textContent:''};
const button={dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;},querySelector(s){return s==='ion-icon'?icon:label;}};
const shell={dataset:{get view(){return view},set view(v){view=v}},querySelector(){return button}};
const doc={readyState:'loading',addEventListener(){},querySelector(s){
  if(s==='#codeopolisIonicShell')return shell;
  if(s.includes('[data-codeopolis-home]'))return button;
  return null;
},querySelectorAll(){return []}};
const w={Codeopolis:{ionicShell:{go(t){calls.push(t);view=t;}},phase43SingleWindow:{showCore(){}}},switchTab(t){calls.push(t);view=t;}};
const ctx=vm.createContext({window:w,document:doc,console});
vm.runInContext(readFileSync('src/platform/ionic-home-nav.js','utf8'),ctx);
const nav=w.Codeopolis.ionicHomeNav;
assert.ok(nav,'the live header needs contextual map-first navigation');
nav.sync();
assert.deepEqual([button.dataset.destination,label.textContent,icon.name,button.attrs['aria-label']],['challenge','Code','code-slash-outline','Return to coding challenge']);
nav.activate();
assert.equal(view,'challenge');assert.equal(calls.at(-1),'challenge');
assert.deepEqual([button.dataset.destination,label.textContent,icon.name,button.attrs['aria-label']],['city','City','home-outline','Return to city']);
for(const route of ['learning','stats','mock','build','research','engineering']){
  view=route;nav.sync();
  assert.equal(button.dataset.destination,'city');
  nav.activate();assert.equal(calls.at(-1),'city');assert.equal(view,'city');
  assert.equal(button.dataset.destination,'challenge');
}
assert.equal(typeof w.Codeopolis.goHomeToChallenge,'function','legacy/special workspaces retain Go to Code');
console.log('Map-first header: contextual icon, label and real routed destination at DOM boundary');

// Ionic ion-button hydration clears the host aria-label; a native button
// preserves the dynamic accessible name on the actual interactive element.
const headerSource=readFileSync('src/platform/ionic-home-nav.js','utf8').split('function installHeaderButton()')[1].split('function installWorkspaceButton()')[0];
assert.match(headerSource,/const home=document\.createElement\('button'\);\s*home\.type='button';/,'header shortcut must own its native accessible name');

// A delayed resize/building fit may be queued while inspecting, then fire
// after entering a paid placement/relocation. The world under the cursor must
// not jump to the automatically developed-city framing while editing.
{
  const callbacks=new Map();let next=0,clamps=0;
  const cam={width:1256,height:713,zoom:1.2,scrollX:-140,scrollY:-70,
    setZoom(z){this.zoom=z},centerOn(x,y){this.scrollX=x-this.width/2;this.scrollY=y-this.height/2}};
  const world={world:{tool:{mode:'inspect',buildingId:null}}};
  const scene={world,snapshot:{buildings:[{x:4,y:5,footprint:{w:1,h:1}},{x:6,y:4,footprint:{w:1,h:1}}],roads:[]},
    iso:{},tilePolygon(x,y){return [{x:x*32-32,y:y*16-16},{x:x*32+32,y:y*16+16}]},
    cameras:{main:cam},syncCameraBounds(){clamps++;return true},persistCamera(){}};
  let module;
  const C={phaserCity:{game:{scene:{getScene:()=>scene}}},register(_name,value){module=value}};
  const ctx=vm.createContext({window:{Codeopolis:C,visualViewport:{width:1280}},
    document:{querySelector:()=>({dataset:{view:'city'}})},innerWidth:1280,
    setTimeout(fn){callbacks.set(++next,fn);return next},clearTimeout(id){callbacks.delete(id)}});
  vm.runInContext(camera,ctx);
  const tick=()=>{const work=[...callbacks.values()];callbacks.clear();for(const fn of work)fn()};
  const state=()=>[cam.zoom,cam.scrollX,cam.scrollY];
  const before=state();
  module.scheduleResponsiveFit(scene);
  world.world.tool={mode:'building',buildingId:'park'};
  tick();
  assert.deepEqual(state(),before,'an already-queued responsive fit cannot reframe an active paid move');
  module.scheduleResponsiveFit(scene);tick();
  assert.deepEqual(state(),before,'resize during active placement preserves current framed position');
  assert.ok(clamps>=2,'bounds still clamp on resize during active placement');
  assert.equal(module.fitDeveloped(scene),true,'explicit user-requested fit remains available');
  assert.notDeepEqual(state(),before);
  cam.zoom=1.2;cam.scrollX=-140;cam.scrollY=-70;
  world.world.tool={mode:'inspect',buildingId:null};
  module.scheduleResponsiveFit(scene);tick();
  assert.notDeepEqual(state(),before,'after placement, ordinary responsive fit still runs');
  console.log('Desktop placement camera: queued resize fit respects active edit, explicit reset and after-place fit preserved');
}
