import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const fail=[];const ok=(v,m)=>{if(!v)fail.push(m)};
const C={events:{on(){},emit(){}},ConceptResources:{RESOURCE_DEFS:{research:{name:'Research'}}},MasteryBuildingGates:{missing:()=>({type:'mastery',id:'graphs',need:1,target:3,current:2,text:'Reach Competent mastery in graphs (2/3)'})},ResourceGatedBuildings:{status:()=>({locked:false,missing:[]})},BuildingRegistry:{status:()=>({def:{id:'graph_lab',name:'Graph Lab',district:'graphs'},locked:'Reach Competent mastery in graphs',owned:0,canAcquire:false,resourceGate:{missing:[]}}),catalog:()=>[]},AdaptiveChallengeSelector:{conceptCandidates:c=>[c.pattern,c.district].filter(Boolean),ranked:()=>[
 {challenge:{id:'array-fast',title:'Two Sum',pattern:'arrays',district:'arrays'},score:99,resourceId:'research',reasons:['high generic score']},
 {challenge:{id:'graph-fit',title:'Number of Islands',pattern:'graphs',district:'graphs'},score:72,resourceId:'research',reasons:['weak graph concept']}
],startChallenge:id=>(C.started=id,true)}};
const context=vm.createContext({window:{Codeopolis:C},Codeopolis:C,console,Date,Math,Number,Object,Array,Set,JSON,setTimeout:fn=>fn()});
vm.runInContext(fs.readFileSync('src/progression/learning-city-loop.js','utf8'),context);
const L=C.LearningCityLoop,state={},world={};
const c=L.contract(state,world,'graph_lab');
ok(c.next.type==='mastery','mastery evidence should remain the first city requirement');
ok(c.next.recommendation?.challenge?.id==='graph-fit','mastery-gated graph building must choose a graph mission even when another same-resource challenge scores higher');
ok(c.next.recommendation?.matchedConcept==='graphs','recommendation should record the concept matched to the city requirement');
const run=L.train(state,world,'graph_lab');
ok(run.ok&&C.started==='graph-fit','Train to unlock should launch the concept-specific mission');
if(fail.length){console.error('CONCEPT-SPECIFIC CITY MISSIONS FAILED');for(const f of fail)console.error(' - '+f);process.exit(1)}
console.log('Concept-specific city missions passed: city mastery requirements select matching concept challenges rather than generic same-resource work.');

const stock = {id:'stock',title:'Stock',district:'arrays'};
const other = {id:'other',title:'Another materials job',district:'arrays'};
const valid = {id:'valid',title:'Valid Parentheses'};
const solar = {id:'solar',name:'Wind Farm',district:'core'};
const stockState = {current:'valid',solved:[]};
let choices = [stock, other];
let available = new Set();
C.MasteryBuildingGates.missing = () => null;
C.BuildingRegistry.status = () => ({
  def:solar,locked:'Earn Materials',resourceGate:{missing:[{type:'earned',id:'materials',need:6,target:20}]}
});
C.AdaptiveChallengeSelector.ranked = () => choices.map(challenge=>({challenge,resourceId:'materials'}));
context.CHALLENGES = [valid, stock, other];
context.unlocked = c => available.has(c.id);
context.challengeUnlockRequirements = c => c === stock ? {age:1,previous:valid} : {age:1,previous:null};
context.selectChallenge = id => {stockState.current=id};
assert.equal(typeof L.catalogTraining, 'function', 'the Wind Farm needs an actual editor-eligible practice offer');
const blocked = L.catalogTraining(stockState, world, 'solar');
if (blocked.challenge || !blocked.reason.includes('Valid Parentheses')) throw Error('locked Stock needs a truthful prerequisite, not a runnable named action');
available = new Set(['other']);
if (L.catalogTraining(stockState, world, 'solar').challenge !== other) throw Error('use an actual selectable Materials candidate');
const stale = L.trainCatalog(stockState,world,'solar','stock');
if (stale.ok || stockState.current !== 'valid' || stockState.learningCity) throw Error('stale advertised job must not switch the draft or record any training');
available.add('stock');
const open = L.trainCatalog(stockState,world,'solar','stock');
if (!open.ok || stockState.current!=='stock' || stockState.learningCity.active?.catalogReturn!==true) throw Error('select the exact named challenge and remember the catalog origin');
choices = [];
if (L.catalogTraining(stockState,world,'solar')?.challenge) throw Error('no recommendation means no active named action');
console.log('Wind Farm training: actual editor eligibility, dynamic alternate, stale guard and exact named launch passed.');

