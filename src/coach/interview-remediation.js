(function(C){'use strict';
const TARGET={coding:100,reasoning:75,incident:75,debug:100,design:75,behavioral:75};
const LABEL={coding:'Coding correctness',reasoning:'Technical explanation',incident:'Production judgment',debug:'Debugging',design:'System design',behavioral:'Behavioral communication'};
const bounded=n=>Math.max(0,Math.min(100,Math.round(Number(n)||0)));
class InterviewRemediation{
 constructor(game,day){this.game=game;this.day=day;this.state=game?.state||window.state||{};this.key='codeopolis-phase30-remediation-v1';this.data=this.load()}
 load(){try{return Object.assign({active:null,history:[]},JSON.parse(localStorage.getItem(this.key)||'{}'))}catch{return{active:null,history:[]}}}
 save(){localStorage.setItem(this.key,JSON.stringify(this.data))}
 allChallenges(){return (typeof CHALLENGES==='undefined'?[]:CHALLENGES).filter(c=>!String(c.id||'').startsWith('debug-'))}
 challengePool(){return this.allChallenges().filter(c=>typeof unlocked!=='function'||unlocked(c))}
 lastDay(){return this.day?.data?.history?.find(d=>d.status==='complete')||null}
 sourceRound(day,type){return day?.rounds?.find(r=>r.type===type)||null}
 targetChallenge(source){const all=this.challengePool(),src=this.allChallenges().find(c=>c.id===source?.challengeId);const exact=all.find(c=>c.id===src?.id);if(exact)return {challenge:exact,transfer:false};const family=src?.family||src?.district;const challenge=all.find(c=>src&&(c.family===family||c.district===src.district))||all[0];return {challenge,transfer:true}}
 create(day=this.lastDay()){
  if(!day?.summary)return{ok:false,reason:'Complete an Interview Day first.'};if(this.active())return{ok:false,reason:'Finish the active practice plan first.'};
  const weak=day.summary.weakest||[...day.rounds].sort((a,b)=>(a.score||0)-(b.score||0))[0]?.type;if(!weak)return{ok:false,reason:'No measured signal found.'};
  const source=this.sourceRound(day,weak),weakScore=bounded(source?.score),signalTarget=Math.max(this.target(weak),weakScore),mode=weakScore>=this.target(weak)?'maintenance':'repair',tasks=[];
  if(weak==='coding'||weak==='reasoning'){
   const {challenge:c,transfer}=this.targetChallenge(source);if(!c)return{ok:false,reason:'No eligible problem for measured practice yet.'};
   const detail=transfer?`The original round (${this.allChallenges().find(q=>q.id===source?.challengeId)?.title||'unavailable problem'}) is unavailable. This is explicitly a transfer problem.`:'Practice the actual problem measured in this round.';
   const coding=this.task('coding',`Validate implementation: ${c.title}`,`${detail} Submit independent Python through all judged tests.`,{challengeId:c.id,target:100,transfer});
   const reasoning=this.task('reasoning',`Technical deep dive: ${c.title}`,`${detail} Use the existing approach, assumptions, invariant, edge cases, complexity and tradeoffs rubric.`,{challengeId:c.id,target:weak==='reasoning'?signalTarget:75,transfer});
   if(weak==='coding')tasks.push(coding,reasoning);else tasks.push(reasoning,coding);
  } else if(weak==='incident')tasks.push(this.task('incident','Production incident practice','Demonstrate containment, diagnosis, repair, scale, and postmortem judgment.',{target:signalTarget,scenarioId:source?.scenarioId||'routing-meltdown'}));
  else if(weak==='debug')tasks.push(this.task('debug','Debugging practice','Resolve a production defect and prove the fix with regression evidence.',{target:100}));
  else if(weak==='design')tasks.push(this.task('design','System design practice','Clear the architecture rubric with explicit requirements, tradeoffs, failure modes, and observability.',{target:signalTarget,scenarioId:source?.scenarioId||'job-queue'}));
  else if(weak==='behavioral')tasks.push(this.task('behavioral','Behavioral evidence practice','Give an ownership story with actions, measurable outcome, conflict/tradeoff, and reflection.',{target:signalTarget}));
  if(!tasks.length)return {ok:false,reason:'No practice is available for this signal.'};
  tasks.push(this.task('retest',`Re-test: ${day.company} Interview Day`,'Re-test after completing the evidence steps. Meet both the company bar and the measured signal target.',{target:day.bar,signalTarget,sourceDayId:day.id,company:day.company,profileId:day.profileId}));
  const plan={version:2,id:`repair-${Date.now()}`,status:'active',sourceDayId:day.id,company:day.company,profileId:day.profileId,weakSignal:weak,weakScore,mode,createdAt:Date.now(),tasks};this.data.active=plan;this.save();C.events.emit('remediation:created',{plan});return{ok:true,plan};
 }
 task(type,title,why,extra={}){return{id:`${type}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,type,title,why,status:'open',...extra}}
 active(){return this.data.active?.status==='active'?this.data.active:null}
 taskById(id){return this.active()?.tasks.find(t=>t.id===id)||null}
 canRetest(task){const p=this.active();return !!p&&task?.type==='retest'&&task.status==='open'&&p.tasks.every(t=>t===task||t.status==='done')}
 startTask(id){const t=this.taskById(id);if(!t||t.status!=='open')return{ok:false,reason:'That step is unavailable.'};if(t.type==='retest')return this.startRetest(id);
  if(['coding','reasoning'].includes(t.type)&&!this.challengePool().some(c=>c.id===t.challengeId))return{ok:false,reason:'This problem is not currently unlocked.'};
  if(t.type==='reasoning'){if(!this.game.phase9?.interviewer)return{ok:false,reason:'Reasoning rubric still loading.'};if(!t.practice)t.practice={draft:'',turns:[],prompt:'Explain your approach, assumptions, invariant, edge cases, complexity and tradeoffs for this problem.',status:'active'};}
  if(t.type==='coding')t.historyBefore=this.state.history?.[0]?.at||null;
  t.startedAt=Date.now();this.save();return{ok:true,task:t};
 }
 updateReasoningDraft(id,text){const t=this.taskById(id);if(t?.type!=='reasoning'||t.status!=='open'||t.practice?.status!=='active'||typeof text!=='string')return false;t.practice.draft=text;this.save();return true}
 submitReasoning(id,text){const t=this.taskById(id),c=t&&this.challengePool().find(q=>q.id===t.challengeId),rubric=this.game.phase9?.interviewer;if(!c||!rubric||t.type!=='reasoning'||t.status!=='open'||!t.startedAt||t.practice?.status!=='active'||!String(text||'').trim())return null;
  const a=t.practice,result=rubric.evaluatePracticeResponse(text,c);a.turns.push({text:String(text),result,prompt:a.prompt});a.draft='';a.feedback=result.feedback;
  if(a.turns.length<2&&result.score<88){a.prompt=rubric.evaluator.followUp(result,c);this.save();return {completed:false,score:result.score,feedback:result.feedback}}
  const score=bounded(a.turns.reduce((sum,turn)=>sum+turn.result.score,0)/a.turns.length);a.score=score;a.status='complete';this.mark(q=>q===t,score,{challengeId:c.id,turnScores:a.turns.map(v=>v.result.score)});this.save();return {completed:true,score,feedback:result.feedback};
 }
 retryReasoning(id){const t=this.taskById(id);if(t?.type!=='reasoning'||t.status!=='open'||t.practice?.status!=='complete')return false;t.priorScores=[...(t.priorScores||[]),t.practice.score].slice(-10);t.practice=null;return this.startTask(id).ok}
 mark(predicate,score,meta={}){const p=this.active();if(!p)return false;let changed=false;for(const t of p.tasks){if(t.status==='open'&&t.startedAt&&predicate(t)&&Number(score)>=Number(t.target||0)){t.status='done';t.score=bounded(score);t.completedAt=Date.now();t.meta=meta;changed=true;C.events.emit('remediation:task-complete',{plan:p,task:t})}}if(changed){this.finishIfDone();this.save()}return changed}
 onMastered(){return false} // generic celebrations include assisted submissions
 onInterviewer(){return false} // ordinary interviews cannot complete a scoped reasoning step
 onCodingReward(e){const n=e?.normalized,h=this.state.history?.[0];if(n?.source!=='judge'||n.correct!==true||n.assisted||Number(n.hintsUsed||0)>0||!h?.passed||h.stage!=='all'||h.id!==n.challenge?.id||h.assemblyAssisted||h.approachAssisted)return false;
  return this.mark(t=>t.type==='coding'&&t.challengeId===h.id&&h.at!==t.historyBefore&&new Date(h.at).getTime()>=t.startedAt,100,{challengeId:h.id,acceptedAt:h.at});
 }
 onIncident(e){return this.mark(t=>t.type==='incident'&&(!t.scenarioId||t.scenarioId===e.incident?.id),e.score??e.incident?.score??0,{scenarioId:e.incident?.id})}
 onDebug(e){return this.mark(t=>t.type==='debug',100,{scenarioId:e.scenario?.id})}
 onDesign(e){return this.mark(t=>t.type==='design'&&(!t.scenarioId||t.scenarioId===e.scenario?.id),e.record?.score||0,{scenarioId:e.record?.id})}
 onBehavioral(e){return this.mark(t=>t.type==='behavioral',e.record?.score||0,{question:e.record?.question})}
 startRetest(id){const t=this.taskById(id);if(!this.canRetest(t))return {ok:false,reason:'Complete the evidence steps before a fresh re-test.'};const x=this.day?.start?.(t.profileId,'realistic');if(!x?.ok)return x||{ok:false,reason:'Interview Day is unavailable.'};t.startedAt=Date.now();t.retestDayId=x.day.id;this.save();return x;}
 onInterviewDay(e){const d=e?.day,p=this.active();if(!p||!d||d.id===p.sourceDayId)return false;const t=p.tasks.find(q=>q.type==='retest');if(!this.canRetest(t)||d.id!==t.retestDayId||d.profileId!==t.profileId)return false;const score=d.rounds?.find(r=>r.type===p.weakSignal)?.score||0,overall=d.summary?.overall||0;
  if(overall<Math.max(d.bar||0,t.target)||score<Math.max(t.signalTarget||0,p.weakScore||0)||d.summary?.critical===false)return false;
  return this.mark(q=>q===t,overall,{dayId:d.id,verdict:d.summary?.verdict,repairedSignal:p.weakSignal,repairedScore:score})}
 finishIfDone(){const p=this.active();if(!p||p.tasks.some(t=>t.status!=='done'))return false;p.status='complete';p.completedAt=Date.now();this.data.history.unshift({...p});this.data.history=this.data.history.slice(0,30);this.data.active=null;C.events.emit('remediation:complete',{plan:p});return true}
 progress(){const p=this.active();if(!p)return{done:0,total:0,pct:0};const done=p.tasks.filter(t=>t.status==='done').length,total=p.tasks.length;return{done,total,pct:total?Math.round(done/total*100):0}}
 label(type){return LABEL[type]||type}
 target(type){return TARGET[type]||75}
}
C.register('InterviewRemediation',InterviewRemediation);})(window.Codeopolis);
