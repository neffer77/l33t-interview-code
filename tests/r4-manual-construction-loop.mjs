import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';const events=[];const C={events:{emit:(e,p)=>events.push([e,p]),on(){}},phaserCity:null};const context={window:{Codeopolis:C},document:undefined,setTimeout,Date};vm.createContext(context);vm.runInContext(fs.readFileSync('src/civilization/manual-construction-loop.js','utf8'),context);const state={xp:0,solved:[],history:[],buildings:['camp'],population:12,happiness:72,world:{tiles:{'5,3':{buildingId:'camp'},'1,4':{road:true}},stats:{roadsBuilt:1,buildingsPlaced:1}}};const world={world:state.world,placedBuildings:()=>Object.entries(state.world.tiles).filter(([,t])=>t.buildingId).map(([k,t])=>({id:t.buildingId,x:+k.split(',')[0],y:+k.split(',')[1]})),roadTiles:()=>Object.entries(state.world.tiles).filter(([,t])=>t.road).map(([k])=>({x:+k.split(',')[0],y:+k.split(',')[1]}))};assert.equal(C.ManualConstructionLoop.virgin(state),true);assert.equal(C.ManualConstructionLoop.clearStarter(state,world),true);assert.equal(state.population,0);assert.equal(Array.isArray(state.buildings),true);assert.equal(state.buildings.length,0);assert.equal(Object.keys(state.world.tiles).length,0);assert.equal(state.r4Construction.manualStart,true);state.r4Construction.pendingMission=true;assert.equal(C.ManualConstructionLoop.onResource(state),true);assert.equal(state.r4Construction.stage,'build');assert.equal(state.r4Construction.resourceEarned,true);assert.ok(events.some(([e])=>e==='r4:empty-land-ready'));const p6=fs.readFileSync('src/civilization/playable-settlement-bootstrap.js','utf8');assert.match(p6,/r4Construction\?\.manualStart/);const boot=fs.readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8');assert.match(boot,/R4_URL='src\/civilization\/manual-construction-loop\.js'/);assert.match(boot,/ManualConstructionLoop\.install\(state,world\)/);console.log('R4 manual SimCity construction loop: ok');

const eventPayload = {source:'judge',amount:9};
const earned = {r4Construction:{manualStart:true, pendingMission:true, stage:'solve'}, learningResources:{balances:{trade:9, materials:0}}};
const grants = [];
C.BuildingRegistry = {definition:(_world, id)=>({id})};
C.MultiResourceEconomy = {buildCost:({id})=>({money:100,resources:{materials:id==='park'?4:3,trade:2}})};
C.ConceptResources = {
  balances: data => ({...data.learningResources.balances}),
  award(data, request) {
    grants.push(request);
    const {resourceId, amount} = request.rewardOverride;
    data.learningResources.balances[resourceId] = (data.learningResources.balances[resourceId] || 0) + amount;
    // A nested resource event must not grant the kit a second time.
    C.ManualConstructionLoop.onResource(data,{source:request.source,amount},world);
    return {amount};
  },
};
assert.equal(C.ManualConstructionLoop.onResource(earned,eventPayload,world),true);
assert.equal(earned.learningResources.balances.materials,4,'the first real win must fund either starter choice');
assert.equal(earned.learningResources.balances.trade,9,'existing resources are not topped up unnecessarily');
assert.equal(grants.length,1);
assert.equal(C.ManualConstructionLoop.onResource(earned,eventPayload,world),false);
assert.equal(grants.length,1,'replayed reward must not grant a second kit');
const zero = {r4Construction:{manualStart:true,pendingMission:true,stage:'solve'},learningResources:{balances:{}}};
assert.equal(C.ManualConstructionLoop.onResource(zero,{source:'judge',amount:0},world),false);
assert.equal(zero.r4Construction.stage,'solve','zero resources cannot finish the first job');

const neighborhood = C.ManualConstructionLoop.neighborhoodContract;
const city = {r4Construction:{manualStart:true,starterSuppliesIssued:true},solved:['two-sum']};
const field = buildings => ({placedBuildings:()=>buildings});
const house = neighborhood?.(city, field([{id:'house',x:6,y:3}]));
assert.equal(house?.buildingId,'house','a genuinely earned housing block offers a follow-on job');
assert.equal(house.x,6);
assert.equal(house.y,3);
assert.equal(house.challengeId,'valid-parens');
const park = neighborhood(city, field([{id:'park',x:1,y:8}]));
assert.equal(park.buildingId,'park');
assert.notEqual(park.title,house.title);
assert.notEqual(park.accent,house.accent);
assert.equal(park.challengeId,house.challengeId,'both locations preserve the scored curriculum sequence');
assert.equal(neighborhood(city,field([])),null,'a removed building has no job');
assert.equal(neighborhood(city,field([{id:'market'}])),null,'other buildings do not become starter job sites');
assert.equal(neighborhood({...city,r4Construction:{manualStart:true}},field([{id:'park',x:1,y:8}])),null,'a fixture or legacy synthetic award does not show this prompt');
assert.equal(neighborhood({...city,solved:[]},field([{id:'house',x:6,y:3}])),null,'a real first solve is a prerequisite');
assert.equal(neighborhood({...city,solved:['two-sum','valid-parens']},field([{id:'house',x:6,y:3}])),null,'the optional job ends after the next scored pass');
console.log('R4 voluntary neighborhood job: ok');

const flow = C.ManualConstructionLoop;
const housePlot = {id:'house',x:6,y:3,tile:{buildingId:'house',placedAt:1234}};
const originalPlot = field([housePlot]);
const starterPreview = {r4Construction:{manualStart:true,stage:'build',starterSuppliesIssued:true},solved:['two-sum']};
const emptyCity = field([]);
const untouched = JSON.stringify(starterPreview);
const housePreview = flow.starterNeighborhoodPreview(starterPreview,emptyCity,'house');
const parkPreview = flow.starterNeighborhoodPreview(starterPreview,emptyCity,'park');
assert.equal(housePreview.target,'address records');
assert.equal(parkPreview.target,'park route signs');
assert.equal(housePreview.challengeId,'valid-parens');
assert.equal(parkPreview.challengeId,housePreview.challengeId);
assert.equal(housePreview.challengeTitle,'Valid Parentheses');
assert.equal(JSON.stringify(starterPreview),untouched,'a preview must not create a job, pay, or change the save');
assert.equal(flow.starterNeighborhoodPreview(starterPreview,emptyCity,'market'),null);
assert.equal(flow.starterNeighborhoodPreview(starterPreview,originalPlot,'house'),null);
assert.equal(flow.starterNeighborhoodPreview({...starterPreview,solved:['two-sum','valid-parens']},emptyCity,'park'),null);
assert.equal(flow.starterNeighborhoodPreview({...starterPreview,solved:[]},emptyCity,'park'),null);
assert.equal(flow.starterNeighborhoodPreview({...starterPreview,solved:[],r4Construction:{...starterPreview.r4Construction,starterAssisted:true}},emptyCity,'park').target,parkPreview.target);