// Keep a real award separate from unrelated requirements and available cash.
const liveGate={gate:{resourceId:'materials',minEarned:20},earned:14,
  missing:[{type:'earned',id:'materials',need:6,target:20},{type:'support',id:'research',need:3,target:8}]};
const priced=()=>({def:solar,locked:'Learning required',resourceGate:liveGate,economyCost:{resources:{materials:5}}});
C.BuildingRegistry.status=priced;
stockState.learningResources={balances:{materials:9}};
const rewarded=(id='stock',resourceId='materials',granted=4)=>({
  normalized:{challenge:{id},correct:true},entry:{resourceId,granted},granted
});
assert.equal(L.completeTraining(stockState,world,rewarded('other')),null,'another solve does not consume the named farm job');
assert.equal(L.completeTraining(stockState,world,{...rewarded(),normalized:{challenge:stock,correct:false}}),null,
  'a failed submission must not create a receipt');
liveGate.earned=18; liveGate.missing[0].need=2;
liveGate.missing[1].need=1; // Not Materials from this solve.
const finished=L.completeTraining(stockState,world,rewarded());
assert.equal(finished.windMaterials?.granted,4,'track the credited Materials, not summed requirement points');
assert.equal(L.completeTraining(stockState,world,rewarded()),null,'a duplicate completion has no active job');
assert.equal(stockState.learningCity.history.length,1);
const cold=JSON.parse(JSON.stringify(stockState));
let meter=L.windMaterialsProgress(cold,priced());
assert.equal(meter.granted,4);assert.equal(meter.earned,18);assert.equal(meter.target,20);
assert.equal(meter.balance,9);assert.equal(meter.cost,5);
cold.learningResources.balances.materials=3;
liveGate.earned=23;
meter=L.windMaterialsProgress(cold,priced());
assert.equal(meter.earned,23,'reopen recomputes the earned threshold from current game state');
assert.equal(meter.balance,3,'spent Materials change the wallet, not the earned threshold');
assert.equal(meter.granted,4,'the receipt is the original earned amount, not a new award');
assert.equal(L.windMaterialsProgress(cold,{...priced(),def:{id:'market'}}),null);
assert.equal(L.windMaterialsProgress({...cold,learningCity:{pending:{buildingId:'solar'}}},priced()),null,
  'legacy pending state cannot fabricate a Materials receipt');

liveGate.earned=14;liveGate.missing[0].need=6;choices=[stock];
for (const [resource,amount] of [['research',8],['materials',0]]){
  assert.equal(L.trainCatalog(stockState,world,'solar','stock').ok,true);
  const r=L.completeTraining(stockState,world,rewarded('stock',resource,amount));
  assert.equal(r.windMaterials.granted,0,'no new Materials credited');
}
assert.equal(L.train(stockState,world,'solar').ok,true);
assert.equal(L.completeTraining(stockState,world,rewarded()).windMaterials,undefined,'regular training stays generic');
console.log('Wind Farm Materials receipt: exact award, live earned threshold, separate wallet, zero/replay and reload: OK');

const wallet = {current:'valid',solved:[],learningResources:{balances:{materials:2},capacity:{materials:250}}};
let card = {def:solar,locked:'Requires Grid Engineering',resourceGate:{missing:[]},economyCost:{resources:{materials:5}}};
C.BuildingRegistry.status=()=>card;
choices=[stock,other];
available=new Set(['stock','other']);
context.selectChallenge=id=>{wallet.current=id};
const spend=L.windMaterialsNeed(wallet,card);
assert.equal(spend.remaining,3,'quote the gap in spendable Materials, even though the lifetime-earned gate is met');
let offered=L.catalogTraining(wallet,world,'solar');
assert.equal(offered.challenge,stock);
assert.equal(offered.alternatives[0],other,'a second eligible Materials job is a real alternative, not a hard-coded prerequisite');
wallet.worldOriginMissions={active:{id:'another-job'}};
assert.match(L.catalogTraining(wallet,world,'solar').reason,/Finish your active city job/);
delete wallet.worldOriginMissions;

