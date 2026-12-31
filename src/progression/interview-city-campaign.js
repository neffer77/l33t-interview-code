(function(C){
  'use strict';
  const VERSION=1;
  const MILESTONES=Object.freeze([
    {id:'foundation_screen',name:'Foundation Screen Ready',icon:'🌱',percent:20,age:2,verified:1,description:'Build dependable fundamentals and prove the first clean medium-level solve.'},
    {id:'core_patterns',name:'Core Patterns Ready',icon:'🧱',percent:35,age:3,verified:2,description:'Cover core data structures and recurring interview patterns.'},
    {id:'algorithm_round',name:'Algorithm Round Ready',icon:'🧠',percent:50,age:4,verified:4,description:'Reach broad medium-problem competence across algorithms.'},
    {id:'onsite_ready',name:'Onsite Loop Ready',icon:'🏙️',percent:68,age:5,verified:5,description:'Combine retention, transfer, interleaving and clean performance.'},
    {id:'interview_ready',name:'Interview Ready',icon:'🏆',percent:82,age:5,verified:6,maxFalseMastery:1,description:'Finish the readiness campaign. The city continues forever afterward.'}
  ]);
  const CONCEPT_BY_RESOURCE=Object.freeze({materials:['array','string','two_pointers'],trade:['hash_map','heap','stack','queue'],research:['graph','tree','binary_search','bfs','dfs'],compute:['dynamic_programming','dp','greedy','optimization'],infrastructure:['systems','graph','network'],stability:['reliability','debugging','security','string']});
  function clamp(v,a,b){return Math.max(a,Math.min(b,Number(v)||0))}
  function ensure(state){const d=state.interviewCityCampaign||(state.interviewCityCampaign={version:VERSION,completedMilestones:[],active:null,lastCompleted:null,history:[],endless:false});d.version=VERSION;d.completedMilestones=Array.isArray(d.completedMilestones)?[...new Set(d.completedMilestones)]:[];d.history=Array.isArray(d.history)?d.history.slice(-49):[];d.endless=!!d.endless;return d}
  function readiness(state){return C.InterviewReadiness?.snapshot?.(state)||{percent:0,verifiedConcepts:0,falseMastery:0,weakest:[],band:'Building foundations'}}
  function age(state){return Math.max(1,Number(C.AgeProgression?.current?.(state)?.level)||Number(state?.ageProgression?.level)||Number(state?.eraLevel)||1)}
  function milestoneStatus(state,m){const r=readiness(state),a=age(state),checks={readiness:r.percent>=m.percent,age:a>=m.age,verified:(r.verifiedConcepts||0)>=m.verified,falseMastery:m.maxFalseMastery==null||r.falseMastery<=m.maxFalseMastery};return{milestone:m,complete:Object.values(checks).every(Boolean),checks,readiness:r.percent,age:a,verified:r.verifiedConcepts||0,falseMastery:r.falseMastery||0}}
  function syncMilestones(state){const d=ensure(state),newly=[];for(const m of MILESTONES){const s=milestoneStatus(state,m);if(s.complete&&!d.completedMilestones.includes(m.id)){d.completedMilestones.push(m.id);newly.push(m);C.events?.emit?.('campaign:milestone-complete',{milestone:m,status:s})}}if(d.completedMilestones.includes('interview_ready'))d.endless=true;return newly}
  function currentMilestone(state){syncMilestones(state);const d=ensure(state),m=MILESTONES.find(x=>!d.completedMilestones.includes(x.id))||MILESTONES.at(-1);return{...milestoneStatus(state,m),finished:d.endless}}
  function challengeConcepts(c={}){return C.LearningCityLoop?.challengeConcepts?.(c)||[c.pattern,c.family,c.topic,c.category,c.district].filter(Boolean).map(v=>String(v).toLowerCase().replace(/[^a-z0-9]+/g,'_'))}
  function editorChallenge(id){
    if(!id||typeof CHALLENGES==='undefined'||typeof unlocked!=='function')return null;
    const challenge=CHALLENGES.find(c=>c.id===id);
    return challenge&&unlocked(challenge)?challenge:null;
  }
  function chooseChallenge(state,world,concepts=[],resource=null){
    const wanted=new Set(concepts.map(v=>String(v).toLowerCase().replace(/[^a-z0-9]+/g,'_')));
    // Adaptive age pools can include a challenge behind an unsolved prerequisite.
    // Campaign offers only what the current editor can actually select.
    const ranked=options=>(C.AdaptiveChallengeSelector?.ranked?.(state,world,options)||[])
      .map(row=>editorChallenge((row.challenge||row).id)).filter(Boolean);
    const unsolved=challenge=>!state.solved?.includes?.(challenge.id);
    const preferred=ranked(),fresh=preferred.filter(unsolved);
    let wider;
    const widerRanked=()=>wider??=ranked({ignoreAgePool:true});
    // Only a real fresh resource match should outrank the ordinary adaptive
    // suggestion. The resource type comes from the actual coding reward model,
    // not a guessed pattern-to-building pairing or a future reward estimate.
    if(resource&&C.ConceptResources?.RESOURCE_DEFS?.[resource]&&C.ConceptResources?.rewardFor){
      const matches=challenge=>C.ConceptResources.rewardFor({challenge}).resourceId===resource;
      const preferredMatch=fresh.find(matches);
      if(preferredMatch)return preferredMatch;
      const fallbackMatch=widerRanked().filter(unsolved).find(matches);
      if(fallbackMatch)return fallbackMatch;
    }
    // The Age I adaptive pool excludes the Stack prerequisite that Code has
    // already unlocked. Fall back to fresh, editor-eligible prerequisites.
    const all=fresh.length?[]:widerRanked();
    const fallbackFresh=all.filter(unsolved);
    const available=fresh.length?fresh:fallbackFresh.length?fallbackFresh:preferred.length?preferred:all;
    return available.find(challenge=>challengeConcepts(challenge).some(x=>wanted.has(x)))||available[0]||null;
  }
  function placed(world){return world?.placedBuildings?.()||[]}
  function originFor(world,pref){const rows=placed(world);if(pref){const hit=rows.find(b=>b.id===pref);if(hit)return{x:hit.x,y:hit.y,id:hit.id,name:hit.def?.name||hit.id}}const b=rows[0];return b?{x:b.x,y:b.y,id:b.id,name:b.def?.name||b.id}:null}
  function operationNeeds(state,world){const out=[];for(const b of placed(world)){const op=world?.buildingOperationStatus?.(b.x,b.y);if(op?.needsAttention)out.push({kind:'repair',priority:100+(100-op.health),icon:'🛠️',title:`Repair ${op.name}`,reason:`${op.name} is ${op.status} at ${Math.round(op.health)}% condition.`,origin:{x:b.x,y:b.y,id:b.id,name:op.name},concepts:C.BuildingOperations?.desiredConcepts?.(b.id,b.def)||[]})}return out}
  function infrastructureNeeds(state,world){
    const out=[];
    for(const b of placed(world)){
      const s=world?.buildingServiceStatus?.(b.x,b.y),name=b.def?.name||b.id;
      if(!s)continue;
      const origin={x:b.x,y:b.y,id:b.id,name};
      if(!s.roadConnected)out.push({kind:'infrastructure',service:'road',priority:88,icon:'🛣️',title:`Connect ${name}`,reason:`${name} has no road connection. Pass Python for Campaign progress, then add a road in City.`,origin,resource:'infrastructure',concepts:CONCEPT_BY_RESOURCE.infrastructure});
      if(s.powerDemand&&!s.powerConnected)out.push({kind:'infrastructure',service:'power',priority:92,icon:'⚡',title:`Power ${name}`,reason:`${name} needs a road linked to a power source. Pass Python for Campaign progress, then connect it in City.`,origin,resource:'infrastructure',concepts:CONCEPT_BY_RESOURCE.infrastructure});
    }
    return out;
  }
  function supplyLabel(items){
    return Object.entries(items||{}).filter(([,n])=>n>0)
      .map(([id,n])=>n+' '+(C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||id)).join(' · ');
  }
  function supplyNeeds(state,world){
    const summary=world?.citySupplySummary?.()||C.CitySupplyRuntime?.summary?.(state,world)||{};
    const out=[],plots=placed(world),history=state.interviewCityCampaign?.history||[];
    for(const row of summary.rows||[]){
      if(!['shortage','disconnected','budget'].includes(row.state))continue;
      const b=plots.find(x=>x.id===row.id&&x.x===row.x&&x.y===row.y);
      if(!b)continue;
      const name=b.def?.name||row.name||b.id,resource=Object.keys(row.missing||{})[0]||'trade';
      const origin={x:b.x,y:b.y,id:b.id,name,placedAt:b.tile?.placedAt??null};
      const need={kind:'supply',supplyState:row.state,priority:80,icon:'📦',title:`Earn supplies for ${name}`,
        reason:row.state==='disconnected'
          ?`${name} ${b.id==='house'?'is a residence with no road connection.':'has no road connection.'} Coding earns supplies; add the road separately in City.`
          :row.state==='shortage'?`${name} still needs ${supplyLabel(row.missing)||'supplies'}. Coding can earn resources for the city.`
          :`${name} needs ${row.budgetShort?row.budgetShort+' more Coins':'more Coins'} to run. Coding can earn city resources.`,
        origin,resource,concepts:CONCEPT_BY_RESOURCE[resource]||CONCEPT_BY_RESOURCE.trade};
      const completed=history.some(old=>old?.need?.kind==='supply'&&needKey(old.need)===needKey(need)
        &&(old.need.supplyState||'disconnected')===need.supplyState
        &&old.origin?.placedAt===origin.placedAt&&!!receiptPlot(state,world,old));
      if(!completed){out.push(need);continue}
      // A completed receipt should direct a disconnected plot to its road,
      // not suggest another coding job. But a real connected resource
      // shortage can recur as production spends prior grants. Offer another
      // *fresh* matching problem only, never a solved or prior Campaign job.
      if(row.state!=='shortage'||!row.missing?.[resource]||!C.ConceptResources?.rewardFor)continue;
      const used=new Set(history.map(old=>old?.challengeId).filter(Boolean));
      const matching=options=>(C.AdaptiveChallengeSelector?.ranked?.(state,world,options)||[])
        .map(entry=>editorChallenge((entry.challenge||entry).id))
        .find(challenge=>challenge&&!state.solved?.includes?.(challenge.id)&&!used.has(challenge.id)
          &&C.ConceptResources.rewardFor({challenge}).resourceId===resource);
      const next=matching()||matching({ignoreAgePool:true});
      if(next)out.push({...need,challenge:next,reason:need.reason+' Try a fresh matching problem.'});
    }
    return out;
  }
  function learningNeed(state,world){const nav=C.LearningCityLoop?.navigator?.(state,world),t=nav?.target,c=nav?.challenge;if(!t||!c)return null;const b=placed(world).find(x=>x.id===t.buildingId),origin=b?{x:b.x,y:b.y,id:b.id,name:b.def?.name||b.id}:originFor(world,t.buildingId);return{kind:'learning',priority:70,icon:'📚',title:`Unlock ${t.building?.name||t.buildingId}`,reason:nav.reason||'Train the concept needed by this city building.',origin,buildingId:t.buildingId,challenge:c,concepts:challengeConcepts(c)} }
  function readinessNeed(state,world){const r=readiness(state),weak=r.weakest?.[0],m=currentMilestone(state),concept=weak?.id||'arrays',origin=originFor(world,'academy')||originFor(world);return{kind:'readiness',priority:m.finished?42:60,icon:m.finished?'♾️':'🎯',title:m.finished?'Endless interview training':`Advance ${m.milestone.name}`,reason:m.finished?`Campaign complete at ${r.percent}% readiness. Keep sharpening weak concepts while your city continues to grow.`:`Readiness ${r.percent}/${m.milestone.percent}% · strengthen ${concept.replace(/_/g,' ')} to progress the campaign.`,origin,concepts:[concept],milestoneId:m.milestone.id}}
  function needs(state,world){const crisis=C.CityCrisisSystem?.summary?.(state,world)?.active;if(crisis)return[{kind:'crisis',priority:130,icon:crisis.icon||'🚨',title:crisis.title||'City crisis',reason:crisis.description||'Resolve the active systemic city crisis.',origin:crisis.origin||originFor(world),challengeId:crisis.challengeId},...operationNeeds(state,world).slice(0,1),readinessNeed(state,world)].filter(Boolean);const rows=[...operationNeeds(state,world),...infrastructureNeeds(state,world),...supplyNeeds(state,world)];const learn=learningNeed(state,world);if(learn)rows.push(learn);rows.push(readinessNeed(state,world));const seen=new Set;return rows.sort((a,b)=>b.priority-a.priority).filter(n=>{const k=`${n.kind}:${n.origin?.x},${n.origin?.y}:${n.title}`;if(seen.has(k))return false;seen.add(k);return true}).slice(0,5)}
  function challengeId(payload={}){return payload.normalized?.challenge?.id||payload.challenge?.id||payload.problem?.id||null}
  function switchView(name){
    if(typeof document==='undefined')return;
    if(C.ionicShell?.go&&document.getElementById('codeopolisIonicShell'))C.ionicShell.go(name);
    else if(typeof switchTab==='function')switchTab(name);
    else document.querySelector(`[data-tab="${name}"]`)?.click?.();
  }
  function needKey(need){
    const origin=need?.origin;
    return JSON.stringify([need?.kind,need?.kind==='supply'?null:need?.title,need?.buildingId,need?.milestoneId,need?.resource,origin?.id,origin?.x,origin?.y,...(need?.kind==='upgrade'?[origin?.placedAt,need.fromLevel]:[])]);
  }
  function currentPlot(world,origin){
    return origin&&placed(world).find(b=>b.id===origin.id&&b.x===origin.x&&b.y===origin.y
      &&(origin.placedAt==null||b.tile?.placedAt===origin.placedAt));
  }
  function serviceKind(need){
    return need?.kind==='infrastructure'&&['road','power'].includes(need.service)?need.service:null;
  }
  function hasPlotReceipt(need){return need?.kind==='infrastructure'||need?.kind==='supply'||need?.kind==='upgrade'}
  function exactServicePlot(state,world,origin){
    if(!Number.isFinite(origin?.placedAt))return null;
    const plot=currentPlot(world,origin);
    if(!plot)return null;
    const history=state?.simCityGrowth?.history;
    const bonus=Array.isArray(history)&&history.some(row=>row?.kind==='build'&&row.id===origin.id
      &&row.x===origin.x&&row.y===origin.y&&Number.isFinite(row.at)&&row.at>=origin.placedAt);
    return bonus?null:plot;
  }
  function receiptPlot(state,world,result){
    if(result?.need?.kind==='upgrade'){
      const quote=upgradeQuote(state,world,result.origin);
      return quote?.level===result.need.fromLevel?quote.plot:null;
    }
    if(result?.need?.kind==='supply'){
      // An existing bonus building can be the target of a later supply job.
      // A newer bonus at the same location cannot replace the earned receipt.
      const origin=result.origin;
      if(!Number.isFinite(origin?.placedAt))return null;
      const bonus=state?.simCityGrowth?.history?.some(row=>row?.kind==='build'&&row.id===origin.id
        &&row.x===origin.x&&row.y===origin.y&&row.at>=result.startedAt&&row.at>=origin.placedAt);
      return bonus?null:currentPlot(world,origin);
    }
    return serviceKind(result?.need)?exactServicePlot(state,world,result.origin):null;
  }
  function pendingPowerConnection(state,world){
    const receipt=state?.interviewCityCampaign?.lastCompleted;
    if(serviceKind(receipt?.need)!=='power'||receipt.powerConnectionShown)return null;
    const plot=exactServicePlot(state,world,receipt.origin);
    return plot&&world.infrastructureStatus?.(plot.x,plot.y)?.powerConnected===false?receipt:null;
  }
  function confirmPowerConnection(state,world,receipt,scene){
    if(!receipt||receipt!==state?.interviewCityCampaign?.lastCompleted||receipt.powerConnectionShown
      ||typeof scene?.showPowerConnection!=='function')return false;
    const plot=exactServicePlot(state,world,receipt.origin);
    if(!plot||world.infrastructureStatus?.(plot.x,plot.y)?.powerConnected!==true)return false;
    receipt.powerConnectionShown=true;
    const {id,x,y,placedAt}=receipt.origin;
    scene.showPowerConnection({id,x,y,placedAt});
    return true;
  }
  function inspecting(world){return (world?.world?.tool?.mode||'inspect')==='inspect'}
  function powerGuidance(state,world,current){
    if(current?.roadConnected===false)return {next:'Add a road next to the building first.',action:'roads',actionLabel:'Open Roads'};
    const infra=current?.infrastructure;
    if(!Number.isInteger(infra?.component)||!Array.isArray(infra.network?.buildings))
      return {next:'Power network details are not available yet.'};
    const sources=infra.network.buildings.filter(b=>b.profile?.powerSupply>0);
    const source=sources.find(b=>b.component!==null&&b.component!==infra.component)||sources.find(b=>b.component===null);
    if(source){
      const name=world.buildingDef?.(source.id)?.name||(source.id==='solar'?'Wind Farm':'Power source');
      const location=name+' at '+source.x+', '+source.y;
      const next=source.component===null
        ?location+' has no road access. Link it to this building’s road network.'
        :location+' is on a different road network. Join the two networks.';
      return {next,action:'roads',actionLabel:'Open Roads'};
    }
    if(sources.length)return {next:'Check the power network again after City updates.'};
    const offer=C.BuildingRegistry?.status?.(world,state,'solar');
    if(!offer)return {next:'Power source availability is not ready yet.'};
    const name=offer.def?.name||'Wind Farm';
    const missing=[...(offer.missing?.money?[offer.missing.money+' Coins']:[]),
      ...Object.entries(offer.missing?.resources||{}).filter(([,n])=>n>0)
        .map(([id,n])=>n+' '+(C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||id))].join(' · ');
    const next=offer.locked==='Not enough money' ? name+' needs more Coins before you can build it.'
      :offer.locked ? name+' is locked: '+offer.locked+'.'
      :offer.owned ? 'Place your owned '+name+' next to the same road network.'
      :!offer.affordable ? name+' needs '+(missing||'more supplies')+'.'
      :'Build a '+name+' next to the same road network.';
    return {next,action:'review-source',actionLabel:'Review '+name};
  }
  function serviceReceipt(state,world,result=state?.interviewCityCampaign?.lastCompleted){
    if(!hasPlotReceipt(result?.need))return null;
    if(result.need.kind==='supply')return supplyReceipt(state,world,result);
    if(result.need.kind==='upgrade'){
      const quote=upgradeQuote(state,world,result.origin),same=quote?.level===result.need.fromLevel;
      if(!same)return {service:'upgrade',status:'Original upgrade quote unavailable. No other building was selected.',next:'',canReturn:false,supplyOutcome:'unavailable'};
      const missing=upgradeMissingLabel(quote.missing);
      return {service:'upgrade',status:missing?'Still needed for Level '+(quote.level+1)+': '+missing+'.':'Supplies available for Level '+(quote.level+1)+'.',
        next:'Return to the quote to review. Nothing has been purchased.',canReturn:inspecting(world),
        supplyOutcome:missing?'shortage':'ready'};
    }
    const service=serviceKind(result.need),plot=service&&exactServicePlot(state,world,result.origin);
    const current=plot&&world?.buildingServiceStatus?.(plot.x,plot.y);
    const flag=service==='road'?current?.roadConnected:current?.powerConnected;
    const connected=typeof flag==='boolean'?flag:null;
    let status,next='',action=null,actionLabel='';
    if(!service||!Number.isFinite(result.origin?.placedAt))status='This older receipt cannot identify the original utility connection.';
    else if(!plot)status='Original plot unavailable. No other building was selected.';
    else if(connected===null)status='Connection status is not available yet.';
    else if(service==='road'){
      status=connected?'Road connected.':'No road connection yet.';
      if(!connected)next='Use Roads to add a road next to the building.';
    }else{
      status=connected?'Connected to powered roads.':'No powered road connection yet.';
      if(!connected)({next,action=null,actionLabel=''}=powerGuidance(state,world,current));
    }
    const canReturn=!!plot&&inspecting(world);
    return {service,connected,status,next,canReturn,action:canReturn?action:null,actionLabel};
  }
  function supplyReceipt(state,world,result){
    const plot=receiptPlot(state,world,result);
    const current=plot&&world?.buildingServiceStatus?.(plot.x,plot.y);
    const row=plot&&world?.buildingSupplyStatus?.(plot.x,plot.y);
    const connected=typeof current?.roadConnected==='boolean'?current.roadConnected:null;
    const canReturn=!!plot&&inspecting(world);
    let status='Original plot unavailable. No other building was selected.',next='',supplyOutcome='unavailable';
    if(plot){
      status=connected===true?'Road connected.':connected===false?'No road connection yet.':'Road status is not available yet.';
      if(current?.powerDemand&&typeof current.powerConnected==='boolean')
        status+=current.powerConnected?' Connected to powered roads.':' No powered road connection yet.';
      supplyOutcome='unknown';
      if(row?.state==='construction'){
        supplyOutcome='construction';next='Production starts after construction is complete.';
      }else if(row?.state==='plot-paused'){
        supplyOutcome='paused';next='Production is paused at this plot. Resume its recipe in City when ready.';
      }else if(connected===false||row?.state==='disconnected'){
        supplyOutcome='disconnected';next='Add a road next to the building in City; passing Python does not add one.';
      }else if(row?.state==='shortage'){
        supplyOutcome='shortage';next='Still needed: '+(supplyLabel(row.missing)||'supplies')+'.';
      }else if(row?.state==='budget'){
        supplyOutcome='budget';next='Still needed: '+(row.budgetShort?row.budgetShort+' more Coins':'more Coins')+'.';
      }else if(row?.state==='paused'){
        supplyOutcome='paused';next='Supply-chain production is paused.';
      }else if(connected===true&&['running','waiting'].includes(row?.state)
        &&!Object.values(row.missing||{}).some(n=>n>0)&&!(row.budgetShort>0)){
        // This is a current recipe eligibility forecast, never proof that a
        // production cycle has already run or that a later one will pay.
        supplyOutcome=row.state==='running'?'ready':'waiting';
        next=supplyOutcome==='ready'?'Supplies available · ready for the next production cycle.':'Supplies available · waiting for the scheduled cycle.';
        const output=supplyLabel(row.recipe?.outputs);
        if(output)next+=' Recipe output: '+output+' when it runs.';
      }
    }
    return {service:'supply',connected,status,next,canReturn,supplyOutcome,
      action:canReturn&&connected===false?'roads':null,actionLabel:'Open Roads'};
  }
  function actOnServicePlot(state,world,action){
    const receipt=serviceReceipt(state,world);
    if(!action||receipt?.action!==action)return false;
    if(action==='review-source'&&typeof C.phaserCity?.catalog?.open==='function'){
      C.phaserCity.catalog.open(null,{reviewId:'solar'});
      return true;
    }
    if(action==='roads'&&typeof C.phaserCity?.roads?.start==='function'){
      C.phaserCity.roads.start();
      C.phaserCity.roads.hud?.querySelector?.('button')?.focus?.({preventScroll:true});
      return true;
    }
    return false;
  }
  function returnToServicePlot(state,world,{expected,navigate=false}={}){
    const result=state?.interviewCityCampaign?.lastCompleted;
    if((expected&&expected!==result)||!hasPlotReceipt(result?.need)||!inspecting(world)||!world?.select)return false;
    const plot=receiptPlot(state,world,result);
    if(!plot)return false;
    if(navigate){
      C.CityPayoff?.beginNeighborhoodReturn?.({...result.origin,challengeId:result.challengeId});
      switchView('city');
    }
    world.select(plot.x,plot.y);
    C.get?.('Phase44MobileCamera')?.focusSelection?.();
    return true;
  }
  function openEditor(state,id,upgrade=false){
    if(typeof selectChallenge!=='function'||!editorChallenge(id))return false;
    selectChallenge(id,upgrade?'campaign-upgrade':undefined);
    return state.current===id;
  }
  function saveCampaign(){
    if(typeof persist==='function')persist(false);
  }
  function ownWorldJob(mission,job){
    if(!mission||job?.challengeId!==mission.challengeId)return false;
    // Old Campaign saves predate source tagging. Match the original title and
    // building before repairing their job, never just the challenge ID.
    return job.source==='campaign'||(!job.source&&job.origin?.placeName===mission.need?.title
      &&job.buildingId===(mission.origin?.id||'city'));
  }
  function recordWorldJob(state,world,need,origin,challenge){
    const model={kind:'building',id:origin?.id||'city',name:origin?.name||'Codeopolis',title:need.title,
      district:world?.buildingDef?.(origin?.id)?.district||'core',challengeId:challenge.id,challengeTitle:challenge.title,
      requirement:need.reason,campaignService:serviceKind(need),body:`${need.reason} Complete the interview problem, then return to this exact city location.`,source:'campaign'};
    C.WorldOriginMissions?.begin?.(state,model,origin?.id||'city');
  }
  function resolveCampaignChallenge(state,world,need,active=null){
    if(need.kind==='upgrade'&&active)return editorChallenge(active.challengeId);
    const resource=need.kind==='supply'&&need.supplyState==='shortage'?need.resource:null;
    return active?editorChallenge(active.challengeId)||chooseChallenge(state,world,need.concepts||[],resource)
      :need.challenge?editorChallenge(need.challenge.id):chooseChallenge(state,world,need.concepts||[],resource);
  }
  function previewReward(need,challenge){
    if(!challenge||!need||!['supply','readiness'].includes(need.kind))return null;
    const model=C.ConceptResources,quote=model?.rewardFor?.({challenge});
    if(!quote?.resourceId||!quote.resource?.name)return null;
    const needed=need.kind==='supply'&&need.supplyState==='shortage'?model.RESOURCE_DEFS?.[need.resource]:null;
    return {resourceId:quote.resourceId,name:quote.resource.name,needName:needed?.name||null,
      matchesNeed:needed?quote.resourceId===need.resource:null};
  }
  function previewChallenge(state,world,need){
    // Resource and readiness jobs suggest a problem, not a hard-coded pairing.
    if(!need||!['supply','readiness'].includes(need.kind))return null;
    const active=state.interviewCityCampaign?.active;
    if(active&&needKey(active.need)!==needKey(need))return null;
    return resolveCampaignChallenge(state,world,need,active);
  }
  // An inspector may show an actual operating shortage even if no suitable
  // fresh job remains. Only offer a direct launch for this exact placed
  // building and the same resource type that the current job would earn.
  function plotSupplyOffer(state,world,origin){
    if(!Number.isFinite(origin?.placedAt)||!currentPlot(world,origin))return null;
    const row=world?.buildingSupplyStatus?.(origin.x,origin.y)
      ||C.CitySupplyModel?.status?.(state,world,origin.x,origin.y);
    if(row?.state!=='shortage')return null;
    const resource=Object.keys(row.missing||{}).find(id=>row.missing[id]>0);
    if(!resource)return null;
    const need=supplyNeeds(state,world).find(n=>n.supplyState==='shortage'
      &&n.resource===resource&&n.origin?.id===origin.id&&n.origin.x===origin.x
      &&n.origin.y===origin.y&&n.origin.placedAt===origin.placedAt);
    const active=state.interviewCityCampaign?.active,worldJob=state.worldOriginMissions?.active;
    const blockedByActive=!!(state.r4Construction?.neighborhoodJob||state.townCenterAdvancement?.practiceId
      ||(worldJob&&!ownWorldJob(active,worldJob))||(active&&needKey(active.need)!==needKey(need)));
    const candidate=blockedByActive?null:previewChallenge(state,world,need);
    const fresh=candidate&&!state.solved?.includes?.(candidate.id)
      &&!(state.interviewCityCampaign?.history||[]).some(old=>old?.challengeId===candidate.id);
    const challenge=fresh&&previewReward(need,candidate)?.matchesNeed===true?candidate:null;
    return {origin:{...origin},missing:{...row.missing},resource,need,challenge,blockedByActive};
  }
  // Quote a specific existing tier, never a building type or a projected
  // reward. A replacement or a moved building cannot inherit this quote.
  function upgradeQuote(state,world,origin){
    const plot=Number.isFinite(origin?.placedAt)&&currentPlot(world,origin);
    if(!plot||!(world.constructionProgress?.(plot.tile)>=1))return null;
    const level=world.buildingLevel?.(plot.x,plot.y),cost=world.multiResourceUpgradeCost?.(plot.x,plot.y);
    if(!cost||!level||level>=3||!C.MultiResourceEconomy?.missing)return null;
    return {plot,level,cost,missing:C.MultiResourceEconomy.missing(state,cost)};
  }
  function upgradeMissingLabel(missing){
    return [missing.money?missing.money+' Coins':'',supplyLabel(missing.resources)].filter(Boolean).join(' · ');
  }
  function plotUpgradeOffer(state,world,origin){
    const quote=upgradeQuote(state,world,origin);
    if(!quote||!upgradeMissingLabel(quote.missing))return null;
    const active=state.interviewCityCampaign?.active,worldJob=state.worldOriginMissions?.active;
    const blocked=!!(state.cityCrises?.active||state.r4Construction?.pendingMission||state.r4Construction?.neighborhoodJob
      ||state.townCenterAdvancement?.practiceId||state.learningCity?.active||(worldJob&&!ownWorldJob(active,worldJob)));
    const name=quote.plot.def?.name||origin.id,fromLevel=quote.level;
    const needFor=resource=>({kind:'upgrade',title:'Fund '+name+' Level '+(fromLevel+1),fromLevel,
      reason:'Earn '+(resource==='money'?'Coins':'supplies')+' for this upgrade; review and purchase it yourself on return.',
      resource,origin:{...origin,name},concepts:CONCEPT_BY_RESOURCE[resource]||[]});
    const used=new Set((state.interviewCityCampaign?.history||[]).map(old=>old.challengeId));
    const ranked=options=>(C.AdaptiveChallengeSelector?.ranked?.(state,world,options)||[])
      .map(row=>editorChallenge((row.challenge||row).id)).filter(Boolean);
    const fresh=c=>!state.solved?.includes?.(c.id)&&!used.has(c.id);
    const payingResource=(c,resource)=>{
      if(!fresh(c)||C.ConceptResources?.rewardFor?.({challenge:c})?.resourceId!==resource)return false;
      const capacity=state.learningResources?.capacity?.[resource],balance=state.learningResources?.balances?.[resource]||0;
      if(Number.isFinite(capacity)&&balance>=capacity)return false;
      const preview=C.CodingRewardPipeline?.evaluate?.({challenge:c,correct:true,source:'judge',firstSolve:true},state);
      return !!preview&&preview.resourceId===resource&&preview.amount>0&&preview.progressionEligible!==false&&!preview.antiGrind?.progressionBlocked;
    };
    let need=null,challenge=null,coinPayout=null;
    const paidCoins=c=>C.LearningCityLoop?.payingCoinJob?.(state,c);
    if(!blocked&&active){
      if(active.need?.kind==='upgrade'&&needKey(active.need)===needKey(needFor(active.need.resource))){
        const candidate=editorChallenge(active.challengeId),resource=active.need.resource;
        if(candidate&&(resource==='money'?(coinPayout=paidCoins(candidate)):payingResource(candidate,resource))){
          need=active.need;challenge=candidate;
        }
      }
    }else if(!blocked){
      const list=[...new Set([...ranked(),...ranked({ignoreAgePool:true})])];
      for(const resource of [...Object.keys(quote.missing.resources||{}),...(quote.missing.money?['money']:[])]){
        const next=list.find(c=>resource==='money'?(coinPayout=paidCoins(c)):payingResource(c,resource));
        if(next){need=needFor(resource);challenge=next;break}
      }
    }
    const blockedByActive=blocked||!!(active&&!challenge);
    const reason=challenge?null:blockedByActive?'Finish or leave your active city job first.':quote.missing.money
      ?'No eligible paying Coin job right now. First accepted solves or a typed review that completes an unpaid Daily Quest can pay Coins.'
      :'No eligible paying supply job right now.';
    return {...quote,need,challenge,coinPayout,blockedByActive,reason};
  }
  // Deliberate regular mission selection or the exact paid upgrade consumes
  // only the procurement intent, not the shared draft or any earned receipt.
  function cancelUpgradeFunding(state,purchased=null){
    const d=state?.interviewCityCampaign,a=d?.active;
    if(a?.need?.kind!=='upgrade')return false;
    const p=a.origin;
    if(purchased&&(p.id!==purchased.id||p.x!==purchased.x||p.y!==purchased.y
      ||p.placedAt!==purchased.placedAt||a.need.fromLevel!==purchased.fromLevel||!purchased.economyCost))return false;
    const job=state.worldOriginMissions?.active;
    if(ownWorldJob(a,job))state.worldOriginMissions.active=null;
    d.active=null;
    C.WorldOriginMissions?.render?.(state);
    C.phaserCity?.campaign?.render?.();
    return true;
  }

  function startPlotUpgrade(state,world,origin,fromLevel,expectedChallengeId){
    const selected=world?.world?.selected,anchor=selected&&(world.anchorFor?.(selected.x,selected.y)||selected);
    if(!anchor||anchor.x!==origin?.x||anchor.y!==origin?.y||!inspecting(world))
      return {ok:false,reason:'Select the original building again.'};
    const offer=plotUpgradeOffer(state,world,origin);
    if(!expectedChallengeId||offer?.level!==fromLevel||offer.challenge?.id!==expectedChallengeId)
      return {ok:false,reason:'The upgrade quote or suggested job changed. Review it again.'};
    return start(state,world,{...offer.need,challenge:offer.challenge},{expectedChallengeId});
  }
  function startPlotSupply(state,world,origin,expectedChallengeId){
    const selected=world?.world?.selected,anchor=selected&&(world?.anchorFor?.(selected.x,selected.y)||selected);
    if(!anchor||anchor.x!==origin?.x||anchor.y!==origin?.y||!inspecting(world))
      return {ok:false,reason:'Select the original building again.'};
    const offer=plotSupplyOffer(state,world,origin);
    if(!expectedChallengeId||offer?.challenge?.id!==expectedChallengeId)
      return {ok:false,reason:'The supply need or suggested job changed. Review the building again.'};
    return start(state,world,offer.need,{expectedChallengeId});
  }
  function start(state,world,need,{expectedChallengeId=null}={}){
    if(!need)return{ok:false,reason:'That city job changed. Choose it again.'};
    // Resume an already committed funding job even if the old quote is no
    // longer available; its eventual receipt will never retarget the purchase.
    if(need.kind==='upgrade'&&!state.interviewCityCampaign?.active){
      const offer=plotUpgradeOffer(state,world,need.origin);
      if(!offer?.challenge||needKey(offer.need)!==needKey(need)||offer.challenge.id!==expectedChallengeId)
        return {ok:false,reason:'Review the current upgrade quote.'};
      need={...offer.need,challenge:offer.challenge};
    }
    if(need.kind==='crisis'&&C.CityCrisisSystem?.startResolution)return C.CityCrisisSystem.startResolution(state,world);
    if(need.kind==='upgrade'&&(state.cityCrises?.active||state.learningCity?.active||state.r4Construction?.pendingMission))return {ok:false,reason:'Finish your active city job first.'};
    const d=ensure(state),worldJob=state.worldOriginMissions?.active;
    const otherJob=state.r4Construction?.neighborhoodJob||state.townCenterAdvancement?.practiceId
      ||(worldJob&&!ownWorldJob(d.active,worldJob));
    if(otherJob)return{ok:false,reason:'Finish your active city job before starting another.'};
    if(d.active){
      if(needKey(need)!==needKey(d.active.need))return{ok:false,reason:'Finish your active Campaign job first.'};
      if(d.active.need?.kind!=='upgrade'&&d.active.origin&&!currentPlot(world,d.active.origin))return{ok:false,reason:'The original city plot is no longer available.'};
      const challenge=resolveCampaignChallenge(state,world,need,d.active);
      if(expectedChallengeId&&challenge?.id!==expectedChallengeId)return{ok:false,reason:'The suggested problem changed. Review the updated City jobs list.'};
      if(!challenge||!openEditor(state,challenge.id,need.kind==='upgrade'))return{ok:false,reason:'The Campaign challenge is not available in Code yet.'};
      const refreshedSupply=need.kind==='supply'&&need.supplyState&&need.title!==d.active.need.title;
      if(refreshedSupply)d.active.need={...need,challenge:null};
      if(challenge.id!==d.active.challengeId||worldJob?.source!=='campaign'||refreshedSupply){
        d.active.challengeId=challenge.id;
        recordWorldJob(state,world,d.active.need,d.active.origin,challenge);
        saveCampaign();
      }
      return{ok:true,resumed:true,mission:d.active,challenge};
    }
    if(need.origin&&!currentPlot(world,need.origin))return{ok:false,reason:'That city plot changed. Choose an available job.'};
    if(need.kind==='repair'&&C.BuildingOperations?.startRepairMission)return C.BuildingOperations.startRepairMission(state,world,need.origin.x,need.origin.y);
    if(need.kind==='learning'&&C.LearningCityLoop?.train)return C.LearningCityLoop.train(state,world,need.buildingId,0);
    const challenge=resolveCampaignChallenge(state,world,need);
    if(expectedChallengeId&&challenge?.id!==expectedChallengeId)return{ok:false,reason:'The suggested problem changed. Review the updated City jobs list.'};
    if(!challenge)return{ok:false,reason:'No unlocked Python challenge is available for this city job.'};
    const choice=need.origin||originFor(world),plot=currentPlot(world,choice);
    const origin=choice?{...choice,placedAt:plot?.tile?.placedAt??null}:null;
    const camera={...(world?.world?.camera||{})},selected=world?.world?.selected?{...world.world.selected}:null;
    if(!openEditor(state,challenge.id,need.kind==='upgrade'))return{ok:false,reason:'Could not open the matching Python challenge. Try again.'};
    d.active={need:{...need,challenge:null},challengeId:challenge.id,origin,camera,selected,startedAt:Date.now()};
    if(origin)world?.select?.(origin.x,origin.y);
    recordWorldJob(state,world,need,origin,challenge);
    saveCampaign();
    C.events?.emit?.('campaign:mission-started',{mission:d.active,challenge});
    return{ok:true,mission:d.active,challenge};
  }
  // Record the actual granted amount from this accepted coding event, never
  // a base quote or the city's later resource balance. Old saves may not
  // have that evidence; keep those receipts without an invented payout.
  function codingRewardReceipt(payload){
    const {resourceId,granted}=payload||{};
    if(!C.ConceptResources?.RESOURCE_DEFS?.[resourceId]||!Number.isInteger(granted)||granted<0)return null;
    return {resourceId,granted};
  }
  function coinRewardReceipt(payload){
    const p=payload?.coinPayout;
    return p&&Number.isFinite(p.base)&&p.base>=0&&[0,150].includes(p.daily)&&p.total===p.base+p.daily
      ?{base:p.base,daily:p.daily,total:p.total}:null;
  }
  function rewardReceiptLabel(result){
    if(result?.need?.kind==='upgrade'&&result.need.resource==='money'){
      const p=coinRewardReceipt({coinPayout:result.coinReward});
      return p?(p.total?'+'+p.total+' Coins earned':'0 Coins added')+' (mission '+p.base+' · Daily Quest '+p.daily+')':'Coin payout not recorded';
    }
    const reward=codingRewardReceipt(result?.codingReward);
    if(!reward)return '';
    const name=C.ConceptResources.RESOURCE_DEFS[reward.resourceId].name;
    return reward.granted>0?'+'+reward.granted+' '+name+' earned':'0 '+name+' added';
  }
  function eligible(payload={}){return payload.normalized?.correct!==false&&payload.progressionEligible!==false&&!payload.antiGrind?.progressionBlocked}
  function complete(state,world,payload={}){const d=ensure(state),a=d.active,worldJob=state.worldOriginMissions?.active;
    if(!a||challengeId(payload)!==a.challengeId||(a.need?.kind==='upgrade'&&state.current!==a.challengeId)||!eligible(payload)||(worldJob&&!ownWorldJob(a,worldJob))
      ||state.r4Construction?.neighborhoodJob||state.townCenterAdvancement?.practiceId)return null;const before=currentMilestone(state),newly=syncMilestones(state),after=currentMilestone(state),result={challengeId:a.challengeId,need:a.need,origin:a.origin,startedAt:a.startedAt,completedAt:Date.now(),milestones:newly.map(m=>m.id),campaignFinished:after.finished,readiness:readiness(state)};const codingReward=codingRewardReceipt(payload);if(codingReward)result.codingReward=codingReward;if(a.need?.kind==='upgrade'&&a.need.resource==='money'){const coinReward=coinRewardReceipt(payload);if(coinReward)result.coinReward=coinReward}d.lastCompleted=result;d.history.push(result);if(d.history.length>50)d.history.shift();d.active=null;const utility=hasPlotReceipt(a.need);const returned=!utility&&!!currentPlot(world,a.origin);if(returned)world?.select?.(a.origin.x,a.origin.y);if(returned&&world?.world?.camera&&a.camera)Object.assign(world.world.camera,a.camera);C.WorldOriginMissions?.completion?.(state,{challengeId:a.challengeId,building:{name:a.origin?.name||'Codeopolis'},progress:1,campaignUtility:utility});saveCampaign();C.events?.emit?.('campaign:mission-complete',result);if(newly.length)C.events?.emit?.('campaign:progressed',{before,after,newly,result});if(!utility){switchView('city');setTimeout(()=>{const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');scene?.refresh?.();C.get?.('Phase44MobileCamera')?.focusSelection?.();C.phaserCity?.campaign?.render?.()},50)}return result}
  function snapshot(state,world){syncMilestones(state);const d=ensure(state),r=readiness(state),m=currentMilestone(state);return{version:VERSION,readiness:r,milestone:m,completed:[...d.completedMilestones],active:d.active,lastCompleted:d.lastCompleted,endless:d.endless,needs:needs(state,world)}}
  function install(state,world){if(!state||!world)return false;ensure(state);syncMilestones(state);if(!install._done){install._done=true;C.events?.on?.('coding:rewarded',p=>complete(C.game?.state||state,C.game?.world||world,p));C.events?.on?.('world:building-upgraded',p=>{if(p?.economyCost&&cancelUpgradeFunding(C.game?.state||state,p))saveCampaign()});for(const evt of['readiness:updated','building:operations-updated','population:updated','economy:updated','world:road-changed','world:building-placed','world:building-repaired','city-crisis:triggered','city-crisis:resolved','age:advanced'])C.events?.on?.(evt,()=>{syncMilestones(C.game?.state||state);C.phaserCity?.campaign?.render?.()})}C.events?.emit?.('campaign:ready',snapshot(state,world));return true}
  C.InterviewCityCampaign={VERSION,MILESTONES,CONCEPT_BY_RESOURCE,ensure,readiness,age,milestoneStatus,syncMilestones,currentMilestone,challengeConcepts,chooseChallenge,originFor,operationNeeds,infrastructureNeeds,supplyNeeds,learningNeed,readinessNeed,needs,needKey,hasPlotReceipt,serviceReceipt,pendingPowerConnection,confirmPowerConnection,actOnServicePlot,returnToServicePlot,previewChallenge,previewReward,plotSupplyOffer,startPlotSupply,plotUpgradeOffer,startPlotUpgrade,cancelUpgradeFunding,rewardReceiptLabel,start,eligible,complete,snapshot,install};
})(window.Codeopolis);