const localCity = {r4Construction:{manualStart:true,starterSuppliesIssued:true},solved:['two-sum'],current:'two-sum'};
context.selectChallenge = id => { localCity.current = id; };
assert.equal(flow.launchNeighborhoodJob(localCity,field([housePlot])),true);
assert.equal(localCity.current,'valid-parens');
assert.equal(flow.activeJobBrief(localCity,originalPlot,'valid-parens'),'Check the bracket pairs in the new address records.');
assert.equal(flow.activeJobBrief(localCity,originalPlot,'max-profit'),null,'another mission cannot reuse the brief');
assert.equal(flow.activeJobBrief(localCity,field([{...housePlot,tile:{placedAt:2345}}]),'valid-parens'),null,'a rebuilt site cannot reuse the brief');
assert.equal(flow.activeJobBrief(localCity,field([]),'valid-parens'),null,'a removed plot cannot supply a brief');
const parkPlot = {id:'park',x:1,y:8,tile:{buildingId:'park',placedAt:3456}};
const parkBriefState = {r4Construction:{manualStart:true,starterSuppliesIssued:true,neighborhoodJob:{
  buildingId:'park',x:1,y:8,placedAt:3456,challengeId:'valid-parens'}},current:'valid-parens',solved:['two-sum']};
assert.equal(flow.activeJobBrief(parkBriefState,field([parkPlot]),'valid-parens'),'Check the bracket pairs in the park route signs.');

assert.equal(flow.neighborhoodWin?.(localCity,field([housePlot]),{first:true,challenge:{id:'valid-parens'}}) ?? null,null,'the challenge must actually be in the scored solved ledger');
localCity.solved.push('valid-parens');
assert.equal(flow.activeJobBrief(localCity,originalPlot,'valid-parens'),null,'a solved job no longer shows a briefing');
const judgedWin = {first:true,challenge:{id:'valid-parens'}};
assert.equal(flow.neighborhoodWin?.(localCity,field([housePlot]),judgedWin)?.buildingId,'house','the first real local pass should return to the exact job site');
assert.equal(flow.neighborhoodWin(localCity,field([housePlot]),judgedWin).confirmation,'Address records checked');
assert.equal(flow.neighborhoodWin(localCity,field([housePlot]),{...judgedWin,first:false}),null,'a repeat should use normal reward actions');
assert.equal(flow.neighborhoodWin(localCity,field([housePlot]),{first:true,challenge:{id:'binary-search'}}),null);
assert.equal(flow.neighborhoodWin(localCity,field([{id:'house',x:6,y:4}]),judgedWin),null,'do not misattribute a job to another house');
const ordinaryCity = {...localCity,r4Construction:{manualStart:true,starterSuppliesIssued:true}};
assert.equal(flow.neighborhoodWin(ordinaryCity,field([housePlot]),judgedWin),null,'a normal solve that did not start from the map has no plot return');
let picked=null;
C.ionicShell={go:view=>assert.equal(view,'city')};
const map = {...field([housePlot]),select:(x,y)=>{picked=[x,y];}};
const target=flow.neighborhoodWin(localCity,map,judgedWin);
assert.equal(flow.returnToNeighborhood(localCity,{...map,placedBuildings:()=>[]},target),null,'a demolished site is rechecked on click');
assert.equal(picked,null);
assert.equal(flow.returnToNeighborhood(localCity,map,target)?.confirmation,'Address records checked');
assert.deepEqual(picked,[6,3]);
assert.equal(localCity.r4Construction.neighborhoodJob,undefined,'an acknowledged job does not linger in the save');
assert.equal(flow.completedNeighborhoodJob?.(localCity,originalPlot,housePlot),'Address records checked','the original plot keeps the completed job after return');
const recalled = JSON.parse(JSON.stringify(localCity));
assert.equal(flow.completedNeighborhoodJob(recalled,originalPlot,housePlot),'Address records checked','the completion survives save/reload');
const stackLessonSave=fromAssemble=>{
  const city=JSON.parse(JSON.stringify(recalled));
  delete city.r4Construction.neighborhoodCompletion;
  city.r4Construction.neighborhoodJob={buildingId:'house',x:6,y:3,placedAt:1234,challengeId:'valid-parens'};
  // A copied board reports assisted on the typed submission, but lacks fromAssemble.
  flow.neighborhoodWin(city,originalPlot,{...judgedWin,assisted:true,fromAssemble});
  return JSON.parse(JSON.stringify(city));
};
const directStack=stackLessonSave(true),copiedStack=stackLessonSave(false);
assert.equal(flow.completedStackLesson?.(directStack,originalPlot,housePlot),true,'first direct Assemble stores eligibility on the exact receipt');
assert.equal(flow.completedStackLesson(directStack,field([{...housePlot,tile:{buildingId:'house',placedAt:5678}}]),housePlot),false,'a replacement plot cannot inherit the lesson');
assert.equal(flow.completedStackLesson(directStack,originalPlot,parkPlot),false,'an unrelated plot cannot get the lesson');
assert.equal(flow.completedStackLesson(copiedStack,originalPlot,housePlot),false,'copied code submitted through Write Python is not direct Assemble');
assert.equal(flow.completedStackLesson(recalled,originalPlot,housePlot),false,'older or typed receipts do not infer source mode');