C.CodingRewardPipeline={evaluate:({challenge})=>({amount:challenge.id==='stock'?0:5,resourceId:'materials'})};
offered=L.catalogTraining(wallet,world,'solar');
assert.equal(offered.challenge,other,'do not recommend a currently payout-blocked replay');
assert.equal(L.trainCatalog(wallet,world,'solar','stock').ok,false,'a stale button cannot launch a no-payout job');
C.CodingRewardPipeline.evaluate=()=>({amount:5,resourceId:'materials'});
const chosen=L.trainCatalog(wallet,world,'solar','other',{x:3,y:4});
assert.equal(chosen.ok,true);
assert.equal(wallet.learningCity.active.manualReturn,true);
assert.equal(wallet.learningCity.active.projectTile.x,3);
const completed=L.completeTraining(wallet,world,rewarded('other'));
assert.equal(completed.returnPending,true,'grading does not automatically leave Code or open the project');
let reopened=null;
C.ionicShell={go:view=>{C.view=view}};
C.phaserCity={catalog:{open:(tile,options)=>{reopened={tile,options}}}};
world.inside=(x,y)=>x===3&&y===4;
assert.equal(L.returnWindFarm(wallet,world),true);
assert.equal(reopened.options.reviewId,'solar');
assert.equal(reopened.tile.x,3);
assert.equal(C.view,'city');
assert.equal(completed.returnPending,false);
assert.equal(L.returnWindFarm(wallet,world),false,'a consumed return cannot run twice');
wallet.learningResources.balances.materials=5;
assert.equal(L.catalogTraining(wallet,world,'solar'),null,'no Materials button when the wallet and earned gate are funded even if Research is locked');
console.log('Wind Farm spendable gap, valid alternative, explicit same project return and funded state: OK');

// Generic catalog jobs must use the real editor gate rather than the wider
// recommendation pool; a pending crisis is not the building's job.
const meeting={id:'meeting-rooms',title:'Meeting Rooms',district:'arrays'};
const tower={def:{id:'foundry',name:'Algorithm Tower',district:'arrays'},locked:'Age 2',resourceGate:{missing:[{type:'earned',id:'materials',need:4,target:44}]}};
const city={current:'valid',solved:[],attempts:{valid:'original',stock:'old crisis'},learningResources:{balances:{materials:40},capacity:{materials:250}},cityCrises:{active:{id:'crisis-1',challengeId:'stock',title:'Supply Chain Breakdown',icon:'⚠️',origin:{id:'house'}}},worldOriginMissions:{active:{source:'crisis',crisisId:'crisis-1',challengeId:'stock'}}};
C.BuildingRegistry.status=()=>tower;context.CHALLENGES=[valid,stock,other,meeting];available=new Set(['stock','other']);choices=[meeting,stock,other];
context.selectChallenge=id=>{city.current=id};
assert.equal(L.catalogTraining(city,world,'foundry')?.challenge?.id,'stock','generic catalog offers an actually selectable alternative, not locked Meeting Rooms');
assert.equal(L.trainCatalog(city,world,'foundry','meeting-rooms').ok,false,'stale/locked recommendation must not launch or mutate intent');
assert.equal(city.current,'valid');assert.equal(city.learningCity,undefined);
assert.equal(L.trainCatalog(city,world,'foundry','other',{x:3,y:4}).ok,true);
assert.equal(city.current,'other');assert.equal(city.learningCity.active.buildingId,'foundry');
assert.deepEqual(city.attempts,{valid:'original',stock:'old crisis'});
assert.equal(city.worldOriginMissions.active.crisisId,'crisis-1');
assert.equal(L.completeTraining(city,world,rewarded('stock')),null,'unrelated solve does not complete catalog intent');
L.pauseCatalog(city);
assert.equal(L.completeTraining(city,world,rewarded('other')),null,'ordinary same-ID solve after leaving training does not complete catalog intent');
assert.equal(L.trainCatalog(city,world,'foundry','other',{x:3,y:4}).ok,true,'resume exact catalog draft');
const catalogDone=L.completeTraining(city,world,rewarded('other'));
assert.equal(catalogDone.returnPending,true);
assert.equal(catalogDone.buildingId,'foundry');
assert.equal(catalogDone.unlocked,false,'age gate remains even after completion');
assert.equal(L.returnCatalog(city,world),true);
assert.equal(reopened.options.reviewId,'foundry');
assert.equal(reopened.tile.x,3);
assert.equal(city.cityCrises.active.id,'crisis-1');
console.log('Generic training: eligible exact task, separate crisis and practice, original card and remaining gates: OK');
const oldCity={...city,current:'valid',learningCity:{active:{buildingId:'foundry',challengeId:'meeting-rooms'}},
  worldOriginMissions:{active:{source:'crisis',crisisId:'crisis-1',challengeId:'stock'}}};
