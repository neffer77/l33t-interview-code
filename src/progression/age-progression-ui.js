(function(C){
  'use strict';
  function townshipCard(status){
    const rows=C.AgeProgression.townshipProgress?.(status)||[];
    if(!rows.length)return '';
    const practicing=C.ConceptMastery?.LEVELS?.find(l=>l.id==='practicing');
    const copy={
      introduced:['Introduced concepts','Get mastery credit on a problem in a new concept. Repeating one you’ve already introduced doesn’t add another.'],
      practicing:['Practicing concepts',practicing?`${practicing.solves} credited solves and ${practicing.xp} mastery XP per concept.`:'Earn more mastery credit in the same concept.'],
      districts:[`Districts at Level ${rows[2].level}+`,'Earn district resources or build and upgrade there.']
    };
    return `<section class="township-card" aria-labelledby="township-progress-title">
      <h3 id="township-progress-title">Your path to Age II</h3>
      <figure class="township-preview">
        <img src="assets/app/town-center-age-two.png" width="58" height="47" alt="">
        <figcaption><strong>Age II · Data Structures</strong><br>Amber streetlamps and curb planters.</figcaption>
      </figure>
      <ul>${rows.map(({id,have,need})=>{
        const [label,detail]=copy[id],done=have>=need;
        return `<li class="township-row" data-township-row="${id}" data-complete="${done}">
          <div class="township-count"><strong>${label}</strong><span>${have}/${need}</span></div>
          <progress aria-label="${label}" aria-valuetext="${have} of ${need} required" max="${need}" value="${Math.min(have,need)}"></progress>
          <small>${detail}</small>
          ${id==='introduced'?'<div data-town-practice-slot></div><div data-town-receipt-slot></div>':
            `<div data-town-next-slot="${id}"></div>`}
        </li>`;
      }).join('')}</ul>
    </section>`;
  }
  function laterProgressCard(status){
    const rows=C.AgeProgression.laterProgress?.(status)||[];
    if(!rows.length)return '';
    return `<section class="township-card later-age-progress" aria-labelledby="later-age-progress-title">
      <h3 id="later-age-progress-title">Your path to Age ${status.next.level===3?'III':status.next.level===4?'IV':status.next.level===5?'V':'VI'}</h3>
      <ul>${rows.map(({id,label,have,need})=>`<li class="township-row" data-age-requirement="${id}" data-complete="${have>=need}">
        <div class="township-count"><strong>${have>=need?'<span aria-hidden="true">✓ </span>':''}${label}</strong><span data-age-count>${have}/${need}</span></div>
        <progress aria-label="${label}" aria-valuetext="${have} of ${need} required" max="${need}" value="${Math.min(have,need)}"></progress>
      </li>`).join('')}</ul>
      ${rows.every(r=>r.have>=r.need)?'<p class="later-age-ready">✓ Town Center requirements complete.</p>':''}
    </section>`;
  }
  function algorithmsPreview(next){
    if(next?.level!==3)return '';
    const art=C.AgeCityTransformation?.algorithmWayfinderPreview?.();
    if(!art)return '';
    return `<figure class="township-preview algorithms-preview" data-algorithms-preview>
      ${art}<figcaption><strong>Age III streetscape</strong><br>Teal wayfinders on stone bases mark the campus streets.</figcaption>
    </figure>`;
  }
  function systemsPreview(next){
    if(next?.level!==4)return '';
    const art=C.AgeCityTransformation?.systemsUtilityPreview?.();
    if(!art)return '';
    return `<figure class="township-preview systems-preview" data-systems-preview>
      ${art}<figcaption><strong>Age IV streetscape</strong><br>Amber utility posts and steel cabinets mark the metropolis roads.</figcaption>
    </figure>`;
  }
  function smartNodePreview(next){
    if(next?.level!==5)return '';
    const art=C.AgeCityTransformation?.smartNodePreview?.();
    if(!art)return '';
    return `<figure class="township-preview smart-node-preview" data-smart-node-preview>
      ${art}<figcaption><strong>Age V streetscape</strong><br>Mint-lit glass smart nodes mark the advanced capital roads.</figcaption>
    </figure>`;
  }
  function frontierBeaconPreview(next){
    if(next?.level!==6)return '';
    const art=C.AgeCityTransformation?.frontierBeaconPreview?.();
    if(!art)return '';
    return `<figure class="township-preview frontier-beacon-preview" data-frontier-beacon-preview>
      ${art}<figcaption><strong>Age VI streetscape</strong><br>Violet crystal energy beacons illuminate the frontier roads.</figcaption>
    </figure>`;
  }
  class AgeProgressionUI{
    constructor(host,state,world){
      this.host=host;this.state=state;this.world=world;
      this.loadReveal();this.installPanel();this.installCeremony();this.render();
      C.events?.on?.('r10:age-city-ready',()=>this.render());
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
        .township-card{background:#193239;border:1px solid #42605d;border-radius:12px;padding:9px 10px;margin:0 0 9px}
        .township-card h3{font-size:15px;margin:0 0 6px;color:#f7e4b6}
        .phase44-town-panel .township-card ul{display:grid;gap:7px;padding:0;margin:0;list-style:none}
        .township-count{display:flex;justify-content:space-between;gap:8px;line-height:1.25;font-size:13px}
        .township-count span{font-variant-numeric:tabular-nums;color:#f4d88e;font-weight:750}
        .township-row[data-complete=true] .township-count span{color:#b8e9af}
        .later-age-progress .township-count strong{min-width:0;overflow-wrap:anywhere}.later-age-progress [data-age-count]{flex:none}.phase44-town-panel .later-age-ready{margin:5px 0 0;color:#b8e9af;font-size:12px;font-weight:700}
        .township-row small{display:block;font-size:12px;line-height:1.25;color:#cedad6}
        .township-row progress{display:block;appearance:none;border:0;width:100%;height:4px;margin:3px 0;border-radius:8px;overflow:hidden;background:#30494e;color:#ebbf68}
        .township-row progress::-webkit-progress-bar{background:#30494e}
        .township-row progress::-webkit-progress-value{background:#ebbf68;border-radius:8px}
        .township-row progress::-moz-progress-bar{background:#ebbf68;border-radius:8px}
        .township-row[data-complete=true] progress::-webkit-progress-value{background:#a6d695}
        .township-row[data-complete=true] progress::-moz-progress-bar{background:#a6d695}
        .township-preview{display:flex;align-items:center;gap:9px;margin:0 0 8px;padding:0 0 7px;border-bottom:1px solid #42605d;color:#d8e1d4;font-size:12px;line-height:1.35}
        .township-preview img{image-rendering:pixelated;width:66px;height:auto;flex:none;border-radius:5px;border:1px solid #547469}
        .township-preview strong{color:#f7e4b6;font-size:13px}
        :is(.algorithms-preview,.systems-preview,.smart-node-preview,.frontier-beacon-preview) svg{width:50px;height:56px;flex:none;background:#21383a;border:1px solid #547469;border-radius:5px}
        .phase44-town-panel :is([data-town-practice],[data-town-next],[data-town-district-practice]){display:block;width:100%;margin-top:6px;text-align:left;
          background:#285044;border:1px solid #578070;color:#e9f6e7;overflow-wrap:anywhere}
        .phase44-town-panel [data-town-next-note]{margin:6px 0 0;color:#dbe8d3}
        .phase44-town-panel [data-town-practice-receipt]{margin:6px 0 0;font-size:12px;line-height:1.35;color:#cedad6}
        .phase44-town-panel [data-town-practice-receipt][data-credit="introduced"]{color:#b8e9af}
        .phase44-town-panel :is([data-town-practice],[data-town-next],[data-town-district-practice]):focus-visible{outline:2px solid #f4d88e;outline-offset:2px}
      `;
      document.head.appendChild(style);
      this.host.append(fab,panel);
      this.panel=panel;this.details=panel.querySelector('[data-town-details]');
      fab.addEventListener('click',()=>this.open());
      panel.querySelector('[data-town-close]').addEventListener('click',()=>panel.close());
      this.details.addEventListener('click',event=>{
        const practice=event.target.closest('[data-town-practice]');
        if(practice){
          const candidate=this.practiceOffer(this.status());
          // Nothing changes if the player earned the count or started a job
          // while the dialog was open, or the previously offered Code job locked.
          if(!candidate||candidate.id!==practice.dataset.townPractice){this.render();return}
          panel.close();
          selectChallenge(candidate.id,'town-center');
          C.ionicShell?.sync?.();
          return;
        }
        const districtJob=event.target.closest('[data-town-district-practice]');
        if(districtJob){
          const offer=this.nextGateOffer(this.status());
          if(offer?.kind!=='districts'||offer.districtChallenge?.id!==districtJob.dataset.townDistrictPractice){this.render();return}
          panel.close();
          selectChallenge(offer.districtChallenge.id,'town-center-next');
          C.ionicShell?.sync?.();
          return;
        }
        const nextGate=event.target.closest('[data-town-next]');
        if(nextGate){
          const offer=this.nextGateOffer(this.status());
          if(!offer||offer.kind!==nextGate.dataset.townNext
            ||(offer.challenge?.id||offer.district?.id||'')!==nextGate.dataset.townTarget){this.render();return}
          if(offer.kind==='districts'&&!C.phaserCity?.districts?.open)return;
          panel.close();
          if(offer.kind==='practicing'){
            selectChallenge(offer.challenge.id,'town-center-next');
            C.ionicShell?.sync?.();
          }else if(offer.kind==='districts'){
            const districts=C.phaserCity.districts;
            districts.open();
            districts.panel?.querySelector('button')?.focus({preventScroll:true});
          }else if(C.ionicShell?.go)C.ionicShell.go('learning');
          else if(typeof switchTab==='function')switchTab('learning');
          return;
        }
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
    open(){
      // First-run layout hides this panel; a hidden native modal still traps input.
      if(C.R14PlayerAcceptance?.firstRun?.()||this.panel.open)return;
      this.panel.showModal();
      this.render();
    }
    status(){
      return C.TownCenterAdvancement?.status?.(this.state,this.world)||C.AgeProgression?.snapshot?.(this.state,this.world);
    }
    practiceOffer(status){
      if(typeof CHALLENGES==='undefined'||typeof unlocked!=='function'||typeof selectChallenge!=='function')return null;
      return C.AgeProgression.townshipPractice?.(status,this.state,CHALLENGES,unlocked)||null;
    }
    renderPractice(status){
      const slot=this.details.querySelector('[data-town-practice-slot]');
      if(!slot)return;
      const candidate=this.practiceOffer(status),shown=slot.firstElementChild;
      if(!candidate){shown?.remove();return}
      if(shown?.dataset.townPractice===candidate.id)return;
      const button=document.createElement('button');
      button.type='button';
      button.dataset.townPractice=candidate.id;
      button.textContent=`Practice: ${candidate.title}`;
      slot.replaceChildren(button);
    }
    nextGateOffer(status){
      if(typeof CHALLENGES==='undefined'||typeof unlocked!=='function'||typeof selectChallenge!=='function')return null;
      return C.AgeProgression.townshipNextGate?.(status,this.state,CHALLENGES,unlocked)||null;
    }
    renderNextGate(status){
      const offer=this.nextGateOffer(status),slotKey=offer?.kind==='districts'?'districts':'practicing';
      for(const slot of this.details.querySelectorAll('[data-town-next-slot]')){
        if(!offer||slot.dataset.townNextSlot!==slotKey){
          if(slot.firstChild)slot.replaceChildren();
          continue;
        }
        const id=offer.challenge?.id||offer.district?.id||'';
        const note=offer.kind==='practicing'
          ? `Work toward Practicing in ${offer.concept.name}: ${offer.concept.xp}/${offer.target.xp} mastery XP and ${offer.concept.solves}/${offer.target.solves} credited solves.`
          : offer.kind==='districts'
            ? `${offer.district.name} needs ${offer.points} more district points for Level ${offer.level}. Earn its resources or build and upgrade there.`
            : 'None of your open jobs currently earns credit toward these Practicing concepts. Check Learn for a due review, or return when repeat credit is available.';
        const label=offer.kind==='practicing'?`${offer.repeat?'Replay':'Practice'}: ${offer.challenge.title}`
          :offer.kind==='districts'?'Open Districts':'Open Learn';
        const showButton=offer.kind!=='districts'||!!C.phaserCity?.districts?.open;
        const districtJob=offer.kind==='districts'?offer.districtChallenge:null;
        const key=JSON.stringify([offer.kind,id,note,label,showButton,districtJob?.id]);
        if(slot.dataset.townNextKey===key&&slot.firstChild)continue;
        slot.dataset.townNextKey=key;
        const text=document.createElement('small');
        text.dataset.townNextNote='';text.textContent=note;
        slot.replaceChildren(text);
        if(districtJob){
          const practice=document.createElement('button');
          practice.type='button';practice.dataset.townDistrictPractice=districtJob.id;
          practice.textContent='Practice: '+districtJob.title;slot.append(practice);
        }
        if(showButton){
          const button=document.createElement('button');
          button.type='button';button.dataset.townNext=offer.kind;button.dataset.townTarget=id;
          button.textContent=label;slot.append(button);
        }
      }
    }
    renderPracticeReceipt(status){
      const slot=this.details.querySelector('[data-town-receipt-slot]');
      const receipt=C.TownCenterAdvancement?.practiceReceipt?.(this.state,status);
      if(!slot)return;
      if(!receipt){slot.replaceChildren();return}
      const {kind,concept,have,need}=receipt;
      const text=kind==='introduced'?`${concept} added to Introduced · ${have}/${need}`
        :kind==='already'?`${concept} is already introduced. No new concept added.`
        :kind==='requirement-met'?'The Introduced requirement was already met.'
        :'This pass did not earn mastery credit toward Introduced.';
      if(slot.firstElementChild?.textContent===text)return;
      const line=document.createElement('p');
      line.dataset.townPracticeReceipt='';
      line.dataset.credit=kind;
      line.textContent=text;
      slot.replaceChildren(line);
    }
    render(){
      const status=this.status();
      if(!status||!this.panel.open)return;
      const {current,next,readiness}=status,ready=!!status.ready||!!readiness?.ready;
      const township=townshipCard(status);
      const requirements=township||laterProgressCard(status)||(readiness?.missing?.length
        ? `<ul>${readiness.missing.map(m=>`<li>${C.AgeProgression.formatMissing(m)}</li>`).join('')}</ul>`
        : '<p>✓ Town Center requirements complete.</p>');
      const nextDescription=next&&!township
        ? `<p><strong>${next.icon} Advance to ${next.short}</strong><br><small>${next.focus} · ${next.difficulty}</small></p>` : '';
      const html=`<p>${township?'Current age':'Current civilization'}: <strong>${current.name}</strong></p>${next
        ? `${nextDescription}${algorithmsPreview(next)}${systemsPreview(next)}${smartNodePreview(next)}${frontierBeaconPreview(next)}${requirements}<button type="button" data-advance-age ${ready?'':'disabled'}>${ready?`Advance Town Center to Age ${next.level}`:'Keep learning to advance'}</button>`
        : '<p>Frontier Engineer age reached.</p>'}`;
      if(html!==this.lastPanel){this.lastPanel=html;this.details.innerHTML=html}
      this.renderPractice(status);
      this.renderPracticeReceipt(status);
      this.renderNextGate(status);
    }

  }
  C.AgeProgressionUI=AgeProgressionUI;
})(window.Codeopolis);