assert.equal(flow.completedNeighborhoodJob(ordinaryCity,originalPlot,housePlot),null,'a normal solve away from the plot does not create a completion');
const replaced = {...housePlot,tile:{buildingId:'house',placedAt:5678}};
assert.equal(flow.completedNeighborhoodJob(recalled,field([replaced]),replaced),null,'a replacement on the same tile has a new placement');
assert.equal(flow.completedNeighborhoodJob(recalled,field([]),housePlot),null,'a demolished plot cannot show old work');
context.CHALLENGES=[{id:'valid-parens',title:'Valid Parentheses'},{id:'max-profit',title:'Best Time to Buy and Sell Stock'}];
context.unlocked=()=>true;
assert.equal(flow.nextNeighborhoodJob?.(recalled,originalPlot,housePlot)?.id,'max-profit','the completed plot should offer the next existing job');
assert.equal(flow.nextNeighborhoodJob(ordinaryCity,originalPlot,housePlot),null,'an off-map solve has no plot shortcut');
assert.equal(flow.nextNeighborhoodJob(recalled,field([replaced]),replaced),null,'a replacement has no shortcut');
context.unlocked=()=>false;
assert.equal(flow.nextNeighborhoodJob(recalled,originalPlot,housePlot),null,'locked jobs cannot appear in the shortcut');
context.unlocked=()=>true;
const recalledBeforeDepot = JSON.parse(JSON.stringify(recalled));
context.selectChallenge=id=>{recalled.current=id};
assert.equal(flow.launchNextNeighborhoodJob(recalled,originalPlot,housePlot,'valid-parens'),false,'a stale action cannot launch a different job');
assert.equal(flow.launchNextNeighborhoodJob(recalled,originalPlot,housePlot,'max-profit'),true);
assert.equal(recalled.current,'max-profit');
assert.match(flow.activeJobBrief?.(recalled,originalPlot,'max-profit')||'',/Help the depot plan/,'The assembled Stock job explains its actual depot work');
assert.equal(flow.activeJobBrief?.(recalled,field([replaced]),'max-profit'),null,'A different physical plot cannot supply an Assemble briefing');
assert.equal(flow.activeJobBrief?.({...recalled,current:'binary-search'},originalPlot,'max-profit'),null,'No stale briefing on another Code mission');
const depotWin = {first:true,challenge:{id:'max-profit'}};
const depotSave = JSON.parse(JSON.stringify(recalled));
assert.equal(flow.neighborhoodWin(depotSave,originalPlot,depotWin),null,'no plot return before the real solved ledger records the pass');
depotSave.solved.push('max-profit');
const depotTarget = flow.neighborhoodWin(depotSave,originalPlot,depotWin);
assert.equal(depotTarget?.confirmation,'Depot supply prices checked','the first real map-started follow-on pass returns to its original plot after reload');
assert.equal(flow.neighborhoodWin(depotSave,originalPlot,{...depotWin,first:false}),null,'a repeat does not get a return');
assert.equal(flow.neighborhoodWin(depotSave,field([replaced]),depotWin),null,'a rebuilt plot cannot receive completed work');
assert.equal(flow.neighborhoodWin(depotSave,field([]),depotWin),null,'a missing plot cannot receive completed work');
assert.equal(flow.neighborhoodWin({...depotSave,r4Construction:recalledBeforeDepot.r4Construction},originalPlot,depotWin),null,'an ordinary solve does not use the map result');
assert.equal(flow.returnToNeighborhood(depotSave,map,{...depotTarget,placedAt:9999}),null,'return refuses a stale placement reference');
assert.equal(flow.returnToNeighborhood(depotSave,map,depotTarget)?.confirmation,'Depot supply prices checked');
assert.deepEqual(picked,[6,3]);
assert.equal(flow.completedNeighborhoodJob(depotSave,originalPlot,housePlot),'Address records checked','the first job receipt remains intact');
assert.equal(flow.neighborhoodWin(depotSave,originalPlot,depotWin),null,'an acknowledged depot job can no longer offer a plot return');
recalled.solved.push('max-profit');
assert.equal(flow.nextNeighborhoodJob(recalled,originalPlot,housePlot),null,'a completed next job is no longer offered');
context.selectChallenge=id=>{localCity.current=id};
const stale = {r4Construction:{manualStart:true,starterSuppliesIssued:true,neighborhoodJob:{buildingId:'house',x:6,y:3,placedAt:1234}},solved:['two-sum','valid-parens']};
assert.equal(flow.neighborhoodWin(stale,field([replaced]),judgedWin),null,'a replaced plot cannot claim a job in progress');
assert.equal(stale.r4Construction.neighborhoodCompletion,undefined);
const legacy = {r4Construction:{manualStart:true,starterSuppliesIssued:true,neighborhoodJob:{buildingId:'house',x:6,y:3}},solved:['two-sum','valid-parens']};
assert.equal(flow.neighborhoodWin(legacy,originalPlot,judgedWin)?.confirmation,'Address records checked','an old in-flight save retains its return action');
assert.equal(flow.completedNeighborhoodJob(legacy,originalPlot,housePlot),null,'an old job without a placement identity does not become a durable receipt');
console.log('R4 judged neighborhood result routes only to the true job site: ok');

const emptyWorld = field([]);
const assistedState = () => ({
  current:'two-sum',money:20,xp:0,solved:[],history:[],mastery:{},buildings:[],
  r4Construction:{manualStart:true,stage:'earn'},
  learningResources:{balances:{}},
});
const assisted = assistedState();
const realTwoSum = {id:'two-sum'};
const mark = grants.length;
assert.equal(flow.completeAssistedStarter?.(assisted,emptyWorld,{id:'contains-duplicate'}),false,'practice library cannot claim the starter award');
assert.equal(flow.completeAssistedStarter(assisted,emptyWorld,realTwoSum),true,'an assisted starter job reached directly from Code gets the real kit');
assert.equal(assisted.money,100,'top up to the more expensive choice, not a separate solve payout');
assert.equal(assisted.learningResources.balances.materials,4);
assert.equal(assisted.learningResources.balances.trade,2);
assert.equal(assisted.r4Construction.stage,'build');
assert.equal(assisted.r4Construction.starterAssisted,true);
assert.equal(assisted.xp,0);
assert.equal(assisted.solved.length,0);
assert.equal(Object.keys(assisted.mastery).length,0);
assert.equal(assisted.history.length,0);
const resumed = JSON.parse(JSON.stringify(assisted));
assert.equal(flow.completeAssistedStarter(resumed,emptyWorld,realTwoSum),false,'reload cannot pay the kit twice');
assert.equal(flow.onResource(resumed,{source:'judge',challengeId:'two-sum',amount:8},emptyWorld),false);
assert.equal(grants.length-mark,2,'exactly one grant for each short city resource');
assert.equal(flow.neighborhoodContract(resumed, field([{id:'house',x:2,y:4}]))?.challengeId,'valid-parens','city progression can continue after an assisted first job');
const other = assistedState();
other.current='valid-parens';
assert.equal(flow.completeAssistedStarter(other,emptyWorld,realTwoSum),false,'stale result cannot cross mission');
assert.equal(flow.completeAssistedStarter(assistedState(),field([{id:'house',x:3,y:5}]),realTwoSum),false,'an existing city cannot claim this kit');

const typedDirect = assistedState();
typedDirect.solved.push('two-sum');
assert.equal(flow.onResource(typedDirect,{source:'judge',amount:9,challengeId:'two-sum'},emptyWorld),true,'the existing typed path also works directly from Code');
assert.equal(flow.completeAssistedStarter(typedDirect,emptyWorld,realTwoSum),false,'the typed-first route consumes the same one-time starter award');
assert.equal(typedDirect.r4Construction.starterAssisted,undefined,'a typed solve is not relabelled as assisted');
console.log('R4 assisted and scored routes share one city kit without sharing mastery: ok');

