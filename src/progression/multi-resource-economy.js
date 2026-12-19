(function(C){
  'use strict';
  const SUPPORT={materials:'trade',trade:'materials',research:'materials',compute:'research',infrastructure:'materials',stability:'infrastructure'};
  function primaryFor(def={}){const d=String(def.district||'').toLowerCase().replace(/[ -]+/g,'_');return C.ConceptResources?.DISTRICT_MAP?.[d]||C.ConceptResources?.conceptKey?.({challenge:def})||'materials'}
  function buildCost(def={}){const money=Math.max(0,Math.round((Number(def.cost)||0)*.55)),primary=primaryFor(def),support=SUPPORT[primary]||'materials',units=Math.max(4,Math.round(Math.max(80,Number(def.cost)||160)/55)),resources={[primary]:Math.max(3,Math.round(units*.7))};if(support!==primary)resources[support]=Math.max(2,Math.round(units*.3));return{money,resources}}
  function upgradeCost(world,x,y){const a=world.anchorFor?.(x,y)||{x,y},t=world.tile(a.x,a.y);if(!t?.buildingId)return null;const def=C.BuildingRegistry.definition(world,t.buildingId),level=world.buildingLevel?.(a.x,a.y)||1;if(level>=3)return null;const base=buildCost(def),mult=level===1?.7:1.15,resources={};for(const [id,n] of Object.entries(base.resources))resources[id]=Math.max(2,Math.round(n*mult));return{money:Math.max(40,Math.round(base.money*mult)),resources}}
  function missing(state,cost={}){const out={money:Math.max(0,(Number(cost.money)||0)-(Number(state.money)||0)),resources:C.ConceptResources.missing(state,cost.resources||{})};if(!out.money)delete out.money;return out}
  function canAfford(state,cost={}){const m=missing(state,cost);return !m.money&&Object.keys(m.resources||{}).length===0}
  function spend(state,cost={},source='economy',{notify=true}={}){const miss=missing(state,cost);if(miss.money||Object.keys(miss.resources||{}).length)return{ok:false,missing:miss};const resourceSpend=C.ConceptResources.spend(state,cost.resources||{},source,{notify});if(!resourceSpend.ok)return resourceSpend;state.money=Math.max(0,(Number(state.money)||0)-(Number(cost.money)||0));if(notify)C.events?.emit?.('economy:spent',{cost,source,money:state.money,balances:C.ConceptResources.balances(state)});return{ok:true,cost}}
  // Effect readers may normalize operation/supply state. Give the exact
  // production pipeline its own copies even when evaluating the current tier.
  function previewUpgrade(world,x,y){
    const a=world.anchorFor?.(x,y)||{x,y},tile=world.tile(a.x,a.y);
    if(!tile?.buildingId||world.constructionProgress?.(tile)<1)return null;
    const cost=upgradeCost(world,a.x,a.y);
    if(!cost)return null;
    const worldCopy=Object.create(Object.getPrototypeOf(world));
    const {state:copy,model}=structuredClone({state:world.state,model:world.world});
    worldCopy.world=copy.world=model;
    worldCopy.state=worldCopy.previewEffectState=copy;
    const current=worldCopy.buildingEffects(a.x,a.y);
    if(!current)return null;
    const copiedTile=worldCopy.tile(a.x,a.y);
    const affordable=spend(copy,cost,'upgrade-preview',{notify:false}).ok;
    // An unfunded upgrade shows the next tier at today's resources, not
    // a prediction about the unknown city state when the player can buy it.
    copiedTile.level=current.level+1;
    const next=worldCopy.buildingEffects(a.x,a.y);
    return next?{cost,current,next,affordable}:null;
  }
  function refund(state,cost={},rate=.35,source='refund',{includeMoney=true}={}){const money=includeMoney?Math.max(0,Math.round((Number(cost.money)||0)*rate)):0;if(includeMoney)state.money=(Number(state.money)||0)+money;const resources=C.ConceptResources.refund(state,cost.resources||{},rate,source);return{money,resources}}
  function format(cost={}){const parts=[];if(cost.money)parts.push(`💰 ${cost.money}`);for(const [id,n] of Object.entries(cost.resources||{})){const d=C.ConceptResources.RESOURCE_DEFS[id];parts.push(`${d?.icon||'◆'} ${n}`)}return parts.join(' · ')||'Free'}
  function formatMissing(state,cost={}){const m=missing(state,cost),parts=[];if(m.money)parts.push(`💰 ${m.money}`);for(const [id,n] of Object.entries(m.resources||{})){const d=C.ConceptResources.RESOURCE_DEFS[id];parts.push(`${d?.icon||'◆'} ${n} ${d?.name||id}`)}return parts.join(' · ')}
  function purchaseBuilding(world,state,id){const s=C.BuildingRegistry.status(world,state,id);if(s.locked)return{ok:false,reason:s.locked};if(s.owned)return{ok:true,owned:true,cost:null};const cost=s.economyCost||buildCost(s.def);if(!canAfford(state,cost))return{ok:false,reason:`Need ${formatMissing(state,cost)}`,missing:missing(state,cost),cost};const paid=spend(state,cost,`building:${id}`);if(!paid.ok)return paid;state.buildings=state.buildings||[];state.buildings.push(id);C.events?.emit?.('economy:building-purchased',{id,cost});return{ok:true,owned:false,cost}}
  function install(){const World=C.get?.('WorldSystem');if(!World||World.prototype.__p2bEconomyInstalled)return false;const p=World.prototype;p.__p2bEconomyInstalled=true;const legacyDemolish=p.demolishBuilding;p.multiResourceUpgradeCost=function(x,y){return upgradeCost(this,x,y)};p.upgradeBuilding=function(x,y,state){const a=this.anchorFor?.(x,y)||{x,y},t=this.tile(a.x,a.y);if(!t?.buildingId)return{ok:false,reason:'No building selected'};const level=this.buildingLevel?.(a.x,a.y)||1;if(level>=3)return{ok:false,reason:'Building is already max level'};if(this.constructionProgress?.(t)<1)return{ok:false,reason:'Finish construction before upgrading'};const cost=upgradeCost(this,a.x,a.y);if(!canAfford(state,cost))return{ok:false,reason:`Need ${formatMissing(state,cost)}`,cost,missing:missing(state,cost)};const paid=spend(state,cost,`upgrade:${t.buildingId}:L${level+1}`);if(!paid.ok)return{ok:false,reason:'Insufficient resources',...paid};t.level=level+1;t.upgradedAt=Date.now();C.events.emit('world:building-upgraded',{id:t.buildingId,x:a.x,y:a.y,level:t.level,cost:cost.money,economyCost:cost});C.events.emit('world:selected',this.world.selected);return{ok:true,id:t.buildingId,x:a.x,y:a.y,level:t.level,cost:cost.money,economyCost:cost}};p.upgradeBuilding.__p2bWrapped=true;if(legacyDemolish)p.demolishBuilding=function(x,y,opts={}){const a=this.anchorFor?.(x,y)||{x,y},t=this.tile(a.x,a.y),def=t?.buildingId?C.BuildingRegistry.definition(this,t.buildingId):null,resourceCost=def?buildCost(def):null,r=legacyDemolish.call(this,x,y,opts);if(r?.ok&&resourceCost){const rate=Number(opts.refundRate)||.35;r.resourceRefund=refund(this.state,resourceCost,rate,`demolish:${r.id}`,{includeMoney:false}).resources;C.events?.emit?.('economy:demolition-refund',{id:r.id,resources:r.resourceRefund})}return r};return true}
  C.MultiResourceEconomy={SUPPORT,primaryFor,buildCost,upgradeCost,previewUpgrade,missing,canAfford,spend,refund,format,formatMissing,purchaseBuilding,install};
})(window.Codeopolis);