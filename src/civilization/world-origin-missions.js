(function(C){'use strict';const VERSION=3,MAX_HISTORY=24;function ensure(state){const x=state.worldOriginMissions||(state.worldOriginMissions={version:VERSION,active:null,lastCompleted:null,history:[]});x.version=VERSION;x.history=Array.isArray(x.history)?x.history.slice(-MAX_HISTORY):[];return x}function originFromModel(model={},buildingId=null){if(model.kind==='citizen')return{kind:'citizen',id:model.citizenId,name:model.name||'Citizen',role:model.role||'Engineer',placeId:buildingId||null,placeName:model.placeName||null,reason:model.body||null,concept:model.concept||null};return{kind:'building',id:model.id||buildingId||null,name:model.name||model.title||buildingId||'City Building',role:null,placeId:model.id||buildingId||null,placeName:model.title||model.name||null,reason:model.requirement||model.body||null,concept:model.district||null}}function begin(state,model,buildingId){const x=ensure(state),origin=originFromModel(model,buildingId);x.active={origin,buildingId:buildingId||origin.placeId,challengeId:model.challengeId||null,missionType:model.repair?'repair':'learning',startedAt:Date.now(),...(model.challengeTitle?{challengeTitle:model.challengeTitle}:{}),...(model.source?{source:model.source}:{}),...(model.source==='campaign'&&['road','power'].includes(model.campaignService)?{campaignService:model.campaignService}:{})};C.events?.emit?.('world-mission:origin-set',x.active);render(state);return x.active}function trainingStarted(state,payload={}){const x=ensure(state),a=x.active;if(!a)return null;a.challengeId=payload.challenge?.id||a.challengeId;a.buildingId=payload.buildingId||a.buildingId;a.requirement=payload.requirement?.text||payload.requirement?.id||a.requirement||null;a.challengeTitle=payload.challenge?.title||payload.challenge?.name||a.challengeId;a.startedAt=a.startedAt||Date.now();render(state);return a}function missionCard(state){const a=ensure(state).active;if(!a||(a.source==='campaign'&&a.challengeId!==state.current))return null;const o=a.origin||{},from=o.kind==='citizen'?`${o.name}${o.role?` · ${o.role}`:''}`:(o.placeName||o.name||'Codeopolis'),repair=a.missionType==='repair';return{title:`City mission · ${from}`,why:o.reason||a.requirement||'The city needs this technical work.',objective:a.challengeTitle||a.challengeId||'Technical contract',impact:a.source==='campaign'&&(['road','power'].includes(a.campaignService)||state.interviewCityCampaign?.active?.need?.kind==='infrastructure')?'Passing Python earns Campaign progress. Roads and power still need to be connected on the map.':a.source==='campaign'&&state.interviewCityCampaign?.active?.need?.kind==='supply'?'Passing Python earns Campaign progress and the usual coding rewards. Roads and power still need to be connected on the map.':repair?`Success will repair ${o.placeName||o.name||a.buildingId} and restore its city output.`:a.buildingId?`Success will advance ${o.placeName||o.name||a.buildingId} and trigger visible city growth.`:'Success will produce a visible civilization consequence.'}}function style(){if(typeof document==='undefined'||document.getElementById('worldMissionContextStyle'))return;const s=document.createElement('style');s.id='worldMissionContextStyle';s.textContent='.world-mission-context{margin:0 0 12px;padding:12px 14px;border:1px solid #4cc9a4;border-radius:12px;background:linear-gradient(135deg,rgba(18,66,61,.96),rgba(12,31,43,.96));box-shadow:0 8px 24px rgba(0,0,0,.24)}.world-mission-context strong{display:block;font-size:15px;color:#fff;margin:3px 0 6px}.world-mission-kicker{font-size:10px;font-weight:900;letter-spacing:.12em;color:#8ee3c1}.world-mission-objective{font-weight:800;color:#ffd166;margin:4px 0}.world-mission-context p{margin:6px 0;color:#dcecff;line-height:1.35}.world-mission-context small{color:#a9c5d8}';document.head.appendChild(s)}
const renderedMarkup=new WeakMap();
function render(state){
  if(typeof document==='undefined')return false;
  style();
  const tab=document.getElementById('challengeTab');
  if(!tab)return false;
  let el=tab.querySelector(':scope > #worldMissionContext');
  const card=missionCard(state);
  if(!card){el?.remove();return false}
  if(!el){
    el=document.createElement('section');
    el.id='worldMissionContext';
    el.className='world-mission-context';
  }
  const markup=`<div class="world-mission-kicker">🏙️ WORLD MISSION</div><strong>${esc(card.title)}</strong><div class="world-mission-objective">${esc(card.objective)}</div><p>${esc(card.why)}</p><small>${esc(card.impact)}</small>`;
  if(renderedMarkup.get(el)!==markup){
    el.innerHTML=markup;
    renderedMarkup.set(el,markup);
  }
  if(el.parentNode!==tab)tab.prepend(el);
  return true;
}
function observeCode(state){
  let path=[];
  const observer=new MutationObserver(records=>sync(records));
  function sync(records){
    const tab=document.getElementById('challengeTab'),next=[];
    for(let node=tab;node;node=node.parentNode)next.push(node);
    const moved=!records||path.length!==next.length||path.some((node,i)=>node!==next[i]);
    if(moved){
      observer.disconnect();
      path=next;
      // Direct children catch a Code redraw; direct children of its ancestors catch panel relocation.
      // Only search the full tree while the Code panel does not exist.
      if(tab)for(const node of path)observer.observe(node,{childList:true});
      else observer.observe(document,{childList:true,subtree:true});
    }
    if(tab&&(moved||records.some(record=>record.target===tab)))render(C.game?.state||state);
  }
  sync();
}
function esc(v){return String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}function completion(state,result={}){const x=ensure(state),a=x.active;if(!a)return null;const challengeId=result.challengeId||result.challenge?.id;if(challengeId&&a.challengeId&&challengeId!==a.challengeId)return null;const row={...a,completedAt:Date.now(),unlocked:!!result.unlocked,repaired:!!result.repaired,progress:Number(result.progress)||0,buildingName:result.building?.name||a.origin?.placeName||a.origin?.name||a.buildingId};x.lastCompleted=row;x.history.push(row);if(x.history.length>MAX_HISTORY)x.history.shift();x.active=null;if(typeof document!=='undefined')document.getElementById('worldMissionContext')?.remove?.();C.events?.emit?.('world-mission:completed',row);if(!row.campaignService&&!(row.source==='campaign'&&result.campaignUtility))celebrate(row,result);return row}function celebrate(row,result){if(typeof window==='undefined')return;setTimeout(()=>{const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');if(!scene?.sys?.isActive?.())return;const w=Math.min(390,Math.max(270,(scene.scale?.width||390)-24)),x=12,y=12,title=result.repaired?`🔧 ${row.buildingName} repaired`:result.unlocked?`🏛️ ${row.buildingName} unlocked`:`✅ ${row.buildingName} advanced`,detail=result.repaired?'Technical repair complete. Building condition is restored to 100% and normal output has resumed.':result.unlocked?'Your work changed the city. This place is now ready for the next step.':row.progress>0?`Your work cleared ${row.progress} requirement point${row.progress===1?'':'s'} and the city responded.`:'Mission complete. The result has been recorded in the city.';const bg=scene.add.rectangle(x,y,w,96,0x0b151f,.97).setOrigin(0,0).setDepth(85).setScrollFactor(0);bg.setStrokeStyle?.(2,0x8ee3c1,1);const t=scene.add.text(x+10,y+9,title,{fontFamily:'system-ui',fontSize:'14px',fontStyle:'bold',color:'#ffffff'}).setDepth(86).setScrollFactor(0);const d=scene.add.text(x+10,y+35,detail,{fontFamily:'system-ui',fontSize:'10px',color:'#dcecff',wordWrap:{width:w-20}}).setDepth(86).setScrollFactor(0);const hint=scene.add.text(x+10,y+72,'The mission began in the world and ended with a world consequence.',{fontFamily:'system-ui',fontSize:'8px',color:'#ffd98a'}).setDepth(86).setScrollFactor(0);const box=scene.add.container(0,0,[bg,t,d,hint]).setDepth(85).setScrollFactor(0);scene.time?.delayedCall?.(3600,()=>box.destroy?.(true))},140)}function install(state){if(!state)return false;ensure(state);style();if(install._done)return true;install._done=true;C.events?.on?.('learning-city:training-started',p=>trainingStarted(C.game?.state||state,p));C.events?.on?.('learning-city:visible-consequence',p=>completion(C.game?.state||state,p));if(typeof document!=='undefined')observeCode(state);return true}C.WorldOriginMissions={VERSION,MAX_HISTORY,ensure,originFromModel,begin,trainingStarted,missionCard,render,completion,install};})(window.Codeopolis);