const draftPlot = {id:'park',x:3,y:4,tile:{buildingId:'park',placedAt:2000}};
const draftWorld = field([draftPlot]);
const draftCity = {
  r4Construction:{manualStart:true,starterSuppliesIssued:true}, solved:['two-sum'],
  current:'valid-parens', attempts:{'valid-parens':'def is_valid(s):\n    return False'},
};
const signature = 'def is_valid(s):\n    pass';
context.CHALLENGES[0].starter = signature;
context.selectChallenge = id => { draftCity.current = id; delete draftCity.r4Construction.neighborhoodJob; };
assert.equal(flow.neighborhoodContract(draftCity,draftWorld).hasDraft,false,'ordinary draft alone is not plot work');
assert.equal(flow.recordNeighborhoodDraft(draftCity,draftWorld,'valid-parens'),false);
assert.equal(flow.launchNeighborhoodJob(draftCity,draftWorld),true);
assert.equal(flow.neighborhoodContract(draftCity,draftWorld).hasDraft,false,'opening a plot job is not editing it');
draftCity.attempts['valid-parens'] += '  # local edit';
assert.equal(flow.recordNeighborhoodDraft(draftCity,draftWorld,'valid-parens'),true);
const savedDraftSite = flow.neighborhoodContract(JSON.parse(JSON.stringify(draftCity)),draftWorld);
assert.equal(savedDraftSite.hasDraft,true,'exact draft and plot survive serialization');
const rebuiltWorld = field([{...draftPlot,tile:{...draftPlot.tile,placedAt:3000}}]);
assert.equal(flow.neighborhoodContract(draftCity,rebuiltWorld).hasDraft,false,'replaced tile does not claim the old draft');
assert.equal(flow.launchNeighborhoodJob(draftCity,rebuiltWorld,savedDraftSite),false,'a stale Continue must not retarget');
assert.equal(flow.launchNeighborhoodJob(draftCity,draftWorld,savedDraftSite),true);
delete draftCity.r4Construction.neighborhoodJob;
assert.equal(flow.neighborhoodContract(draftCity,draftWorld).hasDraft,true,'ordinary navigation does not lose the durable draft marker');
draftCity.attempts['valid-parens'] = 'def is_valid(s):\n    return True  # different Code draft';
assert.equal(flow.neighborhoodContract(draftCity,draftWorld).hasDraft,false,'an unrelated replacement draft is not claimed by the old plot');
assert.equal(flow.launchNeighborhoodJob(draftCity,draftWorld),true);
draftCity.attempts['valid-parens'] = signature;
assert.equal(flow.recordNeighborhoodDraft(draftCity,draftWorld,'valid-parens'),false);
assert.equal(flow.neighborhoodContract(draftCity,draftWorld).hasDraft,false,'signature-only text is not meaningful progress');

const parkWinSite = {id:'park',x:6,y:3,tile:{buildingId:'park',placedAt:2345}};
const parkWinState = {
  solved:['two-sum','valid-parens'],
  r4Construction:{manualStart:true,starterSuppliesIssued:true,neighborhoodCompletion:{buildingId:'park',x:6,y:3,placedAt:2345}},
};
assert.equal(flow.neighborhoodJobMarker(recalled,originalPlot)?.texture,'job-address-plaque');
assert.equal(flow.neighborhoodJobMarker(parkWinState,field([parkWinSite]))?.texture,'job-wayfinding-sign');
assert.equal(flow.neighborhoodJobMarker(ordinaryCity,originalPlot),null,'a Code-only win cannot earn a prop');
assert.equal(flow.neighborhoodJobMarker(recalled,field([replaced])),null,'a new building must not inherit an old prop');
assert.equal(flow.neighborhoodJobMarker(recalled,field([{...housePlot,x:7}])),null,'a moved building no longer marks the original plot');
assert.equal(flow.neighborhoodJobMarker(recalled,field([])),null,'removal hides the prop');

const depotReceipt = JSON.parse(JSON.stringify(depotSave));
const houseWithDepot = flow.neighborhoodJobMarker(depotReceipt,originalPlot);
assert.equal(houseWithDepot?.texture,'job-address-plaque','the depot win keeps the first plaque');
assert.equal(houseWithDepot?.depotTexture,'job-depot-crate','the genuine second local win makes the crate durable');
const oldGlobalDepotWin={...depotReceipt,r4Construction:recalledBeforeDepot.r4Construction};
assert.equal(flow.neighborhoodJobMarker(oldGlobalDepotWin,originalPlot)?.depotTexture ?? null,null,
  'global/legacy solved history cannot reconstruct a local depot receipt');
assert.equal(flow.neighborhoodJobMarker(depotReceipt,field([replaced])),null,'new placement inherits neither prop');
assert.equal(flow.neighborhoodJobMarker(depotReceipt,field([{...housePlot,x:7}])),null,'neither prop moves to a different tile');

// The inspector uses the same exact-plot origin as the rendered props. A
// global Code win can never turn into a second line in the plot's job history.
assert.deepEqual(Array.from(flow.completedNeighborhoodJobs(depotReceipt,originalPlot,housePlot)),
  ['Address records checked','Depot supply prices checked']);
assert.deepEqual(Array.from(flow.completedNeighborhoodJobs(parkWinState,field([parkWinSite]),parkWinSite)),
  ['Park route signs checked']);
assert.deepEqual(Array.from(flow.completedNeighborhoodJobs(oldGlobalDepotWin,originalPlot,housePlot)),
  ['Address records checked']);
for(const [city,map,plot] of [
  [ordinaryCity,originalPlot,housePlot],
  [depotReceipt,field([replaced]),replaced],
  [depotReceipt,field([{...housePlot,x:7}]),{...housePlot,x:7}],
  [depotReceipt,field([]),housePlot]
]){
  assert.deepEqual(Array.from(flow.completedNeighborhoodJobs(city,map,plot)),[]);
}

