(function(C){'use strict';const VERSION=1;function virgin(state){return!(state?.r4Construction?.initialized)&&Number(state?.xp||0)===0&&(state?.solved||[]).length===0&&(state?.history||[]).length===0}function clearStarter(state,world){if(!virgin(state)||!world)return false;state.r4Construction={version:VERSION,initialized:true,manualStart:true,stage:'earn',startedAt:Date.now()};state.buildings=[];state.population=0;state.happiness=70;if(state.world){state.world.tiles={};state.world.selected=null;state.world.tool={mode:'inspect',buildingId:null};state.world.stats=Object.assign({},state.world.stats,{roadsBuilt:0,buildingsPlaced:0,buildingsMoved:0})}world.world.tiles={};world.world.selected=null;world.world.tool={mode:'inspect',buildingId:null};world.world.stats=Object.assign({},world.world.stats,{roadsBuilt:0,buildingsPlaced:0,buildingsMoved:0});C.events?.emit?.('r4:empty-land-ready',{version:VERSION});return true}function firstBuildReady(state){return!!state?.r4Construction?.resourceEarned&&(state?.buildings||[]).length>0}function currentView(){if(typeof document==='undefined')return'city';const shell=document.getElementById('codeopolisIonicShell');if(shell?.dataset?.view)return shell.dataset.view;return document.querySelector('.tabs button.active[data-tab]')?.dataset?.tab||'city'}function go(view){try{if(C.ionicShell?.go){C.ionicShell.go(view);return true}if(typeof switchTab==='function'){switchTab(view);return true}document.querySelector(`.tabs button[data-tab="${view}"]`)?.click();return true}catch{return false}}function launchResourceMission(state){state.r4Construction=Object.assign({version:VERSION,initialized:true,manualStart:true},state.r4Construction,{pendingMission:true,stage:'solve'});const panel=typeof document!=='undefined'?document.querySelector('.r4-start-panel'):null;if(panel)panel.style.display='none';go('challenge');C.events?.emit?.('r4:resource-mission-started',{});return true}// A first win should buy a choice, not strand the player in the multi-resource catalog.
const STARTER_CHALLENGE='two-sum';
function unclaimedStarter(state,world){
  const r=state?.r4Construction;
  return !!(r?.manualStart&&!r.starterSuppliesIssued
    && (r.stage==='earn'||r.stage==='solve') && world?.placedBuildings?.().length===0);
}
// This is the shared first supply job, not a prerequisite owned by a building.
function goStarterSupplyJob(state,world,{resume=false}={}){
  if(!unclaimedStarter(state,world))return false;
  if(state.current!==STARTER_CHALLENGE&&typeof selectChallenge==='function'){
    selectChallenge(STARTER_CHALLENGE,'starter-city');
  }
  if(resume)return go('challenge');
  const started=launchResourceMission(state);
  if(started&&typeof persist==='function')persist(false);
  return started;
}
function starterOffer(state,world){
  const r=state?.r4Construction;
  return !!(r?.manualStart&&r.stage==='build'&&r.starterSuppliesIssued
    &&world?.placedBuildings?.().length===0);
}
function openStarterBuild(state,world){
  const catalog=C.phaserCity?.catalog;
  if(!starterOffer(state,world)||!catalog?.open||!go('city'))return false;
  catalog.open();return true;
}
function paidStarterInventory(state,world){
  return starterOffer(state,world)
    ?(world.inventory?.()||[]).filter(row=>(row.id==='house'||row.id==='park')&&row.count>0):[];
}
function paidStarterOffer(state,world,challengeId){
  if(challengeId!==STARTER_CHALLENGE||(!state?.solved?.includes(STARTER_CHALLENGE)
    &&!state?.r4Construction?.starterAssisted))return null;
  const owned=paidStarterInventory(state,world);
  return owned.length===1?owned[0]:null;
}
function resumePaidStarter(state,world,challengeId,expectedId,{focusPlacement=false}={}){
  const owned=paidStarterOffer(state,world,challengeId);
  if(!owned||owned.id!==expectedId)return false;
  return !!C.phaserCity?.catalog?.placeOwnedStarter?.(owned.id,{focusPlacement});
}
function fundStarterChoice(state,world,r){
  const resources=C.ConceptResources,economy=C.MultiResourceEconomy;
  if(r.starterSuppliesIssued||!world||!resources?.balances||!resources?.award||!economy?.buildCost)return false;
  const defs=['house','park'].map(id=>C.BuildingRegistry?.definition?.(world,id)).filter(Boolean);
  if(defs.length!==2)return false;
  const needed={};let cash=0;
  for(const def of defs){
    const cost=economy.buildCost(def);
    cash=Math.max(cash,Number(cost.money)||0);
    for(const [id,n] of Object.entries(cost.resources||{}))needed[id]=Math.max(needed[id]||0,Number(n)||0);
  }
  const balances=resources.balances(state);
  r.starterSuppliesIssued=true;
  state.money=Math.max(Number(state.money)||0,cash);
  // The two offers are alternatives; top up to the higher cost, not their sum.
  for(const [id,n] of Object.entries(needed)){
    const missing=Math.max(0,n-(Number(balances[id])||0));
    if(missing)resources.award(state,{source:'starter-supplies',concept:'Starter construction',rewardOverride:{resourceId:id,amount:missing}});
  }
  return true;
}
function readyToBuild(r){r.pendingMission=false;r.resourceEarned=true;r.stage='build'}
function completeAssistedStarter(state,world,challenge){
  if(challenge?.id!==STARTER_CHALLENGE||state?.current!==STARTER_CHALLENGE
    ||state.solved?.includes(STARTER_CHALLENGE)||!unclaimedStarter(state,world))return false;
  const r=state.r4Construction;
  if(!fundStarterChoice(state,world,r))return false;
  r.starterAssisted=true;readyToBuild(r);
  if(typeof persist==='function')persist(false);
  C.events?.emit?.('r4:first-resource-earned',{starterChoice:true,assisted:true});
  return true;
}
function onResource(state,payload={},world){
  const r=state?.r4Construction,judged=payload.source==='judge';
  // Starter grants emit balance updates, not a second mission-complete event.
  if(payload.source==='starter-supplies'||(judged&&!(payload.amount>0)))return false;
  const codeEntry=judged&&payload.challengeId===STARTER_CHALLENGE
    &&state?.solved?.includes(STARTER_CHALLENGE)&&unclaimedStarter(state,world);
  if(!r?.pendingMission&&!codeEntry)return false;
  readyToBuild(r);
  if(judged&&r.manualStart)fundStarterChoice(state,world,r);
  const waiting=judged&&r.starterSuppliesIssued&&!C.phaserCity?.catalog?.open;
  if(waiting)r.coldChoice=true;
  if(typeof persist==='function')persist(false);
  C.events?.emit?.('r4:first-resource-earned',{starterChoice:!!r.starterSuppliesIssued});
  if(!waiting){
    go('city');if(!r.starterSuppliesIssued)setTimeout(()=>C.phaserCity?.catalog?.open?.(),180);
  }
  return true;
}
function supersedeLegacyOnboarding(state){if(state?.quality)state.quality.onboardingDone=true;const phase11=C.game?.phase11?.onboarding;if(phase11?.data)phase11.data.onboardingDone=true;if(typeof document!=='undefined')document.getElementById('qualityOnboarding')?.remove?.()}const NEIGHBORHOOD_CHALLENGE='valid-parens';
const DEPOT_CHALLENGE='max-profit';
const DEPOT_CONFIRMATION='Depot supply prices checked';
const SHELF_CHALLENGE='binary-search';
const SHELF_CONFIRMATION='Supply shelf locations verified';
const neighborhoodTypes=Object.freeze({
  house:{title:'🏠 Housing Block',effect:'Room for neighbors',confirmation:'Address records checked',jobTarget:'address records',accent:'#f0c95a',color:0xf0c95a},
  park:{title:'🌳 Recovery Park',effect:'A green place to gather',confirmation:'Park route signs checked',jobTarget:'park route signs',accent:'#91da9b',color:0x91da9b}
});
function canOfferNeighborhoodJob(state){
  const r=state?.r4Construction,solved=state?.solved;
  return !!(r?.manualStart&&r.starterSuppliesIssued
    &&(r.starterAssisted||solved?.includes(STARTER_CHALLENGE))
    &&!solved?.includes(NEIGHBORHOOD_CHALLENGE));
}
function starterNeighborhoodPreview(state,world,id){
  if((id!=='house'&&id!=='park')||!starterOffer(state,world)||!canOfferNeighborhoodJob(state))return null;
  const challenge=typeof CHALLENGES==='undefined'?null:CHALLENGES.find(c=>c.id===NEIGHBORHOOD_CHALLENGE);
  return {target:neighborhoodTypes[id].jobTarget,challengeId:NEIGHBORHOOD_CHALLENGE,
    challengeTitle:challenge?.title||'Valid Parentheses'};
}
function starterPlacementEffect(world,id){
  if(id!=='house'&&id!=='park')return null;
  const house=id==='house',key=house?'capacity':'happiness';
  const def=C.BuildingRegistry?.definition?.(world,id)||world?.buildingDef?.(id);
  const amount=Number(def?.[house?'population':'happiness']);
  if(!Number.isFinite(amount)||amount<=0)return null;
  return {key,amount,shape:house?'roof':'leaf',color:neighborhoodTypes[id].color,text:`+${amount} base ${key}`};
}
function firstPaidPlacement(state,world,event){
  if(event?.moved||world?.world?.stats?.buildingsPlaced!==1)return null;
  const job=neighborhoodContract(state,world);
  if(!job||job.buildingId!==event?.id||job.x!==event.x||job.y!==event.y||!Number.isFinite(job.placedAt))return null;
  const effect=starterPlacementEffect(world,job.buildingId);
  return effect?{id:job.buildingId,x:job.x,y:job.y,placedAt:job.placedAt,effect}:null;
}
function neighborhoodContract(state,world){
  if(!canOfferNeighborhoodJob(state))return null;
  const b=(world?.placedBuildings?.()||[]).find(tile=>(tile.id==='house'||tile.id==='park')&&Number.isInteger(tile.x)&&Number.isInteger(tile.y));
  if(!b)return null;
  const site={buildingId:b.id,x:b.x,y:b.y,placedAt:b.tile?.placedAt,challengeId:NEIGHBORHOOD_CHALLENGE};
  const copy=neighborhoodTypes[b.id];
  const brief=`Check the bracket pairs in the ${b.id==='house'?'new ':''}${copy.jobTarget}.`;
  return {...copy,...site,brief,hasDraft:hasNeighborhoodDraft(state,site)};
}
function launchNeighborhoodJob(state,world,expected){
  const job=neighborhoodContract(state,world);
  if(!job||typeof selectChallenge!=='function')return false;
  if(expected&&(!job.hasDraft||!sameJobSite(expected,job)))return false;
  selectChallenge(job.challengeId);
  if(state.current!==job.challengeId)return false;
  rememberNeighborhoodJob(state,job.challengeId,job.buildingId,job.x,job.y,job.placedAt);
  return true;
}
// Learn uses the same paid plot and eligibility as the map; ordinary
// practice stays separate and a different active job keeps its origin.
function playlistNeighborhoodOffer(state,world,challengeId){
  const r=state?.r4Construction;
  if(!world||!inspecting(world)||r?.neighborhoodJob||state?.worldOriginMissions?.active
    ||state?.townCenterAdvancement?.practiceId)return null;
  if(challengeId===DEPOT_CHALLENGE){
    if(!r?.manualStart||!r.starterSuppliesIssued||r.neighborhoodCompletion?.depotChecked===true
      ||state.interviewCityCampaign?.active)return null;
    const plot=lastNeighborhoodPlot(state,world);
    const job=plot&&nextNeighborhoodJob(state,world,plot);
    if(job?.id!==DEPOT_CHALLENGE)return null;
    return {buildingId:plot.id,x:plot.x,y:plot.y,placedAt:plot.placedAt,challengeId,brief:job.brief,depot:true};
  }
  const job=neighborhoodContract(state,world);
  if(!job||job.challengeId!==challengeId||!Number.isFinite(job.placedAt)
    ||typeof CHALLENGES==='undefined'||typeof unlocked!=='function')return null;
  const challenge=CHALLENGES.find(c=>c.id===job.challengeId);
  return challenge&&unlocked(challenge)?job:null;
}
function launchPlaylistNeighborhoodJob(state,world,expected){
  const current=playlistNeighborhoodOffer(state,world,expected?.challengeId);
  // Recheck the rendered identity, then use the normal exact-plot launch.
  // An ordinary saved draft can be used without being tagged in advance.
  if(!sameJobSite(expected,current))return false;
  return current.depot
    ?launchNextNeighborhoodJob(state,world,{id:current.buildingId,x:current.x,y:current.y},current.challengeId)
    :launchNeighborhoodJob(state,world);
}
function rememberNeighborhoodJob(state,challengeId,buildingId,x,y,placedAt){
  const origin={challengeId,buildingId,x,y};
  if(Number.isFinite(placedAt))origin.placedAt=placedAt;
  state.r4Construction.neighborhoodJob=origin;
  // The mission was just explicitly selected/rendered before this verified
  // plot identity was attached. Reconcile that exact Code card, without
  // replacing a physical tap target or changing the saved draft.
  if(typeof rememberRenderedCodeOrigin==='function')rememberRenderedCodeOrigin(state,challengeId);
  if(typeof persist==='function')persist(false);
}
function liveJobPlot(state,world,expected){
  const r=state?.r4Construction,origin=r?.neighborhoodJob,copy=origin&&(origin.buildingId==='house'||origin.buildingId==='park')&&neighborhoodTypes[origin.buildingId];
  if(!r?.manualStart||!r.starterSuppliesIssued||!copy)return null;
  // Older saves only recorded the Valid Parentheses trip.
  const challengeId=origin.challengeId||NEIGHBORHOOD_CHALLENGE,firstJob=challengeId===NEIGHBORHOOD_CHALLENGE;
  if(!firstJob&&!Number.isFinite(origin.placedAt))return null;
  if(expected&&(origin.x!==expected.x||origin.y!==expected.y||origin.buildingId!==expected.buildingId
    ||challengeId!==expected.challengeId||origin.placedAt!==expected.placedAt))return null;
  const existing=(world?.placedBuildings?.()||[]).find(b=>b.id===origin.buildingId&&b.x===origin.x&&b.y===origin.y);
  if(!existing||(Number.isFinite(origin.placedAt)&&existing.tile?.placedAt!==origin.placedAt))return null;
  const confirmation=firstJob?copy.confirmation:challengeId===DEPOT_CHALLENGE?DEPOT_CONFIRMATION
    :challengeId===SHELF_CHALLENGE?SHELF_CONFIRMATION:'Neighborhood coding job complete';
  return {...origin,challengeId,confirmation};
}
function sameJobSite(a,b){
  return !!a&&!!b&&Number.isFinite(a.placedAt)&&a.placedAt===b.placedAt
    &&a.buildingId===b.buildingId&&a.x===b.x&&a.y===b.y&&a.challengeId===b.challengeId;
}
function hasNeighborhoodDraft(state,site){
  const saved=state?.r4Construction?.neighborhoodDraft;
  return sameJobSite(saved,site)&&typeof saved.code==='string'&&saved.code===state.attempts?.[site.challengeId];
}
function recordNeighborhoodDraft(state,world,challengeId){
  const r=state?.r4Construction;
  if(state?.current!==challengeId||!r?.neighborhoodJob||state.solved?.includes(challengeId))return false;
  const target=liveJobPlot(state,world);
  if(target?.challengeId!==challengeId||!Number.isFinite(target.placedAt))return false;
  const challenge=typeof CHALLENGES!=='undefined'?CHALLENGES.find(c=>c.id===challengeId):null;
  const code=state.attempts?.[challengeId];
  if(!challenge||typeof code!=='string'||!code.trim()||code.trim()===challenge.starter?.trim()){
    if(sameJobSite(r.neighborhoodDraft,target))delete r.neighborhoodDraft;
    return false;
  }
  const {buildingId,x,y,placedAt}=target;
  // Match the exact source too: a later edit made from ordinary Code doesn't
  // inherit this plot association. The normal editor still owns the draft.
  r.neighborhoodDraft={challengeId,buildingId,x,y,placedAt,code};
  return true;
}
function shelfJobBrief(state,world){
  const target=liveJobPlot(state,world);
  if(state?.current!==SHELF_CHALLENGE||target?.challengeId!==SHELF_CHALLENGE||!hasDepotReceipt(state))return null;
  const {buildingId,x,y}=target;
  if(!sameJobSite({...state.r4Construction.neighborhoodCompletion,challengeId:SHELF_CHALLENGE},target)
    ||!completedNeighborhoodJob(state,world,{id:buildingId,x,y}))return null;
  return 'Supply shelf lookup: find the shelf index for a supply code, or report that it’s missing.';
}
function activeJobBrief(state,world,id){
  if(state?.current!==id||state.solved?.includes(id))return null;
  const target=liveJobPlot(state,world);
  if(target?.challengeId!==id)return null;
  if(id===SHELF_CHALLENGE)return shelfJobBrief(state,world);
  if(id===NEIGHBORHOOD_CHALLENGE){
    const first=neighborhoodContract(state,world);
    return sameJobSite(first,target)?first.brief:null;
  }
  const job=nextNeighborhoodJob(state,world,{id:target.buildingId,x:target.x,y:target.y});
  return job?.id===id?job.brief:null;
}
function neighborhoodWin(state,world,event){
  const id=event?.challenge?.id;
  if(!event?.first||!id||!state?.solved?.includes(id))return null;
  const target=liveJobPlot(state,world);
  if(!target||target.challengeId!==id)return null;
  const r=state.r4Construction,receipt=r.neighborhoodCompletion,{buildingId,x,y,placedAt}=target;
  let changed=false;
  if(id===NEIGHBORHOOD_CHALLENGE&&Number.isFinite(placedAt)&&!receipt){
    r.neighborhoodCompletion={buildingId,x,y,placedAt,...(event.fromAssemble===true?{stackLesson:true}:{})};
    changed=true;
  }else if(id===DEPOT_CHALLENGE&&receipt?.depotChecked!==true
    &&sameJobSite({...receipt,challengeId:id},target)
    &&completedNeighborhoodJob(state,world,{id:buildingId,x,y})){
    receipt.depotChecked=true;
    changed=true;
  }else if(id===SHELF_CHALLENGE){
    if(!hasDepotReceipt(state)||receipt.shelvesChecked===true
      ||!sameJobSite({...receipt,challengeId:id},target)
      ||!completedNeighborhoodJob(state,world,{id:buildingId,x,y}))return null;
    receipt.shelvesChecked=true;
    changed=true;
  }
  if(changed){
    if(typeof persist==='function')persist(false);
    C.events?.emit?.('r4:neighborhood-completed',{buildingId,x,y,placedAt});
  }
  return target;
}
function completedNeighborhoodJob(state,world,plot){
  const saved=state?.r4Construction?.neighborhoodCompletion;
  if(!saved||!Number.isFinite(saved.placedAt)||!state?.solved?.includes(NEIGHBORHOOD_CHALLENGE))return null;
  if(plot?.id!==saved.buildingId||plot.x!==saved.x||plot.y!==saved.y)return null;
  const existing=(world?.placedBuildings?.()||[]).find(b=>b.id===saved.buildingId&&b.x===saved.x&&b.y===saved.y);
  return existing?.tile?.placedAt===saved.placedAt?neighborhoodTypes[saved.buildingId]?.confirmation||null:null;
}
// Credit the construction itself, not the coding receipt or a new payout.
function starterNeighborhoodOutcome(state,world,plot){
  // Once the shelf job earns the full upgrade comparison, stop adding
  // the early contribution row to its receipt. Details still shows the stats.
  if(hasShelfReceipt(state)||!completedNeighborhoodJob(state,world,plot))return null;
  const {id,x,y}=plot,tile=world.tile?.(x,y);
  if(!tile||!(world.constructionProgress?.(tile)>=1))return null;
  if(id==='house'){
    const service=world.buildingServiceStatus?.(x,y);
    const after=service?.housingCapacity;
    if(!Number.isFinite(after)||after<=0)return null;
    const room=service.roadConnected===false&&world.neighbors?.(x,y).some(({x,y})=>{
      const neighbor=world.tile(x,y);
      return !neighbor?.buildingId&&!neighbor?.road;
    });
    return {kind:id,label:'Housing capacity',before:0,after,action:room?'road':null};
  }
  const fx=world.buildingEffects?.(x,y),after=fx?.happiness;
  if(!Number.isFinite(after)||after<=0)return null;
  const canPreview=fx.level<fx.maxLevel&&world.multiResourceUpgradeCost?.(x,y);
  return {kind:id,label:'Happiness',before:0,after,action:canPreview?'park-upgrade':null};
}
function completedStackLesson(state,world,plot){
  return state?.r4Construction?.neighborhoodCompletion?.stackLesson===true
    &&!!completedNeighborhoodJob(state,world,plot);
}
function hasDepotReceipt(state){
  return state?.r4Construction?.neighborhoodCompletion?.depotChecked===true&&state.solved?.includes(DEPOT_CHALLENGE);
}
function hasShelfReceipt(state){
  return hasDepotReceipt(state)&&state.r4Construction.neighborhoodCompletion.shelvesChecked===true
    &&state.solved.includes(SHELF_CHALLENGE);
}
function completedShelfJob(state,world,plot){
  return !!(hasShelfReceipt(state)&&completedNeighborhoodJob(state,world,plot));
}
function completedNeighborhoodJobs(state,world,plot){
  const first=completedNeighborhoodJob(state,world,plot);
  if(!first)return [];
  if(!hasDepotReceipt(state))return [first];
  const jobs=[first,DEPOT_CONFIRMATION];
  if(hasShelfReceipt(state)){
    jobs.push(SHELF_CONFIRMATION);
  }
  return jobs;
}
function neighborhoodJobMarker(state,world){
  const saved=state?.r4Construction?.neighborhoodCompletion;
  if(!saved)return null;
  const {buildingId,x,y,placedAt}=saved;
  if(!completedNeighborhoodJob(state,world,{id:buildingId,x,y}))return null;
  const texture=buildingId==='house'?'job-address-plaque':buildingId==='park'?'job-wayfinding-sign':null;
  const depotTexture=hasDepotReceipt(state)?'job-depot-crate':null;
  return texture?{texture,depotTexture,x,y,placedAt}:null;
}
function nextNeighborhoodJob(state,world,plot){
  if(!completedNeighborhoodJob(state,world,plot)||typeof CHALLENGES==='undefined'||typeof unlocked!=='function')return null;
  const depotDone=hasDepotReceipt(state);
  const next=CHALLENGES.find(c=>c.id===(depotDone?SHELF_CHALLENGE:DEPOT_CHALLENGE));
  if(!next||state.solved?.includes(next.id)||!unlocked(next))return null;
  const site={...state.r4Construction.neighborhoodCompletion,challengeId:next.id};
  return {id:next.id,title:depotDone?'Supply shelf lookup':next.title,hasDraft:hasNeighborhoodDraft(state,site),brief:depotDone
    ?'Find a supply code in the depot’s sorted shelf list.':'Help the depot plan when to buy and sell supplies.'};
}
function launchNextNeighborhoodJob(state,world,plot,expectedId){
  const job=nextNeighborhoodJob(state,world,plot);
  if(!job||job.id!==expectedId||typeof selectChallenge!=='function')return false;
  const {buildingId,x,y,placedAt}=state.r4Construction.neighborhoodCompletion;
  selectChallenge(job.id);
  if(state.current!==job.id)return false;
  rememberNeighborhoodJob(state,job.id,buildingId,x,y,placedAt);
  if(job.id===SHELF_CHALLENGE&&typeof renderChallenge==='function')renderChallenge();
  return true;
}
function focusNeighborhoodReceipt(world,target,{focusReceipt=false,stillValid}={}){
  const {x,y}=target;
  function focus(){
    const selected=world.world?.selected;
    if(currentView()!=='city'||selected?.x!==x||selected?.y!==y||(stillValid&&!stillValid()))return;
    C.CityPayoff?.frameNeighborhoodReturn?.(target);
    if(focusReceipt){
      const title=C.phaserCity?.manager?.el?.querySelector('.p1-manager-title');
      title?.setAttribute('tabindex','-1');
      title?.focus({preventScroll:true});
    }
  }
  // The map and its new selection can lay out on the next frame.
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(focus));
}
function returnToNeighborhood(state,world,expected,{focusReceipt=false}={}){
  const target=expected&&liveJobPlot(state,world,expected);
  if(!target||!go('city'))return null;
  const {x,y}=target,payoff=C.CityPayoff;
  payoff?.beginNeighborhoodReturn?.(target);
  world.select?.(x,y);
  payoff?.neighborhoodReturnCue?.(target);
  delete state.r4Construction.neighborhoodJob;
  if(typeof persist==='function')persist(false);
  focusNeighborhoodReceipt(world,target,{focusReceipt});
  return target;
}
function lastNeighborhoodPlot(state,world){
  const saved=state?.r4Construction?.neighborhoodCompletion;
  if(!saved)return null;
  const {buildingId:id,x,y,placedAt}=saved;
  if(!Number.isInteger(x)||!Number.isInteger(y)||!completedNeighborhoodJob(state,world,{id,x,y}))return null;
  return {id,x,y,placedAt};
}
function inspecting(world){return (world.world?.tool?.mode||'inspect')==='inspect'}
function findLastNeighborhoodJob(state,world){
  const target=lastNeighborhoodPlot(state,world);
  if(!target||!inspecting(world)||currentView()!=='city'||!world.select)return false;
  world.select(target.x,target.y);
  focusNeighborhoodReceipt(world,target,{focusReceipt:true,stillValid:()=>{
    const latest=lastNeighborhoodPlot(state,world);
    return inspecting(world)&&latest&&['id','x','y','placedAt'].every(key=>latest[key]===target[key]);
  }});
  return true;
}
function installLastJobUI(state,world){
  const host=C.phaserCity?.host;
  if(!host||host.querySelector('.r4-last-job-fab'))return;
  const button=document.createElement('button');
  button.type='button';button.className='r4-last-job-fab';button.textContent='Find my last job';
  button.setAttribute('aria-controls','p1BuildingManager');
  const render=()=>{button.hidden=!inspecting(world)||!lastNeighborhoodPlot(state,world)};
  button.addEventListener('click',()=>{findLastNeighborhoodJob(state,world);render()});
  render();
  host.appendChild(button);
  for(const e of ['r4:neighborhood-completed','world:building-unplaced','world:building-demolished',
    'world:building-placed','world:city-restored','world:relocation-finished','world:relocation-cancelled','world:tool']){
    C.events?.on?.(e,render);
  }
}
function renderStarterGoalArt(well,scene,eligible){
  if(!eligible){
    if(well.childElementCount)well.replaceChildren();
    well.hidden=true;return false;
  }
  if(!scene){well.hidden=true;return false}
  if(well.childElementCount===2){well.hidden=false;return true}
  // Wait for BOTH real atlas frames. A half-loaded row would imply one
  // building was unavailable, and the player's text/CTA must remain usable.
  const keys=['bld-house-1','bld-park-1'];
  const art=keys.map(key=>C.BuildingTierVisuals?.atlasPreview?.(scene,key));
  if(!art.every(Boolean)){well.hidden=true;return false}
  art.forEach((canvas,i)=>{canvas.dataset.goalFrame=keys[i];canvas.className='r4-goal-preview'});
  well.replaceChildren(...art);well.hidden=false;return true;
}
// Anchor the body-level first goal to the actual visible map/footer edge.
function firstSuppliesAnchor(map,footer){
  if(!map?.width||!map?.height||!footer?.width||!footer?.height)return null;
  const bottom=Math.floor(Math.min(map.bottom,footer.top))-8;
  const room=bottom-Math.ceil(map.top)-8;
  return room>0?{bottom,room}:null;
}
function installUI(state,world){
  const host=C.phaserCity?.host;
  if(!host||document.querySelector('.r4-start-panel'))return;
  const panel=document.createElement('div');
  panel.className='r4-start-panel';
  panel.style.cssText='position:fixed;left:50%;top:var(--r4-start-top, calc(env(safe-area-inset-top, 0px) + 64px));transform:translateX(-50%);z-index:10050;width:min(calc(100vw - 24px),430px);box-sizing:border-box;padding:10px 12px;border-radius:12px;background:#10241ff2;border:1px solid #68b985;color:#edf9ef;font:12px system-ui;box-shadow:0 8px 28px #0008;pointer-events:auto;touch-action:manipulation';
  panel.innerHTML='<b data-r4-title>🌱 Empty land. Build Codeopolis yourself.</b><div data-r4-copy style="margin-top:4px;opacity:.88">Solve an interview problem to earn your first construction resources.</div><button data-r4-earn type="button" style="margin-top:8px;min-height:44px;border:0;border-radius:9px;padding:8px 12px;background:#f0c95a;color:#17222a;font-weight:900;touch-action:manipulation">💻 Earn starter resources</button>';
  document.body.appendChild(panel);
  const heading=panel.querySelector('[data-r4-title]'),b=panel.querySelector('[data-r4-earn]'),copy=panel.querySelector('[data-r4-copy]');
  copy.setAttribute('aria-live','polite');
  const goalArt=document.createElement('div');
  goalArt.className='r4-goal-art';goalArt.hidden=true;goalArt.setAttribute('aria-hidden','true');
  panel.insertBefore(goalArt,heading);
  const actions=document.createElement('div'),compare=document.createElement('button'),connect=document.createElement('button');
  actions.className='r4-start-actions';
  compare.type='button';
  compare.className='r4-compare-paid';
  compare.textContent='Open Build';
  compare.hidden=true;
  function openCatalog(event){
    const keyboard=event.detail===0;
    C.phaserCity?.catalog?.open?.(null,{focusClose:keyboard,opener:keyboard?event.currentTarget:null});
  }
  compare.onclick=openCatalog;
  connect.type='button';
  connect.className='r4-road-next';
  connect.textContent='Connect your house';
  connect.hidden=true;
  panel.appendChild(actions);actions.append(connect,b,compare);

  let visibilityTimer=null,marker=null,markerKey='',markerScene=null,removed=false,last='';
  const geometryObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>render()):null;
  const watchedGeometry=new WeakSet();
  function watchGeometry(node){if(node&&geometryObserver&&!watchedGeometry.has(node)){watchedGeometry.add(node);geometryObserver.observe(node)}}

  function highlight(job){
    const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
    const key=job&&scene?.tilePolygon?`${job.x},${job.y},${job.buildingId}`:'';
    if(markerKey===key&&markerScene===scene)return;
    marker?.destroy?.();marker=null;markerKey=key;markerScene=scene;
    if(!key)return;
    const polygon=scene.tilePolygon(job.x,job.y);
    marker=scene.add.graphics().setDepth(39);
    marker.lineStyle(5,0x14231f,.9).strokePoints(polygon,true,true);
    marker.lineStyle(2,job.color,1).strokePoints(polygon,true,true);
  }
  function remove(){
    if(visibilityTimer)clearInterval(visibilityTimer);
    geometryObserver?.disconnect();
    highlight(null);removed=true;panel.remove();
  }
  function render(){
    if(removed)return;
    const r=state.r4Construction||{},placed=world?.placedBuildings?.().length||0;
    const job=placed?neighborhoodContract(state,world):null;
    if(placed&&!job){remove();return;}
    const city=currentView()==='city',inspection=!world.world?.tool?.mode||world.world.tool.mode==='inspect';
    // A front-most catalog owns its controls; the starter card must not
    // intercept Close on a short phone. Restore it when back on the map.
    const catalogOpen=!!host.querySelector('#p1BuildingCatalog:not(.hidden)');
    const directoryOpen=!!host.querySelector('#cityBuildingsPanel:not([hidden])');
    const inspectorOpen=document.body.classList.contains('codeopolis-ionic-mobile')&&C.phaserCity?.manager?.isOpen?.();
    const visible=city&&inspection&&!catalogOpen&&!directoryOpen&&!inspectorOpen;
    const hide=()=>{if(panel.style.display!=='none')panel.style.display='none';highlight(null)};
    if(!visible){hide();return;}
    // On the built phone map the restored job card and the resource strip
    // are both interactive. Use the strip's actual bottom (safe area and
    // current shell geometry included), not the unbuilt panel's fixed inset.
    const mobile=document.body.classList.contains('codeopolis-ionic-mobile');
    const phoneMap=job&&mobile;
    const mobileStarter=mobile&&!job&&(unclaimedStarter(state,world)||starterOffer(state,world));
    const footer=mobileStarter?document.querySelector('#codeopolisIonicShell > ion-footer'):null;
    if(mobileStarter){
      watchGeometry(host);watchGeometry(footer);
      const anchor=firstSuppliesAnchor(host.getBoundingClientRect(),footer?.getBoundingClientRect());
      if(!anchor){hide();return;}
      for(const [key,value] of [['--r4-first-anchor',anchor.bottom+'px'],['--r4-first-room',anchor.room+'px']]){
        if(panel.style.getPropertyValue(key)!==value)panel.style.setProperty(key,value);
      }
    }
    const stripNode=phoneMap?host.querySelector('#p2ResourceHud'):null;
    const strip=stripNode?.getBoundingClientRect();
    let maxHeight='';
    // The mobile surface can still be scrolling/reparenting after a paid plot.
    // Do not expose an interactive receipt anchored to a strip outside the
    // visible City. Its negative offset would jump the controls under a tap.
    if(phoneMap){
      const map=host.getBoundingClientRect();
      const header=document.querySelector('#codeopolisIonicShell > ion-header')?.getBoundingClientRect();
      const minTop=Math.max(0,map.top,header?.bottom||0),maxBottom=Math.min(innerHeight,map.bottom);
      if(!strip?.height||!map.width||!map.height||strip.top<minTop-1||strip.bottom>maxBottom+1||strip.bottom<=minTop){
        hide();return;
      }
      // The ordinary dock grows when Road closes or More is opened. Bound
      // this fixed receipt by the real available map interval, rather than
      // assuming a certain number of wrapped rows or system font metrics.
      const dock=host.querySelector('.hud-dock');
      watchGeometry(host);watchGeometry(stripNode);watchGeometry(dock);
      const dockRect=dock?.getBoundingClientRect();
      const bottom=dockRect?.height&&getComputedStyle(dock).visibility==='visible'?Math.min(maxBottom,dockRect.top):maxBottom;
      const room=Math.floor(bottom-Math.ceil(strip.bottom)-16);
      if(dock?.classList.contains('hud-dock-open')||room<76){
        hide();return;
      }
      maxHeight=`${room}px`;
    }
    const top=strip?.height>0?`${Math.ceil(strip.bottom)+8}px`:'';
    if(panel.style.getPropertyValue('--r4-start-top')!==top)panel.style.setProperty('--r4-start-top',top);
    if(panel.style.maxHeight!==maxHeight)panel.style.maxHeight=maxHeight;
    const display=phoneMap?'flex':'block';
    if(panel.style.display!==display)panel.style.display=display;
    highlight(job);
    const tile=job&&world.tile?.(job.x,job.y);
    const ready=tile&&(tile.constructionStatus==='complete'||(!tile.constructionStatus&&!tile.constructionMs));
    const effect=ready?starterPlacementEffect(world,job.buildingId):null;
    const paid=paidStarterInventory(state,world);
    const stage=r.stage==='build'?'build':r.pendingMission?'solve':'earn';
    panel.toggleAttribute('data-first-supplies-step',mobileStarter);
    renderStarterGoalArt(goalArt,C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity'),
      mobileStarter&&stage!=='build'&&!paid.length);
    const direct=mobileStarter&&stage==='build'&&paid.length===1?paid[0]:null;
    compare.hidden=!direct;
    actions.classList.toggle('has-compare',!!direct);
    const roads=C.phaserCity?.roads;
    const roadNext=job?.buildingId==='house'&&roads?.canStartFirstHouse?.(job)===true;
    connect.hidden=!roadNext;
    actions.classList.toggle('has-road-next',roadNext);
    const key=job?[job.buildingId,job.x,job.y,job.placedAt,job.hasDraft,effect?.text,roadNext].join(',')
      :[mobileStarter,stage,paid.map(({id})=>id).join(',')].join(':');
    if(last===key)return;
    last=key;
    heading.textContent=job?`${job.title} placed`:mobileStarter?'Your first building':'🌱 Empty land. Build Codeopolis yourself.';
    panel.style.borderColor=job?job.accent:'#68b985';
    b.style.backgroundColor=roadNext?'#bfd9cc':job?job.accent:'#f0c95a';
    if(job){
      panel.dataset.starterBuilding=job.buildingId;
      copy.textContent=`${job.effect}${effect?` (${effect.text})`:''}. Next job (optional): ${job.brief}`;
      b.textContent=job.hasDraft?'Continue: Valid Parentheses':'Start next coding job';
      b.onclick=()=>launchNeighborhoodJob(state,world,job.hasDraft?job:null);
      connect.onclick=event=>{
        const current=neighborhoodContract(state,world);
        if(currentView()==='city'&&sameJobSite(job,current)){
          roads?.startFirstHouse?.(current,{keyboard:event.detail===0});
        }
      };
    }else{
      delete panel.dataset.starterBuilding;
      if(r.stage==='build'){
        copy.textContent=paid.length===1?paid[0].def.name+' is already paid for. '+(mobileStarter?'Pick its spot on the map.':'Open Build to pick its spot.')
          :paid.length?(mobileStarter?'Your starter buildings are already paid for. Pick one and place it.':'Your starter buildings are already paid for. Open Build to place one.')
          :r.starterSuppliesIssued?'First job complete. Choose a Housing Block or Recovery Park, then pick its spot.':'Resources earned. Open Build, choose your first structure, then place it on the map.';
        b.textContent=mobileStarter?(direct?'Resume first placement':paid.length?'Choose a paid building':'Choose your first building'):'🏗️ Open Build';
        b.onclick=event=>{
          if(direct&&resumePaidStarter(state,world,STARTER_CHALLENGE,direct.id,{focusPlacement:event.detail===0}))return;
          openCatalog(event);
        };
      }else if(stage==='solve'){
        copy.textContent=mobileStarter?'Finish the supply job, then choose a Housing Block for more neighbors or a Recovery Park for more Happiness.'
          :'Complete the coding mission, then return here to build.';
        b.textContent=mobileStarter?'Resume starter coding job':'💻 Return to coding';
        b.onclick=()=>{panel.style.display='none';if(mobileStarter)goStarterSupplyJob(state,world,{resume:true});else go('challenge');};
      }else{
        copy.textContent=mobileStarter?'Pass a coding job, then choose a Housing Block for more neighbors or a Recovery Park for more Happiness.'
          :'Solve an interview problem to earn your first construction resources.';
        b.textContent=mobileStarter?'Earn supplies for your first building':'💻 Earn starter resources';
        b.onclick=()=>mobileStarter?goStarterSupplyJob(state,world):launchResourceMission(state);
      }
    }
  }
  render();
  if(!removed)visibilityTimer=setInterval(render,150);
  C.events?.on?.('catalog:closed',render);
  for(const e of ['learning:resource-earned','world:building-placed','world:construction-complete','world:building-unplaced','world:building-demolished','world:road-changed','world:city-restored','world:tool','challenge:solved']){
    C.events?.on?.(e,()=>setTimeout(render,0));
  }
}
const modelWorlds=new WeakSet();
function installModel(state,world){
  if(!state||!world)return false;
  clearStarter(state,world);
  if(state.r4Construction?.manualStart&&!modelWorlds.has(world)){
    state.playableSettlement={version:VERSION,manualStart:true,bootstrapped:false};
    modelWorlds.add(world);
    C.events?.on?.('learning:resource-earned',payload=>onResource(state,payload,world));
    C.events?.on?.('world:building-placed',()=>{
      if(state.r4Construction?.coldChoice&&world.placedBuildings?.().length)delete state.r4Construction.coldChoice;
    });
  }
  return true;
}
function install(state,world){
  if(!installModel(state,world))return false;
  if(state.r4Construction?.manualStart){
    supersedeLegacyOnboarding(state);
    installUI(state,world);installLastJobUI(state,world);
  }
  return true;
}
function audit(state,world){return{version:VERSION,manualStart:!!state?.r4Construction?.manualStart,stage:state?.r4Construction?.stage||null,placed:world?.placedBuildings?.().length||0,roads:world?.roadTiles?.().length||0,firstBuildReady:firstBuildReady(state)}}C.ManualConstructionLoop={VERSION,virgin,clearStarter,currentView,go,unclaimedStarter,launchResourceMission,onResource,completeAssistedStarter,starterOffer,openStarterBuild,paidStarterOffer,resumePaidStarter,starterNeighborhoodPreview,firstPaidPlacement,neighborhoodContract,launchNeighborhoodJob,playlistNeighborhoodOffer,launchPlaylistNeighborhoodJob,recordNeighborhoodDraft,shelfJobBrief,activeJobBrief,neighborhoodWin,completedNeighborhoodJob,completedNeighborhoodJobs,starterNeighborhoodOutcome,completedStackLesson,completedShelfJob,neighborhoodJobMarker,nextNeighborhoodJob,launchNextNeighborhoodJob,returnToNeighborhood,lastNeighborhoodPlot,findLastNeighborhoodJob,supersedeLegacyOnboarding,installModel,install,audit};})(window.Codeopolis);
