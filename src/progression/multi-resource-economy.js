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
    if(!next)return null;
    // These are the actual city service totals used by both tier effects.
    // Keep population fixed: capacity is not an instant resident reward.
    const totals=fx=>{
      const city=fx.service?.city;if(!city)return null;
      const {housingCapacity,population,workers,workerDemand,workforceFloorContribution}=city;
      if(![housingCapacity,population,workers,workerDemand].every(Number.isFinite))return null;
      return {housingCapacity,population,workers,workerDemand,workforceFloorContribution:Number(workforceFloorContribution)||0};
    };
    const before=totals(current),after=totals(next);
    return {cost,current,next,affordable,cityImpact:before&&after?{before,after}:null};
  }
  function formatUpgradeCityImpact(offer){
    const impact=offer?.cityImpact;if(!impact)return null;
    const {before,after}=impact,parts=[],details=[],number=n=>String(Math.round(n*10)/10),change=k=>number(before[k])+' → '+number(after[k]);
    if(before.housingCapacity!==after.housingCapacity){
      const text=change('housingCapacity')+' housing slots ('+number(before.population)+' residents)';
      parts.push(text);details.push(text+'. Actual residents do not change immediately with this quote.');
    }
    if(before.workerDemand!==after.workerDemand||before.workers!==after.workers){
      const available=before.workers===after.workers?number(after.workers):change('workers');
      const floor=after.workforceFloorContribution>0;
      const text='Workers needed '+change('workerDemand')+' ('+available+' available'+(floor?', incl. minimum':'')+')';
      parts.push(text);details.push(text+'. Workforce availability may include the model’s minimum baseline, not new residents.');
    }
    if(!parts.length)return null;
    return {text:'City forecast: '+parts.join(' · '),detail:details.join(' ')+' Estimate at today’s population and service conditions, not an automatic gain.'};
  }
  // Exact, completed-site estimate for an already-owned, unplaced building.
  // Never call placeBuilding/updateConstruction on a preview: those publish
  // real construction/selection/Undo receipts, even on a detached world.
  function previewOwnedPlacement(world,id,x,y){
    if(!world?.state||!world.infrastructureNetwork||!world.serviceProfile||!world.buildingEffects||world.world.relocation)return null;
    const w=Object.create(Object.getPrototypeOf(world));
    const {state,model}=structuredClone({state:world.state,model:world.world});
    w.world=state.world=model;w.state=w.previewEffectState=state;
    const verdict=w.canPlaceBuilding(id,x,y);
    if(!verdict.ok||!verdict.cells?.length)return null;
    const before=w.infrastructureNetwork(),beforeByLot=new Map(before.buildings.map(b=>[b.x+','+b.y,b]));
    const now=Date.now(),anchor=x+','+y;
    // Canonical cells including occupiedBy children preserve actual network
    // contact across a larger footprint; the copy assumes completion only.
    for(const c of verdict.cells){
      const t=w.ensureTile(c.x,c.y);t.road=false;
      if(c.anchor)Object.assign(t,{buildingId:id,level:1,placedAt:now,constructionMs:0,constructionStatus:'complete',footprint:{...verdict.footprint}});
      else t.occupiedBy=anchor;
    }
    const after=w.infrastructureNetwork(),site=after.buildings.find(b=>b.x===x&&b.y===y&&b.id===id);
    if(!site?.profile)return null;
    const p=site.profile,fx=w.buildingEffects(x,y);
    if(!fx)return null;
    const newlyPowered=after.buildings.filter(b=>{
      const old=beforeByLot.get(b.x+','+b.y);
      return !!old&&old.id===b.id&&!old.powerConnected&&b.powerConnected&&(b.profile?.powerDemand||0)>0;
    }).map(b=>({id:b.id,x:b.x,y:b.y,placedAt:w.tile(b.x,b.y)?.placedAt}));
    return {id,x,y,cells:verdict.cells.map(({x,y})=>({x,y})),
      roadConnected:!!site.roadConnected,powerConnected:!!site.powerConnected,powerRatio:site.powerRatio,
      dedicatedSupply:p.powerSupply,powerDemand:p.powerDemand,workerDemand:p.workerDemand,housingCapacity:p.housingCapacity,
      happiness:fx.happiness,moneyRate:fx.moneyRate,researchRate:fx.researchRate,
      gridSupplyDelta:after.powerSupply-before.powerSupply,newlyPowered};
  }
  // Quote the actual installed service model on a detached copy. Residents
  // are held constant: migration, construction and supply changes are future
  // events, not automatic payout for a purchased building.
  function previewHousing(world,preferredLot=null){
    if(!world?.cityServiceSummary||!world.state)return null;
    const clone=()=>{
      const w=Object.create(Object.getPrototypeOf(world));
      const {state,model}=structuredClone({state:world.state,model:world.world});
      w.world=state.world=model;w.state=w.previewEffectState=state;
      return w;
    };
    const totals=w=>{
      const s=w.cityServiceSummary();
      const residents=Math.round(s.population),capacity=Math.round(s.housingCapacity);
      return{residents,capacity,shortage:Math.max(0,residents-capacity)};
    };
    const before=totals(clone()),quote=(w,x,y,cost,affordable,extra={})=>{
      const after=totals(w);return{x,y,cost,affordable,before,after,delta:after.capacity-before.capacity,
        reduction:before.shortage-after.shortage,...extra};
    };
    const w=clone(),s=w.state,house=C.BuildingRegistry.status(w,s,'house');
    let build=null,upgrade=null;
    if(!house.locked){
      const paid=house.owned>0,cost=paid?{money:0,resources:{}}:house.economyCost;
      const affordable=paid||spend(s,cost,'housing-preview',{notify:false}).ok;
      if(!paid){s.buildings=s.buildings||[];s.buildings.push('house')}
      // Choose a real legal example, preferring a powered road and then
      // any road. An already selected legal empty tile takes precedence.
      const network=w.infrastructureNetwork?.(),powerRoads=new Set(
        (network?.components||[]).filter(c=>network.poweredComponents.includes(c.id))
          .flatMap(c=>c.cells.map(r=>r.x+','+r.y)));
      const roads=new Set(w.roadTiles().map(r=>r.x+','+r.y));
      const selected=preferredLot||w.world.selected;
      let lot=null,best=-1,bestDistance=Infinity;
      for(let y=0;y<w.world.height;y++)for(let x=0;x<w.world.width;x++){
        if(!w.canPlaceBuilding('house',x,y).ok)continue;
        const neighbors=w.neighbors(x,y).map(r=>r.x+','+r.y);
        const rank=selected?.x===x&&selected?.y===y?3:neighbors.some(k=>powerRoads.has(k))?2:neighbors.some(k=>roads.has(k))?1:0;
        const distance=Math.abs(x-(w.world.width-1)/2)+Math.abs(y-(w.world.height-1)/2);
        if(rank>best||(rank===best&&distance<bestDistance)){best=rank;bestDistance=distance;lot={x,y}}
      }
      if(lot){
        const {x,y}=lot,t=w.ensureTile(x,y);
        Object.assign(t,{buildingId:'house',level:1,placedAt:Date.now(),constructionMs:0,constructionStatus:'complete',
          footprint:{w:1,h:1},road:false});
        build=quote(w,x,y,cost,affordable,{paid,poweredRoad:best===2||w.infrastructureStatus?.(x,y)?.powerConnected===true});
      }
    }
    // Consider only finished existing housing plots and don't make any live
    // selection or spend. Choose a genuinely positive net capacity upgrade.
    for(const b of world.placedBuildings()){
      if(b.id!=='house'||(Number(b.tile?.constructionMs)||0)>0)continue;
      const u=clone(),cost=upgradeCost(u,b.x,b.y);
      if(!cost)continue;
      const affordable=spend(u.state,cost,'housing-upgrade-preview',{notify:false}).ok;
      const tile=u.tile(b.x,b.y),level=u.buildingLevel(b.x,b.y);
      tile.level=level+1;
      const candidate=quote(u,b.x,b.y,cost,affordable,{level,nextLevel:level+1,placedAt:b.tile.placedAt});
      if(candidate.delta>0&&(!upgrade||candidate.delta>upgrade.delta))upgrade=candidate;
    }
    return{before,build,upgrade};
  }
  function refund(state,cost={},rate=.35,source='refund',{includeMoney=true}={}){const money=includeMoney?Math.max(0,Math.round((Number(cost.money)||0)*rate)):0;if(includeMoney)state.money=(Number(state.money)||0)+money;const resources=C.ConceptResources.refund(state,cost.resources||{},rate,source);return{money,resources}}
  function format(cost={}){const parts=[];if(cost.money)parts.push(`💰 ${cost.money}`);for(const [id,n] of Object.entries(cost.resources||{})){const d=C.ConceptResources.RESOURCE_DEFS[id];parts.push(`${d?.icon||'◆'} ${n}`)}return parts.join(' · ')||'Free'}
  function formatMissing(state,cost={}){const m=missing(state,cost),parts=[];if(m.money)parts.push(`💰 ${m.money}`);for(const [id,n] of Object.entries(m.resources||{})){const d=C.ConceptResources.RESOURCE_DEFS[id];parts.push(`${d?.icon||'◆'} ${n} ${d?.name||id}`)}return parts.join(' · ')}
  function purchaseBuilding(world,state,id){const s=C.BuildingRegistry.status(world,state,id);if(s.locked)return{ok:false,reason:s.locked};if(s.owned)return{ok:true,owned:true,cost:null};const cost=s.economyCost||buildCost(s.def);if(!canAfford(state,cost))return{ok:false,reason:`Need ${formatMissing(state,cost)}`,missing:missing(state,cost),cost};const paid=spend(state,cost,`building:${id}`);if(!paid.ok)return paid;state.buildings=state.buildings||[];state.buildings.push(id);C.events?.emit?.('economy:building-purchased',{id,cost});return{ok:true,owned:false,cost}}
  function install(){const World=C.get?.('WorldSystem');if(!World||World.prototype.__p2bEconomyInstalled)return false;const p=World.prototype;p.__p2bEconomyInstalled=true;const legacyDemolish=p.demolishBuilding;p.multiResourceUpgradeCost=function(x,y){return upgradeCost(this,x,y)};p.upgradeBuilding=function(x,y,state){const a=this.anchorFor?.(x,y)||{x,y},t=this.tile(a.x,a.y);if(!t?.buildingId)return{ok:false,reason:'No building selected'};const level=this.buildingLevel?.(a.x,a.y)||1;if(level>=3)return{ok:false,reason:'Building is already max level'};if(this.constructionProgress?.(t)<1)return{ok:false,reason:'Finish construction before upgrading'};const cost=upgradeCost(this,a.x,a.y);if(!canAfford(state,cost))return{ok:false,reason:`Need ${formatMissing(state,cost)}`,cost,missing:missing(state,cost)};const paid=spend(state,cost,`upgrade:${t.buildingId}:L${level+1}`);if(!paid.ok)return{ok:false,reason:'Insufficient resources',...paid};t.level=level+1;t.upgradedAt=Date.now();C.events.emit('world:building-upgraded',{id:t.buildingId,x:a.x,y:a.y,fromLevel:level,level:t.level,placedAt:t.placedAt,upgradedAt:t.upgradedAt,cost:cost.money,economyCost:cost});C.events.emit('world:selected',this.world.selected);return{ok:true,id:t.buildingId,x:a.x,y:a.y,level:t.level,cost:cost.money,economyCost:cost}};p.upgradeBuilding.__p2bWrapped=true;if(legacyDemolish)p.demolishBuilding=function(x,y,opts={}){const a=this.anchorFor?.(x,y)||{x,y},t=this.tile(a.x,a.y),def=t?.buildingId?C.BuildingRegistry.definition(this,t.buildingId):null,resourceCost=def?buildCost(def):null,r=legacyDemolish.call(this,x,y,opts);if(r?.ok&&resourceCost){const rate=Number(opts.refundRate)||.35;r.resourceRefund=refund(this.state,resourceCost,rate,`demolish:${r.id}`,{includeMoney:false}).resources;C.events?.emit?.('economy:demolition-refund',{id:r.id,resources:r.resourceRefund})}return r};return true}
  C.MultiResourceEconomy={SUPPORT,primaryFor,buildCost,upgradeCost,previewUpgrade,formatUpgradeCityImpact,previewHousing,previewOwnedPlacement,missing,canAfford,spend,refund,format,formatMissing,purchaseBuilding,install};
})(window.Codeopolis);