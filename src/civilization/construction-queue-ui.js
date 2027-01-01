(function(C){
  'use strict';
  const fmt=ms=>`${Math.max(0,Math.ceil(ms/1000))}s`;
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
  class ConstructionQueueUI{
    static model(world,s,now){
      const jobs=[...s.active,...s.queued].map((j,i)=>{
        const active=j.status==='active',elapsed=active?Math.max(0,now-(Number(j.startedAt)||now))+(Number(j.boostMs)||0):0;
        return {key:`${j.id}:${j.x},${j.y}:${j.enqueuedAt}`,id:j.id,name:world.buildingDef(j.id)?.name||j.id,
          x:j.x,y:j.y,placedAt:j.enqueuedAt,status:j.status,position:active?null:i-s.active.length+1,
          remainingMs:active?Math.max(0,j.durationMs-elapsed):null,progress:active?Math.max(0,Math.min(1,elapsed/j.durationMs)):0};
      });
      const completed=(s.completed||[]).map(r=>({...r,key:'completed:'+r.id+':'+r.x+','+r.y+':'+r.placedAt,
        name:world.buildingDef(r.id)?.name||r.id}));
      return {builders:s.builders,busy:s.active.length,waiting:s.queued.length,boostBankMs:s.boostBankMs,jobs,
        completed,unseen:completed.filter(r=>!r.seen).length};
    }
    constructor(host,world,state){this.host=host;this.world=world;this.state=state;this.opened=false;this.rows=new Map();this.completionRows=new Map();this.install();this.bind();this.timer=setInterval(()=>this.render(),500);this.render()}
    install(){
      if(document.getElementById('p1ConstructionFab'))return;
      const style=document.createElement('style');style.textContent=`
        .p1-construction-fab{position:absolute;right:12px;top:54px;z-index:72;min-height:44px;border:1px solid #8c7440;border-radius:999px;padding:8px 12px;background:#2a2418eF;color:#ffe4a3;font:800 12px system-ui;box-shadow:0 5px 18px #0007}
        .p1-construction-panel{box-sizing:border-box;position:absolute;right:8px;top:102px;z-index:125;width:min(340px,calc(100% - 16px));max-height:min(430px,calc(100% - 110px),var(--construction-visible-height,430px));display:flex;flex-direction:column;overflow:hidden;background:#111c24f8;border:1px solid #76633e;border-radius:14px;padding:10px;color:#edf5f3;box-shadow:0 14px 35px #000a}
        .p1-construction-panel.hidden{display:none}
        .p1-construction-head{display:flex;flex:none;align-items:center;justify-content:space-between;gap:8px;padding-bottom:7px;border-bottom:1px solid #344a54}
        .p1-construction-head h3{margin:0;font:800 15px/1.2 system-ui}
        .p1-construction-summary{font:12px/1.3 system-ui;color:#c5d5d5;margin-top:3px}
        .p1-construction-head button,.p1-construction-actions button{min-width:44px;min-height:44px;border:1px solid #536976;border-radius:9px;background:#293944;color:#fff;font:750 13px/1.2 system-ui;touch-action:manipulation}
        .p1-construction-head button{flex:none}
        .p1-construction-body{min-height:0;overflow:auto;overscroll-behavior:contain}
        .p1-construction-job{margin-top:8px;padding:8px;background:#182731;border:1px solid #344a54;border-radius:10px}
        .p1-construction-job.queued{border-color:#887747}
        .p1-construction-row{display:flex;justify-content:space-between;gap:8px;font:14px/1.3 system-ui;color:#e8f1ee}
        .p1-construction-row span{color:#d3e4dd;font-weight:750;text-align:right}
        .p1-construction-detail{margin-top:4px;font:13px/1.35 system-ui;color:#d3e1df}
        .p1-construction-bar{height:7px;margin-top:6px;border-radius:99px;overflow:hidden;background:#314047}
        .p1-construction-fill{height:100%;background:#e7bd55}
        .p1-construction-actions{display:flex;gap:7px;margin-top:7px}
        .p1-construction-actions button{flex:1;min-width:44px}
        .p1-construction-actions .p1-boost{background:#70c98d;color:#102219;border-color:#70c98d}
        .p1-construction-actions .p1-boost:disabled{background:#344752;color:#bdcbce;border-color:#536976}
        .p1-construction-actions button[hidden],.p1-construction-bar[hidden],.p1-construction-empty[hidden]{display:none}
        .p1-construction-fab[data-completed-unseen]:not([data-completed-unseen="0"]){border-color:#83d49a;color:#dbf8df}
        .p1-construction-recent{margin-top:10px;padding-top:8px;border-top:1px solid #344a54}
        .p1-construction-recent[hidden]{display:none}
        .p1-construction-recent h4{margin:0 0 3px;font:800 14px/1.3 system-ui;color:#d5f1dc}
        .p1-construction-completion{margin-top:7px;padding:8px;background:#183329;border:1px solid #548a6a;border-radius:10px}
        .p1-construction-completion[data-seen="true"]{background:#182731;border-color:#344a54}
        .p1-construction-completion .p1-construction-row span{color:#b9e9c8}
        .p1-construction-completion [data-completion-seen]:disabled{opacity:.6}
        .p1-construction-empty,.p1-construction-note{padding:8px 2px;color:#c6d4d3;font:13px/1.35 system-ui}
        .p1-construction-panel button:focus-visible,.p1-construction-fab:focus-visible{outline:2px solid #ffe5a1;outline-offset:-2px}
        @media(max-width:899px){
          .p1-construction-fab{right:9px;top:48px}
          .p1-construction-panel{top:var(--construction-visible-top,8px);max-height:min(430px,calc(100% - 16px),var(--construction-visible-height,430px))}
        }
      `;document.head.appendChild(style);
      this.host.style.position='relative';
      const fab=el('button','p1-construction-fab');fab.id='p1ConstructionFab';fab.type='button';
      fab.setAttribute('aria-controls','p1ConstructionPanel');fab.setAttribute('aria-expanded','false');
      fab.onclick=()=>this.opened?this.close({focus:true}):this.open();this.host.appendChild(fab);this.fab=fab;
      const panel=el('section','p1-construction-panel hidden');panel.id='p1ConstructionPanel';panel.setAttribute('aria-labelledby','p1ConstructionHeading');
      const head=el('header','p1-construction-head'),info=el('div'),heading=el('h3','','Construction crew'),summary=el('div','p1-construction-summary');
      heading.id='p1ConstructionHeading';info.append(heading,summary);
      const close=el('button','','Close');close.type='button';close.onclick=()=>this.close({focus:true});head.append(info,close);
      const body=el('div','p1-construction-body'),list=el('div','p1-construction-list'),empty=el('p','p1-construction-empty','No active or queued projects. Place a building to start construction.');
      const note=el('p','p1-construction-note','Queued sites reserve their footprint. They start in order as builders become available. Solving coding challenges earns optional build boosts.');
      const recent=el('section','p1-construction-recent'),recentTitle=el('h4','','Recent completions'),recentList=el('div');
      recentTitle.id='p1ConstructionRecentHeading';recent.setAttribute('aria-labelledby',recentTitle.id);recent.hidden=true;
      recent.append(recentTitle,recentList);this.recent=recent;this.recentList=recentList;
      body.append(list,empty,recent,note);panel.append(head,body);this.host.appendChild(panel);
      this.panel=panel;this.summary=summary;this.list=list;this.empty=empty;this.closeButton=close;
      panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.close({focus:true})}});
      const fit=()=>this.fit();window.addEventListener('resize',fit,{passive:true});
      window.visualViewport?.addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('scroll',fit,{passive:true});
      if(window.ResizeObserver)new ResizeObserver(fit).observe(this.host);
    }
    fit(){
      if(!this.opened||!this.panel)return;
      if(!window.matchMedia('(max-width:899px)').matches){this.panel.style.removeProperty('--construction-visible-height');this.panel.style.removeProperty('--construction-visible-top');return}
      const host=this.host.getBoundingClientRect(),v=window.visualViewport,viewTop=v?.offsetTop||0,viewBottom=viewTop+(v?.height||innerHeight),
        tab=document.querySelector('#codeopolisIonicShell ion-tab-bar')?.getBoundingClientRect();
      if(host.height<=0)return;
      const top=Math.max(host.top,viewTop)+8,bottom=Math.min(host.bottom,viewBottom,tab?.height&&tab.top>0?tab.top:viewBottom)-8;
      this.panel.style.setProperty('--construction-visible-top',Math.ceil(top-host.top)+'px');
      this.panel.style.setProperty('--construction-visible-height',Math.max(0,Math.floor(bottom-top))+'px');
    }
    bind(){
      for(const evt of ['world:construction-queued','world:construction-started','world:construction-complete','world:construction-boost-earned','world:construction-boost-applied','world:construction-cancelled','world:building-unplaced','world:building-demolished','world:relocation-finished','world:city-restored'])C.events.on?.(evt,()=>this.render());
      C.events.on?.('world:tool',()=>{if(this.world.world.tool?.mode!=='inspect'&&this.opened)this.close()});
      C.events.on?.('world:selected',()=>{if(this.opened)this.close()});
    }
    open(){
      if(this.world.world.tool?.mode!=='inspect')return;
      C.phaserCity?.catalog?.close?.();C.phaserCity?.manager?.close?.();C.phaserCity?.services?.close?.();
      this.opened=true;this.render();this.fit();this.closeButton?.focus({preventScroll:true});
    }
    close({focus=false}={}){this.opened=false;this.render();if(focus&&this.fab?.getClientRects().length)this.fab.focus({preventScroll:true})}
    matchesPlot(mark){const t=this.world.tile(mark.x,mark.y);return !!t&&t.buildingId===mark.id&&t.placedAt===mark.placedAt}
    matchesJob(mark,status){const j=this.world.constructionJobAt?.(mark.x,mark.y);return this.matchesPlot(mark)&&j?.id===mark.id&&j.enqueuedAt===mark.placedAt&&j.status===status}
    review(mark){
      if(this.world.world.tool?.mode!=='inspect'||!this.matchesPlot(mark))return false;
      this.close();
      // More owns the foreground while expanded (ordinary inspector is
      // intentionally below it and the resource HUD). Transfer ownership
      // through the existing dock toggle before opening the exact inspector.
      this.host?.querySelector?.('.hud-dock-open .hud-dock-more')?.click();
      this.world.select(mark.x,mark.y);return true;
    }
    liveCompletion(mark){
      return this.world.recentConstructionCompletions?.().find(r=>r.id===mark?.id&&r.x===mark.x&&r.y===mark.y
        &&r.placedAt===mark.placedAt&&r.completedAt===mark.completedAt)||null;
    }
    lookAtCompletion(mark){
      const row=this.liveCompletion(mark);
      if(!row||!this.review(row)){this.render();return false}
      C.get?.('Phase44MobileCamera')?.focusSelection?.();return true;
    }
    seeCompletion(mark){
      if(this.world.world.tool?.mode!=='inspect'||!this.liveCompletion(mark))return false;
      const changed=this.world.markConstructionCompletionSeen?.(mark)||false;this.render();return changed;
    }
    makeCompletion(row){
      const root=el('article','p1-construction-completion'),line=el('div','p1-construction-row'),
        name=el('b'),status=el('span'),detail=el('div','p1-construction-detail'),actions=el('div','p1-construction-actions'),
        look=el('button','','Look at building'),seen=el('button','','Mark seen');
      look.type=seen.type='button';look.dataset.completionLook='';seen.dataset.completionSeen='';
      const item={root,name,status,detail,look,seen,mark:row};
      // Immutable plot and completion key: replacing/moving the model between
      // pointerdown and click may remove the card; it cannot retarget it.
      look.onclick=()=>this.lookAtCompletion(item.mark);seen.onclick=()=>this.seeCompletion(item.mark);
      line.append(name,status);actions.append(look,seen);root.append(line,detail,actions);return item;
    }
    updateCompletion(item,row){
      item.mark=row;const {root,name,status,detail,look,seen}=item;
      root.dataset.completedProject=row.id;root.dataset.completionX=row.x;root.dataset.completionY=row.y;
      root.dataset.completionPlacedAt=row.placedAt;root.dataset.completedAt=row.completedAt;root.dataset.seen=String(row.seen);
      text(name,row.name);text(status,row.seen?'Complete':'✓ New');text(detail,'Construction complete · Plot '+row.x+', '+row.y);
      look.setAttribute('aria-label',`Look at ${row.name} at plot ${row.x}, ${row.y}`);
      seen.setAttribute('aria-label',row.seen?`Seen completion at plot ${row.x}, ${row.y}`:`Mark ${row.name} at plot ${row.x}, ${row.y} seen`);
      text(seen,row.seen?'Seen':'Mark seen');seen.disabled=row.seen;
    }
    boost(mark){
      // A completed/replaced job may disappear between a press and click.
      // Never spend a stale boost on the next project or a different plot.
      if(!this.matchesJob(mark,'active')){this.render();return}
      const r=this.world.applyConstructionBoost?.(5000,mark.x,mark.y);
      if(!r?.ok){C.phaserCity?.catalog?.notify?.(`⚠️ ${r?.reason||'Boost unavailable'}`);return}
      try{typeof persist==='function'&&persist(false)}catch{}C.phaserCity?.catalog?.notify?.(`⚡ Build accelerated by ${Math.round(r.ms/1000)}s`);this.render()
    }
    makeRow(j){
      const root=el('article','p1-construction-job'),row=el('div','p1-construction-row'),name=el('b'),status=el('span'),detail=el('div','p1-construction-detail'),
        bar=el('div','p1-construction-bar'),fill=el('div','p1-construction-fill'),actions=el('div','p1-construction-actions'),
        review=el('button','p1-construction-review','Review plot'),boost=el('button','p1-boost','Use 5s boost');
      review.type=boost.type='button';
      const data={root,name,status,detail,bar,fill,review,boost,mark:j};
      review.onclick=()=>this.review(data.mark);boost.onclick=()=>this.boost(data.mark);
      bar.append(fill);row.append(name,status);actions.append(review,boost);root.append(row,detail,bar,actions);
      return data;
    }
    updateRow(r,j,m){
      r.mark=j;const active=j.status==='active';
      r.root.classList.toggle('queued',!active);r.root.dataset.constructionStatus=j.status;
      r.root.dataset.buildingId=j.id;r.root.dataset.x=j.x;r.root.dataset.y=j.y;r.root.dataset.placedAt=j.placedAt;
      text(r.name,j.name);text(r.status,active?'Building':`Queue ${j.position}`);
      text(r.detail,active?`Plot ${j.x}, ${j.y} · ${fmt(j.remainingMs)} remaining`:`Plot ${j.x}, ${j.y} · Waiting for a builder`);
      r.bar.hidden=!active;r.fill.style.width=Math.round(j.progress*100)+'%';
      r.review.setAttribute('aria-label',`Review ${j.name} at plot ${j.x}, ${j.y}`);
      r.boost.hidden=!active;r.boost.disabled=!active||m.boostBankMs<=0;
    }
    render(){
      if(!this.fab||!this.panel||this.rendering)return;
      this.rendering=true;
      try{
        const now=Date.now(),s=this.world.constructionSummary?.(now)||{builders:1,active:[],queued:[],total:0,boostBankMs:0},m=ConstructionQueueUI.model(this.world,s,now);
        text(this.fab,`🏗️ Crew ${m.busy}/${m.builders}${m.waiting?` · +${m.waiting}`:''}${m.unseen?` · ✓ ${m.unseen}`:''}`);
        const unseen=String(m.unseen);if(this.fab.dataset.completedUnseen!==unseen)this.fab.dataset.completedUnseen=unseen;
        this.fab.setAttribute('aria-label',`Construction crew: ${m.busy} of ${m.builders} builders busy, ${m.waiting} waiting${m.unseen?', '+m.unseen+' new construction completion'+(m.unseen===1?'':'s'):''}`);
        this.fab.setAttribute('aria-expanded',String(this.opened));this.panel.classList.toggle('hidden',!this.opened);
        if(!this.opened)return;
        text(this.summary,`${m.busy} of ${m.builders} builders busy · ${m.waiting} waiting · ${fmt(m.boostBankMs)} boost bank`);
        const keys=new Set(m.jobs.map(j=>j.key));let lostFocus=false;
        for(const [key,r] of this.rows)if(!keys.has(key)){
          lostFocus ||= r.root.contains(document.activeElement);r.root.remove();this.rows.delete(key)
        }
        for(const [index,j] of m.jobs.entries()){
          let r=this.rows.get(j.key);if(!r){r=this.makeRow(j);this.rows.set(j.key,r)}
          this.updateRow(r,j,m);
          // Keep matching controls attached through active countdown ticks
          // and queued→active transitions. Reorder only when needed.
          if(this.list.children[index]!==r.root)this.list.insertBefore(r.root,this.list.children[index]||null);
        }
        const completionKeys=new Set(m.completed.map(r=>r.key));
        for(const [k,r] of this.completionRows)if(!completionKeys.has(k)){
          lostFocus ||= r.root.contains(document.activeElement);r.root.remove();this.completionRows.delete(k);
        }
        for(const [index,row] of m.completed.entries()){
          let item=this.completionRows.get(row.key);if(!item){item=this.makeCompletion(row);this.completionRows.set(row.key,item)}
          this.updateCompletion(item,row);
          if(this.recentList.children[index]!==item.root)this.recentList.insertBefore(item.root,this.recentList.children[index]||null);
        }
        this.recent.hidden=!m.completed.length;
        this.empty.hidden=m.jobs.length>0;if(lostFocus)this.closeButton.focus({preventScroll:true});
        if(this.world.updateConstruction?.(now)){try{typeof persist==='function'&&persist(false)}catch{}}
      }finally{this.rendering=false}
    }
  }
  C.ConstructionQueueUI=ConstructionQueueUI;
})(window.Codeopolis);
