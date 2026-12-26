(function(C){
  'use strict';
  class AIInterviewer{
    constructor(state,evaluator,characters){this.state=state;this.evaluator=evaluator;this.characters=characters;this.data=this.ensure();this.session=null}
    ensure(){const old=this.state.aiInterview||{};return this.state.aiInterview={version:1,sessions:old.sessions||[],bestReasoning:old.bestReasoning||0,totalResponses:old.totalResponses||0}}
    start(challenge){this.session={challengeId:challenge.id,startedAt:Date.now(),turn:0,responses:[],status:'active',prompt:`Before you code ${challenge.title}, explain your approach, assumptions, invariant, edge cases, and expected complexity.`};C.events.emit('interviewer:started',{challenge,session:this.session});return this.session}
    active(){return this.session?.status==='active'?this.session:null}
    submit(text){const s=this.active();if(!s)return null;const challenge=(typeof CHALLENGES!=='undefined'?CHALLENGES:[]).find(c=>c.id===s.challengeId);const result=this.evaluator.evaluate(text,challenge);const turn={prompt:s.prompt,text:String(text||''),result,at:new Date().toISOString()};s.responses.push(turn);s.turn++;this.data.totalResponses++;this.data.bestReasoning=Math.max(this.data.bestReasoning,result.score);if(s.turn<2&&result.score<88){s.prompt=this.evaluator.followUp(result,challenge)}else{s.status='ready-to-code';s.prompt='Good. Implement it now; I may ask a performance follow-up after the tests pass.'}this.characters?.award?.('marcus',result.score>=75?6:2,'freeform interview reasoning');C.events.emit('interviewer:evaluated',{challenge,turn,session:s});return turn}
    evaluatePracticeResponse(text,challenge){
      const result=this.evaluator.evaluate(text,challenge);
      this.data.totalResponses++;this.data.bestReasoning=Math.max(this.data.bestReasoning,result.score);
      return result;
    }
    onMastered(event){const s=this.session;if(!s||s.challengeId!==event.challenge?.id)return null;const challenge=event.challenge;const last=s.responses[s.responses.length-1]?.result;const perfPrompt=this.performancePrompt(challenge,last);s.status='performance-followup';s.prompt=perfPrompt;C.events.emit('interviewer:performance',{challenge,prompt:perfPrompt,session:s});return perfPrompt}
    performancePrompt(challenge,result){const complexity=challenge?.complexity||'the target complexity';if(result?.scores?.complexity===0)return`Your code passed. Now justify ${complexity} from the operations your implementation performs.`;if(result?.scores?.tradeoffs===0)return`Your code passed. What tradeoff would you make if memory, rather than CPU, were the bottleneck?`;return`Your code passed. If the input grew 100×, what part of ${complexity} becomes the practical bottleneck and what would you monitor?`}
    finish(text){const s=this.session;if(!s)return null;const challenge=(typeof CHALLENGES!=='undefined'?CHALLENGES:[]).find(c=>c.id===s.challengeId);const result=this.evaluator.evaluate(text,challenge);const reasoningAvg=s.responses.length?s.responses.reduce((n,r)=>n+r.result.score,0)/s.responses.length:0;const finalScore=Math.round(reasoningAvg*.65+result.score*.35);const record={challengeId:s.challengeId,at:new Date().toISOString(),reasoning:Math.round(reasoningAvg),performance:result.score,score:finalScore};this.data.sessions.unshift(record);this.data.sessions=this.data.sessions.slice(0,30);s.status='complete';this.characters?.award?.('theo',finalScore>=75?8:3,'performance interview');C.events.emit('interviewer:finished',{challenge,record});this.session=null;return record}
  }
  C.register('AIInterviewer',AIInterviewer);
})(window.Codeopolis);
