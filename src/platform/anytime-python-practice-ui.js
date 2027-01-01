// Learn-only optional prediction, completion, structure, debugging, tracing and scaling practice. No mission, timer, unlock, save,
// reward, mastery or delayed-recall APIs. The round is local to this page.
(()=>{
  'use strict';
  const prediction=window.CodeopolisApproachPractice?.anytimeOperations,completion=window.CodeopolisApproachPractice?.completionOperations,structure=window.CodeopolisApproachPractice?.structureOperations,strategy=window.CodeopolisApproachPractice?.strategyOperations,debugging=window.CodeopolisApproachPractice?.debuggingOperations,tracing=window.CodeopolisApproachPractice?.traceOperations,scaling=window.CodeopolisApproachPractice?.scalingOperations,sampler=window.CodeopolisApproachPractice?.practiceSampler;
  const models={prediction,completion,structure,strategy,debugging,tracing,scaling},modeTitle={prediction:'Predict',completion:'Complete',structure:'Match',debugging:'Debug',tracing:'Trace',scaling:'Scale'};
  let model=prediction,mode='prediction';
  const typedMode=()=>mode==='completion'||mode==='structure';
  const checkpointMode=()=>mode==='tracing'||mode==='scaling'||mode==='strategy';
  const mixedLabel=()=>mode==='strategy'?'Mixed strategy match · 6 cards':mode==='scaling'?'Mixed scaling · 6 cards':mode==='tracing'?'Mixed tracing · '+tracing.round('mixed').length+' cards':mode==='debugging'?'Mixed debugging · 8 cards':mode==='structure'?'Mixed structure match · 9 cards':mode==='completion'?'Mixed code completion · '+completion.round('mixed').length+' cards':'Mixed practice · '+prediction.round('mixed').length+' cards';
  if(!model)return;
  let root=null,screen='home',topic='mixed',cards=[],index=0,checkpoint=0,revealed=false,answer=null,draft='',quick=null;
  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!=null)n.textContent=text;
    return n;
  };
  function button(label,action,{primary=false,id=null,disabled=false}={}){
    const b=el('button','pp-button'+(primary?' pp-primary':''),label);
    b.type='button';b.dataset.freePythonAction=action;
    if(id!=null)b.dataset.freePythonId=id;
    b.disabled=disabled;return b;
  }
  function gridVisibility(tab){
    const grid=tab.querySelector(':scope > .learning-grid');
    if(grid)grid.hidden=screen!=='home';
  }
  function start(id){
    const next=model.round(id);if(!next.length)return;
    quick=null;topic=id;cards=next;index=0;checkpoint=0;revealed=false;answer=null;draft='';screen='question';render(true);
  }
  function currentQuickMode(){if(quick){mode=quick.entries[index].mode;model=models[mode]}}
  function startQuick(round=0){
    const entries=sampler?.round(round);if(!entries?.length)return;
    quick={round,entries,evidence:{}};cards=entries.map(e=>e.card);index=0;checkpoint=0;revealed=false;answer=null;draft='';
    currentQuickMode();screen='question';render(true);
  }
  function recordQuick(correct){
    if(quick)quick.evidence=sampler.record(quick.evidence,index+':'+checkpoint,correct,revealed);
  }
  function render(focus=false){
    if(!root)return;
    root.dataset.screen=screen;root.dataset.practiceMode=mode;root.dataset.practiceSession=quick?'sampler':'single';
    const title=el('h3',null,'Python Practice');title.id='anytimePythonTitle';title.tabIndex=-1;
    const head=el('div','pp-top');head.append(title);
    if(screen!=='home')head.append(button('Back to Learn','back'));
    const copy=el('p','pp-subtle','Practice any time. No timer, City rewards or mastery credit. Scheduled reviews and their results stay separate.');
    const nodes=[head,copy];
    let focusTarget=title;
    if(screen==='home'){
      const lead=el('p','pp-prompt','Predict Python output, complete an operation, match a data structure or algorithm strategy, repair a buggy line, trace intermediate state, or reason about how work scales.');
      const controls=el('div','free-python-controls');
      if(sampler)controls.append(button('Practice sampler · 5 cards','sample',{primary:true}));
      controls.append(button('Mixed practice · '+prediction.round('mixed').length+' cards','start',{id:'mixed',primary:true}),button('Choose a topic','predictionTopics'),button('Complete the code','complete',{primary:false}),button('Match a data structure','structure'),button('Debug the code','debugging'),button('Trace the code','tracing'),button('Scale the code','scaling'));
      nodes.push(lead,controls);
    }else if(screen==='topics'){
      const label=el('h4',null,mode==='strategy'?'Match an algorithm strategy · Choose a topic':mode==='scaling'?'Scale the code · Choose a topic':mode==='tracing'?'Trace the code · Choose a topic':mode==='debugging'?'Debug the code · Choose a topic':mode==='structure'?'Match a data structure · Choose a need':mode==='completion'?'Complete the code · Choose a topic':'Choose a topic');label.tabIndex=-1;
      const topics=el('div','free-python-topics');
      for(const t of model.topics){
        const count=model.round(t.id).length;
        const b=button(t.title+' · '+count+' '+(count===1?'card':'cards'),'start',{id:t.id});
        topics.append(b);
      }
      nodes.push(label);
      if(mode==='structure'&&strategy)nodes.push(button('Match an algorithm strategy','strategy'));
      nodes.push(topics,button(mixedLabel(),'start',{id:'mixed',primary:true}));
      focusTarget=label;
    }else if(screen==='done'&&quick){
      const summary=sampler.summary(quick.evidence),done=el('h4','pp-prompt','Sampler complete. Five cards, seven answer steps.');done.tabIndex=-1;
      const details=el('div','pp-subtle');details.dataset.freePythonSampleSummary='';details.setAttribute('role','status');
      details.append(el('p',null,'First responses correct: '+summary.firstCorrect+' of '+summary.attempted+'.'),
        el('p',null,'Correct first responses typed before choices: '+summary.firstCorrectWithoutChoices+'.'),
        el('p',null,'Steps using choices: '+summary.usedChoices+' · Steps retried: '+summary.retried+'.'),
        el('p',null,'Latest responses correct: '+summary.latestCorrect+' of '+summary.attempted+'.'),
        el('p',null,'Practice only. This is not a mastery rating; no streak or reward.'));
      nodes.push(done,details,button('Try the other sampler','sample-next',{primary:true}),button('Repeat this sampler','sample-repeat'));
      focusTarget=done;
    }else if(screen==='done'){
      const done=el('p','pp-prompt','Round complete. You practiced '+cards.length+' '+(mode==='strategy'?(cards.length===1?'strategy card':'strategy cards'):mode==='scaling'?(cards.length===1?'scaling card':'scaling cards'):mode==='tracing'?(cards.length===1?'trace':'traces'):mode==='debugging'?(cards.length===1?'bug repair':'bug repairs'):mode==='structure'?(cards.length===1?'structure match':'structure matches'):mode==='completion'?(cards.length===1?'completion':'completions'):(cards.length===1?'prediction':'predictions'))+'.');
      done.tabIndex=-1;nodes.push(done,button('Practice this round again','start',{id:topic,primary:true}),button('Choose a topic','topics'));
      focusTarget=done;
    }else{
      const card=cards[index];
      const traceStep=checkpointMode()?card.checkpoints[checkpoint]:null,question=traceStep||card;
      const name=quick?'Sampler · '+modeTitle[mode]:topic==='mixed'?(mode==='strategy'?'Mixed strategy match':mode==='scaling'?'Mixed scaling':mode==='tracing'?'Mixed tracing':mode==='debugging'?'Mixed debugging':mode==='structure'?'Mixed structure match':mode==='completion'?'Mixed code completion':'Mixed practice'):model.topics.find(t=>t.id===topic)?.title;
      const number=el('p','pp-eyebrow',name+' · '+(index+1)+' of '+cards.length);
      const heading=el('h4','free-python-question',card.title);heading.tabIndex=-1;
      const code=el('pre','pp-stack-before');code.dataset.freePythonSource=card.source;code.append(el('code',null,mode==='debugging'?card.before.split('\n').map((line,i)=>String(i+1).padStart(2,' ')+'  '+line).join('\n'):card.before));
      nodes.push(number,heading,el('p','pp-prompt',traceStep?traceStep.prompt:(typedMode()||mode==='debugging')?card.goal:'What does this Python print?'));
      if(mode==='structure')heading.dataset.freePythonSource=card.source;else nodes.push(code);
      if(traceStep){
        const progress=el('p','pp-eyebrow','Checkpoint '+(checkpoint+1)+' of '+card.checkpoints.length+' · '+traceStep.marker);
        progress.dataset.freePythonCheckpoint=traceStep.marker;
        nodes.push(progress);
      }
      focusTarget=heading;
      if(typedMode()){
        const label=el('label','free-python-answer-label',mode==='structure'?'Which data structure fits this need?':'Fill ___ with one Python expression or statement');label.htmlFor='freePythonCompletion';
        const input=el('input','free-python-input');input.id='freePythonCompletion';input.type='text';input.maxLength=80;input.value=draft;input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;input.disabled=answer!=null;
        input.addEventListener('input',()=>{draft=input.value;checkButton.disabled=!draft.trim()});
        input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!checkButton.disabled){event.preventDefault();submitCompletion(draft)}});
        const checkButton=button(mode==='structure'?'Check structure':'Check code','check-code',{primary:true,disabled:answer!=null||!draft.trim()});
        nodes.push(label,input,checkButton);
        if(answer==null){
          nodes.push(el('p','pp-think',mode==='structure'?'Name the structure before looking at choices. Think about what the problem must look up, preserve or remove.':'Try the missing code from memory. Exact reference forms and explicitly checked equivalents are accepted; this is not a general Python judge.'));
          if(!revealed)nodes.push(button('Show choices','reveal'));
          else{
            const choices=el('div','pp-approach-choices');
            card.choices.forEach(([value],id)=>{const b=button(null,'completion-choice',{id});b.dataset.freePythonCompletionChoice=String(id);b.append(el('code',null,value));choices.append(b)});nodes.push(choices);focusTarget=choices.firstElementChild;
          }
        }else{
          const result=model.check(card,answer),feedback=el('p','pp-notice pp-notice--'+(result.correct?'pass':'fail'),(result.correct?'Correct. ':'Not quite. ')+result.feedback);
          feedback.dataset.freePythonFeedback=result.correct?'correct':'incorrect';feedback.setAttribute('role','status');feedback.tabIndex=-1;
          const reference=el('pre','pp-stack-result');reference.append(el('code',null,mode==='structure'?card.before:card.before.replace('___',card.accepted[0])));
          const output=el('pre','pp-stack-result');output.append(el('code',null,card.output));
          const actions=el('div','free-python-controls');actions.append(button(index===cards.length-1?'Finish round':'Next','next',{primary:true}),button('Retry','retry'));
          nodes.push(feedback,el('p','pp-think','Reference code:'),reference,el('p','pp-think','Reference output:'),output,actions);focusTarget=feedback;
        }
      }else if(!revealed){
        nodes.push(el('p','pp-think',mode==='strategy'?(checkpoint===0?'Think about what constraint makes the move safe before revealing choices.':'Work through the concrete counterexample before revealing choices.'):mode==='scaling'?(checkpoint===0?'Count the named operation for both inputs before revealing choices.':'Think about how doubling n changes the work; counts are not milliseconds.'):traceStep?'Follow the code to checkpoint '+traceStep.marker+'. Work out the state before looking at choices.':mode==='debugging'?'Trace the flawed code first. Which one-line repair meets the requirement?':'Predict the output before looking at the options.'),button('Show choices','reveal',{primary:true}));
      }else{
        const choices=el('div','pp-approach-choices');
        for(const [id,label] of question.choices){
          const b=button(null,'answer',{id,disabled:answer!=null});
          b.dataset.freePythonChoice=id;
          b.append(el(mode==='strategy'&&checkpoint===0?'span':'code',null,label));
          if(answer===id)b.dataset.chosen='';
          choices.append(b);
        }
        nodes.push(choices);
        if(answer!=null){
          const result=question.choices.find(c=>c[0]===answer),correct=answer===question.correct;
          const feedback=el('p','pp-notice pp-notice--'+(correct?'pass':'fail'),(correct?'':'Not quite. ')+result[2]);
          feedback.dataset.freePythonFeedback=correct?'correct':'incorrect';
          feedback.setAttribute('role','status');feedback.tabIndex=-1;
          const actions=el('div','free-python-controls');
          actions.append(button(traceStep&&checkpoint+1<card.checkpoints.length?'Next checkpoint':index===cards.length-1?'Finish round':'Next','next',{primary:true}),button('Retry','retry'));
          if(mode==='debugging'){
            const broken=el('pre','pp-stack-result');broken.append(el('code',null,card.brokenOutput));
            const fixed=el('pre','pp-stack-result');fixed.append(el('code',null,model.repair(card,card.correct)));
            const output=el('pre','pp-stack-result');output.append(el('code',null,card.output));
            nodes.push(feedback,el('p','pp-think','Original faulty output:'),broken);
            if(!correct)nodes.push(el('p','pp-think',card.choices.find(c=>c[0]===card.correct)[2]));
            nodes.push(el('p','pp-think','Corrected code:'),fixed,el('p','pp-think','Corrected output:'),output,actions);
          }else{
            const output=el('pre','pp-stack-result');output.append(el('code',null,question.choices.find(c=>c[0]===question.correct)[1]));
            nodes.push(feedback,el('p','pp-think',mode==='strategy'?(checkpoint===0?'Safe rule:':'Checked example output:'):mode==='scaling'?(checkpoint===0?'Exact counted output:':'Growth reasoning:'):traceStep?'Actual state at '+traceStep.marker+':':'Actual output:'),output);
            if(traceStep&&!correct)nodes.push(el('p','pp-think',question.choices.find(c=>c[0]===question.correct)[2]));
            if(mode==='strategy'&&checkpoint===1){const example=el('pre','pp-stack-result');example.append(el('code',null,card.example));nodes.push(el('p','pp-think','Reference Python:'),example)}
            nodes.push(actions);
          }
          focusTarget=feedback;
        }else focusTarget=choices.firstElementChild;
      }
      if(!quick)nodes.push(button('Choose a topic','topics'));
    }
    root.replaceChildren(...nodes);
    gridVisibility(root.parentElement);
    if(focus)focusTarget?.focus();
  }
  function submitCompletion(value){if(!typedMode()||screen!=='question'||answer!=null||!value.trim())return;answer=value;draft=value;recordQuick(model.check(cards[index],value).correct);render(true)}
  function click(event){
    const control=event.target.closest('button[data-free-python-action]');
    if(!control||control.disabled||!root.contains(control))return;
    const {freePythonAction:action,freePythonId:id}=control.dataset;
    if(action==='back'){quick=null;screen='home';mode='prediction';model=prediction;render(true);return}
    if(action==='sample'){startQuick(0);return}
    if(action==='sample-next'&&quick&&screen==='done'){startQuick(quick.round+1);return}
    if(action==='sample-repeat'&&quick&&screen==='done'){startQuick(quick.round);return}
    if(action==='predictionTopics'){mode='prediction';model=prediction;screen='topics';render(true);return}
    if(action==='complete'&&completion){mode='completion';model=completion;screen='topics';render(true);return}
    if(action==='strategy'&&strategy){mode='strategy';model=strategy;screen='topics';render(true);return}
    if(action==='structure'&&structure){mode='structure';model=structure;screen='topics';render(true);return}
    if(action==='scaling'&&scaling){mode='scaling';model=scaling;screen='topics';render(true);return}
    if(action==='tracing'&&tracing){mode='tracing';model=tracing;screen='topics';render(true);return}
    if(action==='debugging'&&debugging){mode='debugging';model=debugging;screen='topics';render(true);return}
    if(action==='topics'){screen='topics';render(true);return}
    if(action==='start'){start(id);return}
    if(screen!=='question')return;
    if(action==='check-code'){submitCompletion(draft);return}
    if(action==='completion-choice'&&typedMode()&&revealed&&answer==null){const choice=cards[index].choices[Number(id)];if(choice)submitCompletion(choice[0]);return}
    if(action==='reveal'&&!revealed){revealed=true;render(true);return}
    if(action==='answer'&&revealed&&answer==null&&(checkpointMode()?cards[index].checkpoints[checkpoint]:cards[index]).choices.some(c=>c[0]===id)){
      answer=id;recordQuick(id===(checkpointMode()?cards[index].checkpoints[checkpoint]:cards[index]).correct);render(true);return;
    }
    if(action==='retry'&&answer!=null){revealed=false;answer=null;draft='';render(true);return}
    if(action==='next'&&answer!=null){
      if(checkpointMode()&&checkpoint+1<cards[index].checkpoints.length){checkpoint++;revealed=false;answer=null;draft=''}
      else if(index+1===cards.length)screen='done';
      else{index++;checkpoint=0;revealed=false;answer=null;draft='';currentQuickMode()}
      render(true);
    }
  }
  function mount(tab){
    if(!tab)return;
    // Preserve the exact active input and feedback on normal economy/learning
    // redraws. Only deliberate player actions replace the practice content.
    if(root?.parentElement===tab){gridVisibility(tab);return}
    root=el('section','learning-card pp-panel free-python');root.id='anytimePythonPractice';
    root.setAttribute('aria-labelledby','anytimePythonTitle');
    root.addEventListener('click',click);tab.prepend(root);render(false);
  }
  window.CodeopolisAnytimePythonPractice={mount};
})();