assert.equal(L.catalogTraining(oldCity,world,'foundry')?.challenge?.id,'stock',
  'old impossible training cannot block a real eligible project forever');
console.log('Legacy inaccessible training is recoverable without touching the saved draft: OK');

// The Age curriculum recommends Materials at this stage, but the editor
// genuinely has the two Trade questions open. A Trade-gated building
// should be able to offer them without bypassing any editor unlock.
const tradeA={id:'two-sum',title:'Two Sum',district:'hash'},tradeB={id:'valid-parens',title:'Valid Parentheses',district:'structures'};
const marketCity={current:'two-sum',solved:['two-sum'],learningResources:{balances:{trade:9},capacity:{trade:250}}};
C.BuildingRegistry.status=()=>({def:{id:'market',name:'Hash Market'},locked:'Earn Trade',resourceGate:{missing:[{type:'earned',id:'trade',need:15,target:24}]}});
C.AdaptiveChallengeSelector.ranked=(_s,_w,opts)=>opts?.ignoreAgePool?[
  {challenge:tradeB,resourceId:'trade'}, {challenge:tradeA,resourceId:'trade'}, {challenge:meeting,resourceId:'materials'}
]:[{challenge:meeting,resourceId:'materials'}];
context.CHALLENGES=[tradeA,tradeB,meeting];available=new Set(['two-sum','valid-parens']);
C.CodingRewardPipeline.evaluate=({challenge})=>({resourceId:challenge===meeting?'materials':'trade',amount:challenge===tradeB?11:4});
const actualTrade=L.catalogTraining(marketCity,world,'market');
assert.equal(actualTrade?.challenge?.id,'valid-parens','use an available paying editor job outside the current suggested curriculum pool');
assert.equal(actualTrade.alternatives[0].id,'two-sum');
assert.equal(L.trainCatalog(marketCity,world,'market','meeting-rooms').ok,false);
console.log('Catalog resources: real editor-gated eligible choices outside recommendation pool: OK');
C.CodingRewardPipeline.evaluate=()=>({resourceId:'trade',amount:0});
const noPaying=L.catalogTraining(marketCity,world,'market');
assert.equal(noPaying.challenge,undefined,'an unlocked but non-paying replay is not a resource job');
assert.match(noPaying.reason,/No eligible coding job/);

// Ordinary unlocked construction is not a learning unlock. Offer only
// actually missing spendable resources, and never create a purchase receipt.
const home={def:{id:'house',name:'Housing Block'},locked:null,owned:0,affordable:false,
  economyCost:{money:99,resources:{materials:3,trade:2}},missing:{resources:{materials:2,trade:1}}};
const funding={current:'valid',solved:[],attempts:{valid:'unchanged'},learningResources:{balances:{materials:1,trade:1},capacity:{materials:250,trade:250}},learningCity:{goal:{buildingId:'unrelated'},history:[]}};
C.BuildingRegistry.status=()=>home;
C.ConceptResources.RESOURCE_DEFS={materials:{name:'Materials'},trade:{name:'Trade'}};
C.AdaptiveChallengeSelector.ranked=()=>[{challenge:tradeB,resourceId:'trade'},{challenge:tradeA,resourceId:'trade'}];
context.CHALLENGES=[tradeA,tradeB];available=new Set(['two-sum','valid-parens']);
C.CodingRewardPipeline.evaluate=({challenge})=>({resourceId:'trade',amount:challenge===tradeB?4:0});
context.selectChallenge=id=>{funding.current=id};
const offer=L.catalogTraining(funding,world,'house');
assert.equal(offer?.challenge?.id,'valid-parens','unlocked but unaffordable ordinary house must advertise an eligible actual shortfall');
assert.equal(offer.requirement.id,'trade','skip a missing resource with no eligible job');
assert.equal(offer.requirement.purchaseFunding,true);
assert.equal(offer.requirement.need,1);
assert.equal(L.trainCatalog(funding,world,'house','two-sum').ok,false);
assert.equal(funding.current,'valid');
assert.equal(L.trainCatalog(funding,world,'house','valid-parens',{x:3,y:4}).ok,true);
assert.equal(funding.learningCity.goal.buildingId,'unrelated','do not replace independent pinned mastery goal');
assert.equal(funding.learningCity.active.requirement.purchaseFunding,true);
assert.equal(funding.learningCity.active.requirement.need,1);
assert.deepEqual(funding.attempts,{valid:'unchanged'});
L.pauseCatalog(funding);
assert.equal(L.completeTraining(funding,world,rewarded('valid-parens','trade',4)),null);
assert.equal(L.trainCatalog(funding,world,'house','valid-parens',{x:3,y:4}).ok,true);
funding.learningResources.balances.trade=5;home.missing={resources:{materials:2}};
const done=L.completeTraining(funding,world,rewarded('valid-parens','trade',4));
assert.equal(done.purchaseFunding.granted,4);assert.equal(done.purchaseFunding.resourceId,'trade');
assert.equal(done.purchaseFunding.ready,false);assert.equal(done.purchaseFunding.missing.resources.materials,2);
assert.equal(done.unlocked,false);assert.equal(done.returnPending,true);assert.equal(done.feedback.buildReady,false);
assert.equal(L.completeTraining(funding,world,rewarded('valid-parens','trade',4)),null);
assert.equal(L.returnCatalog(funding,world),true);assert.equal(reopened.options.reviewId,'house');assert.equal(reopened.tile.x,3);
home.owned=1;assert.equal(L.catalogTraining(funding,world,'house'),null);
home.owned=0;home.affordable=true;assert.equal(L.catalogTraining(funding,world,'house'),null);
home.affordable=false;home.locked='Requires research';assert.equal(L.catalogTraining(funding,world,'house'),null);
console.log('Ordinary purchase funding: real quote, eligible resource, exact cancellation/return, partial and no fake unlock: OK');

