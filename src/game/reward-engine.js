(function(C){
  'use strict';
  const {clamp,hash}=C.util;

  class RewardEngine{
    constructor(gameState,world,audio){this.state=gameState;this.world=world;this.audio=audio;this.meta=this.ensure()}
    ensure(){
      const old=this.state.rewardMeta||{};
      return this.state.rewardMeta={
        version:1,
        momentum:Number.isFinite(old.momentum)?old.momentum:35,
        lastMeaningfulAt:old.lastMeaningfulAt||null,
        celebrations:old.celebrations||0,
        breakthroughs:old.breakthroughs||[],
        totalMeaningfulActions:old.totalMeaningfulActions||0,
        passMarks:old.passMarks&&typeof old.passMarks==='object'?old.passMarks:{}
      };
    }
    decayMomentum(){
      if(!this.meta.lastMeaningfulAt)return this.meta.momentum;
      const days=(Date.now()-new Date(this.meta.lastMeaningfulAt).getTime())/86400000;
      // Momentum bends instead of breaking. Missing a day never resets long-term identity.
      this.meta.momentum=clamp(this.meta.momentum-Math.max(0,days-1)*3,0,100);return this.meta.momentum;
    }
    snapshot(challenge){
      const mastery=this.state.mastery?.[challenge.id]||{};
      return{id:challenge.id,wasSolved:(this.state.solved||[]).includes(challenge.id),money:this.state.money||0,research:this.state.research||0,xp:this.state.xp||0,districtXP:this.state.districtXP?.[challenge.district]||0,history:(this.state.history||[]).length,historyHead:this.state.history?.[0]||null,passes:mastery.passes||0,hints:this.state.hints||0};
    }
    resolve(before,challenge,{fromAssemble=false,coinPayout=null,goalBefore=null}={}){
      const history=this.state.history||[],latest=history[0];
      // A new attempt replaces the head even when recordHistory trims the list at 60.
      const newHistory=!!latest&&latest!==before.historyHead;
      const passed=!!(newHistory&&latest?.id===challenge.id&&latest.passed);
      if(!passed){C.events.emit('learning:attempt',{challenge,passed:false});return null}
      const first=!before.wasSolved&&(this.state.solved||[]).includes(challenge.id),review=!first,assisted=latest.assemblyAssisted===true;
      // Receipt provenance is separate from Assemble credit and scored hints.
      const approachCoached=!assisted&&latest.approachAssisted===true;
      const difficulty=challenge.diff==='Hard'?3:challenge.diff==='Medium'?2:1;
      this.decayMomentum();this.meta.momentum=clamp(this.meta.momentum+(first?8:5)+difficulty*2,0,100);this.meta.lastMeaningfulAt=new Date().toISOString();this.meta.totalMeaningfulActions++;this.meta.celebrations++;
      let breakthrough=null;
      if(first&&!this.meta.breakthroughs.includes(challenge.id)){
        // Bonus research follows an accepted first solve, never opening the app or waiting.
        const roll=(hash(`${challenge.id}:${this.meta.totalMeaningfulActions}:${this.state.level||1}`)%1000)/1000;
        const chance=.14+difficulty*.055;
        if(roll<chance){
          const researchBonus=15+difficulty*15;this.state.research=(this.state.research||0)+researchBonus;this.state.happiness=Math.min(100,(this.state.happiness||75)+2);this.meta.breakthroughs.push(challenge.id);
          breakthrough={title:`${challenge.pattern} breakthrough`,researchBonus,text:assisted?'Your city earned bonus research from this assisted solve.':approachCoached?'Your city earned bonus research from this coached solve.':'Your city earned bonus research from this solve.'};
        }
      }
      const event={
        challenge,first,review,difficulty,assisted,...(approachCoached?{approachCoached:true}:{}),
        // Copied code submitted in Write Python is still assisted, but is not a board submission.
        ...(assisted&&fromAssemble?{fromAssemble:true}:{}),
        moneyDelta:(this.state.money||0)-before.money,
        researchDelta:(this.state.research||0)-before.research,
        xpDelta:(this.state.xp||0)-before.xp,
        masteryDelta:(this.state.districtXP?.[challenge.district]||0)-before.districtXP,
        momentum:Math.round(this.meta.momentum),
        breakthrough,
        intensity:clamp(difficulty+(first?1:0),1,4)
      };
      const target=this.world.districtTile(challenge.district);if(target){event.x=target.x;event.y=target.y}
      // The city's economy listens for challenge:solved (CodingRewardPipeline turns it into
      // concept resources, construction boost and learning-contract progress). Nothing emitted
      // it, so a judged pass paid credits but never grew the city. Hints and attempts count
      // since this challenge was last passed, so a clean re-solve is not taxed for old ones.
      const mastery=this.state.mastery?.[challenge.id]||{},mark=this.meta.passMarks||(this.meta.passMarks={}),prior=mark[challenge.id]||{attempts:0,hints:0},hints=this.state.hintsByChallenge?.[challenge.id]||0;
      // This optional City briefing is recorded as assisted practice, not a scored Hint.
      const approachHint=latest.approachAssisted&&window.CodeopolisApproachPractice?.get(challenge.id)?.countsAsHint!==false;
      // Direct canonical coin receipt comes from the same successful
      // submitCode transaction. Never derive it from passive wallet drift.
      const direct=coinPayout&&Number.isFinite(coinPayout.base)&&coinPayout.base>=0&&[0,150].includes(coinPayout.daily)
        &&coinPayout.total===coinPayout.base+coinPayout.daily&&coinPayout.base===(first?challenge.money:0)
        ?{base:coinPayout.base,daily:coinPayout.daily,total:coinPayout.total}:null;
      const solved={challenge,correct:true,firstSolve:first,repeat:review,...(direct?{coinPayout:direct}:{}),hintsUsed:Math.max(approachHint?1:0,hints-prior.hints),attempts:Math.max(1,(mastery.attempts||1)-prior.attempts),streak:this.state.streak||0,source:'judge',assisted:event.assisted,x:event.x,y:event.y};
      mark[challenge.id]={attempts:mastery.attempts||0,hints};
      const priorCampaign=this.state.interviewCityCampaign?.lastCompleted,priorCatalog=this.state.learningCity?.pending,priorRepair=this.state.buildingOperations?.history?.at(-1);
      C.events.emit('learning:mastered',event);
      // Observe the real award emitted by this exact judged pass only.
      // The goal receipt does not award, reserve or consume anything.
      let goalAward=null;
      const off=goalBefore&&C.events.on('coding:rewarded',r=>{
        if(!goalAward&&r.normalized?.challenge===challenge&&r.normalized?.raw?.source==='judge')goalAward=r;
      });
      try{C.events.emit('challenge:solved',solved)}finally{if(typeof off==='function')off()}
      if(goalBefore){
        const progress=C.BuildingCatalogUI?.goalProgress?.(this.state,this.world,goalBefore,
          {coins:direct?.total||0,resourceId:goalAward?.resourceId,granted:goalAward?.granted||0});
        if(progress)event.goalProgress={...progress,challengeId:challenge.id};
      }
      // The synchronous campaign listener can complete a utility job during
      // this solve. An old receipt for the same problem is not this reward.
      const completed=this.state.interviewCityCampaign?.lastCompleted;
      if(completed&&completed!==priorCampaign&&completed.challengeId===challenge.id
        &&['infrastructure','supply','upgrade'].includes(completed.need?.kind))event.campaignCompletion=completed;
      const catalog=this.state.learningCity?.pending;
      if(catalog&&catalog!==priorCatalog&&catalog.returnPending&&catalog.challengeId===challenge.id)event.catalogCompletion=catalog;
      const repair=this.state.buildingOperations?.history?.at(-1);
      if(repair&&repair!==priorRepair&&repair.challengeId===challenge.id&&repair.repaired===true)event.repairCompletion=repair;
      C.events.emit('reward:celebration',event);C.events.emit('reward:particles',{x:event.x,y:event.y,kind:breakthrough?'discovery':'reward',count:18+event.intensity*8});
      this.audio?.success(event.intensity);if(breakthrough)setTimeout(()=>this.audio?.discovery(),450);
      return event;
    }
    recordRecall(correct){if(!correct)return;this.decayMomentum();this.meta.momentum=clamp(this.meta.momentum+3,0,100);this.meta.lastMeaningfulAt=new Date().toISOString();this.meta.totalMeaningfulActions++;C.events.emit('reward:micro',{label:'Recall strengthened',momentum:Math.round(this.meta.momentum)})}
  }
  C.register('RewardEngine',RewardEngine);
})(window.Codeopolis);
