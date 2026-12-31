(function(C){
  'use strict';
  const VERSION=7;
  function ensure(state){const x=state.learningCity||(state.learningCity={version:VERSION,active:null,pending:null,goal:null,history:[]});x.version=VERSION;x.history=Array.isArray(x.history)?x.history.slice(-19):[];if(!('goal' in x))x.goal=null;return x}
  function label(id){if(id==='coins')return 'Coins';return C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||String(id||'learning').replace(/_/g,' ')}
  function slug(v){return String(v||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')}
  function requirementText(m){if(m.text)return m.text;if(m.type==='mastery')return `Reach mastery level ${m.target} in ${label(m.id)}`;if(m.type==='district')return `Raise ${label(m.id)} district to level ${m.target}`;return `Earn ${m.need} more ${label(m.id)} (${m.target} total)`}
  function challengeConcepts(c={}){const ids=C.AdaptiveChallengeSelector?.conceptCandidates?.(c)||[c.pattern,c.family,c.topic,c.category,...(Array.isArray(c.skillIds)?c.skillIds:[])].map(slug).filter(Boolean);const district=slug(c.district);return [...new Set([...ids,district].filter(Boolean))]}
  function requirementMatches(row,missing){if(!row||!missing)return false;if(missing.type==='coins')return true;const c=row.challenge||{};if(missing.type==='mastery'||missing.type==='district'){const target=slug(missing.id);return challengeConcepts(c).includes(target)||slug(c.district)===target}return row.resourceId===missing.id}
  function candidatesFor(state,world,missing,opts){const rows=C.AdaptiveChallengeSelector?.ranked?.(state,world,opts)||[];return rows.filter(r=>requirementMatches(r,missing))}
  function recommendationFor(state,world,missing){if(!missing)return null;const rows=candidatesFor(state,world,missing);const top=rows[0]||null;if(!top)return null;const concepts=challengeConcepts(top.challenge);return{challenge:top.challenge,score:top.score,reasons:[requirementText(missing),...(top.reasons||[])].slice(0,4),resourceId:top.resourceId||missing.id,requirementType:missing.type,matchedConcept:concepts.find(x=>x===slug(missing.id))||concepts[0]||null}}
  function contract(state,world,buildingId){const s=C.BuildingRegistry?.status?.(world,state,buildingId);if(!s)return null;const gate=s.resourceGate||C.ResourceGatedBuildings?.status?.(state,world,s.def||{}),resourceMissing=gate?.missing||[],masteryMissing=C.MasteryBuildingGates?.missing?.(state,s.def),missing=[...(masteryMissing?[masteryMissing]:[]),...resourceMissing],requirements=missing.map((m,i)=>({index:i,...m,text:requirementText(m),recommendation:recommendationFor(state,world,m)}));return{version:VERSION,buildingId,building:s.def,locked:!!s.locked,owned:Number(s.owned)||0,canAcquire:!!s.canAcquire,masteryGate:s.masteryGate||C.MasteryBuildingGates?.status?.(state,s.def)||null,requirements,next:requirements[0]||null,complete:!s.locked}}
  function priorityFor(c){const r=c?.next;if(!r)return-1;const kind=r.type==='mastery'?60:r.type==='district'?30:0;const score=Number(r.recommendation?.score)||0;const era=Math.max(0,Number(c.building?.requiresEra)||0);return kind+score-era}
  function clearGoal(state,reason='cleared'){const x=ensure(state),old=x.goal;x.goal=null;if(old)C.events?.emit?.('learning-city:goal-cleared',{...old,reason});return old}
  function pinGoal(state,world,buildingId,source='player'){const c=contract(state,world,buildingId);if(!c?.locked||!c.next?.recommendation)return{ok:false,reason:'That building no longer has a trainable learning contract.',contract:c};const x=ensure(state);x.goal={buildingId:c.buildingId,requirementType:c.next.type,requirementId:c.next.id,pinnedAt:Date.now(),source};C.events?.emit?.('learning-city:goal-pinned',{goal:x.goal,contract:c});C.phaserCity?.learningNavigator?.render?.();return{ok:true,goal:x.goal,contract:c}}
  function pinnedContract(state,world){const x=ensure(state),id=x.goal?.buildingId;if(!id)return null;const c=contract(state,world,id);if(c?.locked&&c.next?.recommendation)return c;clearGoal(state,c?.complete?'completed':'unavailable');return null}
  function navigator(state,world){const pinned=pinnedContract(state,world);if(pinned)return{version:VERSION,target:pinned,priority:priorityFor(pinned),reason:pinned.next.text,challenge:pinned.next.recommendation.challenge,matchedConcept:pinned.next.recommendation.matchedConcept||pinned.next.id,alternatives:[],pinned:true,goal:ensure(state).goal};const rows=C.BuildingRegistry?.catalog?.(world,state)||[],contracts=rows.map(r=>contract(state,world,r.def.id)).filter(c=>c?.locked&&c.next?.recommendation);contracts.sort((a,b)=>priorityFor(b)-priorityFor(a)||String(a.building?.name||a.buildingId).localeCompare(String(b.building?.name||b.buildingId)));const target=contracts[0]||null;if(!target)return{version:VERSION,target:null,reason:'No trainable locked building is available.',alternatives:[],pinned:false,goal:null};return{version:VERSION,target,priority:priorityFor(target),reason:target.next.text,challenge:target.next.recommendation.challenge,matchedConcept:target.next.recommendation.matchedConcept||target.next.id,alternatives:contracts.slice(1,4),pinned:false,goal:null}}
  function switchView(name){if(typeof document==='undefined')return;document.querySelector(`[data-tab="${name}"],[data-view="${name}"]`)?.click?.()}
  function markTraining(state,world,c,req,challenge,catalogReturn=false){
    const buildingId=c.buildingId;
    if(!req?.purchaseFunding)pinGoal(state,world,buildingId,'training');
    const x=ensure(state);
    x.active={buildingId,challengeId:challenge.id,requirement:req,before:{locked:c.locked,missing:c.requirements.map(r=>({type:r.type,id:r.id,need:r.need,target:r.target}))},startedAt:Date.now(),...(catalogReturn?{catalogReturn:true,buildingName:c.building?.name||buildingId,challengeTitle:challenge.title||challenge.id}:{})};
    C.events?.emit?.('learning-city:training-started',{buildingId,requirement:req,challenge,catalogReturn});
  }
  function train(state,world,buildingId,index=0){const c=contract(state,world,buildingId),req=c?.requirements?.[index]||c?.next,challenge=req?.recommendation?.challenge;if(!challenge?.id)return{ok:false,reason:'No concept-matched training challenge is available for this requirement.',contract:c};const ok=!!C.AdaptiveChallengeSelector?.startChallenge?.(challenge.id);if(!ok)return{ok:false,reason:'That recommended problem is not available in the coding editor.',contract:c};markTraining(state,world,c,req,challenge);switchView('challenge');if(typeof persist==='function')persist(false);return{ok,buildingId,requirement:req,challenge,contract:c}}
  function windMaterialsNeed(state,card){
    if(card?.def?.id!=='solar'||card.owned>0)return null;
    const cost=Math.max(0,Number(card.economyCost?.resources?.materials)||0);
    const balance=Math.max(0,Number(state.learningResources?.balances?.materials)||0);
    return{balance,cost,remaining:Math.max(0,cost-balance)};
  }
  function unavailableLegacyTraining(state){
    const a=state.learningCity?.active;
    if(!a||a.catalogReturn||typeof CHALLENGES==='undefined'||typeof unlocked!=='function')return false;
    const challenge=CHALLENGES.find(c=>c.id===a.challengeId);
    return !challenge||!unlocked(challenge);
  }
  // Ordinary purchase supplies are spendable wallet shortages, not mastery
  // gates. The quote is the same one acquisition will recheck and debit.
  function purchaseRequirements(state,world,card){
    if(!card||card.locked||card.owned>0||card.affordable!==false
      ||C.ManualConstructionLoop?.starterOffer?.(state,world))return [];
    const resources=card.def?.id==='solar'?[]:Object.entries(card.missing?.resources||{}).filter(([id,need])=>C.ConceptResources?.RESOURCE_DEFS?.[id]&&Number.isFinite(need)&&need>0)
      .map(([id,need])=>({type:'balance',id,need,target:card.economyCost?.resources?.[id],purchaseFunding:true,
        text:'Need '+need+' more spendable '+label(id)}));
    const money=card.missing?.money;
    if(Number.isFinite(money)&&money>0)resources.push({type:'coins',id:'coins',need:money,target:card.economyCost?.money,purchaseFunding:true,
      text:'Need '+Math.ceil(money*100)/100+' more Coins'});
    return resources;
  }
  // The direct ordinary coding transaction has precisely two Coin sources:
  // first accepted problem and the once-only Daily Quest completion. Other
  // systems can pay incidental rewards, which cannot qualify or be promised.
  function directCoinPotential(state,challenge,now=Date.now()){
    const first=!state.solved?.includes(challenge.id),copied=typeof state.assemblyEditorSources?.[challenge.id]==='string';
    if(!first&&copied)return null;
    const base=first?Math.max(0,Number(challenge.money)||0):0;
    const d=state.daily,day=new Date(now).toISOString().slice(0,10);
    const daily=d?.date===day&&!d.completed&&Number.isFinite(d.target)&&d.target>0&&Number.isFinite(d.progress)&&d.progress+1>=d.target?150:0;
    return base+daily>0?{base,daily,total:base+daily}:null;
  }
  // Both ordinary purchases and exact plot upgrades use this same direct
  // payout policy. A positive nominal prize alone is not an eligible job.
  function payingCoinJob(state,challenge){
    if(!challenge||typeof currentMock==='function'&&currentMock())return null;
    const potential=directCoinPotential(state,challenge);
    if(!potential)return null;
    const first=!state.solved?.includes(challenge.id);
    const preview=C.CodingRewardPipeline?.evaluate?.({challenge,correct:true,source:'judge',
      firstSolve:first,repeat:!first,assisted:typeof state.assemblyEditorSources?.[challenge.id]==='string'},state);
    return preview?.progressionEligible===true&&preview.antiGrind?.progressionBlocked!==true?potential:null;
  }
  function catalogTraining(state,world,buildingId,c=contract(state,world,buildingId),
    card=C.BuildingRegistry?.status?.(world,state,buildingId)){
    if(!c)return null;
    const wind=buildingId==='solar',need=wind?windMaterialsNeed(state,card):null;
    if(wind&&!need)return null;
    const earned=wind?c.requirements?.find(r=>r.type==='earned'&&r.id==='materials'):null;
    const windTraining=wind&&(earned||need.remaining);
    const purchase=windTraining?[]:purchaseRequirements(state,world,card);
    if(wind&&!windTraining&&!purchase.length)return null;
    if(!wind&&(!c.locked||!c.next)&&!purchase.length)return null;
    const active=state.learningCity?.active,worldJob=state.worldOriginMissions?.active;
    const resume=active?.catalogReturn&&active.buildingId===buildingId&&!active.paused;
    const crisis=state.cityCrises?.active,crisisJob=C.CityCrisisSystem?.ownsWorldJob?.(crisis,worldJob)
      ||C.CityCrisisSystem?.legacyWorldJob?.(crisis,worldJob)
      ||(crisis&&worldJob?.source==='crisis'&&worldJob.crisisId===crisis.id);
    if(state.r4Construction?.neighborhoodJob||state.townCenterAdvancement?.practiceId||state.interviewCityCampaign?.active
      ||(active&&!active.paused&&!resume&&!unavailableLegacyTraining(state))||(worldJob&&!crisisJob&&!resume))
      return{reason:'Finish your active city job before starting this one.'};

    const requirements=windTraining?[earned||{type:'balance',id:'materials',need:need.remaining,target:need.cost,
      text:`Need ${need.remaining} more spendable Materials`}]:purchase.length?purchase:[c.next];
    // Resume the exact paid-resource intention instead of silently changing
    // its resource if another shortage becomes larger.
    const candidates=resume&&active.requirement?.purchaseFunding
      ?requirements.filter(r=>r.purchaseFunding&&r.id===active.requirement.id):requirements;
    function findOffer(req){
    if(req.type==='coins'&&typeof currentMock==='function'&&currentMock())return{reason:'Finish your timed mock before starting a Coin funding job.'};
    const coinPayouts={};
    const canonical=row=>typeof CHALLENGES==='undefined'?null:CHALLENGES.find(item=>item.id===row?.challenge?.id);
    const matched=[...new Set(candidatesFor(state,world,req).map(canonical).filter(Boolean))];
    const unlockedJobs=typeof unlocked==='function'?matched.filter(unlocked):[];
    const capacity=state.learningResources?.capacity?.[req.id],balance=state.learningResources?.balances?.[req.id]||0;
    if(['earned','balance','support'].includes(req.type)&&Number.isFinite(capacity)&&balance>=capacity)
      return{reason:`${label(req.id)} storage is full. Spend some before doing another resource job.`};
    const pays=challenge=>{
      const first=!state.solved?.includes(challenge.id);
      if(resume&&challenge.id!==active.challengeId)return false;
      if(req.type==='coins'){
        const potential=payingCoinJob(state,challenge);
        if(potential){coinPayouts[challenge.id]=potential;return true}
        return false;
      }
      const preview=C.CodingRewardPipeline?.evaluate?.({challenge,correct:true,source:'judge',firstSolve:first},state);
      return (!resume||challenge.id===active.challengeId)
        &&(!req.purchaseFunding||!!preview)
        &&(!preview||(['earned','balance','support'].includes(req.type)?preview.resourceId===req.id&&preview.amount>0:preview.progressionEligible!==false));
    };
    const eligible=[];
    for(const challenge of unlockedJobs)if(pays(challenge)){eligible.push(challenge);if(eligible.length===2)break}
    // The adaptive Age pool suggests a learning path; it is not the editor's
    // unlock gate. Prefer its real choices, then score only the actual open
    // jobs for this resource/concept. Never advertise a locked fallback.
    if(eligible.length<2&&typeof CHALLENGES!=='undefined'&&typeof unlocked==='function'){
      const open=CHALLENGES.filter(unlocked);
      for(const row of candidatesFor(state,world,req,{ignoreAgePool:true,challenges:open})){
        const item=canonical(row);
        if(item&&unlocked(item)&&!unlockedJobs.includes(item)&&!eligible.includes(item)&&pays(item))eligible.push(item);
        if(eligible.length===2)break;
      }
    }
    const [challenge,...alternatives]=eligible;
    if(challenge)return{contract:c,requirement:req,challenge,alternatives,...(req.type==='coins'?{coinPayouts}: {})};
    const waiting=!resume&&matched.find(item=>!unlockedJobs.includes(item)),gate=waiting&&
      typeof challengeUnlockRequirements==='function'&&challengeUnlockRequirements(waiting);
    const why=gate?.age>Number(state.eraLevel||1)?'Reach Age '+gate.age
      :gate?.previous&&!state.solved?.includes(gate.previous.id)?'Finish '+gate.previous.title:null;
    return {reason:req.type==='coins'?'No eligible paying Coin job right now. First accepted solves or a typed review that completes an unpaid Daily Quest can pay Coins.':waiting&&why?why+' to open '+waiting.title+'.':wind?'No paying Materials coding job is available right now.':'No eligible coding job is available for this requirement right now.'};
    }
    let unavailable=null;
    for(const req of candidates){const offer=findOffer(req);if(offer.challenge)return offer;unavailable||=offer}
    return unavailable;
  }
  function trainCatalog(state,world,buildingId,expectedId,tile=null){
    const target=catalogTraining(state,world,buildingId),challenge=
      [target?.challenge,...(target?.alternatives||[])].find(c=>c?.id===expectedId);
    if(!challenge||typeof selectChallenge!=='function')
      return{ok:false,reason:'This coding job changed. Choose again from Build.'};
    const active=state.learningCity?.active;
    const resume=active?.catalogReturn&&active.buildingId===buildingId&&active.challengeId===expectedId
      &&!!active.requirement?.purchaseFunding===!!target.requirement?.purchaseFunding
      &&(!target.requirement?.purchaseFunding||active.requirement.id===target.requirement.id);
    selectChallenge(challenge.id,'catalog-training');
    if(state.current!==challenge.id)return{ok:false,reason:'Could not open the named coding job.'};
    C.CityCrisisSystem?.suspendResponse?.(state);
    if(resume){active.paused=false;active.buildingName=target.contract.building?.name||buildingId;active.challengeTitle=challenge.title||challenge.id}
    else{
      markTraining(state,world,target.contract,target.requirement,challenge,true);
      const job=state.learningCity.active;
      job.manualReturn=true;
      if(Number.isInteger(tile?.x)&&Number.isInteger(tile?.y))job.projectTile={x:tile.x,y:tile.y};
    }
    C.WorldOriginMissions?.render?.(state);
    C.ionicShell?.go?.('challenge');
    if(typeof persist==='function')persist(false);
    return {ok:true,challenge,contract:target.contract};
  }
  function catalogBrief(state,id){
    const a=state.learningCity?.active;
    if(!a?.catalogReturn||a.paused||a.challengeId!==id||state.current!==id)return null;
    return `City project: ${a.buildingName||a.buildingId} · ${a.requirement?.text||'Eligible practice'}`;
  }
  function pauseCatalog(state){const active=state.learningCity?.active;if(!active?.catalogReturn)return false;active.paused=true;return true}
  function returnCatalog(state,world,dismiss){
    const result=state?.learningCity?.pending,catalog=C.phaserCity?.catalog;
    if(!result?.buildingId||!result.returnPending||!catalog?.open)return false;
    const tile=result.projectTile;
    const projectTile=tile&&world?.inside?.(tile.x,tile.y)?tile:null;
    if(dismiss)dismiss();
    if(C.ionicShell?.go)C.ionicShell.go('city');else switchView('city');
    const reveal=()=>{
      const shell=typeof document!=='undefined'&&document.getElementById('codeopolisIonicShell');
      if((shell&&shell.dataset.view!=='city')||state.learningCity.pending!==result||!result.returnPending)return;
      result.returnPending=false;
      catalog.open(projectTile,{reviewId:result.buildingId});
      if(typeof persist==='function')persist(false);
    };
    // The mobile shell remeasures City across two frames after a tab switch.
    // Reveal only after the old off-screen catalog has a real scroll box again.
    if(typeof window.requestAnimationFrame==='function')
      window.requestAnimationFrame(()=>window.requestAnimationFrame(reveal));
    else reveal();
    return true;
  }
  const returnWindFarm=returnCatalog;
  function challengeId(payload={}){return payload.normalized?.challenge?.id||payload.challenge?.id||payload.problem?.id||null}
  function feedbackModel(result={}){const before=Math.max(0,Number(result.beforeNeed)||0),after=Math.max(0,Number(result.afterNeed)||0),progress=Math.max(0,Number(result.progress)||before-after),base=Math.max(1,before),percent=result.unlocked?100:Math.max(0,Math.min(99,Math.round((progress/base)*100))),name=result.building?.name||result.buildingId||'Building',resource=result.contract?.next?.id||null;return{kind:result.unlocked?'unlock':'progress',icon:result.unlocked?'🏛️':'📈',title:result.unlocked?`${name} unlocked!`:`${name} advanced`,detail:result.unlocked?'Learning requirement complete — ready to build.':progress>0?`${progress} requirement point${progress===1?'':'s'} cleared. ${after} remaining.`:`Solve complete. Keep training this contract.`,percent,resourceId:resource,buildReady:!!result.unlocked}}
  function windMaterialsAward(active,payload){
    if(active?.catalogReturn!==true||active.buildingId!=='solar'
      ||!['earned','balance'].includes(active.requirement?.type)||active.requirement.id!=='materials')return null;
    const grant=payload.entry?.resourceId==='materials'?payload.entry.granted:0;
    return{granted:Number.isFinite(grant)?Math.max(0,grant):0};
  }
  function windMaterialsProgress(state,card){
    const pending=state?.learningCity?.pending,gate=card?.resourceGate;
    if(card?.def?.id!=='solar'||pending?.buildingId!=='solar'||!pending.windMaterials
      ||gate?.gate?.resourceId!=='materials'||!(gate.gate.minEarned>0))return null;
    const num=v=>Number.isFinite(v)?Math.max(0,v):0;
    return{granted:num(pending.windMaterials.granted),earned:num(gate.earned),target:gate.gate.minEarned,
      balance:num(state.learningResources?.balances?.materials),cost:num(card.economyCost?.resources?.materials)};
  }
  function completeTraining(state,world,payload={}){const x=ensure(state),a=x.active;if(!a||a.paused||challengeId(payload)!==a.challengeId||payload.normalized?.correct===false||(a.catalogReturn&&state.current!==a.challengeId))return null;const after=contract(state,world,a.buildingId);if(!after)return null;const beforeNeed=(a.before?.missing||[]).reduce((n,r)=>n+(Number(r.need)||0),0),afterNeed=(after.requirements||[]).reduce((n,r)=>n+(Number(r.need)||0),0),unlocked=!after.locked&&a.before?.locked!==false,progress=Math.max(0,beforeNeed-afterNeed),result={buildingId:a.buildingId,building:after.building,challengeId:a.challengeId,unlocked,progress,beforeNeed,afterNeed,contract:after,granted:Number(payload.granted)||0,at:Date.now()};const windMaterials=windMaterialsAward(a,payload);if(windMaterials)result.windMaterials=windMaterials;
  if(a.requirement?.purchaseFunding){
    const card=C.BuildingRegistry?.status?.(world,state,a.buildingId),resourceId=a.requirement.id;
    const granted=resourceId==='coins'?Math.max(0,Number(payload.coinPayout?.total)||0):payload.entry?.resourceId===resourceId?Math.max(0,Number(payload.entry.granted)||0):0;
    const missing=card?.missing||{},ready=!!card&&!card.locked&&(card.owned>0||card.affordable===true);
    result.purchaseFunding={resourceId,granted,ready,missing,...(resourceId==='coins'?{base:Math.max(0,Number(payload.coinPayout?.base)||0),daily:Math.max(0,Number(payload.coinPayout?.daily)||0)}:{})};
    result.unlocked=false;
    const still=card?.economyCost?C.MultiResourceEconomy?.formatMissing?.(state,card.economyCost):'';
    const initial=Math.max(1,a.requirement.need),remaining=resourceId==='coins'?(missing.money||0):(missing.resources?.[resourceId]||0);
    result.feedback={kind:'progress',icon:'🎯',title:after.building.name+' supplies',
      detail:(granted?'+'+granted+' '+label(resourceId):'No new '+label(resourceId))+(resourceId==='coins'?' (mission '+result.purchaseFunding.base+' · Daily Quest '+result.purchaseFunding.daily+')':'')+' · '+(ready?'Review the current build cost. No purchase made.':card?.locked||('Still needed: '+(still||'Review the current quote'))),
      percent:ready?100:Math.min(99,Math.max(0,Math.round((initial-remaining)/initial*100))),resourceId,buildReady:false};
  }
  if(a.catalogReturn&&a.manualReturn){result.returnPending=true;result.catalogReturn=true;if(a.projectTile)result.projectTile=a.projectTile}
  result.feedback=result.feedback||feedbackModel(result);x.pending=result;x.history.push(result);if(x.history.length>20)x.history.shift();x.active=null;if(result.unlocked&&x.goal?.buildingId===a.buildingId)clearGoal(state,'completed');C.events?.emit?.(result.unlocked?'learning-city:building-unlocked':'learning-city:contract-progress',result);C.events?.emit?.('learning-city:visible-consequence',result);C.phaserCity?.catalog?.render?.();C.phaserCity?.catalog?.showLearningFeedback?.(result);C.phaserCity?.learningNavigator?.render?.();if(result.returnPending)return result;if(a.catalogReturn&&C.ionicShell?.go)C.ionicShell.go('city');else switchView('city');setTimeout(()=>a.catalogReturn?C.phaserCity?.catalog?.open?.(null,{reviewId:a.buildingId}):C.phaserCity?.catalog?.open?.(),0);return result}
  // Called only after a successful explicit acquisition/resume. A parked
  // procurement intention is no longer needed once the actual item is paid.
  function cancelPurchaseFunding(state,buildingId){
    const x=state?.learningCity,a=x?.active,p=x?.pending;
    let changed=false;
    if(a?.catalogReturn&&a.buildingId===buildingId&&a.requirement?.purchaseFunding){x.active=null;changed=true}
    if(p?.returnPending&&p.buildingId===buildingId&&p.purchaseFunding){p.returnPending=false;changed=true}
    if(changed)C.WorldOriginMissions?.render?.(state);
    return changed;
  }
  function consumePending(state){const x=ensure(state),p=x.pending;x.pending=null;return p}
  function snapshot(state,world){const rows=C.BuildingRegistry?.catalog?.(world,state)||[];const contracts=rows.map(r=>contract(state,world,r.def.id)).filter(Boolean),locked=contracts.filter(x=>x.locked),x=ensure(state),nav=navigator(state,world);return{version:VERSION,total:contracts.length,locked:locked.length,ready:contracts.filter(x=>!x.locked).length,next:nav.target,active:x.active,pending:x.pending,goal:x.goal,pinned:nav.pinned,contracts}}
  function install(state,world){if(!state||!world)return false;ensure(state);if(install._done)return true;install._done=true;for(const evt of['learning:resource-earned','mastery:updated','retention:updated','transfer:updated','interleaving:updated','technology:researched','age:advanced','world:building-placed'])C.events?.on?.(evt,()=>{pinnedContract(state,world);C.phaserCity?.catalog?.render?.();C.phaserCity?.learningNavigator?.render?.()});C.events?.on?.('coding:rewarded',payload=>completeTraining(C.game?.state||window.state||state,C.game?.world||world,payload));C.events?.emit?.('learning-city:installed',snapshot(state,world));C.phaserCity?.catalog?.render?.();C.phaserCity?.learningNavigator?.render?.();return true}
  C.LearningCityLoop={VERSION,ensure,label,slug,requirementText,challengeConcepts,requirementMatches,candidatesFor,recommendationFor,contract,priorityFor,pinGoal,clearGoal,pinnedContract,navigator,train,catalogTraining,trainCatalog,unavailableLegacyTraining,challengeId,feedbackModel,windMaterialsNeed,windMaterialsProgress,payingCoinJob,catalogBrief,pauseCatalog,cancelPurchaseFunding,returnCatalog,returnWindFarm,completeTraining,consumePending,snapshot,install};
})(window.Codeopolis);