// Coins use the actual canonical first/Daily Quest payout, not the
// concept-resource multiplier or speculative achievement bonuses.
const coinCard={def:{id:'house',name:'Housing Block'},locked:null,owned:0,affordable:false,
  economyCost:{money:99,resources:{materials:3,trade:2}},missing:{money:98,resources:{}}};
const firstCoin={id:'new-coin',title:'New coin job',money:40,district:'arrays'};
const oldCoin={id:'old-coin',title:'Old coin job',money:120,district:'hash'};
const blockedCoin={id:'blocked-coin',title:'Blocked job',money:200,district:'arrays'};
const coinState={current:'valid',money:1,solved:['old-coin'],daily:{date:new Date().toISOString().slice(0,10),progress:0,target:2,completed:false},attempts:{valid:'keep'},learningCity:{goal:{buildingId:'unrelated'},history:[]}};
C.BuildingRegistry.status=()=>coinCard;
context.CHALLENGES=[firstCoin,oldCoin,blockedCoin];available=new Set(context.CHALLENGES.map(c=>c.id));
C.AdaptiveChallengeSelector.ranked=()=>context.CHALLENGES.map(challenge=>({challenge,resourceId:'materials'}));
C.CodingRewardPipeline.evaluate=({challenge})=>({resourceId:'materials',amount:6,progressionEligible:challenge!==blockedCoin,antiGrind:{progressionBlocked:challenge===blockedCoin}});
context.selectChallenge=id=>{coinState.current=id};
let coinOffer=L.catalogTraining(coinState,world,'house');
assert.equal(coinOffer?.challenge?.id,'new-coin','unfunded ordinary coin quote has a real paying first problem');
assert.equal(coinOffer.requirement.id,'coins');assert.equal(coinOffer.requirement.need,98);
assert.equal(coinOffer.alternatives.length,0,'repeat with no direct coins and blocked job are not offered');
assert.deepEqual(JSON.parse(JSON.stringify(coinOffer.coinPayouts['new-coin'])),{base:40,daily:0,total:40});
assert.equal(L.trainCatalog(coinState,world,'house','old-coin').ok,false);
assert.equal(L.trainCatalog(coinState,world,'house','new-coin',{x:3,y:4}).ok,true);
coinState.money=41;coinCard.missing={money:58,resources:{}};
const coinResult=L.completeTraining(coinState,world,{...rewarded('new-coin','materials',6),coinPayout:{base:40,daily:0,total:40}});
assert.equal(coinResult.purchaseFunding.resourceId,'coins');assert.equal(coinResult.purchaseFunding.granted,40);
assert.equal(coinResult.purchaseFunding.ready,false);assert.equal(coinResult.purchaseFunding.missing.money,58);
assert.equal(coinResult.unlocked,false);assert.equal(coinState.money,41,'receipt never creates coin credit');
assert.equal(L.returnCatalog(coinState,world),true);assert.equal(reopened.options.reviewId,'house');
coinState.solved.push('new-coin');coinOffer=L.catalogTraining(coinState,world,'house');
assert.match(coinOffer.reason,/No eligible paying Coin job/);
coinState.daily.progress=1;coinState.assemblyEditorSources={'old-coin':'copied'};
coinOffer=L.catalogTraining(coinState,world,'house');
assert.equal(coinOffer.challenge.id,'new-coin','unassisted review completing an unpaid daily quest can pay');
assert.deepEqual(JSON.parse(JSON.stringify(coinOffer.coinPayouts['new-coin'])),{base:0,daily:150,total:150});
assert.equal(coinOffer.alternatives.length,0,'copied-source replay is practice only');
coinState.daily.completed=true;assert.match(L.catalogTraining(coinState,world,'house').reason,/No eligible paying Coin job/);
console.log('Ordinary Coin funding: exact first payout, eligible once-only Daily Quest review, blocked/copy/no-paying rejection and partial receipt: OK');

