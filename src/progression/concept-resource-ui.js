(function(C){
  'use strict';
  // Bar fill colour per resource = its signature district hue (matches the icon
  // and the district ground), so a glance reads both which resource and how full.
  const BAR_HUE={materials:'#c27b4a',trade:'#c7a554',research:'#579b82',compute:'#aa6d94',infrastructure:'#6788ae',stability:'#a16d66'};
  class ConceptResourceUI{
    static guideSnapshot(state){
      const CR=C.ConceptResources,wallet=state?.learningResources||{};
      return {researchPoints:Math.max(0,Math.floor(Number(state?.research)||0)),
        rows:Object.values(CR.RESOURCE_DEFS).map(r=>({...r,
          balance:Math.max(0,Math.round(Number(wallet.balances?.[r.id])||0)),
          capacity:Math.max(0,Math.round(Number(wallet.capacity?.[r.id])||CR.DEFAULT_CAP))
        }))};
    }
    constructor(host,state){this.host=host;this.state=state;this._recent={};this._expanded=false;this.install();this.bind();this.render()}
    install(){if(document.getElementById('p2ResourceHud'))return;const style=document.createElement('style');style.textContent=`.p2-resource-hud{position:absolute;left:50%;top:8px;transform:translateX(-50%);z-index:92;display:flex;gap:5px;max-width:calc(100% - 150px);padding:5px 7px;border:1px solid #4a3a24;border-radius:11px;background:linear-gradient(180deg,#241c12f2,#17110af2);box-shadow:0 6px 22px #0008,0 1px 0 #6b512a55 inset;overflow-x:auto;scrollbar-width:none}.p2-resource-hud::-webkit-scrollbar{display:none}.p2-resource-chip{display:flex;align-items:center;gap:5px;white-space:nowrap;padding:4px 8px 4px 5px;border-radius:8px;background:linear-gradient(180deg,#2a2116,#1c160e);border:1px solid #3a2c17;box-shadow:0 1px 0 #6b512a33 inset;color:#f1e6cf;font:700 10px system-ui}.p2-resource-chip b{font-size:11px;font-variant-numeric:tabular-nums;min-width:8px;text-align:right}.p2-res-name{font-weight:600;opacity:.92}.p2-resource-chip.full{border-color:#e4bd58;box-shadow:0 0 0 1px #e4bd58aa inset}.p2-res-ico-wrap{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;flex:none}.p2-res-ico{display:block;image-rendering:pixelated}.p2-res-bar{width:30px;height:6px;flex:none;background:#0d0a06;border:1px solid #4a3a1f;border-radius:2px;overflow:hidden}.p2-res-bar>i{display:block;height:100%;min-width:2px;transition:width .35s ease}.p2-res-more{cursor:pointer;white-space:nowrap;padding:4px 9px;border-radius:8px;background:#1c160e;border:1px dashed #4a3a1f;color:#c9b48c;font:700 10px system-ui;flex:none}.p2-res-more:hover{color:#f1e6cf;border-color:#6b512a}.p2-resource-toast{position:absolute;left:50%;top:52px;transform:translateX(-50%) translateY(-8px);z-index:95;padding:7px 10px;border-radius:999px;background:#214535f2;color:#d9ffe7;font:800 11px system-ui;opacity:0;pointer-events:none;transition:.18s}.p2-resource-toast.show{opacity:1;transform:translateX(-50%) translateY(0)}.p2-res-float{position:fixed;transform:translate(-50%,0);z-index:130;font:800 12px system-ui;text-shadow:0 1px 2px #000a,0 0 3px #000c;pointer-events:none;animation:p2Float 1.05s ease-out forwards}@keyframes p2Float{0%{opacity:0;transform:translate(-50%,4px)}18%{opacity:1}100%{opacity:0;transform:translate(-50%,-22px)}}.p2-resource-chip.gain b{animation:p2Pop .5s ease-out}@keyframes p2Pop{0%,100%{transform:scale(1)}38%{transform:scale(1.34)}}@media(prefers-reduced-motion:reduce){.p2-res-float{display:none}.p2-resource-chip.gain b{animation:none}}@media(max-width:600px){.p2-resource-hud{left:8px;right:8px;top:6px;transform:none;max-width:none;padding:4px 5px}.p2-resource-chip{padding:3px 6px}.p2-res-bar{width:24px}.p2-resource-toast{top:44px}}`;document.head.appendChild(style);const el=document.createElement('div');el.id='p2ResourceHud';el.className='p2-resource-hud';el.addEventListener('click',e=>{if(e.target.closest('[data-more]')){this._expanded=!this._expanded;this.render()}});this.host.appendChild(el);this.el=el;this.installGuide();const toast=document.createElement('div');toast.className='p2-resource-toast';this.host.appendChild(toast);this.toast=toast}
    installGuide(){
      const style=document.createElement('style');
      style.textContent=`
        .p2-supplies-fab{position:absolute;right:10px;top:56px;z-index:70;min-height:44px;min-width:44px;touch-action:manipulation;border:1px solid #9b8051;border-radius:999px;background:#352919;color:#fff1cd;font:750 12px system-ui;padding:8px 12px;cursor:pointer}
        .phaser-city-host:has(>.p1-road-hud.show) .p2-supplies-fab{display:none!important}
        .p2-supplies-panel{position:absolute;inset:8px;max-width:520px;margin:auto;z-index:145;display:flex;flex-direction:column;min-height:0;box-sizing:border-box;overflow:hidden;background:#101c2b;border:1px solid #647c8b;border-radius:14px;color:#eef4ff;box-shadow:0 9px 25px #0009;font:14px system-ui}
        .p2-supplies-panel[hidden],.p2-supplies-actions[hidden]{display:none!important}
        .p2-supplies-head,.p2-supplies-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;background:#152436;flex:none}
        .p2-supplies-head h2{font-size:17px;margin:0}
        .p2-supplies-body{min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 12px 12px}
        .p2-supplies-body p{margin:10px 0;color:#d1dfec;line-height:1.4}
        .p2-supplies-row{padding:9px;margin:7px 0;border:1px solid #3e5368;border-radius:9px;background:#172638}
        .p2-supplies-row h3{display:flex;align-items:center;gap:7px;font-size:14px;margin:0;flex-wrap:wrap}
        .p2-supplies-row strong{margin-left:auto;color:#f5dc9d;font-variant-numeric:tabular-nums}
        .p2-supplies-row p{margin:4px 0 0;font-size:13px}
        .p2-supplies-panel button{min-height:44px;min-width:44px;touch-action:manipulation;background:#28415a;border:1px solid #57748e;color:#fff;border-radius:8px;padding:6px 10px;font-weight:700}
        .p2-supplies-panel button[data-supplies-jobs]{background:#efd082;color:#20190e;border-color:#f9de9d}
        .p2-supplies-panel button:focus-visible,.p2-supplies-fab:focus-visible{outline:2px solid #ffe6a0;outline-offset:2px}
        .phaser-city-host:has(>.p2-supplies-panel:not([hidden]))>.hud-dock,.phaser-city-host:has(>.p2-supplies-panel:not([hidden]))>.r12-custom-fab{visibility:hidden}
      `;
      document.head.appendChild(style);
      const open=document.createElement('button');open.type='button';open.className='p2-supplies-fab';open.textContent='Supplies';open.setAttribute('aria-controls','p2SuppliesPanel');open.setAttribute('aria-expanded','false');
      // Use the existing explicit City More dock. This leaves the compact
      // resource strip and camera/road geometry byte-for-byte unchanged.
      open.onclick=()=>this.openGuide();this.host.append(open);this.guideOpenButton=open;
      const panel=document.createElement('section');panel.id='p2SuppliesPanel';panel.className='p2-supplies-panel';panel.hidden=true;panel.setAttribute('aria-labelledby','p2SuppliesTitle');
      panel.innerHTML=`<header class="p2-supplies-head"><h2 id="p2SuppliesTitle">City supplies</h2><button type="button" data-supplies-close>Close</button></header><div class="p2-supplies-body"><p>Passing coding jobs earns supplies connected to the skills you use. Spend these on buildings and upgrades; each project shows its own cost. Different eligible jobs can earn the same supply. Each number is stored / storage capacity.</p><p><strong data-supplies-points></strong> are for technology and are separate from spendable Research supplies below.</p><div data-supplies-rows></div></div><footer class="p2-supplies-actions" hidden><button type="button" data-supplies-jobs>Find City jobs</button></footer>`;
      panel.querySelector('[data-supplies-close]').onclick=()=>this.closeGuide(true);
      panel.querySelector('[data-supplies-jobs]').onclick=()=>{
        const fab=this.host.querySelector('.r13-campaign-fab');
        if(!fab||!fab.getClientRects().length)return;
        this.closeGuide(false);
        this.host.querySelector('.hud-dock-open .hud-dock-more')?.click();
        if(!C.phaserCity?.campaign?.open)fab.click();
        this.host.querySelector('.r13-campaign-panel.show [data-close]')?.focus({preventScroll:true});
      };
      panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.closeGuide(true)}});
      document.addEventListener('click',e=>{if(!panel.hidden&&!this.host.contains(e.target))this.closeGuide(false)},true);
      this.host.append(panel);this.guide=panel;
    }
    openGuide(){
      if(!this.guide)return;this.guide.hidden=false;this.guideOpenButton.setAttribute('aria-expanded','true');
      this.refreshGuide();this.guide.querySelector('.p2-supplies-body').scrollTop=0;
      this.guide.querySelector('[data-supplies-close]').focus({preventScroll:true});
    }
    closeGuide(restore){
      if(!this.guide)return;this.guide.hidden=true;this.guideOpenButton.setAttribute('aria-expanded','false');
      if(restore)this.guideOpenButton.focus({preventScroll:true});
    }
    refreshGuide(){
      if(!this.guide||this.guide.hidden)return;
      const g=ConceptResourceUI.guideSnapshot(this.state),points=this.guide.querySelector('[data-supplies-points]');
      const label=`${g.researchPoints} Research points`;if(points.textContent!==label)points.textContent=label;
      const rows=g.rows.map(r=>`<article class="p2-supplies-row" data-supply-row="${r.id}"><h3>${C.ConceptResources.iconSVG?.(r.id,18)||r.icon} ${r.name}<strong data-supply-balance="${r.balance}" data-supply-capacity="${r.capacity}">${r.balance} / ${r.capacity}</strong></h3><p>${r.desc}</p></article>`).join('');
      const list=this.guide.querySelector('[data-supplies-rows]');if(this._guideMarkup!==rows){list.innerHTML=rows;this._guideMarkup=rows}
      const fab=this.host.querySelector('.r13-campaign-fab');
      this.guide.querySelector('.p2-supplies-actions').hidden=!fab||!fab.getClientRects().length;
    }
    // Keep a just-EARNED resource visible for a few seconds even if it is still at
    // zero, then let it collapse. Only player gains mark "recent" — economy spends
    // and refunds must NOT, or continuous economy churn keeps every resource pinned
    // visible and the empty chips never fold away (the wall-of-zeros bug).
    mark(ids){const t=Date.now();for(const id of ids||[])if(id)this._recent[id]=t;clearTimeout(this._recentTimer);this._recentTimer=setTimeout(()=>this.render(),6200)}
    bind(){C.events?.on?.('learning:resource-earned',e=>{const id=e.resourceId||e.resource?.id;this.mark([id]);this.render();this.floatGain(id,e.amount);this.notify(e.amount?`${e.resource.icon} ${e.resource.name} · ${e.concept}`:`${e.resource.icon} ${e.resource.name} storage full`)});C.events?.on?.('learning:resources-spent',()=>this.render());C.events?.on?.('learning:resources-refunded',()=>this.render());for(const e of ['economy:updated','learning:mastered','reward:micro'])C.events?.on?.(e,()=>this.refreshGuide())}
    notify(text){if(!this.toast)return;this.toast.textContent=text;this.toast.classList.add('show');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>this.toast?.classList.remove('show'),1700)}
    // Float a "+N" up from the resource's chip and pop its number, so earning
    // reads as a reward. The number in the toast moves here; motion is skipped
    // under prefers-reduced-motion (the balance still updates via render()).
    floatGain(id,amount){if(!id||!amount||amount<=0||!this.el)return;if(matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;const chip=this.el.querySelector(`.p2-resource-chip[data-res="${id}"]`);if(!chip)return;chip.classList.add('gain');setTimeout(()=>chip.classList.remove('gain'),520);const r=chip.getBoundingClientRect(),f=document.createElement('div');f.className='p2-res-float';f.textContent=`+${amount}`;f.style.color=BAR_HUE[id]||'#d9ffe7';f.style.left=`${r.left+r.width/2}px`;f.style.top=`${r.top}px`;document.body.appendChild(f);const done=()=>f.remove();f.addEventListener('animationend',done);setTimeout(done,1300)}
    chip(r,balances,caps){const n=Math.round(balances[r.id]||0),cap=Math.round(caps[r.id]||0),pct=cap?Math.max(0,Math.min(100,Math.round(n/cap*100))):0,ico=C.ConceptResources.iconSVG?.(r.id,18)||`<span>${r.icon}</span>`,hue=BAR_HUE[r.id]||'#c9b48c';return `<span class="p2-resource-chip ${cap&&n>=cap?'full':''}" data-res="${r.id}" title="${r.name} · storage ${n}/${cap} · ${r.desc}"><span class="p2-res-ico-wrap">${ico}</span><span class="p2-res-name">${r.name}</span><b>${n}</b><span class="p2-res-bar"><i style="width:${pct}%;background:${hue}"></i></span></span>`}
    render(){if(!this.el||!C.ConceptResources)return;const CR=C.ConceptResources,balances=CR.balances(this.state),caps=CR.capacities(this.state),now=Date.now(),defs=Object.values(CR.RESOURCE_DEFS);const isActive=r=>(Math.round(balances[r.id]||0)>0)||(this._recent[r.id]&&now-this._recent[r.id]<6000);const shown=defs.filter(isActive),hidden=defs.filter(r=>!isActive(r));let html=shown.map(r=>this.chip(r,balances,caps)).join('');if(hidden.length){html+=this._expanded?hidden.map(r=>this.chip(r,balances,caps)).join('')+`<button type="button" class="p2-res-more" data-more aria-label="Hide empty resources">✕</button>`:`<button type="button" class="p2-res-more" data-more title="Empty · ${hidden.map(r=>r.name).join(', ')}" aria-label="Show ${hidden.length} empty resources">＋${hidden.length}</button>`}else if(this._expanded){this._expanded=false}this.el.innerHTML=html;this.refreshGuide()}
  }
  C.ConceptResourceUI=ConceptResourceUI;
})(window.Codeopolis);