context.CHALLENGES.push({id:'binary-search',title:'Binary Search',starter:'def search(nums, target):\n    pass'},{id:'longest-substring'});
const shelfState=JSON.parse(JSON.stringify(depotReceipt));
const shelfPlot={id:'house',x:6,y:3};
const openShelf=(s,live=originalPlot,plot=shelfPlot)=>{
  context.selectChallenge=id=>{s.current=id;delete s.r4Construction.neighborhoodJob;};
  return flow.launchNextNeighborhoodJob(s,live,plot,'binary-search');
};
assert.equal(flow.nextNeighborhoodJob(shelfState,originalPlot,shelfPlot)?.id,'binary-search','only the real local depot receipt offers the fourth job');
assert.equal(flow.nextNeighborhoodJob(oldGlobalDepotWin,originalPlot,shelfPlot),null,'the same off-map depot pass does not open a plot job');
assert.equal(flow.nextNeighborhoodJob(shelfState,field([replaced]),replaced),null,'a replacement cannot start the job');
context.unlocked=c=>c.id!=='binary-search';
assert.equal(openShelf(shelfState),false,'the normal puzzle availability still applies');
context.unlocked=()=>true;
assert.equal(shelfState.r4Construction.neighborhoodJob,undefined,'merely rendering the offer does not launch it');
assert.equal(flow.shelfJobBrief(shelfState,originalPlot),null,'ordinary Code does not show the City briefing');
assert.equal(openShelf(shelfState),true);
assert.match(flow.shelfJobBrief(shelfState,originalPlot),/^Supply shelf lookup:/);
assert.match(flow.activeJobBrief?.(shelfState,originalPlot,'binary-search')||'',/^Supply shelf lookup:/);
assert.equal(flow.activeJobBrief?.(depotReceipt,originalPlot,'binary-search'),null,'Ordinary Code carries no plot origin');
assert.equal(flow.shelfJobBrief(shelfState,field([replaced])),null,'a replaced site is not an active City job');
const shelfWin={first:true,challenge:{id:'binary-search'}};
assert.equal(flow.neighborhoodWin(shelfState,originalPlot,shelfWin),null,'no successful ledger entry yet');
shelfState.attempts={'binary-search':'def search(nums, target):\n    # shelf draft\n    pass'};
assert.equal(flow.recordNeighborhoodDraft(shelfState,originalPlot,'binary-search'),true);
const unfinished=JSON.parse(JSON.stringify(shelfState));
assert.equal(flow.nextNeighborhoodJob(unfinished,originalPlot,shelfPlot)?.hasDraft,true);
assert.equal(flow.nextNeighborhoodJob({...unfinished,attempts:{'binary-search':'ordinary edit'}},originalPlot,shelfPlot)?.hasDraft,false);
shelfState.solved.push('binary-search');
const offMap=JSON.parse(JSON.stringify(shelfState));
delete offMap.r4Construction.neighborhoodJob;
assert.equal(flow.neighborhoodWin(offMap,originalPlot,shelfWin),null);
assert.deepEqual(Array.from(flow.completedNeighborhoodJobs(offMap,originalPlot,shelfPlot)),['Address records checked','Depot supply prices checked']);
const orphan=JSON.parse(JSON.stringify(shelfState));
delete orphan.r4Construction.neighborhoodCompletion.depotChecked;
assert.equal(flow.neighborhoodWin(orphan,originalPlot,shelfWin),null,'a stale origin without a depot receipt cannot claim the fourth win');
assert.equal(flow.neighborhoodWin(shelfState,field([replaced]),shelfWin),null);
const shelfTarget=flow.neighborhoodWin(shelfState,originalPlot,shelfWin);
assert.equal(shelfTarget?.confirmation,'Supply shelf locations verified');
assert.equal(flow.neighborhoodWin(shelfState,originalPlot,{...shelfWin,first:false}),null,'a repeat is not a contextual first pass');
assert.equal(flow.returnToNeighborhood(shelfState,map,shelfTarget)?.confirmation,'Supply shelf locations verified');
assert.deepEqual(picked,[6,3]);
const restoredShelf=JSON.parse(JSON.stringify(shelfState));
assert.deepEqual(Array.from(flow.completedNeighborhoodJobs(restoredShelf,originalPlot,shelfPlot)),['Address records checked','Depot supply prices checked','Supply shelf locations verified']);
assert.deepEqual(Array.from(flow.completedNeighborhoodJobs(restoredShelf,field([replaced]),replaced)),[]);
assert.equal(flow.nextNeighborhoodJob(restoredShelf,originalPlot,shelfPlot),null,'do not surface arbitrary later missions');
console.log('R4 exact plot shelf lookup: eligible, real first pass, return, reload, and off-map/replaced/repeat guards: ok');

let management;
C.register=(key,api)=>{if(key==='BuildingManagement')management=api;};
vm.runInContext(fs.readFileSync('src/civilization/building-management.js','utf8'),context);
const originalRegistry=C.BuildingRegistry;
C.BuildingRegistry={definition:(_world,id)=>id==='house'?{population:25,energy:-1}:{happiness:8}};
const fixtureQuote={money:69,resources:{materials:2,trade:2}};
const quoteWorld=(site=housePlot,{level=1,progress=1}={})=>({
  ...field([site]),tile:()=>site.tile,constructionProgress:()=>progress,
  buildingLevel:()=>level,multiResourceUpgradeCost:()=>fixtureQuote
});
const houseQuote=management.earnedUpgradeOffer?.(restoredShelf,quoteWorld(),shelfPlot);
assert.equal(houseQuote?.effect.label,'Base capacity','earned site offers the genuine Level 2 comparison');
assert.equal(houseQuote.effect.before,25);
assert.equal(houseQuote.effect.after,38);
assert.deepEqual(houseQuote.cost,fixtureQuote,'the offer must use the existing exact price');
assert.equal(houseQuote.placedAt,1234);
assert.equal(management.earnedUpgradeOffer(depotReceipt,quoteWorld(),shelfPlot),null,'only the local shelf receipt qualifies');
assert.equal(management.earnedUpgradeOffer(offMap,quoteWorld(),shelfPlot),null,'an ordinary Binary Search pass must not offer an earned comparison');
assert.equal(management.earnedUpgradeOffer(restoredShelf,quoteWorld(replaced),shelfPlot),null,'replacement cannot inherit an offer');
assert.equal(management.earnedUpgradeOffer(restoredShelf,quoteWorld(housePlot,{progress:.9}),shelfPlot),null,'construction must be complete');
const afterGrowth=management.earnedUpgradeOffer(restoredShelf,quoteWorld(housePlot,{level:2}),shelfPlot);
assert.equal(afterGrowth.toLevel,3,'if earlier rewards already upgraded the site, only the next genuine tier is offered');
assert.equal(afterGrowth.effect.before,38);
assert.equal(afterGrowth.effect.after,50);
const parkSite={...housePlot,id:'park',tile:{...housePlot.tile,buildingId:'park'}};
const parkShelf=JSON.parse(JSON.stringify(restoredShelf));
parkShelf.r4Construction.neighborhoodCompletion.buildingId='park';
const parkQuote=management.earnedUpgradeOffer(parkShelf,quoteWorld(parkSite),{...shelfPlot,id:'park'});
assert.deepEqual(Array.from([parkQuote.effect.label,parkQuote.effect.before,parkQuote.effect.after]),['Base happiness',8,12]);
parkShelf.simCityGrowth={history:[{kind:'upgrade',id:'park',x:6,y:3,at:1233,level:2}]};
const maxPark=()=>management.earnedUpgradeOffer(parkShelf,quoteWorld(parkSite,{level:3}),{...shelfPlot,id:'park'});
assert.equal(maxPark().finished,true);
assert.equal(maxPark().cost,null,'a maximum tier has a comparison, never a price');
assert.equal(maxPark().earnedGrowth,false,'an older building at this plot cannot supply growth credit');
parkShelf.simCityGrowth.history.push({kind:'upgrade',id:'park',x:6,y:3,at:2000,level:3});
assert.equal(maxPark().earnedGrowth,true);
assert.deepEqual(Array.from([maxPark().effect.before,maxPark().effect.after]),[8,16]);
C.BuildingRegistry=originalRegistry;
console.log('R4 earned neighborhood upgrade quote: exact site, real effects and tier-aware price; maximum recap never buys: ok');

