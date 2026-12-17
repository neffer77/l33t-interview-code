(function(C){
  'use strict';
  const VERSION=1;
  function ensure(state){const x=state.townCenterAdvancement||(state.townCenterAdvancement={version:VERSION,lastCeremony:null,history:[]});x.version=VERSION;x.history=Array.isArray(x.history)?x.history.slice(-19):[];return x}
  function status(state,world){const age=C.AgeProgression?.snapshot?.(state,world);if(!age)return null;const x=ensure(state),ready=!!age.next&&!!age.readiness?.ready;return{version:VERSION,current:age.current,next:age.next,readiness:age.readiness,ready,maxed:age.maxed,lastCeremony:x.lastCeremony};}
  function advance(state,world){const before=status(state,world);if(!before?.next)return{ok:false,reason:'Your civilization has reached its current maximum age.',status:before};if(!before.ready)return{ok:false,reason:(before.readiness?.missing||[]).map(C.AgeProgression?.formatMissing||String).join(' · ')||'Town Center requirements are incomplete.',status:before};const result=C.AgeProgression.advance(state,world);if(!result?.ok)return result;const x=ensure(state),ceremony={from:result.from,to:result.to,level:result.to.level,at:Date.now(),title:`${result.to.icon} ${result.to.short} reached`,subtitle:`Town Center advanced to Age ${result.to.level}`};x.lastCeremony=ceremony;x.history.push(ceremony);if(x.history.length>20)x.history.shift();C.events?.emit?.('town-center:advanced',{...result,ceremony});C.events?.emit?.('town-center:ceremony',ceremony);try{typeof persist==='function'&&persist(false)}catch{}return{...result,ceremony,status:status(state,world)};}
  function clearCeremony(state){ensure(state).lastCeremony=null}
  function selectPractice(state,id,origin){
    if(origin==='town-center'){ensure(state).practiceId=id;return}
    if(state.townCenterAdvancement)delete state.townCenterAdvancement.practiceId;
  }
  function recordPractice(state,world,event){
    const data=state.townCenterAdvancement;
    if(event?.source!=='judge'||!data?.practiceId||event.challengeId!==data.practiceId
      ||event.challengeId!==state.current||!event.concept?.name)return null;
    const town=status(state,world);
    const gate=C.AgeProgression?.townshipProgress?.(town)?.find(row=>row.id==='introduced');
    if(!gate)return null;
    const threshold=C.ConceptMastery?.LEVELS?.find(level=>level.id==='introduced')?.level??1;
    const prior=event.previousLevel?.level??C.ConceptMastery?.status?.(state,event.concept.id)?.level?.level??0;
    const added=event.xp>0&&prior<threshold&&event.level?.level>=threshold&&gate.have>0&&gate.have<=gate.need;
    const kind=added?'introduced':prior>=threshold?'already':event.xp>0?'requirement-met':'not-credited';
    return data.practiceReceipt={kind,concept:event.concept.name,have:gate.have,need:gate.need,age:town.current.level};
  }
  function practiceReceipt(state,town){
    const receipt=state.townCenterAdvancement?.practiceReceipt;
    return receipt&&receipt.age===town?.current?.level?receipt:null;
  }
  function install(state,world){
    ensure(state);
    if(install._done)return true;
    install._done=true;
    const render=()=>C.phaserCity?.ages?.render?.();
    for(const evt of ['mastery:updated','learning:resource-earned','world:building-upgraded','world:building-placed','age:advanced'])C.events?.on?.(evt,render);
    for(const evt of ['mastery:updated','mastery:practice-only'])C.events?.on?.(evt,event=>{
      if(!recordPractice(C.game?.state||state,C.game?.world||world,event))return;
      if(typeof persist==='function')persist(false);
      render();
    });
    return true;
  }
  C.TownCenterAdvancement={VERSION,ensure,status,advance,clearCeremony,selectPractice,recordPractice,practiceReceipt,install};
})(window.Codeopolis);
