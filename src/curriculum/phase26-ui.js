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
  }
  refresh(){
    this.ensure();
    const root=document.getElementById('curriculumTab');if(root)root.innerHTML=this.content();
    this.refreshProgress();
  }
}
C.register('Phase26UI',Phase26UI)})(window.Codeopolis);