const exactLast={id:'house',x:6,y:3,placedAt:1234};
assert.deepEqual(JSON.parse(JSON.stringify(flow.lastNeighborhoodPlot(recalled,originalPlot))),exactLast,'find reads the durable original receipt');
for(const invalid of [ordinaryCity,{...recalled,solved:['two-sum']},{...recalled,r4Construction:{neighborhoodCompletion:{buildingId:'house',x:6,y:3}}}]){
  assert.equal(flow.lastNeighborhoodPlot(invalid,originalPlot),null,'unearned or unidentifiable work has no shortcut');
}
for(const buildings of [[],[replaced],[{...housePlot,x:7}], [{...housePlot,id:'park'}],[parkPlot]]){
  assert.equal(flow.lastNeighborhoodPlot(recalled,field(buildings)),null,'missing, moved, wrong-type or replaced plots cannot borrow the receipt');
}
const reference=JSON.stringify(recalled);
let found=null;
const inspectMap={...originalPlot,world:{tool:{mode:'inspect'}},select:(x,y)=>{found=[x,y]}};
assert.equal(flow.findLastNeighborhoodJob(recalled,{...inspectMap,world:{tool:{mode:'road'}}}),false,'a map edit may not be interrupted');
assert.equal(found,null);
assert.equal(flow.findLastNeighborhoodJob(recalled,inspectMap),true);
assert.deepEqual(found,[6,3]);
assert.equal(JSON.stringify(recalled),reference,'finding a plot does not mutate the original job or grant anything');
console.log('R4 Find my last job: exact original identity, no stale/moved/replacement, inspect-only and read-only: OK');

const learnCity={r4Construction:{manualStart:true,starterSuppliesIssued:true},solved:['two-sum'],
  current:'two-sum',attempts:{'valid-parens':'# my stack draft'}};
const learnWorld={...field([parkPlot]),world:{tool:{mode:'inspect'}}};
const beforeOffer=JSON.stringify(learnCity);
context.unlocked=()=>true;
context.selectChallenge=id=>{learnCity.current=id};
const offered=flow.playlistNeighborhoodOffer(learnCity,learnWorld,'valid-parens');
assert.ok(offered,'the regular playlist can offer its exact paid Park job separately');
assert.equal(offered.buildingId,'park');
assert.equal(offered.placedAt,3456);
assert.equal(JSON.stringify(learnCity),beforeOffer,'preview does not change the save or attach a job');
assert.equal(flow.playlistNeighborhoodOffer(learnCity,learnWorld,'two-sum'),null);
assert.equal(flow.playlistNeighborhoodOffer(learnCity,field([]),'valid-parens'),null);
assert.equal(flow.playlistNeighborhoodOffer(learnCity,field([{...parkPlot,tile:{}}]),'valid-parens'),null);
assert.equal(flow.playlistNeighborhoodOffer({...learnCity,solved:['two-sum','valid-parens']},learnWorld,'valid-parens'),null);
assert.equal(flow.playlistNeighborhoodOffer({...learnCity,worldOriginMissions:{active:{id:'repair'}}},learnWorld,'valid-parens'),null);
assert.equal(flow.playlistNeighborhoodOffer({...learnCity,townCenterAdvancement:{practiceId:'max-profit'}},learnWorld,'valid-parens'),null);
assert.equal(flow.playlistNeighborhoodOffer({...learnCity,r4Construction:{...learnCity.r4Construction,neighborhoodJob:{challengeId:'max-profit'}}},learnWorld,'valid-parens'),null);
assert.equal(flow.playlistNeighborhoodOffer(learnCity,{...learnWorld,world:{tool:{mode:'roads'}}},'valid-parens'),null);
context.unlocked=()=>false;
assert.equal(flow.playlistNeighborhoodOffer(learnCity,learnWorld,'valid-parens'),null);
context.unlocked=()=>true;
assert.equal(flow.launchPlaylistNeighborhoodJob(learnCity,field([{...parkPlot,tile:{placedAt:9999}}]),offered),false,'stale rendered action cannot attach a replacement');
assert.equal(flow.launchPlaylistNeighborhoodJob(learnCity,learnWorld,null),false);
assert.equal(JSON.stringify(learnCity),beforeOffer);
assert.equal(flow.launchPlaylistNeighborhoodJob(learnCity,learnWorld,offered),true);
assert.equal(learnCity.current,'valid-parens');
assert.equal(learnCity.attempts['valid-parens'],'# my stack draft');
assert.equal(flow.activeJobBrief(learnCity,learnWorld,'valid-parens'),'Check the bracket pairs in the park route signs.');
assert.equal(flow.launchPlaylistNeighborhoodJob(learnCity,learnWorld,offered),false,'a second invocation cannot retag the active job');
console.log('Learn playlist offers only a real available contract, rechecks exact identity, and preserves the existing draft: OK');

