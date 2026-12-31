(function(C){'use strict';
const escapeText=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
class Phase26UI{
  constructor(game,graph){this.game=game;this.graph=graph;this.progressOpen=false}
  ensure(){
    if(document.getElementById('curriculumTab'))return;
    const tabs=document.querySelector('.tabs'),host=document.querySelector('.panel');
    if(!host)return;
    if(tabs){const b=document.createElement('button');b.dataset.tab='curriculum';b.textContent='🧭 Skills';tabs.appendChild(b);b.onclick=()=>switchTab('curriculum')}
    const d=document.createElement('div');d.id='curriculumTab';d.className='hidden';host.appendChild(d);
  }
  counts(){
    const total=this.graph.snapshot(),solved=total.filter(s=>s.evidence).length;
    return {total:total.length,solved};
  }
  content(){
    const groups=this.graph.grouped(),weak=this.graph.weakest(6).filter(s=>!s.evidence);
    const {total,solved}=this.counts(),older=this.graph.olderAcceptedCount();
    return `<div class="p26-head"><div><h2>🧭 Interview Skill Graph</h2>
      <p class="muted">Solved = an independently accepted Python problem tagged to this skill, not proof of interview readiness or the algorithm used. Assemble, coaching, hints and recall are practice. Unseen = no independent evidence yet.</p>
      <p class="muted"><b>${this.graph.acceptedCount()}</b> independent accepted problems in this city. Not all problems have skill tags yet.</p>
      ${older?`<p class="muted p26-older">Earlier accepted problems (${older}) remain in your history. Their independent evidence was not recorded, so they are not counted here.</p>`:''}</div>
      <div class="p26-total">${solved}<small>solved / ${total}</small></div></div>
      <div class="p26-summary"><span><b>${solved}</b> Solved</span><span><b>${total-solved}</b> Unseen</span></div>
      ${Object.entries(groups).map(([g,skills])=>`<section class="shop-item p26-group"><h3>${g}</h3>${skills.slice().sort((a,b)=>Number(!!b.evidence)-Number(!!a.evidence)).map(s=>`<div class="p26-skill"><div><span>${s.name}</span>${s.evidence?`<small>${s.evidence.challengeIds.length} accepted ${s.evidence.challengeIds.length===1?'problem':'problems'} · ${new Date(s.evidence.firstAt).toLocaleDateString()}</small><small>${s.evidence.challengeIds.slice(0,2).map(id=>escapeText(this.graph.challengeName(id))).join(' · ')}${s.evidence.challengeIds.length>2?' · +'+(s.evidence.challengeIds.length-2):''}</small>`:''}</div><b class="p26-${s.status.toLowerCase()}">${s.status}</b></div>`).join('')}</section>`).join('')}
      <section class="shop-item"><h3>Next evidence gaps</h3><div class="p26-weak">${weak.map(s=>`<div><b>${s.name}</b><span>${s.group} · ${s.status}</span>${s.prereq.length?`<small>Prereq: ${s.prereq.map(id=>escapeText(window.Phase26Skills.find(x=>x.id===id)?.name||id)).join(', ')}</small>`:''}</div>`).join('')}</div></section>`;
  }
  refreshMissed(){
    const host=document.getElementById('statsTab'),R=window.CodeopolisApproachPractice?.missedOperations;
    if(!host||!R?.summary)return;
    let store=null;try{store=window.localStorage}catch{}
    const model=R.summary(store),mock=typeof currentMock==='function'&&!!currentMock();
    let panel=host.querySelector('#missedOperationProgress');
    if(!panel&&(model.dueCount||model.opensAt!=null)){
      panel=document.createElement('section');panel.id='missedOperationProgress';panel.className='shop-item p26-transfer';
      panel.setAttribute('aria-labelledby','missedOperationProgressTitle');
      panel.innerHTML='<h3 id="missedOperationProgressTitle">Missed Python operations</h3><p data-missed-progress-status role="status"></p><p data-missed-progress-detail class="muted"></p><button type="button" class="btn primary p26-transfer-start" data-missed-progress-open hidden>Recall next operation</button><p data-missed-progress-error class="muted" role="status" hidden></p>';
      host.prepend(panel);
      panel.querySelector('button').onclick=()=>{
        let local=null;try{local=window.localStorage}catch{}
        const current=R.summary(local),button=panel.querySelector('button');
        if(!current.next||current.next.id!==button.dataset.operationId||typeof currentMock==='function'&&currentMock())return this.refreshMissed();
        const ok=window.CodeopolisPhonePracticeUI?.resumeMissedFromProgress?.(current.next.id);
        const error=panel.querySelector('[data-missed-progress-error]');
        error.textContent=ok?'':'Finish the current Python check, then try again.';error.hidden=!!ok;
      };
    }
    if(panel){
      const set=(key,value)=>{const n=panel.querySelector('[data-missed-progress-'+key+']');if(n.textContent!==value)n.textContent=value;};
      panel.hidden=!model.dueCount&&model.opensAt==null;
      // Explicit display rule for styles that use grid; no hidden dead button.
      const label=model.dueCount+' operation'+(model.dueCount===1?'':'s')+' due';
      set('status',model.dueCount?label:'No operations due yet');
      set('detail',model.next?'Next: '+model.next.title+'. Optional prediction practice; no City or mastery credit.'
        :model.opensAt!=null?'Next opens '+new Date(model.opensAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+'.':'');
      const button=panel.querySelector('button');
      if(button.dataset.operationId!==(model.next?.id||''))button.dataset.operationId=model.next?.id||'';
      button.hidden=!model.next;button.disabled=mock;
      if(!model.next){const error=panel.querySelector('[data-missed-progress-error]');error.hidden=true;error.textContent=''}
    }
    const waiting=model.opensAt;
    if(waiting!==this.missedWakeAt){
      clearTimeout(this.missedWake);this.missedWakeAt=waiting;
      if(waiting!=null)this.missedWake=setTimeout(()=>{this.missedWakeAt=null;this.refreshMissed()},Math.min(Math.max(250,waiting-Date.now()),2147483647));
    }
  }
  refreshTransfer(){
    const host=document.getElementById('statsTab'),root=window.CodeopolisApproachPractice?.heldOutTransfer;
    if(!host||!root?.summary)return;
    const current=typeof state!=='undefined'?state:this.game.state;
    let store=null;try{store=window.localStorage}catch{}
    const models=root.tracks||[root,root.hash].filter(Boolean);
    for(const U of models)this.refreshTransferTrack(host,U,store,current);
    const waiting=models.map(U=>U.summary(store,current)).filter(m=>m.phase==='waiting').map(m=>m.deadline).sort((a,b)=>a-b)[0]??null;
    if(waiting!==this.transferWakeAt){
      clearTimeout(this.transferWake);this.transferWakeAt=waiting;
      if(waiting!=null)this.transferWake=setTimeout(()=>{this.transferWakeAt=null;this.refreshTransfer()},Math.min(Math.max(250,waiting-Date.now()),2147483647));
    }
  }
  refreshTransferTrack(host,U,store,current){
    const isStack=U.trackId==='stack',suffix=isStack?'':U.trackId[0].toUpperCase()+U.trackId.slice(1),id='heldOutTransferProgress'+suffix,titleId='heldOutTransferTitle'+suffix;
    let panel=host.querySelector('#'+id);
    if(!panel){
      panel=document.createElement('section');panel.id=id;panel.className='shop-item p26-transfer';
      panel.setAttribute('aria-labelledby',titleId);
      // All controls are retained while their actual evidence changes.
      panel.innerHTML='<h3 id="'+titleId+'">Independent transfer'+(isStack?'':' · '+U.sourceName)+'</h3>'+(isStack?'<p class="muted">A delayed, different Python problem without hints or code pieces. Practice evidence only; no City reward, mastery or readiness score.</p>':'')+'<div data-transfer-phase role="status" class="p26-transfer-phase"></div><p data-transfer-source class="muted"></p><p data-transfer-detail></p><div data-transfer-first></div><div data-transfer-latest></div><p data-transfer-draft class="muted"></p><button type="button" class="btn primary p26-transfer-start" data-pp-action="'+(isStack?'held-out-progress':'held-out-'+U.trackId+'-progress')+'" hidden>Start delayed Python</button><p data-transfer-error role="status" class="muted"></p>';
      host.insertBefore(panel,host.querySelector(':scope > h3')||null);
      panel.querySelector('button').onclick=()=>{
        const current=typeof state!=='undefined'?state:this.game.state;
        let store=null;try{store=window.localStorage}catch{}
        const model=U.summary(store,current);
        const mock=typeof currentMock==='function'&&!!currentMock();
        if(mock||!['ready','draft','checked'].includes(model.phase))return this.refreshTransfer();
        const ok=window.CodeopolisPhonePracticeUI?.resumeHeldOutFromProgress?.(U.trackId);
        const error=panel.querySelector('[data-transfer-error]');error.textContent=ok?'':'Finish the current Python check or check device storage, then try again.';error.hidden=ok;
      };
    }
    const model=U.summary(store,current),mock=typeof currentMock==='function'&&!!currentMock();
    const date=at=>new Date(at).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
    const outcomes={examples:'Examples did not pass',additional:'Additional tests did not pass',passed:'All Python tests passed'};
    const set=(key,value)=>{const target=panel.querySelector('[data-transfer-'+key+']');if(target.textContent!==value)target.textContent=value;target.hidden=!value;};
    const labels={unearned:'Not yet eligible',waiting:'Waiting 48 hours',ready:'Ready now',draft:'Draft saved',checked:'Result recorded',blocked:'Saved evidence unavailable'};
    set('phase',labels[model.phase]||'Not yet eligible');
    set('source',model.sourceAt!=null?'Source: independent first '+U.sourceName+' acceptance · '+date(model.sourceAt):'');
    const detail=model.phase==='unearned'?(model.previouslySolved?'No qualifying first independent acceptance was recorded for this city. Assisted or unknown earlier results do not qualify.':'First independently accept '+U.sourceName+' to qualify for this delayed task.')
      :model.phase==='waiting'?'Opens '+date(model.deadline)+'. There is no penalty for taking a break.'
      :model.phase==='blocked'?'Check device clock or storage. Your earlier evidence has not been reset.'
      :model.phase==='ready'?'A new unseen-in-app Python task is ready. Open it when you want.'
      :model.phase==='draft'?'Continue the separate saved draft. No completed check yet.':'The first completed check stays unchanged when you retry.';
    set('detail',detail+(mock&&['ready','draft','checked'].includes(model.phase)?' Finish the timed mock before opening separate practice.':''));
    set('first',model.first?'First completed check: '+outcomes[model.first.outcome]+' · '+date(model.first.at):'');
    set('latest',model.latest?'Latest completed check: '+outcomes[model.latest.outcome]+' · '+date(model.latest.at):model.latestUnknown?'Latest completed check: not recorded by the earlier version.':'');
    set('draft',model.currentDraftAccepted?'Current saved draft passed all Python tests.':model.latest?.outcome==='passed'?'Current draft is not the exact saved passing draft.':'');
    const button=panel.querySelector('button'),canOpen=['ready','draft','checked'].includes(model.phase);
    const label=model.phase==='ready'?'Start delayed Python':model.phase==='draft'?'Resume delayed Python':'Review and retry delayed Python';
    if(button.textContent!==label)button.textContent=label;
    button.hidden=!canOpen;button.disabled=mock;
    if(!canOpen)set('error','');

  }
  refreshProgress(open){
    const host=document.getElementById('statsTab');if(!host)return;
    let details=host.querySelector('#skillEvidenceProgress');
    if(details){this.progressOpen=details.open;}
    if(open!==undefined)this.progressOpen=open;
    if(!details){
      details=document.createElement('details');details.id='skillEvidenceProgress';details.className='shop-item p26-progress';
      const summary=document.createElement('summary');details.appendChild(summary);
      const body=document.createElement('div');body.className='p26-progress-body';details.appendChild(body);
      host.prepend(details);details.open=this.progressOpen;
      details.addEventListener('toggle',()=>{if(details.isConnected)this.progressOpen=details.open});
    }
    const {total,solved}=this.counts(),summary=details.querySelector('summary');
    const label=`Skill Graph · ${solved}/${total} skills with independent Python evidence`;
    if(summary.textContent!==label)summary.textContent=label;
    const body=details.querySelector('.p26-progress-body'),content=this.content();
    if(body.innerHTML!==content)body.innerHTML=content;
    this.refreshTransfer();
    this.refreshMissed();
  }
  refresh(){
    this.ensure();
    const root=document.getElementById('curriculumTab');if(root)root.innerHTML=this.content();
    this.refreshProgress();
  }
}
C.register('Phase26UI',Phase26UI)})(window.Codeopolis);
