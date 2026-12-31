(function(C){
  'use strict';
  const ADVANCED_DISTRICTS=new Set(['graphs','dp','systems','reliability','infrastructure','network']);
  function baseFor(world,id){return world.buildingDef(id)||((typeof BUILDINGS!=='undefined')?BUILDINGS.find(b=>b.id===id):null)||{id,name:id,icon:'🏢',district:'core'}}
  function definition(world,id){
    const base=baseFor(world,id),district=String(base.district||'core').toLowerCase();
    const advanced=ADVANCED_DISTRICTS.has(district)||/(transit|network|optimization|resilien|data center|institute|campus|exchange)/i.test(base.name||id);
    return Object.freeze({
      id,name:base.name||id,icon:base.icon||'🏢',district,
      footprint:base.footprint|| (advanced?{w:2,h:2}:{w:1,h:1}),
      cost:Number(base.cost)||0,desc:base.desc||'',requiresTech:base.requiresTech||null,requiresEra:Number(base.requiresEra)||null,
      population:Number(base.population)||0,energy:Number(base.energy)||0,happiness:Number(base.happiness)||0,
      moneyRate:Number(base.moneyRate)||0,researchRate:Number(base.researchRate)||0
    });
  }
  function cells(def,x,y){const out=[];for(let dy=0;dy<def.footprint.h;dy++)for(let dx=0;dx<def.footprint.w;dx++)out.push({x:x+dx,y:y+dy,anchor:dx===0&&dy===0});return out}
  function lockReason(state,def,{useStarterPrice=false,useEconomyPrice=false}={}){
    // The earned starter choices are funded at the catalog price. Keep legacy
    // tech/era gates, but don't also charge admission at the old sticker price.
    // Modern quote affordability belongs to MultiResourceEconomy. Legacy
    // callers still use their original sticker/eligibility semantics.
    const legacy=useStarterPrice||useEconomyPrice?{...def,cost:0}:def;
    try{if(typeof buildingLockedReason==='function'){const r=buildingLockedReason(legacy);if(r)return String(r)}}catch{}
    if(def.requiresTech&&!(state.tech||[]).includes(def.requiresTech))return `Research ${def.requiresTech} first`;
    if(def.requiresEra&&(state.eraLevel||1)<def.requiresEra)return `Requires Age ${def.requiresEra}`;
    const mastery=C.MasteryBuildingGates?.status?.(state,def);if(mastery?.required&&!mastery.met)return mastery.text;
    return null;
  }
  function status(world,state,id){
    const useStarterPrice=(id==='house'||id==='park')&&C.ManualConstructionLoop?.starterOffer?.(state,world);
    const def=definition(world,id),masteryGate=C.MasteryBuildingGates?.status?.(state,def)||null,locked=lockReason(state,def,{useStarterPrice,useEconomyPrice:true}),owned=world.inventory().find(v=>v.id===id)?.count||0,economyCost=C.MultiResourceEconomy?.buildCost?.(def)||{money:def.cost,resources:{}},affordable=C.MultiResourceEconomy?.canAfford?.(state,economyCost)??((state.money||0)>=def.cost),missing=C.MultiResourceEconomy?.missing?.(state,economyCost)||{};
    return{def,locked,masteryGate,owned,economyCost,missing,affordable,canAcquire:!locked&&affordable,canPlace:owned>0};
  }
  function catalog(world,state){return (typeof BUILDINGS==='undefined'?[]:BUILDINGS).map(b=>C.BuildingRegistry.status(world,state,b.id))}
  C.BuildingRegistry={definition,cells,status,catalog,lockReason};
})(window.Codeopolis);
