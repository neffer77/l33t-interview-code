(function(C){
  'use strict';
  const VERSION=2;
  function ensure(state){const x=C.LearningCityLoop?.ensure?.(state)||(state.learningCity||(state.learningCity={}));if(!('buildReady' in x))x.buildReady=null;return x}
  function completed(result){return !result?.purchaseFunding&&!!result?.buildingId&&Array.isArray(result?.contract?.requirements)&&result.contract.requirements.length===0}
  function blockerFor(state,world,result){
    const status=C.BuildingRegistry?.status?.(world,state,result.buildingId);
    if(result.buildingId==='solar'){
      const research=typeof windFarmResearch==='function'&&windFarmResearch();
      if(research?.target?.name){
        const step=research.step?.name;
        return `Requires ${research.target.name}${step&&step!==research.target.name?` · Start with ${step}`:''}`;
      }
    }
    if(!status)return 'Check Build for any remaining requirements.';
    if(status.locked)return status.locked;
    if(status.canAcquire||status.owned>0)return null;
    const missing=C.MultiResourceEconomy?.formatMissing?.(state,status.economyCost);
    return missing?`Still needed to build: ${missing}`:'Still need construction resources to build.';
  }
  function prepare(state,world,result){
    if(!completed(result))return null;
    const x=ensure(state),blocker=blockerFor(state,world,result);
    const name=result.building?.name||result.contract?.building?.name||result.buildingId;
    if(blocker){
      if(x.buildReady?.buildingId===result.buildingId)x.buildReady=null;
      result.unlocked=false;
      result.feedback={...result.feedback,kind:'progress',icon:'🎯',title:result.buildingId==='solar'?'Wind Farm Materials goal met':`${name} learning goal met`,detail:blocker,percent:100,buildReady:false};
      C.events?.emit?.('learning-city:goal-met',result.feedback);return null;
    }
    // A learned blueprint is not a reservation or a purchase. Only the
    // ordinary priced catalog can start placement, and the player chooses
    // the actual legal plot (including the exact site-impact preview).
    x.buildReady={buildingId:result.buildingId,building:result.building||result.contract?.building||null,site:null,completedAt:Date.now()};
    result.unlocked=true;result.feedback=result.feedback||C.LearningCityLoop?.feedbackModel?.(result)||{};
    Object.assign(result.feedback,{kind:'unlock',icon:'🏛️',title:`${name} unlocked!`,detail:'Learning contract complete — review the build cost and choose your plot.',percent:100,buildReady:true});
    C.events?.emit?.('learning-city:build-ready',{...x.buildReady});return x.buildReady;
  }
  function ready(state,buildingId=null){const r=ensure(state).buildReady;return r&&(!buildingId||r.buildingId===buildingId)?r:null}
  // Compatibility entry point for the completed learning goal action. It
  // reviews the exact card; it must never buy or place a building itself.
  function buildNow(state,world,buildingId=null){
    const entry=ready(state,buildingId),catalog=C.phaserCity?.catalog;
    if(!entry)return{ok:false,reason:'No completed city learning goal is ready to review.'};
    if(!catalog?.open)return{ok:false,reason:'Open Build to review this completed goal.',ready:entry};
    catalog.open(null,{reviewId:entry.buildingId});return{ok:true,reviewing:true,ready:entry};
  }
  function confirmPlacement(state,world,receipt){
    const entry=ready(state,receipt?.id);
    if(!entry||!receipt?.fromInventory||receipt.moved||!Number.isFinite(receipt.placedAt))return null;
    const tile=world?.tile?.(receipt.x,receipt.y);
    if(tile?.buildingId!==entry.buildingId||tile.placedAt!==receipt.placedAt)return null;
    // Ordinary placement persists the lot first; also persist retirement of
    // the matching goal so a reload cannot revive a completed blueprint.
    ensure(state).buildReady=null;
    try{typeof persist==='function'&&persist(false)}catch{}
    const event={buildingId:entry.buildingId,building:entry.building,site:{x:receipt.x,y:receipt.y},placedAt:receipt.placedAt,completedAt:entry.completedAt};
    if(!ensure(state).goal||ensure(state).goal.buildingId===entry.buildingId)C.CityLearningMapBeacon?.clear?.();
    C.phaserCity?.learningNavigator?.render?.();
    C.events?.emit?.('learning-city:goal-built',event);return event;
  }
  function install(state,world){
    ensure(state);if(install._done)return true;install._done=true;
    C.events?.on?.('learning-city:visible-consequence',result=>prepare(state,world,result));
    C.events?.on?.('placement:confirmed',receipt=>confirmPlacement(state,world,receipt));
    return true;
  }
  C.GoalCompletionBuildFlow={VERSION,ensure,completed,prepare,ready,buildNow,confirmPlacement,install};
})(window.Codeopolis);