const windCoin={def:solar,locked:null,owned:0,affordable:false,economyCost:{money:198,resources:{materials:5}},missing:{money:120,resources:{}},resourceGate:{missing:[]}};
C.BuildingRegistry.status=()=>windCoin;
coinState.solved=['old-coin'];coinState.learningResources={balances:{materials:5},capacity:{materials:250}};
assert.equal(L.catalogTraining(coinState,world,'solar').requirement.id,'coins','fully researched and Materials-funded Wind Farm can earn missing Coins');
windCoin.locked='Requires Grid Engineering';
assert.equal(L.catalogTraining(coinState,world,'solar'),null,'research-gated farm must not claim a Coin-only path');
windCoin.locked=null;coinState.learningResources.balances.materials=2;windCoin.missing.resources={materials:3};
assert.equal(L.catalogTraining(coinState,world,'solar').requirement.id,'materials','existing Wind Farm Materials path remains first');
// Passive income can fund a parked quote before its chosen Python job.
// A successful explicit purchase retires only that exact project; its
// ordinary draft and genuine prior receipt remain intact.
const parked={current:'old-coin',attempts:{'old-coin':'keep draft'},learningCity:{
  active:{catalogReturn:true,buildingId:'house',challengeId:'old-coin',requirement:{purchaseFunding:true}},
  pending:{buildingId:'house',purchaseFunding:{resourceId:'coins',granted:40},returnPending:true},
  goal:{buildingId:'unrelated'}}};
assert.equal(L.cancelPurchaseFunding(parked,'park'),false);
assert.equal(parked.learningCity.active.buildingId,'house');
assert.equal(L.cancelPurchaseFunding(parked,'house'),true);
assert.equal(parked.learningCity.active,null);assert.equal(parked.learningCity.pending.returnPending,false);
assert.equal(parked.learningCity.pending.purchaseFunding.granted,40);
assert.deepEqual(parked.attempts,{'old-coin':'keep draft'});assert.equal(parked.learningCity.goal.buildingId,'unrelated');
assert.equal(L.cancelPurchaseFunding(parked,'house'),false);
// Exercise the actual catalog acquire method: failed payment or an unrelated
// successful purchase cannot retire the parked project's exact intent.
vm.runInContext(fs.readFileSync('src/civilization/building-catalog-ui.js','utf8'),context);
const acquireState={attempts:{'old-coin':'keep draft'},learningCity:{active:{catalogReturn:true,buildingId:'house',challengeId:'old-coin',requirement:{purchaseFunding:true}},goal:{buildingId:'other'}}};
const acquireUI=Object.create(C.BuildingCatalogUI.prototype);acquireUI.state=acquireState;acquireUI.world=world;
const placedIntent=[];acquireUI.beginPlacement=id=>(placedIntent.push(id),true);acquireUI.notify=()=>{};
let canPay=false;
C.BuildingRegistry.status=()=>({locked:null,owned:0});
C.MultiResourceEconomy={purchaseBuilding:()=>({ok:canPay})};
assert.equal(acquireUI.acquire('house'),false);assert.equal(acquireState.learningCity.active.buildingId,'house');
assert.deepEqual(placedIntent,[]);
canPay=true;
assert.equal(acquireUI.acquire('park'),true);assert.equal(acquireState.learningCity.active.buildingId,'house');
assert.equal(acquireUI.acquire('house'),true);assert.equal(acquireState.learningCity.active,null);
assert.deepEqual(placedIntent,['park','house']);assert.deepEqual(acquireState.attempts,{'old-coin':'keep draft'});