for(const original of [housePlot,parkWinSite]){
  const receipt={buildingId:original.id,x:original.x,y:original.y,placedAt:original.tile.placedAt};
  const city={current:'valid-parens',solved:['two-sum','valid-parens'],attempts:{'max-profit':'my stock draft'},
    r4Construction:{manualStart:true,starterSuppliesIssued:true,neighborhoodCompletion:receipt}};
  const bonus={...original,x:original.x+1,tile:{placedAt:9999}};
  const map={...field([bonus,original]),world:{tool:{mode:'inspect'},selected:{x:bonus.x,y:bonus.y}}};
  const before=JSON.stringify(city);
  context.selectChallenge=id=>{city.current=id};
  const offer=flow.playlistNeighborhoodOffer(city,map,'max-profit');
  assert.ok(offer,'Learn offers the next depot Stock job from a real first receipt');
  assert.deepEqual(Array.from([offer.buildingId,offer.x,offer.y,offer.placedAt,offer.challengeId]),
    [original.id,original.x,original.y,original.tile.placedAt,'max-profit']);
  assert.equal(JSON.stringify(city),before);
  assert.equal(flow.playlistNeighborhoodOffer(city,map,'binary-search'),null,'no shelf offering in this change');
  for(const invalid of [
    {...city,r4Construction:{...city.r4Construction,neighborhoodCompletion:null}},
    {...city,r4Construction:{...city.r4Construction,neighborhoodCompletion:{...receipt,depotChecked:true}}},
    {...city,r4Construction:{...city.r4Construction,neighborhoodJob:{challengeId:'binary-search'}}},
    {...city,worldOriginMissions:{active:{id:'repair'}}},
    {...city,interviewCityCampaign:{active:{challengeId:'valid-parens'}}},
    {...city,townCenterAdvancement:{practiceId:'valid-parens'}},
    {...city,solved:[...city.solved,'max-profit']},
  ])assert.equal(flow.playlistNeighborhoodOffer(invalid,map,'max-profit'),null);
  context.unlocked=()=>false;
  assert.equal(flow.playlistNeighborhoodOffer(city,map,'max-profit'),null);
  context.unlocked=()=>true;
  for(const plots of [[bonus],[],[{...original,x:original.x+2}],[{...original,tile:{placedAt:7777}}]]){
    assert.equal(flow.launchPlaylistNeighborhoodJob(city,{...map,...field(plots),world:map.world},offer),false);
    assert.equal(JSON.stringify(city),before,'stale button must not mutate save');
  }
  assert.equal(flow.launchPlaylistNeighborhoodJob(city,map,{...offer,challengeId:'binary-search'}),false);
  assert.equal(flow.launchPlaylistNeighborhoodJob(city,map,offer),true);
  assert.equal(city.current,'max-profit');
  assert.equal(city.attempts['max-profit'],'my stock draft');
  assert.equal(city.r4Construction.neighborhoodCompletion,receipt);
  assert.deepEqual(map.world.selected,{x:bonus.x,y:bonus.y},'Learn does not move the City selection');
  assert.match(flow.activeJobBrief(city,map,'max-profit'),/Help the depot/);
  assert.equal(flow.launchPlaylistNeighborhoodJob(city,map,offer),false,'not once a job is active');
  city.solved.push('max-profit');
  assert.ok(flow.neighborhoodWin(city,map,{first:true,challenge:{id:'max-profit'}}));
  assert.equal(receipt.depotChecked,true);
  assert.equal(flow.neighborhoodWin(city,map,{first:false,challenge:{id:'max-profit'}}),null);
  assert.equal(flow.playlistNeighborhoodOffer(city,map,'max-profit'),null);
}
console.log('Learn depot: exact paid House/Park, drafts, no map move or stale/competing origin, and one matching completion: OK');

// Code can judge before Phaser or a catalog exists. Register the model once
// before the solve, then preserve the funded choice without navigating away.
const cold = {xp:0,solved:[],history:[],buildings:[],learningResources:{balances:{}},world:{tiles:{},stats:{}}};
const coldWorld = {world:cold.world,placedBuildings:()=>[]};
let coldListener,coldRegistration=0;
C.events.on=(name,fn)=>{if(name==='learning:resource-earned'){coldListener=fn;coldRegistration++;}};
C.phaserCity=null;
assert.equal(flow.installModel(cold,coldWorld),true,'manual model must initialize before renderer');
assert.equal(flow.installModel(cold,coldWorld),true);
assert.equal(coldRegistration,1,'later Phaser install cannot add a second reward listener');
cold.solved.push('two-sum');cold.xp=100;
assert.equal(coldListener({source:'judge',amount:9,challengeId:'two-sum'}),true);
assert.equal(cold.r4Construction.coldChoice,true);
assert.equal(flow.starterOffer(cold,coldWorld),true);
assert.equal(cold.buildings.length,0);
assert.equal(coldListener({source:'judge',amount:9,challengeId:'two-sum'}),false);
assert.equal(flow.starterOffer(JSON.parse(JSON.stringify(cold)),coldWorld),true,'reload keeps the real offer');
console.log('Cold typed starter model: initial empty land, one reward listener and funded offer before graphics: ok');

assert.equal(typeof flow.paidStarterOffer,'function','Code needs a distinct paid inventory offer');
const paidState=JSON.parse(JSON.stringify(cold));
let paidRows=[], placedRows=[], launches=[];
const paidWorld={placedBuildings:()=>placedRows,inventory:()=>paidRows};
C.phaserCity={catalog:{acquire:()=>{throw Error('Code placement must not use the wrapped purchasing path')},placeOwnedStarter:(id,opts)=>{launches.push([id,opts]);return true}}};
assert.equal(flow.paidStarterOffer(paidState,paidWorld,'two-sum'),null,'funded is not purchased');
paidRows=[{id:'park',count:1,def:{name:'Recovery Park'}}];
assert.equal(flow.paidStarterOffer(paidState,paidWorld,'valid-parens'),null);
assert.equal(flow.paidStarterOffer(paidState,paidWorld,'two-sum')?.id,'park');
assert.equal(flow.resumePaidStarter(paidState,paidWorld,'two-sum','house'),false,'a stale button cannot choose a different building');
assert.equal(flow.resumePaidStarter(paidState,paidWorld,'two-sum','park',{focusPlacement:true}),true);
assert.equal(launches[0][0],'park');
assert.equal(launches[0][1].focusPlacement,true);
paidRows.push({id:'house',count:1,def:{name:'Housing Block'}});
assert.equal(flow.paidStarterOffer(paidState,paidWorld,'two-sum'),null,'no singular shortcut when both are owned');
paidRows.pop();
placedRows=[{id:'park'}];
assert.equal(flow.paidStarterOffer(paidState,paidWorld,'two-sum'),null,'never offer an already placed starter building');
assert.equal(launches.length,1);
console.log('Paid starter Code offer: actual ownership, exact challenge and guarded owned-only placement: OK');

// These are live contributions of the exact plot, not another coding reward.
const houseOutcomeWorld = {
  ...originalPlot,
  world:{tool:{mode:'inspect'}},
  tile:(x,y)=>x===6&&y===3?housePlot.tile:null,
  constructionProgress:()=>1,
  buildingServiceStatus:()=>({housingCapacity:25,roadConnected:false}),
  neighbors:()=>[{x:7,y:3}],
};
const parkComplete = {...parkBriefState,solved:['two-sum','valid-parens'],
  r4Construction:{neighborhoodCompletion:{buildingId:'park',x:1,y:8,placedAt:3456}}};
const parkOutcomeWorld = {
  ...field([parkPlot]),
  world:{tool:{mode:'inspect'}},
  tile:(x,y)=>x===1&&y===8?parkPlot.tile:null,
  constructionProgress:()=>1,
  buildingEffects:()=>({happiness:6,level:1,maxLevel:3}),
  multiResourceUpgradeCost:()=>({money:130,resources:{materials:2}})
};
const unchanged = JSON.stringify(recalled);
assert.equal(typeof flow.starterNeighborhoodOutcome,"function","the completed starter plot needs a live outcome model");
assert.deepEqual(JSON.parse(JSON.stringify(flow.starterNeighborhoodOutcome(recalled,houseOutcomeWorld,housePlot))),
  {kind:'house',label:'Housing capacity',before:0,after:25,action:'road'});
