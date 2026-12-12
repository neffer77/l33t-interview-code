(function(C){
  'use strict';
  const MAX_LEVEL=3;
  function baseEffects(def,level){
    const mult=1+(level-1)*.5;
    return{level,maxLevel:MAX_LEVEL,multiplier:mult,population:Math.round((def.population||0)*mult),energy:Math.round((def.energy||0)*mult),happiness:Math.round((def.happiness||0)*mult),moneyRate:Number(((def.moneyRate||0)*mult).toFixed(1)),researchRate:Number(((def.researchRate||0)*mult).toFixed(1))}
  }
  function earnedUpgradeOffer(state,world,plot){
    if(!C.ManualConstructionLoop?.completedShelfJob?.(state,world,plot))return null;
    const {id,x,y}=plot,tile=world.tile(x,y);
    if(!tile||tile.buildingId!==id||!(world.constructionProgress(tile)>=1))return null;
    const def=C.BuildingRegistry?.definition?.(world,id);
    if(!def)return null;
    const level=world.buildingLevel(x,y),finished=level>=MAX_LEVEL;
    const cost=finished?null:world.multiResourceUpgradeCost?.(x,y);
    if(!finished&&!cost)return null;
    const fromLevel=finished?1:level,toLevel=finished?level:level+1;
    const earnedGrowth=state.simCityGrowth?.history?.some(row=>row.kind==='upgrade'&&row.id===id
      &&row.x===x&&row.y===y&&row.at>=tile.placedAt&&row.level<=level)===true;
    const key=id==='house'?'population':'happiness';
    const label=key==='population'?'Base capacity':'Base happiness';
    return {id,x,y,placedAt:tile.placedAt,level,fromLevel,toLevel,finished,earnedGrowth,cost,
      effect:{label,before:baseEffects(def,fromLevel)[key],after:baseEffects(def,toLevel)[key]}};
  }
  function install(){
    const World=C.get?.('WorldSystem');if(!World||World.prototype.__p1cManagementInstalled)return false;
    const p=World.prototype;p.__p1cManagementInstalled=true;
    const originalNormalize=p.normalize;
    p.buildingLevel=function(x,y){const a=this.anchorFor?this.anchorFor(x,y):{x,y},t=this.tile(a.x,a.y);return Math.max(1,Math.min(MAX_LEVEL,Number(t?.level)||1))};
    p.upgradeCost=function(x,y){const a=this.anchorFor?this.anchorFor(x,y):{x,y},t=this.tile(a.x,a.y);if(!t?.buildingId)return null;const def=C.BuildingRegistry?.definition?.(this,t.buildingId)||this.buildingDef(t.buildingId)||{},level=this.buildingLevel(a.x,a.y);if(level>=MAX_LEVEL)return null;const base=Math.max(80,Number(def.cost)||240);return Math.round(base*(0.55+level*.45));};
    p.upgradeBuilding=function(x,y,state){const a=this.anchorFor?this.anchorFor(x,y):{x,y},t=this.tile(a.x,a.y);if(!t?.buildingId)return{ok:false,reason:'No building selected'};const level=this.buildingLevel(a.x,a.y);if(level>=MAX_LEVEL)return{ok:false,reason:'Building is already max level'};if(this.constructionProgress?.(t)<1)return{ok:false,reason:'Finish construction before upgrading'};const cost=this.upgradeCost(a.x,a.y);if((state?.money||0)<cost)return{ok:false,reason:`Need ${cost} money`};state.money-=cost;t.level=level+1;t.upgradedAt=Date.now();C.events.emit('world:building-upgraded',{id:t.buildingId,x:a.x,y:a.y,level:t.level,cost});C.events.emit('world:selected',this.world.selected);return{ok:true,id:t.buildingId,x:a.x,y:a.y,level:t.level,cost}};
    p.demolishBuilding=function(x,y,{refundRate=.35}={}){const a=this.anchorFor?this.anchorFor(x,y):{x,y},t=this.tile(a.x,a.y);if(!t?.buildingId||t.buildingId==='camp')return{ok:false,reason:'This building cannot be demolished'};const id=t.buildingId,def=C.BuildingRegistry?.definition?.(this,id)||this.buildingDef(id)||{},level=this.buildingLevel(a.x,a.y),refund=Math.round((Number(def.cost)||0)*refundRate*(1+(level-1)*.35));const r=this.unplaceBuilding(a.x,a.y);if(!r.ok)return r;const idx=(this.state?.buildings||[]).lastIndexOf?.(id);if(Number.isInteger(idx)&&idx>=0)this.state.buildings.splice(idx,1);C.events.emit('world:building-demolished',{id,x:a.x,y:a.y,level,refund});return{ok:true,id,refund,level}};
    p.buildingEffects=function(x,y){const a=this.anchorFor?this.anchorFor(x,y):{x,y},t=this.tile(a.x,a.y);if(!t?.buildingId)return null;const def=C.BuildingRegistry?.definition?.(this,t.buildingId)||this.buildingDef(t.buildingId)||{},level=this.buildingLevel(a.x,a.y);return baseEffects(def,level)};
    p.normalize=function(world){originalNormalize.call(this,world);for(const t of Object.values(world.tiles||{})){if(!t?.buildingId)continue;t.level=Math.max(1,Math.min(MAX_LEVEL,Number(t.level)||1));if(t.upgradedAt&&!Number.isFinite(Number(t.upgradedAt)))delete t.upgradedAt}};
    if(typeof productionRates==='function'&&!productionRates.__p1cWrapped){const legacy=productionRates;productionRates=function(){const r=legacy.apply(this,arguments),world=C.game?.world;if(!world)return r;let extraMoney=0,extraResearch=0,extraPopulation=0,extraEnergy=0,extraHappiness=0;for(const b of world.placedBuildings()){const fx=world.buildingEffects?.(b.x,b.y);if(!fx||fx.level<=1)continue;const def=C.BuildingRegistry?.definition?.(world,b.id)||world.buildingDef(b.id)||{},bonus=(fx.multiplier-1);extraMoney+=(def.moneyRate||0)*bonus;extraResearch+=(def.researchRate||0)*bonus;extraPopulation+=(def.population||0)*bonus;extraEnergy+=(def.energy||0)*bonus;extraHappiness+=(def.happiness||0)*bonus}if(Number.isFinite(r.moneyRate))r.moneyRate+=extraMoney;if(Number.isFinite(r.researchRate))r.researchRate+=extraResearch;if(Number.isFinite(r.popBonus))r.popBonus+=extraPopulation;if(Number.isFinite(r.energyDelta))r.energyDelta+=extraEnergy;if(Number.isFinite(r.happyBonus))r.happyBonus+=extraHappiness;return r};productionRates.__p1cWrapped=true}
    return true;
  }
  C.register('BuildingManagement',{install,MAX_LEVEL,earnedUpgradeOffer});
})(window.Codeopolis);
