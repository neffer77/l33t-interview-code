(function(C){
  'use strict';
  function install(){
    const World=C.get?.('WorldSystem');if(!World||World.prototype.__p1eServicesInstalled)return false;
    const p=World.prototype;p.__p1eServicesInstalled=true;const previousEffects=p.buildingEffects;
    p.serviceProfile=function(x,y){
      const a=this.anchorFor?.(x,y)||{x,y},t=this.tile(a.x,a.y);if(!t?.buildingId)return null;
      const raw=this.buildingDef(t.buildingId)||{},def=C.BuildingRegistry?.definition?.(this,t.buildingId)||raw,level=this.buildingLevel?.(a.x,a.y)||1,fp=t.footprint||def.footprint||{w:1,h:1},area=Math.max(1,(fp.w||1)*(fp.h||1)),district=String(def.district||'core').toLowerCase(),name=String(def.name||t.buildingId);
      const utility=/power|energy|grid|utility|reactor|solar|plant/i.test(name)||['infrastructure','systems','reliability'].includes(district);
      const housing=/house|housing|residen|apartment|habitat|camp/i.test(name);
      const powerSupply=Number(raw.powerSupply)||Number(def.powerSupply)||(utility?Math.max(8,(Number(raw.energy)||0)*3+area*4*level):0);
      const powerDemand=Number(raw.powerDemand)||Number(def.powerDemand)||(t.buildingId==='camp'?0:Math.max(1,Math.round(area*(1.5+level*.8)*(utility?.45:1))));
      const workerDemand=Number(raw.workerDemand)||Number(def.workerDemand)||(t.buildingId==='camp'?0:Math.max(1,Math.round(area*(1+level*.75))));
      const housingCapacity=Number(raw.populationCapacity)||Number(def.populationCapacity)||(housing?Math.max(12,Number(raw.population)||20)*level:0);
      return{x:a.x,y:a.y,id:t.buildingId,district,level,powerSupply,powerDemand,workerDemand,housingCapacity,roadRequired:t.buildingId!=='camp'};
    };
    p.cityServiceSummary=function(){
      const profiles=this.placedBuildings().map(b=>this.serviceProfile(b.x,b.y)).filter(Boolean),state=this.state||{};
      const powerDemand=profiles.reduce((s,v)=>s+v.powerDemand,0),dedicatedPower=profiles.reduce((s,v)=>s+v.powerSupply,0),powerSupply=Math.max(25,Number(state.energy)||0)+dedicatedPower;
      const workerDemand=profiles.reduce((s,v)=>s+v.workerDemand,0),workforceFloor=12,workers=Math.max(workforceFloor,Number(state.population)||0),housingCapacity=20+profiles.reduce((s,v)=>s+v.housingCapacity,0),population=Math.max(0,Number(state.population)||0);
      const powerRatio=powerDemand?Math.min(1,powerSupply/powerDemand):1,workerRatio=workerDemand?Math.min(1,workers/workerDemand):1,housingRatio=population?Math.min(1,housingCapacity/population):1;
      const roadRequired=profiles.filter(v=>v.roadRequired);
      const disconnectedBuildings=roadRequired.filter(v=>!this.adjacencyStatus?.(v.x,v.y)?.roadConnected).map(v=>{
        const t=this.tile(v.x,v.y),def=C.BuildingRegistry?.definition?.(this,v.id)||this.buildingDef(v.id)||{};
        return{x:v.x,y:v.y,id:v.id,name:String(def.name||v.id),placedAt:t?.placedAt};
      });
      const disconnected=disconnectedBuildings.length;
      const issues=[];if(disconnected)issues.push(`${disconnected} disconnected`);if(powerRatio<.999)issues.push('power shortage');if(workerRatio<.999)issues.push('worker shortage');if(housingRatio<.999)issues.push('housing pressure');
      return{powerSupply,powerDemand,powerRatio,workers,workerDemand,workerRatio,workforceFloor,workforceFloorContribution:Math.max(0,workers-population),housingCapacity,population,housingRatio,disconnected,disconnectedBuildings,roadRequiredTotal:roadRequired.length,total:profiles.length,healthy:issues.length===0,issues};
    };
    p.buildingServiceStatus=function(x,y){const profile=this.serviceProfile(x,y);if(!profile)return null;const city=this.cityServiceSummary(),adj=this.adjacencyStatus?.(profile.x,profile.y),road=profile.roadRequired?!!adj?.roadConnected:true,roadFactor=road?1:.72,powerFactor=Math.max(.45,city.powerRatio),workerFactor=Math.max(.65,city.workerRatio),housingFactor=Math.max(.85,city.housingRatio),raw=roadFactor*powerFactor*workerFactor*housingFactor,efficiency=Math.max(.35,Math.min(1,raw));const issues=[];if(!road)issues.push('No road access');if(city.powerRatio<.999&&profile.powerDemand)issues.push('Power constrained');if(city.workerRatio<.999&&profile.workerDemand)issues.push('Worker constrained');if(city.housingRatio<.999)issues.push('Housing pressure');return{...profile,roadConnected:road,efficiency,serviceFactors:{road:roadFactor,power:powerFactor,workforce:workerFactor,housing:housingFactor,raw,minimum:.35,efficiency},issues,city};};
    p.buildingEffects=function(x,y){const fx=previousEffects?.call(this,x,y);if(!fx)return fx;const service=this.buildingServiceStatus(x,y),m=service?.efficiency||1;return{...fx,service,serviceMultiplier:m,happiness:Math.round((fx.happiness||0)*m),moneyRate:Number(((fx.moneyRate||0)*m).toFixed(1)),researchRate:Number(((fx.researchRate||0)*m).toFixed(1))};};
    return true;
  }
  // Read the actual road components, not the nominal city capacity metric.
  const key=p=>p.x+','+p.y;
  function powerOverview(world){
    const net=world?.infrastructureNetwork?.();
    const lot=b=>({...b,name:String(world.buildingDef?.(b.id)?.name||b.id),placedAt:world.tile(b.x,b.y)?.placedAt});
    const consumers=(net?.buildings||[]).filter(b=>(b.profile?.powerDemand||0)>0).map(lot);
    const generators=(net?.buildings||[]).filter(b=>(b.profile?.powerSupply||0)>0).map(lot);
    return {net,consumers,generators,unpowered:consumers.filter(b=>!b.powerConnected)};
  }
  function shortestRoad(world,net,from,to){
    const legal=p=>{const t=world.tile(p.x,p.y);return !t?.buildingId&&!t?.occupiedBy&&(t?.road||!world.decorationAt?.(p.x,p.y))};
    const entry=b=>{
      const cells=net.components.find(c=>c.id===b.component)?.cells;
      if(cells?.length)return cells;
      const footprint=world.footprintCellsAt?.(b.x,b.y)?.cells||[b];
      return [...new Map(footprint.flatMap(p=>world.neighbors(p.x,p.y)).filter(legal).map(p=>[key(p),p])).values()];
    };
    const goals=new Set(entry(to).map(key)),queue=[],dist=new Map(),prev=new Map(),cells=new Map();
    const cost=p=>world.tile(p.x,p.y)?.road?0:1;
    for(const p of entry(from)){const k=key(p),n=cost(p);if(dist.has(k))continue;dist.set(k,n);cells.set(k,p);prev.set(k,null);n?queue.push([k,n]):queue.unshift([k,n])}
    while(queue.length){
      const [k,d]=queue.shift();if(dist.get(k)!==d)continue;
      if(goals.has(k)){const path=[];for(let cur=k;cur!==null;cur=prev.get(cur))path.push(cells.get(cur));return path.reverse().filter(p=>cost(p)===1)}
      const p=cells.get(k);
      for(const n of world.neighbors(p.x,p.y).filter(legal)){const nk=key(n),c=cost(n),next=d+c;if(dist.has(nk)&&dist.get(nk)<=next)continue;dist.set(nk,next);prev.set(nk,k);cells.set(nk,n);c?queue.push([nk,next]):queue.unshift([nk,next])}
    }
    return null;
  }
  function powerPlan(world,target){
    const {net,consumers,generators}=powerOverview(world);
    const from=consumers.find(b=>b.x===target?.x&&b.y===target?.y&&b.id===target?.id&&
      (target.placedAt==null||b.placedAt===target.placedAt));
    if(!from)return {kind:'unavailable'};
    if(from.powerConnected)return {kind:'connected',target:from,steps:[]};
    if(!generators.length)return {kind:'review-generator',target:from};
    const choices=generators.filter(g=>g.x!==from.x||g.y!==from.y).map(g=>({generator:g,steps:shortestRoad(world,net,from,g)})).filter(p=>p.steps?.length);
    choices.sort((a,b)=>a.steps.length-b.steps.length||a.generator.y-b.generator.y||a.generator.x-b.generator.x);
    if(choices.length)return {kind:'connect',target:from,...choices[0]};
    // A generator can itself be the first unpowered consumer. Attach its
    // nearest legal road, then the remaining consumer can join that component.
    if(generators.some(g=>g.x===from.x&&g.y===from.y)&&from.component===null){
      const fp=world.footprintCellsAt?.(from.x,from.y)?.cells||[from];
      const first=fp.flatMap(p=>world.neighbors(p.x,p.y)).find(p=>{const t=world.tile(p.x,p.y);return !t?.buildingId&&!t?.occupiedBy&&!t?.road&&!world.decorationAt?.(p.x,p.y)});
      if(first)return {kind:'connect',target:from,generator:from,steps:[first]};
    }
    return {kind:'blocked',target:from};
  }
  // Nominal city generation is not power delivered to this exact plot.
  // Construction is a separate state; never label an unfinished site active.
  function describePlotService(st,complete){
    if(!complete||!st)return null;
    const pct=v=>Math.max(0,Math.min(100,Math.round(v*100)));
    const road=st.roadRequired
      ? {label:st.roadConnected?'Road connected':'No road access',warn:!st.roadConnected}
      : {label:'Road not required',warn:false};
    const ratio=st.infrastructure?.powerRatio;
    const known=typeof st.powerConnected==='boolean'&&Number.isFinite(ratio);
    const power=!st.powerDemand?{label:'Power not required',warn:false}
      : !known?{label:'Local power unknown',warn:false}
      : !st.powerConnected?{label:'No powered road',warn:true}
      : {label:'Powered road · '+pct(ratio)+'%',warn:ratio<.999};
    // Explain the actual installed product and minimum; do not infer
    // factors from rounded status chips or promise total building output.
    const f=st.serviceFactors;
    const breakdown=f&&st.efficiency<.999&&[f.road,f.power,f.workforce,f.housing,f.raw,f.minimum,f.efficiency].every(Number.isFinite)
      ? {...f,text:'Service: Road '+pct(f.road)+'% × Power '+pct(f.power)+'% × Workforce '+pct(f.workforce)+'% × Housing '+pct(f.housing)+'% ≈ '+pct(f.raw)+'%'+
        (f.raw<f.minimum?' · minimum '+pct(f.minimum)+'% applied.':'.')+' Other operating and supply effects are separate.'}
      : null;
    const rows=[],city=st.city,net=st.infrastructure?.network;
    if(known&&st.powerDemand>0&&st.powerConnected&&ratio<.999&&Number.isFinite(net?.powerSupply)&&net.powerDemand>net.powerSupply)
      rows.push({kind:'power',demand:net.powerDemand,available:net.powerSupply});
    if(st.workerDemand>0&&city.workerDemand>city.workers)
      rows.push({kind:'workforce',demand:city.workerDemand,available:city.workers,plotDemand:st.workerDemand,floor:city.workforceFloorContribution||0});
    if(st.roadRequired&&city.population>city.housingCapacity)
      rows.push({kind:'housing',demand:city.population,available:city.housingCapacity});
    const display=n=>String(Math.round(n*10)/10);
    const capacityReview=rows.length?{kind:rows[0].kind,rows,text:rows.map(r=>r.kind==='power'?'Modeled powered-grid demand '+display(r.demand)+' / '+display(r.available)+' supply':
      r.kind==='workforce'?'City workers needed '+display(r.demand)+' / '+display(r.available)+' available'+(r.floor?', including minimum':'')+' (this plot needs '+display(r.plotDemand)+')':
      'City residents '+display(r.demand)+' / '+display(r.available)+' housing places').join(' · ')}:null;
    return {road,power,action:road.warn?'road':known&&st.powerDemand&&!st.powerConnected?'power':null,
      service:pct(st.efficiency),workers:pct(st.city.workerRatio),breakdown,capacityReview,
      issues:st.issues||[],warn:road.warn||power.warn||st.efficiency<.999};
  }
  C.PlotServiceStatus={describe:describePlotService};
  C.CityPowerGuide={overview:powerOverview,plan:powerPlan};
  C.register('CityServices',{install});
})(window.Codeopolis);
