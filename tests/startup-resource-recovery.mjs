import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const phaser=fs.readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8');
const ionic=fs.readFileSync('src/platform/ionic-shell.js','utf8');
const modules=['R1ProductionAudit','ManualConstructionLoop','Phase44Diagnostics','BuildingRegistry','BuildingCatalogUI','ConceptResources','CodingRewardPipeline','MultiResourceEconomy','CurriculumDistricts','ResourceGatedBuildings','BuildingManagementUI','CityBuildingsUI','CityEditingUI','BuildingSpecializationUI','ConstructionQueueUI','CityServicesUI','PlanningOverlayUI','Phase1GuideUI','ConceptResourceUI','CurriculumDistrictUI','Phase44Assets','BuildingAssetSystem','PhaserCityScene','LivingCityCitizens','BuildingTierVisuals','AdjacencyVisuals','ServiceVisuals','SpecializationVisuals','CurriculumDistrictVisuals','PlacementController','RoadPlannerUI'];
function setup({permanent=false,kind='phaser'}={}){
  const nodes=[],requests=[],events=[],handlers={};
  const C={events:{emit:(name,data)=>events.push({event:name,...data}),on(){}},register(_,m){this.boot=m},get(){return {install(){}}}};
  for(const x of modules)C[x]={install(){}};
  const window={Codeopolis:C};
  const matches=(n,sel)=>{
    if(sel.startsWith('script[data-phase44-src='))return n.tag==='script'&&sel.includes(n.dataset.phase44Src);
    if(sel==='link[data-codeopolis-ionic]')return n.tag==='link'&&!!n.dataset.codeopolisIonic;
    if(sel==='script[data-codeopolis-ionic]')return n.tag==='script'&&!!n.dataset.codeopolisIonic;
    if(sel==='script[data-codeopolis-ionicons]')return n.tag==='script'&&!!n.dataset.codeopolisIonicons;
    return false;
  };
  const doc={readyState:'loading',body:{},addEventListener(n,f){handlers[n]=f},querySelector(s){return nodes.find(n=>!n.removed&&matches(n,s))||null},
    createElement(tag){return {tag,dataset:{},listeners:{},removed:false,addEventListener(k,f){(this.listeners[k]||=[]).push(f)},remove(){this.removed=true}}},
    head:{appendChild(n){nodes.push(n);const src=n.src||n.href;requests.push(src);const target=kind==='phaser'?/phaser\.min\.js/.test(src):/ionic\.esm\.js/.test(src);const count=requests.filter(x=>kind==='phaser'?/phaser\.min\.js/.test(x):/ionic\.esm\.js/.test(x)).length;
      queueMicrotask(()=>{const event=target&&(count===1||permanent)?'error':'load';if(kind==='phaser'&&target&&event==='load')window.Phaser={};n['on'+event]?.({type:event});for(const f of n.listeners[event]||[])f({type:event})});}}
  };
  const ctx=vm.createContext({window,document:doc,Date,console,matchMedia:()=>({matches:true}),MutationObserver:class{observe(){}},setTimeout:(f)=>{queueMicrotask(f);return 1},clearTimeout(){}});
  return {ctx,C,window,requests,nodes,events,handlers};
}
{
  const h=setup();vm.runInContext(phaser,h.ctx);
  const result=await h.C.boot.loadRuntime().then(()=>true,()=>false);
  assert.equal(result,true,'one transient Phaser script error must recover without reload');
  assert.equal(h.requests.filter(x=>/phaser\.min\.js/.test(x)).length,2);
  assert.equal(h.nodes.filter(x=>!x.removed&&/phaser\.min\.js/.test(x.src||'')).length,1);
  assert.ok(h.events.some(e=>e.stage==='retry'&&/phaser\.min\.js/.test(e.src)));
}
{
  const h=setup({permanent:true});vm.runInContext(phaser,h.ctx);
  assert.equal(await h.C.boot.loadRuntime().then(()=>true,()=>false),false);
  assert.equal(h.requests.filter(x=>/phaser\.min\.js/.test(x)).length,2,'Phaser persistent failure is bounded');
}
{
  const h=setup({kind:'ionic'});vm.runInContext(ionic,h.ctx);h.handlers.DOMContentLoaded();
  for(let i=0;i<10;i++)await Promise.resolve();
  assert.equal(h.requests.filter(x=>/ionic\.esm\.js/.test(x)).length,2,'one failed Ionic module must retry');
  assert.equal(h.nodes.filter(x=>!x.removed&&/ionic\.esm\.js/.test(x.src||'')).length,1,'no duplicate active module nodes');
  assert.ok(h.events.some(e=>e.event==='codeopolis:ionic-resource'&&e.stage==='retry'));
  assert.equal(h.C.ionicShell.resourceStatus().module.stage,'loaded');
  assert.equal(h.C.ionicShell.resourceStatus().module.attempt,2);
}
{
  const h=setup({kind:'ionic',permanent:true});vm.runInContext(ionic,h.ctx);h.handlers.DOMContentLoaded();
  for(let i=0;i<10;i++)await Promise.resolve();
  assert.equal(h.requests.filter(x=>/ionic\.esm\.js/.test(x)).length,2,'Ionic persistent failure must stop');
  assert.ok(h.events.some(e=>e.event==='codeopolis:ionic-resource'&&e.stage==='error'&&e.attempt===2));
  assert.equal(h.C.ionicShell.resourceStatus().module.stage,'error');
}
console.log('Transient Phaser and Ionic entry loads recover; persistent failures stay bounded with exact events.');

// Execute the actual inline startup controller with a simulated fatal module
// status, separate from the already-tested resource-loader retry count.
const html=fs.readFileSync('index.html','utf8');
const startup=html.match(/<script>\s*(\(function \(\) \{[\s\S]*?\}\)\(\);)\s*<\/script>/)[1];
function startupController(){
  let state='start',attempt=1,hydrated=false;
  const pending=[],status={textContent:'Opening Codeopolis…'},doc={dataset:{mobileStartup:'pending'}};
  const shell={dataset:{view:'city'},querySelector:()=>hydrated?{}:null};
  const window={Codeopolis:{ionicShell:{resourceStatus:()=>({module:{stage:state,attempt}})}}};
  const document={documentElement:doc,getElementById:id=>id==='mobileStartupStatus'?status:id==='codeopolisIonicShell'?shell:null};
  const ctx=vm.createContext({window,document,matchMedia:()=>({matches:true}),getComputedStyle:()=>({position:'fixed'}),setTimeout:(f,ms)=>{const t={f,ms};pending.push(t);return t},clearTimeout:t=>{t.cancelled=true}});
  vm.runInContext(startup,ctx);
  const tick=()=>{const t=pending.find(x=>!x.cancelled&&x.ms<12000);assert.ok(t);t.cancelled=true;t.f()};
  return {doc,status,tick,fail:()=>{state='error';attempt=2},recover:()=>{state='loaded';hydrated=true}};
}
{
  const h=startupController();
  assert.equal(h.doc.dataset.mobileStartup,'pending');
  h.fail();h.tick();
  assert.equal(h.doc.dataset.mobileStartup,'failed','exhausted Ionic entry should expose immediate recovery rather than waiting 12s');
  assert.match(h.status.textContent,/couldn.t load the mobile interface/i);
  assert.match(h.status.textContent,/reload/i);
  h.recover();h.tick();
  assert.equal(h.doc.dataset.mobileStartup,undefined,'real hydration still takes precedence over recovery screen');
}
