// Learn-only optional recognition practice. No mission, timer, unlock, save,
// reward, mastery or delayed-recall APIs. The round is local to this page.
(()=>{
  'use strict';
  const model=window.CodeopolisApproachPractice?.anytimeOperations;
  if(!model)return;
  let root=null,screen='home',topic='mixed',cards=[],index=0,revealed=false,answer=null;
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
    topic=id;cards=next;index=0;revealed=false;answer=null;screen='question';render(true);
  }
  function render(focus=false){
    if(!root)return;
    root.dataset.screen=screen;
    const title=el('h3',null,'Python Practice');title.id='anytimePythonTitle';title.tabIndex=-1;
    const head=el('div','pp-top');head.append(title);
    if(screen!=='home')head.append(button('Back to Learn','back'));
    const copy=el('p','pp-subtle','Practice any time. No timer, City rewards or mastery credit. Scheduled reviews and their results stay separate.');
    const nodes=[head,copy];
    let focusTarget=title;
    if(screen==='home'){
      const lead=el('p','pp-prompt','Predict what small Python snippets print, then check your reasoning.');
      const controls=el('div','free-python-controls');
      controls.append(button('Mixed practice · 15 cards','start',{id:'mixed',primary:true}),button('Choose a topic','topics'));
      nodes.push(lead,controls);
    }else if(screen==='topics'){
      const label=el('h4',null,'Choose a topic');label.tabIndex=-1;
      const topics=el('div','free-python-topics');
      for(const t of model.topics){
        const count=model.round(t.id).length;
        const b=button(t.title+' · '+count+' '+(count===1?'card':'cards'),'start',{id:t.id});
        topics.append(b);
      }
      nodes.push(label,topics,button('Mixed practice · 15 cards','start',{id:'mixed',primary:true}));
      focusTarget=label;
    }else if(screen==='done'){
      const done=el('p','pp-prompt','Round complete. You practiced '+cards.length+' '+(cards.length===1?'prediction':'predictions')+'.');
      done.tabIndex=-1;nodes.push(done,button('Practice this round again','start',{id:topic,primary:true}),button('Choose a topic','topics'));
      focusTarget=done;
    }else{
      const card=cards[index];
      const name=topic==='mixed'?'Mixed practice':model.topics.find(t=>t.id===topic)?.title;
      const number=el('p','pp-eyebrow',name+' · '+(index+1)+' of '+cards.length);
      const heading=el('h4','free-python-question',card.title);heading.tabIndex=-1;
      const code=el('pre','pp-stack-before');code.dataset.freePythonSource=card.source;code.append(el('code',null,card.before));
      nodes.push(number,heading,el('p','pp-prompt','What does this Python print?'),code);
      focusTarget=heading;
      if(!revealed){
        nodes.push(el('p','pp-think','Predict the output before looking at the options.'),button('Show choices','reveal',{primary:true}));
      }else{
        const choices=el('div','pp-approach-choices');
        for(const [id,label] of card.choices){
          const b=button(null,'answer',{id,disabled:answer!=null});
          b.dataset.freePythonChoice=id;
          b.append(el('code',null,label));
          if(answer===id)b.dataset.chosen='';
          choices.append(b);
        }
        nodes.push(choices);
        if(answer!=null){
          const result=card.choices.find(c=>c[0]===answer),correct=answer===card.correct;
          const feedback=el('p','pp-notice pp-notice--'+(correct?'pass':'fail'),(correct?'':'Not quite. ')+result[2]);
          feedback.dataset.freePythonFeedback=correct?'correct':'incorrect';
          feedback.setAttribute('role','status');feedback.tabIndex=-1;
          const output=el('pre','pp-stack-result');output.append(el('code',null,card.choices.find(c=>c[0]===card.correct)[1]));
          const actions=el('div','free-python-controls');
          actions.append(button(index===cards.length-1?'Finish round':'Next','next',{primary:true}),button('Retry','retry'));
          nodes.push(feedback,el('p','pp-think','Actual output:'),output,actions);
          focusTarget=feedback;
        }else focusTarget=choices.firstElementChild;
      }
      nodes.push(button('Choose a topic','topics'));
    }
    root.replaceChildren(...nodes);
    gridVisibility(root.parentElement);
    if(focus)focusTarget?.focus();
  }
  function click(event){
    const control=event.target.closest('button[data-free-python-action]');
    if(!control||control.disabled||!root.contains(control))return;
    const {freePythonAction:action,freePythonId:id}=control.dataset;
    if(action==='back'){screen='home';render(true);return}
    if(action==='topics'){screen='topics';render(true);return}
    if(action==='start'){start(id);return}
    if(screen!=='question')return;
    if(action==='reveal'&&!revealed){revealed=true;render(true);return}
    if(action==='answer'&&revealed&&answer==null&&cards[index].choices.some(c=>c[0]===id)){
      answer=id;render(true);return;
    }
    if(action==='retry'&&answer!=null){revealed=false;answer=null;render(true);return}
    if(action==='next'&&answer!=null){
      if(index+1===cards.length)screen='done';
      else{index++;revealed=false;answer=null}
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
