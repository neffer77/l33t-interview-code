import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const events={h:{},on(n,f){(this.h[n]??=[]).push(f)},emit(n,p){for(const f of this.h[n]||[])f(p)}};
const state={learningCity:{}};let purchased=0,placed=null,reviewed=null,saves=0,clears=0;
const world={canPlaceBuilding(){return{ok:true}},placeBuilding(id,x,y){placed={id,x,y};return{ok:true}},tile(x,y){return placed?.x===x&&placed?.y===y?{buildingId:placed.id,placedAt:placed.placedAt}:null},inventory(){return[]}};
let goalStatus={locked:null,canAcquire:true,owned:0};
const C={events,LearningCityLoop:{ensure:s=>s.learningCity||(s.learningCity={}),feedbackModel:()=>({})},CityLearningMapBeacon:{suggestedSite:()=>({x:4,y:5}),clear(){clears++}},BuildingRegistry:{status:()=>goalStatus,definition:()=>({id:'graph_lab',name:'Graph Lab'})},MultiResourceEconomy:{purchaseBuilding(){purchased++;return{ok:true}}},phaserCity:{game:{scene:{getScene:()=>({adapter:{snapshot:()=>({width:10,height:10,terrain:Array.from({length:10},()=>Array(10).fill('grass')),buildings:[],roads:[]})}})}},catalog:{open(tile,opts){reviewed={tile,...opts}},close(){}},learningNavigator:{render(){}}}};
const originalAcquire=function(id){purchased++;return id};C.BuildingCatalogUI=class{acquire(id){return originalAcquire(id)}};
const catalogAcquire=C.BuildingCatalogUI.prototype.acquire;
const ctx={window:{Codeopolis:C},console,setTimeout,persist(){saves++}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/progression/goal-completion-build-flow.js','utf8'),ctx);
const F=C.GoalCompletionBuildFlow;F.install(state,world);
assert.equal(C.BuildingCatalogUI.prototype.acquire,catalogAcquire,'completed goal must not wrap the normal priced acquisition and auto-place a blueprint');
const result={buildingId:'graph_lab',building:{id:'graph_lab',name:'Graph Lab'},contract:{requirements:[]},feedback:{},unlocked:false};
events.emit('learning-city:visible-consequence',result);
const ready=F.ready(state,'graph_lab');assert.equal(ready.buildingId,'graph_lab');assert.equal(ready.site,null,'a goal has no reserved or forced site');assert.equal(result.feedback.buildReady,true);assert.equal(result.feedback.percent,100);assert.equal(result.unlocked,true);
const built=F.buildNow(state,world,'graph_lab');assert.equal(built.ok,true);assert.equal(built.reviewing,true);
assert.deepEqual(JSON.parse(JSON.stringify(reviewed)),{tile:null,reviewId:'graph_lab'});assert.equal(purchased,0);assert.equal(placed,null);assert.equal(F.ready(state).buildingId,'graph_lab');
const receipt=[];events.on('learning-city:goal-built',e=>receipt.push(e));
placed={id:'graph_lab',x:1,y:2,placedAt:100};
events.emit('world:building-placed',placed);assert.equal(F.ready(state).buildingId,'graph_lab','automatic growth of same type does not consume goal');
for(const wrong of [{id:'graph_lab',x:1,y:2,placedAt:100,fromInventory:false},{id:'graph_lab',x:1,y:2,placedAt:100,fromInventory:true,moved:true},{id:'graph_lab',x:1,y:2,placedAt:101,fromInventory:true},{id:'other',x:1,y:2,placedAt:100,fromInventory:true}]){
  events.emit('placement:confirmed',wrong);assert.equal(F.ready(state).buildingId,'graph_lab');
}
events.emit('placement:confirmed',{...placed,fromInventory:true});assert.equal(F.ready(state),null);
assert.equal(receipt.length,1);assert.equal(receipt[0].site.x,1);assert.equal(receipt[0].site.y,2);assert.equal(receipt[0].placedAt,100);assert.ok(saves>0);assert.equal(clears,1);
events.emit('placement:confirmed',{...placed,fromInventory:true});assert.equal(receipt.length,1);
events.emit('learning-city:visible-consequence',{...result,feedback:{}});
state.learningCity.goal={buildingId:'another-project'};
placed={id:'graph_lab',x:2,y:3,placedAt:200};
events.emit('placement:confirmed',{...placed,fromInventory:true});
assert.equal(receipt.length,2);assert.equal(clears,1,'another pinned goal beacon remains');assert.equal(state.learningCity.goal.buildingId,'another-project');
goalStatus={locked:null,canAcquire:false,owned:0,economyCost:{money:100,resources:{}}};
C.MultiResourceEconomy.formatMissing=()=> '100 Coins';
const unfunded={...result,feedback:{},unlocked:true};events.emit('learning-city:visible-consequence',unfunded);
assert.equal(F.ready(state),null);assert.equal(unfunded.feedback.buildReady,false);assert.match(unfunded.feedback.detail,/100 Coins/);
console.log('Learning goal: review exact price, never auto-buy/place, unrelated growth/move/stale receipts ignored; actual matching paid plot clears once, generic unfunded goal not ready: OK');
// Completing a learning goal is not the same as being able to buy a farm.
let farmStatus={locked:'Requires Grid Engineering',canAcquire:false,owned:0};
let research={target:{name:'Grid Engineering'},step:{name:'Array Engineering'}};
ctx.windFarmResearch=()=>research;
C.BuildingRegistry.status=()=>farmStatus;
C.game={world,state};
vm.runInContext(fs.readFileSync('src/integration/city-payoff.js','utf8'),ctx);
const stock={id:'max-profit',title:'Best Time to Buy and Sell Stock'};
function finishFarm(){
  const result={buildingId:'solar',building:{id:'solar',name:'Wind Farm'},contract:{requirements:[]},feedback:{},windMaterials:{granted:12}};
  events.emit('learning:mastered',{challenge:stock,first:true});
  events.emit('coding:rewarded',{resourceId:'materials',granted:12});
  events.emit('learning-city:visible-consequence',result);
  return result;
}
const stillLocked=finishFarm();
assert.equal(F.ready(state,'solar'),null,'a Materials reward must not create a build-ready entry while Research is locked');
assert.equal(stillLocked.unlocked,false);
assert.equal(stillLocked.feedback.title,'Wind Farm Materials goal met');
assert.match(stillLocked.feedback.detail,/Grid Engineering.*Array Engineering/);
const materials=C.CityPayoff.summary().find(r=>r.key==='goal-met');
assert.equal(materials.text,stillLocked.feedback.title);
assert.equal(materials.detail,stillLocked.feedback.detail);
assert.equal(C.CityPayoff.summary().find(r=>r.key==='unlock'),undefined);
research=null;
C.MultiResourceEconomy.formatMissing=()=>'';
farmStatus={locked:null,canAcquire:false,owned:0};
assert.match(finishFarm().feedback.detail,/construction resources/i,'empty spendable wallet is not ready either');
assert.equal(F.ready(state,'solar'),null);
farmStatus={locked:null,canAcquire:true,owned:0};
assert.equal(finishFarm().unlocked,true);
assert.equal(F.ready(state,'solar').buildingId,'solar');
assert.equal(C.CityPayoff.summary().find(r=>r.key==='unlock').detail,'ready to place');
assert.equal(purchased,0,'neither completion state auto-buys');
// An already unlocked ordinary procurement receipt must not manufacture a
// learned blueprint or replace a different ready learning goal.
const oldReady=JSON.stringify(F.ready(state));
const procure={buildingId:'house',contract:{requirements:[]},purchaseFunding:{ready:true},feedback:{buildReady:false}};
events.emit('learning-city:visible-consequence',procure);
assert.equal(JSON.stringify(F.ready(state)),oldReady);
assert.equal(procure.feedback.buildReady,false);
