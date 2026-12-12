(function(C){
  'use strict';
  class AgeProgressionUI{
    constructor(host,state,world){
      this.host=host;this.state=state;this.world=world;
      this.loadReveal();this.installPanel();this.installCeremony();this.render();
    }
    installPanel(){
      const fab=document.createElement('button');
      fab.type='button';fab.className='phase44-town-fab';fab.dataset.ageToggle='';
      fab.setAttribute('aria-haspopup','dialog');fab.setAttribute('aria-controls','phase44TownCenter');
      fab.innerHTML='<span aria-hidden="true">🏛️</span>&nbsp; Town Center';
      const panel=document.createElement('dialog');
      panel.id='phase44TownCenter';panel.className='phase44-town-panel';panel.setAttribute('aria-labelledby','phase44TownTitle');
      panel.innerHTML='<header><h2 id="phase44TownTitle">Town Center</h2><button type="button" data-town-close autofocus>Close</button></header><div data-town-details></div>';
      const style=document.createElement('style');
      style.textContent=`
        .phase44-town-fab{position:absolute;top:56px;left:8px;z-index:75;min-height:44px;padding:7px 13px;border:1px solid #59736e;border-radius:999px;background:#19303b;color:#eff8f2;font:800 12px system-ui}
        .phase44-town-panel{box-sizing:border-box;width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;overflow:auto;overscroll-behavior:contain;border:1px solid #526e70;border-radius:15px;background:#12252f;color:#eff6ff;font:15px/1.35 system-ui;text-align:left}
        .phase44-town-panel::backdrop{background:#07141bc4}
        .phase44-town-panel header{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;border-bottom:1px solid #385357;background:#19303b}
        .phase44-town-panel h2{margin:0;font-size:19px}
        .phase44-town-panel [data-town-details]{padding:12px 14px 14px}
        .phase44-town-panel p{margin:0 0 8px}.phase44-town-panel ul{margin:6px 0 12px;padding-left:20px}
        .phase44-town-panel button{min-height:44px;padding:7px 12px;border:0;border-radius:8px;background:#34525c;color:#eff8f2;font:800 14px system-ui}
        .phase44-town-panel [data-advance-age]{width:100%;background:#f0c95a;color:#17222a}
        .phase44-town-panel [data-advance-age]:disabled{background:#34444a;color:#c7d2d7}
      `;
      document.head.appendChild(style);
      this.host.append(fab,panel);
      this.panel=panel;this.details=panel.querySelector('[data-town-details]');
      fab.addEventListener('click',()=>{if(panel.open)return;panel.showModal();this.render()});
      panel.querySelector('[data-town-close]').addEventListener('click',()=>panel.close());
      this.details.addEventListener('click',event=>{
        if(!event.target.closest('[data-advance-age]'))return;
        const out=(C.TownCenterAdvancement?.advance||C.AgeProgression.advance)(this.state,this.world);
        if(!out.ok){this.render();return}
        panel.close();
        this.ceremony?.querySelector('[data-age-ceremony-close]')?.focus({preventScroll:true});
        C.phaserCity?.catalog?.render?.();C.phaserCity?.districts?.render?.();
        C.phaserCity?.mastery?.render?.();C.phaserCity?.landmarks?.render?.();
        C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.();this.render();
      });
    }
    loadReveal(){if(C.AgeTransitionReveal||typeof document==='undefined')return;const old=document.querySelector('script[data-p4f-age-reveal="1"]');if(old)return;const s=document.createElement('script');s.src='src/progression/age-transition-reveal.js';s.dataset.p4fAgeReveal='1';s.onload=()=>C.AgeTransitionReveal?.install?.(this.state,this.world);document.head.appendChild(s)}
    installCeremony(){if(document.getElementById('p4AgeCeremony')){this.ceremony=document.getElementById('p4AgeCeremony');return}const el=document.createElement('div');el.id='p4AgeCeremony';Object.assign(el.style,{position:'absolute',inset:'0',zIndex:'130',display:'none',alignItems:'center',justifyContent:'center',background:'radial-gradient(circle at center,#224b45ee,#0d1c25f5)',color:'#fff',fontFamily:'monospace',textAlign:'center',padding:'24px',overflow:'auto'});el.innerHTML='<div style="max-width:560px"><div data-age-ceremony-icon style="font-size:58px"></div><div data-age-ceremony-title style="font-size:24px;font-weight:900;margin-top:12px"></div><div data-age-ceremony-subtitle style="opacity:.8;margin-top:6px"></div><div data-age-reveal style="margin-top:14px;text-align:left"></div><button data-age-ceremony-close style="margin-top:20px;border:0;border-radius:10px;padding:11px 18px;background:#f0c95a;color:#17222a;font-weight:900">Enter the new age</button></div>';this.host.appendChild(el);el.querySelector('[data-age-ceremony-close]').onclick=()=>{el.style.display='none';C.TownCenterAdvancement?.clearCeremony?.(this.state)};this.ceremony=el;C.events?.on?.('town-center:ceremony',c=>this.showCeremony(c));C.events?.on?.('age-transition:revealed',r=>this.renderReveal(r))}
    renderReveal(r){const el=this.ceremony?.querySelector('[data-age-reveal]');if(!el||!r)return;const pool=r.curriculum,buildings=r.buildings||[],landmarks=r.landmarks||[],rewards=r.reward?.rewards||{},defs=C.ConceptResources?.RESOURCE_DEFS||{};const rewardText=Object.entries(rewards).filter(([,n])=>n>0).map(([id,n])=>`${defs[id]?.icon||'✦'} +${n} ${defs[id]?.name||id}`).join(' · ');el.innerHTML=`<div style="padding:12px;border:1px solid #ffffff22;border-radius:12px;background:#10232ecc"><b>✨ New age unlocked</b>${pool?`<div style="margin-top:7px;font-size:12px"><b>Curriculum:</b> ${pool.id.replace(/_/g,' ')} · ${pool.difficulties.join(' / ')}</div>`:''}${buildings.length?`<div style="margin-top:7px;font-size:12px"><b>New buildings:</b> ${buildings.map(b=>`${b.icon} ${b.name}`).join(' · ')}</div>`:''}${landmarks.length?`<div style="margin-top:7px;font-size:12px"><b>Landmarks:</b> ${landmarks.map(l=>`${l.icon} ${l.name}${l.unlocked?' ✓':' 🔒'}`).join(' · ')}</div>`:''}${rewardText?`<div style="margin-top:7px;font-size:12px;color:#bff1c9"><b>Milestone reward:</b> ${rewardText}</div>`:''}</div>`}
    showCeremony(c){if(!this.ceremony||!c)return;this.ceremony.querySelector('[data-age-ceremony-icon]').textContent=c.to?.icon||'🏛️';this.ceremony.querySelector('[data-age-ceremony-title]').textContent=c.title||`${c.to?.short||'New Age'} reached`;this.ceremony.querySelector('[data-age-ceremony-subtitle]').textContent=c.subtitle||'';const level=c.to?.level||c.level,show=()=>{const reveal=C.AgeTransitionReveal?.reveal?.(this.state,this.world,level,{record:false});if(reveal)this.renderReveal(reveal)};if(C.AgeTransitionReveal)show();else{this.loadReveal();setTimeout(show,80)}this.ceremony.style.display='flex'}
    render(){
      const status=C.TownCenterAdvancement?.status?.(this.state,this.world)||C.AgeProgression?.snapshot?.(this.state,this.world);
      if(!status||!this.panel.open)return;
      const {current,next,readiness}=status,ready=!!status.ready||!!readiness?.ready;
      const requirements=readiness?.missing?.length
        ? `<ul>${readiness.missing.map(m=>`<li>${C.AgeProgression.formatMissing(m)}</li>`).join('')}</ul>`
        : '<p>✓ Town Center requirements complete.</p>';
      const html=`<p>Current civilization: <strong>${current.name}</strong></p>${next
        ? `<p><strong>${next.icon} Advance to ${next.short}</strong><br><small>${next.focus} · ${next.difficulty}</small></p>${requirements}<button type="button" data-advance-age ${ready?'':'disabled'}>${ready?`Advance Town Center to Age ${next.level}`:'Keep learning to advance'}</button>`
        : '<p>Frontier Engineer age reached.</p>'}`;
      if(html!==this.lastPanel){this.lastPanel=html;this.details.innerHTML=html}
    }

  }
  C.AgeProgressionUI=AgeProgressionUI;
})(window.Codeopolis);
