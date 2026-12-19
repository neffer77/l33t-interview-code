(function(C){
  'use strict';
  const VERSION=1;
  function ensure(state){const x=C.LearningCityLoop?.ensure?.(state)||(state.learningCity||(state.learningCity={}));if(!('buildReady' in x))x.buildReady=null;return x}
  function snapshot(){const s=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');return s?.adapter?.snapshot?.()||s?.snapshot||null}
  function completed(result){return !!result?.buildingId&&Array.isArray(result?.contract?.requirements)&&result.contract.requirements.length===0}
  function siteFor(result){const snap=snapshot();if(!snap)return null;const def=result?.building||result?.contract?.building||{};return C.CityLearningMapBeacon?.suggestedSite?.(snap,def)||null}
  function windFarmBlocker(state,world,result){
    if(result.buildingId!=='solar')return null;
    const status=C.BuildingRegistry?.status?.(world,state,result.buildingId);
    const research=typeof windFarmResearch==='function'&&windFarmResearch();
    if(research?.target?.name){
      const step=research.step?.name;
      return `Requires ${research.target.name}${step&&step!==research.target.name?` · Start with ${step}`:''}`;
    }
    if(!status)return 'Check Build for any remaining requirements.';
    if(status.locked)return status.locked;
    if(status.canAcquire||status.owned>0)return null;
    const missing=C.MultiResourceEconomy?.formatMissing?.(state,status.economyCost);
    return missing?`Still needed to build: ${missing}`:'Still need construction resources to build.';
  }
  function prepare(state,world,result){
    if(!completed(result))return null;
    const x=ensure(state),blocker=windFarmBlocker(state,world,result);
    if(blocker){
      if(x.buildReady?.buildingId===result.buildingId)x.buildReady=null;
      result.unlocked=false;
      result.feedback={...result.feedback,kind:'progress',icon:'🎯',title:'Wind Farm Materials goal met',detail:blocker,percent:100,buildReady:false};
      C.events?.emit?.('learning-city:goal-met',result.feedback);
      return null;
    }
    const site=siteFor(result);x.buildReady={buildingId:result.buildingId,building:result.building||result.contract?.building||null,site:site?{x:site.x,y:site.y}:null,completedAt:Date.now()};result.unlocked=true;result.feedback=result.feedback||C.LearningCityLoop?.feedbackModel?.(result)||{};Object.assign(result.feedback,{kind:'unlock',icon:'🏛️',title:`${x.buildReady.building?.name||result.buildingId} unlocked!`,detail:'Learning contract complete — place the blueprint in your city.',percent:100,buildReady:true});C.events?.emit?.('learning-city:build-ready',{...x.buildReady});return x.buildReady}
  function ready(state,buildingId=null){const r=ensure(state).buildReady;return r&&(!buildingId||r.buildingId===buildingId)?r:null}
  function freshSite(world,entry){if(entry?.site&&world?.canPlaceBuilding?.(entry.buildingId,entry.site.x,entry.site.y)?.ok)return entry.site;const snap=snapshot(),def=entry?.building||C.BuildingRegistry?.definition?.(world,entry?.buildingId),s=snap&&C.CityLearningMapBeacon?.suggestedSite?.(snap,def);return s?{x:s.x,y:s.y}:null}
  function buildNow(state,world,buildingId=null){const x=ensure(state),entry=ready(state,buildingId);if(!entry)return{ok:false,reason:'No completed city learning goal is ready to build.'};const status=C.BuildingRegistry?.status?.(world,state,entry.buildingId);if(status?.locked)return{ok:false,reason:status.locked};if(!status?.owned){const purchase=C.MultiResourceEconomy?.purchaseBuilding?.(world,state,entry.buildingId);if(!purchase?.ok)return{ok:false,reason:purchase?.reason||'The learning contract is complete, but the city still needs construction resources.',ready:entry}}
    const site=freshSite(world,entry);if(!site)return{ok:false,reason:'No valid blueprint site is available. Open the building catalog to place it manually.',ready:entry};const placed=world?.placeBuilding?.(entry.buildingId,site.x,site.y,{construction:true});if(!placed?.ok)return{ok:false,reason:placed?.reason||'Could not place the building.',ready:entry};x.buildReady=null;try{typeof persist==='function'&&persist(false)}catch{}C.events?.emit?.('learning-city:goal-built',{buildingId:entry.buildingId,building:entry.building,site,completedAt:entry.completedAt});C.CityLearningMapBeacon?.clear?.();C.phaserCity?.catalog?.close?.();C.phaserCity?.learningNavigator?.render?.();return{ok:true,buildingId:entry.buildingId,site,placed}}
  function patchCatalog(state,world){const p=C.BuildingCatalogUI?.prototype;if(!p||p.__p3iBuildPatched)return false;p.__p3iBuildPatched=true;const original=p.acquire;p.acquire=function(id){if(ready(this.state||state,id)){const r=buildNow(this.state||state,this.world||world,id);if(r.ok){this.notify?.(`🏗️ ${r.buildingId} construction started at the learning blueprint`);return true}this.notify?.(`⚠️ ${r.reason}`);if(!/resources|afford/i.test(r.reason||''))return false}return original.call(this,id)};return true}
  function install(state,world){ensure(state);patchCatalog(state,world);if(install._done)return true;install._done=true;C.events?.on?.('learning-city:visible-consequence',result=>prepare(state,world,result));C.events?.on?.('world:building-placed',e=>{const x=ensure(state);if(x.buildReady?.buildingId===e?.id)x.buildReady=null});C.events?.on?.('civilization:phaser-ready',()=>patchCatalog(state,world));return true}
  C.GoalCompletionBuildFlow={VERSION,ensure,completed,siteFor,prepare,ready,freshSite,buildNow,patchCatalog,install};
})(window.Codeopolis);
