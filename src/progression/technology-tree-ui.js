(function(C){
  'use strict';
  const text=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const resourceName=id=>C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||id;
  const branchName={foundations:'Foundations',data:'Data structures',graphs:'Graphs and search',compute:'Optimization',systems:'Systems',reliability:'Reliability',frontier:'Any branch'};
  function requirement(r){
    if(r.type==='age')return `Age ${r.need} · current Age ${r.have}`;
    if(r.type==='tech')return C.TechnologyTree.BY_ID[r.id]?.name||r.id;
    if(r.type==='mastery')return `${r.need} concept${r.need===1?'':'s'} at mastery ${r.level}+ · ${r.have}/${r.need} in ${branchName[r.branch]||r.branch}`;
    if(r.type==='resource')return `${r.need} ${resourceName(r.id)} · ${r.have} available in wallet`;
    return 'Requirement';
  }
  class TechnologyTreeUI{
    constructor(host,state){
      this.host=host;this.state=state;
      const fab=document.createElement('button');fab.type='button';fab.className='phase44-tech-fab';fab.dataset.techToggle='';
      fab.setAttribute('aria-haspopup','dialog');fab.setAttribute('aria-controls','cityTechnologyDialog');
      const dialog=document.createElement('dialog');dialog.id='cityTechnologyDialog';dialog.className='city-tech-dialog';
      dialog.setAttribute('aria-labelledby','cityTechTitle');
      dialog.innerHTML='<header><div><h2 id="cityTechTitle">City technology</h2><small data-tech-count></small></div><button type="button" data-tech-close autofocus>Close</button></header><div class="city-tech-scroll" data-tech-content></div>';
      const style=document.createElement('style');style.textContent=`
        .phase44-tech-fab{position:absolute;left:8px;top:54px;z-index:75;min-height:44px;padding:7px 12px;border:1px solid #59736e;border-radius:999px;background:#19303b;color:#eff8f2;font:800 12px system-ui}
        .city-tech-dialog{box-sizing:border-box;width:min(450px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:0;overflow:hidden;border:1px solid #587785;border-radius:16px;background:#10252e;color:#eff6ff;font:14px/1.4 system-ui;text-align:left}
        .city-tech-dialog[open]{display:flex;flex-direction:column}
        .city-tech-dialog::backdrop{background:#07141bc4}
        .city-tech-dialog header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-bottom:1px solid #385357;background:#19303b;flex:none}
        .city-tech-dialog h2{margin:0;font-size:18px}
        .city-tech-dialog small{color:#bcd9e2}
        .city-tech-dialog button{min-height:44px;min-width:44px;padding:7px 12px;border:1px solid #557481;border-radius:9px;background:#294650;color:#eff8f2;font:800 13px system-ui;overflow-wrap:anywhere;touch-action:manipulation}
        .city-tech-dialog button:focus-visible{outline:2px solid #f0c95a;outline-offset:2px}
        .city-tech-dialog button[data-research-tech],.city-tech-dialog button[data-research-city]{width:100%;background:#f0c95a;color:#17222a}
        .city-tech-scroll{padding:10px 12px 14px;min-height:0;overflow:auto;overscroll-behavior:contain}
        .city-tech-scroll p{margin:0 0 7px}.city-tech-scroll h3{font-size:15px;margin:10px 0 5px;color:#cbe3e8}
        .city-tech-node{min-width:0;margin:7px 0;padding:9px;background:#192f38;border:1px solid #3a5762;border-radius:10px;overflow-wrap:anywhere}
        .city-tech-node[data-ready=true]{border-color:#7cbd97;background:#203c37}
        .city-tech-node h4{margin:0 0 4px;font-size:15px;color:#f2e5ba}
        .city-tech-node p{margin:4px 0}.city-tech-node ul{padding:0;margin:5px 0;list-style:none}
        .city-tech-node li{display:flex;gap:6px;align-items:baseline;padding:3px 0}
        .city-tech-node li[data-met=true]{color:#c0eccd}.city-tech-node li[data-met=false]{color:#ffcfba}
        .city-tech-node .city-tech-result{font-weight:800;color:#bfdfcc}.city-tech-node .city-tech-locked{color:#ffcfba}
        @media(max-width:360px){.city-tech-dialog header{padding:7px 9px}.city-tech-dialog h2{font-size:16px}.city-tech-scroll{padding:8px 9px}}
      `;document.head.appendChild(style);
      this.el=fab;this.dialog=dialog;this.content=dialog.querySelector('[data-tech-content]');this.count=dialog.querySelector('[data-tech-count]');this.closeButton=dialog.querySelector('[data-tech-close]');
      host.append(fab,dialog);
      fab.addEventListener('click',()=>this.show());
      this.closeButton.addEventListener('click',()=>dialog.close());
      dialog.addEventListener('close',()=>this.restore());
      this.content.addEventListener('click',event=>{
        const concept=event.target.closest('[data-research-tech]'),ordinary=event.target.closest('[data-research-city]');
        if(concept){
          const id=concept.dataset.researchTech,r=C.TechnologyTree.research(this.state,id);
          if(!r.ok)C.events?.emit?.('ui:toast',{message:r.reason||'Technology locked'});
          else if(!r.already)try{if(typeof persist==='function')persist(false)}catch{}
          this.render();C.phaserCity?.catalog?.render?.();
          this.content.querySelector(`[data-tech-node="${id}"] h4`)?.focus({preventScroll:true});
        }else if(ordinary){
          const id=ordinary.dataset.researchCity;
          if(typeof buyTech==='function')buyTech(id);
          this.render();C.phaserCity?.catalog?.render?.();
          this.content.querySelector(`[data-city-research="${id}"] h4`)?.focus({preventScroll:true});
        }
      });
      this.render();
    }
    show({market=false,tile=null,opener=null}={}){
      if(this.dialog.open||C.R14PlayerAcceptance?.firstRun?.())return false;
      this.market=market;this.returnTile=tile;this.catalogOpener=opener;this.opener=document.activeElement;
      this.closeButton.textContent=market?'Back to Hash Market':'Close';
      this.dialog.querySelector('h2').textContent=market?'Research for Hash Market':'City technology';
      this.render();this.dialog.showModal();this.content.scrollTop=0;this.closeButton.focus({preventScroll:true});
      return true;
    }
    restore(){
      if(this.market){
        const catalog=C.phaserCity?.catalog;
        catalog?.open?.(this.returnTile,{reviewId:'market',opener:this.catalogOpener});
      }else if(this.el.isConnected)this.el.focus({preventScroll:true});
      this.market=false;this.returnTile=null;this.catalogOpener=null;
    }
    conceptCard(n){
      const t=n.tech,ready=n.researchable;
      const gate=n.unlocked
        ?`<p class="city-tech-result">✅ Unlocked · researched for ${t.cost} ${text(resourceName(t.resource))}</p>`
        :`<ul>${n.requirements.map(r=>`<li data-met="${r.met}"><span aria-hidden="true">${r.met?'✓':'○'}</span><span>${text(requirement(r))}</span></li>`).join('')}</ul>${ready?`<button type="button" data-research-tech="${t.id}">Research · ${t.cost} ${text(resourceName(t.resource))}</button>`:'<p class="city-tech-locked">Locked · finish the remaining requirements</p>'}`;
      return `<article class="city-tech-node" data-tech-node="${t.id}" data-ready="${ready}"><h4 tabindex="-1">${t.icon} ${text(t.name)}</h4><p>${text(t.effect)}</p>${gate}</article>`;
    }
    legacyCard(row){
      const detail=row.unlocked?'Researched':row.reason==='Not enough research'?`${Math.max(0,row.cost-row.balance)} more City Research needed`:row.reason;
      return `<article class="city-tech-node" data-city-research="${row.id}" data-ready="${!row.reason}"><h4 tabindex="-1">${text(row.name)}</h4><p>${row.unlocked?`✅ Researched · ${row.cost} City Research`:`${row.cost} City Research · ${row.balance} available`}</p>${row.unlocked?'':row.reason?`<p class="city-tech-locked">${text(detail)}</p>`:`<button type="button" data-research-city="${row.id}">Research</button>`}</article>`;
    }
    render(){
      const snap=C.TechnologyTree?.snapshot?.(this.state)||{nodes:[],unlocked:[]};
      const count=snap.unlocked.length,available=snap.nodes.filter(n=>n.researchable).length;
      const compact=`🧬 Tech · ${count}/${snap.nodes.length}`,label=`Tech · ${count}/${snap.nodes.length} unlocked`;
      if(this.el.textContent!==compact)this.el.textContent=compact;
      if(this.el.getAttribute('aria-label')!==label)this.el.setAttribute('aria-label',label);
      this.count.textContent=`Concept Tech · ${count}/${snap.nodes.length} unlocked${available?` · ${available} ready`:''}`;
      const rows=this.market&&typeof cityResearchPath==='function'?cityResearchPath('maps'):[];
      const focused=this.market?['indexed_data','foundational_engineering']:[];
      const first=focused.flatMap(id=>snap.nodes.filter(n=>n.tech.id===id)),rest=snap.nodes.filter(n=>!focused.includes(n.tech.id));
      const html=(this.market?'<p>Two research gates. City Research and spendable wallet Trade are separate. Lifetime earned Trade is a different unlock milestone; spending does not reduce it. Building supplies are a separate purchase.</p><h3>Concept Tech · Indexed Data</h3>':'<p>Earn resources and concept experience through coding. Research only when the requirements are met.</p>')+
        first.map(n=>this.conceptCard(n)).join('')+
        (rows.length?'<h3>City Research · Hash Infrastructure</h3>'+rows.map(r=>this.legacyCard(r)).join(''):'')+
        (this.market?'<h3>Other concept technology</h3>':'')+rest.map(n=>this.conceptCard(n)).join('');
      // Resource events can arrive while a player is reading. Don't reset
      // scrolling or replace active controls unless their actual data changed.
      if(html===this.lastHtml)return;
      const scroll=this.content.scrollTop;
      this.content.innerHTML=html;this.lastHtml=html;this.content.scrollTop=scroll;
    }
  }
  C.TechnologyTreeUI=TechnologyTreeUI;
})(window.Codeopolis);
