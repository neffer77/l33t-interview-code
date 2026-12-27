(function(C){
  'use strict';
  const VERSION=1,MASTERY_URL='src/progression/concept-mastery.js',UI_URL='src/progression/age-progression-ui.js';
  const AGES=Object.freeze([
    {level:1,id:'foundations',name:'Age I · Foundations',short:'Foundations',icon:'🌱',difficulty:'Easy',focus:'Arrays, strings, implementation',requirements:null},
    {level:2,id:'data_structures',name:'Age II · Data Structures',short:'Data Structures',icon:'🏘️',difficulty:'Easy → Medium',focus:'Hashing, stacks, queues, trees',requirements:{introduced:3,practicing:2,districtsAt:2,districtCount:2}},
    {level:3,id:'algorithms',name:'Age III · Algorithms',short:'Algorithms',icon:'🏛️',difficulty:'Medium',focus:'Graphs, search, greedy, dynamic programming',requirements:{practicing:5,competent:2,districtsAt:2,districtCount:3}},
    {level:4,id:'systems',name:'Age IV · Systems',short:'Systems',icon:'🏭',difficulty:'Medium → Hard',focus:'Architecture, networking, concurrency, reliability',requirements:{competent:4,proficient:1,districtsAt:3,districtCount:3,requiredDistricts:{infrastructure:2,stability:2}}},
    {level:5,id:'advanced_engineering',name:'Age V · Advanced Engineering',short:'Advanced Engineering',icon:'🌆',difficulty:'Hard',focus:'Optimization, distributed systems, production engineering',requirements:{competent:6,proficient:3,mastered:1,districtsAt:3,districtCount:4}},
    {level:6,id:'frontier_engineer',name:'Age VI · Frontier Engineer',short:'Frontier Engineer',icon:'🚀',difficulty:'Frontier',focus:'Cross-domain engineering and novel problem solving',requirements:{proficient:6,mastered:3,districtsAt:3,districtCount:6}}
  ]);
  function ensure(state){const a=state.ageProgression||(state.ageProgression={version:VERSION,level:Math.max(1,Number(state.eraLevel)||1),history:[]});a.version=VERSION;a.level=Math.max(1,Math.min(AGES.length,Number(a.level)||Number(state.eraLevel)||1));a.history=Array.isArray(a.history)?a.history.slice(-19):[];state.eraLevel=a.level;return a}
  function age(level){return AGES[Math.max(1,Math.min(AGES.length,Number(level)||1))-1]}
  function current(state){return age(ensure(state).level)}
  function next(state){const a=ensure(state);return a.level<AGES.length?age(a.level+1):null}
  function masteryCounts(state){const rows=C.ConceptMastery?.all?.(state)||[];const at=n=>rows.filter(r=>(r.level?.level||0)>=n).length;return{rows,introduced:at(1),practicing:at(2),competent:at(3),proficient:at(4),mastered:at(5)}}
  function districtCounts(world,state,req={}){const s=C.CurriculumDistricts?.summary?.(world,state)||{},threshold=Math.max(1,Number(req.districtsAt)||1),rows=Object.values(s),count=rows.filter(d=>(d.maturity?.level||0)>=threshold).length;return{summary:s,rows,count,threshold}}
  function readiness(state,world,targetLevel){const target=age(targetLevel||((ensure(state).level||1)+1)),req=target?.requirements;if(!target||!req)return{ready:!target?false:true,target,requirements:req,missing:[]};const m=masteryCounts(state),d=districtCounts(world,state,req),missing=[];for(const key of['introduced','practicing','competent','proficient','mastered'])if(req[key]&&(m[key]||0)<req[key])missing.push({type:'mastery',key,have:m[key]||0,need:req[key]});if(req.districtCount&&d.count<req.districtCount)missing.push({type:'districtBreadth',have:d.count,need:req.districtCount,level:d.threshold});for(const [id,n] of Object.entries(req.requiredDistricts||{})){const have=d.summary[id]?.maturity?.level||0;if(have<n)missing.push({type:'district',id,have,need:n})}return{ready:missing.length===0,target,requirements:req,missing,mastery:m,districts:d}}
  function formatMissing(item){if(item.type==='mastery')return`${item.need} concepts ${item.key}+ (${item.have}/${item.need})`;if(item.type==='districtBreadth')return`${item.need} districts at level ${item.level}+ (${item.have}/${item.need})`;if(item.type==='district'){const n=C.CurriculumDistricts?.DISTRICTS?.[item.id]?.name||item.id;return`${n} level ${item.need} (${item.have}/${item.need})`}return'Requirement incomplete'}
  function advance(state,world){const a=ensure(state);if(a.level>=AGES.length)return{ok:false,reason:'Already at the Frontier Engineer age',age:current(state)};const r=readiness(state,world,a.level+1);if(!r.ready)return{ok:false,reason:r.missing.map(formatMissing).join(' · '),readiness:r};const from=age(a.level),to=age(++a.level);state.eraLevel=a.level;const entry={from:from.id,to:to.id,level:to.level,at:Date.now()};a.history.push(entry);if(a.history.length>20)a.history.shift();const result={ok:true,from,to,entry};C.events?.emit?.('age:advanced',result);C.events?.emit?.('progression:changed',{type:'age',level:to.level,age:to});return result}
  function snapshot(state,world){const cur=current(state),n=next(state),r=n?readiness(state,world,n.level):null;return{version:VERSION,current:cur,next:n,readiness:r,maxed:!n,history:[...ensure(state).history]}}
  // Present the same counts as the age gate, including rows that are complete.
  // This reads the snapshot only; opening or repainting the card cannot advance.
  function townshipProgress(status){
    const {current,next,readiness}=status||{};
    if(current?.level!==1||next?.level!==2||!readiness?.mastery||!readiness?.districts)return[];
    const {requirements,mastery,districts}=readiness;
    return [
      {id:'introduced',have:mastery.introduced,need:requirements.introduced},
      {id:'practicing',have:mastery.practicing,need:requirements.practicing},
      {id:'districts',have:districts.count,need:requirements.districtCount,level:districts.threshold}
    ];
  }
  // Later ages use the same authoritative readiness counts, not a second score.
  function laterProgress(status){
    const {next,readiness}=status||{};
    if(!next||next.level<3||!readiness?.mastery||!readiness?.districts)return[];
    const {requirements:req,mastery,districts}=readiness,rows=[];
    for(const key of ['introduced','practicing','competent','proficient','mastered']){
      if(!req[key])continue;
      const name=C.ConceptMastery?.LEVELS?.find(l=>l.id===key)?.name||key;
      rows.push({id:key,label:key==='mastered'?'Mastered concepts':name+' concepts or higher',have:mastery[key],need:req[key]});
    }
    if(req.districtCount)rows.push({id:'districts',label:'Districts at Level '+districts.threshold+'+',have:districts.count,need:req.districtCount});
    for(const [id,need] of Object.entries(req.requiredDistricts||{})){
      const d=districts.summary[id];
      rows.push({id:'district:'+id,label:(d?.name||C.CurriculumDistricts?.DISTRICTS?.[id]?.name||id)+' level',have:d?.maturity?.level||0,need});
    }
    return rows;
  }
  function townshipPractice(status,state,challenges,isUnlocked){
    const gate=townshipProgress(status).find(row=>row.id==='introduced');
    if(!gate||gate.have>=gate.need||!state||state.r4Construction?.neighborhoodJob||state.worldOriginMissions?.active
      ||!Array.isArray(challenges)||typeof isUnlocked!=='function'||!C.ConceptMastery?.concept)return null;
    const introduced=new Set(status.readiness.mastery.rows.filter(r=>r.level.level>=1).map(r=>r.concept.id));
    const solved=new Set(state.solved||[]);
    return challenges.find(challenge=>challenge?.id&&challenge.title&&challenge.fn&&Array.isArray(challenge.public)
      && !solved.has(challenge.id) && isUnlocked(challenge)
      && !introduced.has(C.ConceptMastery.concept({challenge}).id))||null;
  }
  function townshipNextGate(status,state,challenges,isUnlocked){
    const [introduced,practicing,districts]=townshipProgress(status);
    if(!introduced||introduced.have<introduced.need||status.readiness.ready||!state
      ||state.r4Construction?.neighborhoodJob||state.worldOriginMissions?.active)return null;
    const mastery=C.ConceptMastery, target=mastery?.LEVELS?.find(row=>row.id==='practicing');
    if(practicing.have<practicing.need&&target&&C.AntiGrind?.evaluate&&Array.isArray(challenges)&&typeof isUnlocked==='function'){
      const rows=new Map(status.readiness.mastery.rows.filter(row=>row.level.level===target.level-1)
        .map(row=>[row.concept.id,row.concept]));
      const solved=new Set(state.solved||[]);
      // Both rule readers normalize their own records; isolate those writes.
      const preview={...state,ageProgression:{...state.ageProgression},antiGrind:{...state.antiGrind}};
      const candidates=challenges.flatMap(challenge=>{
        if(!challenge?.id||!challenge.title||!challenge.fn||!Array.isArray(challenge.public)||!isUnlocked(challenge))return [];
        const row=rows.get(mastery.concept({challenge}).id);
        if(!row)return [];
        // Preview the actual repeat-credit rule without writing to the save.
        if(C.AntiGrind.evaluate(preview,{challenge}).progressionBlocked)return [];
        return [{kind:'practicing',challenge,concept:row,target,repeat:solved.has(challenge.id)}];
      });
      candidates.sort((a,b)=>Number(a.repeat)-Number(b.repeat)
        ||b.concept.solves-a.concept.solves||b.concept.xp-a.concept.xp);
      if(candidates.length)return candidates[0];
    }
    if(districts.have<districts.need){
      const district=status.readiness.districts.rows.filter(d=>d.maturity.level<districts.level)
        .sort((a,b)=>b.maturity.score-a.maturity.score)[0];
      const targetLevel=C.CurriculumDistricts?.LEVELS?.find(level=>level.level===districts.level);
      if(district&&targetLevel){
        const solved=new Set(state.solved||[]);
        const preview={...state,ageProgression:{...state.ageProgression},antiGrind:{...state.antiGrind}};
        const districtChallenge=Array.isArray(challenges)&&typeof isUnlocked==='function'&&C.AntiGrind?.evaluate
          ?challenges.find(c=>c?.id&&c.title&&c.fn&&Array.isArray(c.public)
            &&!solved.has(c.id)&&isUnlocked(c)
            &&C.ConceptResources?.conceptKey?.({challenge:c})===district.resourceId
            &&!C.AntiGrind.evaluate(preview,{challenge:c}).progressionBlocked):null;
        return {kind:'districts',district,points:targetLevel.earned-district.maturity.score,level:districts.level,
          ...(districtChallenge?{districtChallenge}:{})};
      }
    }
    return practicing.have<practicing.need?{kind:'review'}:null;
  }
  function loadScript(src,flag,done){if(typeof document==='undefined')return;const old=document.querySelector(`script[data-${flag}="1"]`);if(old){old.addEventListener('load',done,{once:true});return}const s=document.createElement('script');s.src=src;s.dataset[flag.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]='1';s.onload=done;document.head.appendChild(s)}
  function attachUI(state,world){const host=C.phaserCity?.host;if(!host||C.phaserCity?.ages)return false;if(C.AgeProgressionUI){C.phaserCity.ages=new C.AgeProgressionUI(host,state,world);return true}loadScript(UI_URL,'p2g-age-ui',()=>attachUI(state,world));return false}
  function install(state,world){if(!state)return false;ensure(state);if(!C.ConceptMastery){loadScript(MASTERY_URL,'p2g-mastery',()=>{C.ConceptMastery?.install?.(state);install(state,world)});return true}C.ConceptMastery.install?.(state);if(!install._done){install._done=true;for(const evt of['mastery:updated','learning:resource-earned','world:building-upgraded','world:building-placed'])C.events?.on?.(evt,()=>C.phaserCity?.ages?.render?.());C.events?.on?.('civilization:phaser-ready',()=>attachUI(C.game?.state||window.state||state,C.game?.world||world))}attachUI(state,world);return true}
  C.AgeProgression={VERSION,AGES,ensure,age,current,next,masteryCounts,districtCounts,readiness,formatMissing,townshipProgress,laterProgress,townshipPractice,townshipNextGate,advance,snapshot,attachUI,install};
})(window.Codeopolis);