assert.equal(JSON.stringify(recalled),unchanged);
assert.equal(flow.starterNeighborhoodOutcome(recalled,{...houseOutcomeWorld,neighbors:()=>[]},housePlot).action,null);
assert.equal(flow.starterNeighborhoodOutcome(recalled,{...houseOutcomeWorld,tile:()=>({buildingId:'camp'})},housePlot).action,null);
assert.equal(flow.starterNeighborhoodOutcome(recalled,{...houseOutcomeWorld,
  buildingServiceStatus:()=>({housingCapacity:25,roadConnected:true})},housePlot).action,null);
assert.equal(flow.starterNeighborhoodOutcome(recalled,{...houseOutcomeWorld,
  placedBuildings:()=>[{...housePlot,tile:{...housePlot.tile,placedAt:9999}}]},housePlot),null);
assert.equal(flow.starterNeighborhoodOutcome(ordinaryCity,houseOutcomeWorld,housePlot),null);
assert.deepEqual(JSON.parse(JSON.stringify(flow.starterNeighborhoodOutcome(parkComplete,parkOutcomeWorld,parkPlot))),
  {kind:'park',label:'Happiness',before:0,after:6,action:'park-upgrade'});
assert.equal(flow.starterNeighborhoodOutcome(parkComplete,{...parkOutcomeWorld,
  buildingEffects:()=>({happiness:8,level:3,maxLevel:3})},parkPlot).action,null);
assert.equal(flow.starterNeighborhoodOutcome(parkComplete,{...parkOutcomeWorld,constructionProgress:()=>.9},parkPlot),null);
assert.equal(flow.starterNeighborhoodOutcome(JSON.parse(JSON.stringify(parkComplete)),parkOutcomeWorld,parkPlot).after,6);
const parkShelves = JSON.parse(JSON.stringify(parkComplete));
parkShelves.solved.push('max-profit','binary-search');
parkShelves.r4Construction.neighborhoodCompletion.depotChecked=true;
parkShelves.r4Construction.neighborhoodCompletion.shelvesChecked=true;
for(const [done,map,plot] of [[restoredShelf,houseOutcomeWorld,housePlot],[parkShelves,parkOutcomeWorld,parkPlot]]){
  assert.equal(flow.completedShelfJob(done,map,plot),true);
  assert.equal(flow.starterNeighborhoodOutcome(done,map,plot),null,
    'the starter contribution row must give way to the earned upgrade for the exact completed plot');
}
console.log('Original starter plot shows real capacity or happiness and only an eligible next action: ok');

// Simulate the renderer adapter with a paid lot and verify the real confirm
// branch writes the tab in the same durable snapshot as the placed building.
vm.runInContext(fs.readFileSync('src/civilization/phaser/placement-controller.js','utf8'), context);
function confirmStarter({id='house', accept=true, moving=false, first=true, funded=true, removed=false, savedReduced=false, osReduced=false}={}){
  const player={r4Construction:{manualStart:true,stage:'build',starterSuppliesIssued:funded},solved:['two-sum']};
  let placed=first?[]:[{id:'park',x:0,y:0}], saved, previewed=false, pans=0,receipt;
  player.quality={reducedMotion:savedReduced};C.game={state:player};context.window.matchMedia=()=>({matches:osReduced});
  C.BuildingRegistry={definition:(_w,id)=>({id,population:25,happiness:8})};
  const world={state:player,world:{stats:{buildingsPlaced:removed?1:placed.length}},
    inventory:()=>placed.some(b=>b.id===id&&b.x===2&&b.y===3)?[]:[{id,count:1}],placedBuildings:()=>placed,
    tile:(x,y)=>placed.find(b=>b.x===x&&b.y===y)?.tile,
    ensureEditState:()=>({relocation:moving}),finishRelocation(){},setTool(){},select(){},
    placeBuilding(id,x,y){
      if(!accept)return{ok:false,reason:'Outside city limits'};
      placed.push({id,x,y,tile:{buildingId:id,placedAt:1234,constructionStatus:'active'}});
      this.world.stats.buildingsPlaced++;
      return{ok:true,footprint:{w:1,h:1}};
    }};
  const ops=Object.assign(Object.create(C.PlacementController.prototype),{
    world,tool:()=>({mode:'building',buildingId:id}),pointerTile:()=>({x:2,y:3}),
    drawPreview:()=>{previewed=true},haptic(){},clearPreview(){},
    iso:{footprintCenter:()=>({x:2,y:3})},scene:{cameras:{main:{pan(){pans++}}}}});
  context.persist=()=>{saved={tab:player.r4Construction.resumeTab,placed:placed.length}};
  const beforeEvents=events.length;ops.confirm({});
  const confirmed=events.slice(beforeEvents).find(([name])=>name==='placement:confirmed');
  if(confirmed)receipt=JSON.parse(JSON.stringify(confirmed[1]));
  return {saved,previewed,pans,...(receipt?{receipt}:{})};
}
for(const id of ['house','park'])
  assert.deepEqual(confirmStarter({id}).saved,{tab:'city',placed:1},'genuine first starter confirmation saves City and the lot together');
for(const invalid of [{id:'market'},{moving:true},{first:false},{funded:false},{removed:true}])
  assert.equal(confirmStarter(invalid).saved.tab,undefined,'other placement must not start remembering a view');
assert.deepEqual(confirmStarter({accept:false}),{saved:undefined,previewed:true,pans:0},'a rejected tile cannot save a resume tab');
console.log('R4 view resume: only confirmed first paid House/Park saves City with the plot: ok');

// Saved Comfort is independent of OS preference and must not pan the first
// earned placement. Normal motion retains its existing local camera aim.
vm.runInContext(fs.readFileSync('src/integration/city-payoff.js','utf8'), context);
assert.equal(confirmStarter({id:'park',savedReduced:true,osReduced:false}).pans,0,'saved Comfort first paid Park must not pan');
assert.equal(confirmStarter({id:'house',savedReduced:false,osReduced:true}).pans,0);
assert.equal(confirmStarter({id:'house'}).pans,1);
// Ordinary paid placement now retains the player's already visible frame
// in both motion modes; relocation still uses its existing camera aim.
for(const savedReduced of [false,true]){
  const result=confirmStarter({id:'market',savedReduced});
  assert.equal(result.pans,0,'confirmed nonstarter inventory placement does not force pan');
  assert.deepEqual(result.receipt,{x:2,y:3,id:'market',footprint:{w:1,h:1},moved:false,placedAt:1234,constructionStatus:'active',fromInventory:true});
}
const move=confirmStarter({id:'market',moving:true});assert.equal(move.pans,1);assert.equal(move.receipt.fromInventory,false);
console.log('Ordinary exact placement receipt consumes one inventory unit, no forced pan in either motion mode; starter and Move camera behavior preserved: OK');
