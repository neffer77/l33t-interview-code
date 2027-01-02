(function(C){
  'use strict';
  const ALERTS=new Set(['shortage','disconnected','budget']);
  class CityEconomyUI{
    constructor(host,world,state){
      this.host=host;this.world=world;this.state=state;this.open=false;
      this.mount();this.bind();this.render();
    }
    mount(){
      const st=document.createElement('style');
      st.textContent=`
        .r9ef{position:absolute;right:10px;bottom:216px;z-index:75;border:0;border-radius:999px;padding:11px 15px;background:#8b6a3f;color:#fff;font-weight:900;min-height:44px}
        .r9ef.alert{background:#a04b3f}
        /* This replaces one painted shortage label only when it fits on
           free map canvas. No permanent new dock slot or modal. */
        .r9-map-shortage{position:absolute;z-index:68;min-width:44px;min-height:44px;width:max-content;max-width:170px;
          box-sizing:border-box;padding:5px 8px;background:#743b2c;color:#fff4df;
          border:1px solid #ffd4a1;border-radius:9px;font:800 13px/1.2 system-ui;
          text-align:center;white-space:normal;touch-action:manipulation;cursor:pointer}
        .r9-map-shortage[hidden],
        .phaser-city-host.hud-map-clear>.r9-map-shortage,
        .phaser-city-host:has(>.p1-road-hud.show)>.r9-map-shortage,
        .phaser-city-host:has(>#p1BuildingManager:not(.hidden))>.r9-map-shortage,
        .phaser-city-host:has(>#p1BuildingCatalog:not(.hidden))>.r9-map-shortage,
        .phaser-city-host:has(>.r9ep.show)>.r9-map-shortage,
        .phaser-city-host:has(>.r13-campaign-panel.show)>.r9-map-shortage{display:none!important}
        .r9-map-shortage:focus-visible{outline:2px solid #fff2b6;outline-offset:2px}
        .r9row[data-r9-review]{border-color:#ffd4a1}
        .r9row[data-r9-review] strong:focus-visible{outline:2px solid #ffe49c;outline-offset:2px}
        .r9ep{position:absolute;left:8px;right:8px;bottom:8px;z-index:99;display:none;max-height:76%;
          overflow:hidden;background:#101d24f7;border:1px solid #6f806f;border-radius:14px;padding:10px;
          color:#eef6ed;font:13px/1.35 system-ui;box-sizing:border-box;box-shadow:0 9px 30px #000a}
        .r9ep.show{display:flex;flex-direction:column;animation:r9Enter 140ms ease-out both}
        @keyframes r9Enter{from{opacity:.84}to{opacity:1}}
        @media(prefers-reduced-motion:reduce){.r9ep.show{animation:none}}
        .r9eh{display:flex;justify-content:space-between;gap:8px;flex:none;border-bottom:1px solid #39504d;padding-bottom:7px}
        .r9eh h2{font-size:16px;line-height:1.2;margin:0 0 3px;color:#f3faf4}
        .r9eh [data-b]{font-size:12px;color:#c2d5cf}
        .r9body{overflow:auto;min-height:0;overscroll-behavior:contain;scroll-padding:4px}
        .r9ep button{border:0;border-radius:8px;background:#30433c;color:#fff;font-weight:850;min-height:44px;padding:6px 10px;touch-action:manipulation}
        .r9eh button{flex:none;min-width:44px}
        .r9ep button:focus-visible{outline:2px solid #ffe49c;outline-offset:-2px}
        .r9stock{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:8px 0}
        .r9stock div,.r9row{background:#1b2929;border:1px solid #35504b;border-radius:9px;padding:8px}
        .r9stock div{display:grid;gap:2px}.r9stock b{font-size:16px;color:#e7f7ea}
        .r9row{display:grid;gap:4px;margin-top:6px}.r9row.bad{border-color:#c78955}
        .r9status{font-weight:750;color:#c0e8cc}.r9row[data-r9-supply-state=plot-paused] .r9status{color:#d2d5e5}.r9row.bad .r9status,.r9row[data-r9-output-limited] .r9status{color:#ffd4a1}
        .r9row button{justify-self:start;background:#f2d292;color:#2b2418;min-width:44px}
        .r9row [data-r9-earn]{background:#f0c95a;color:#17222a}
        .r9row [data-r9-inspect],.r9row [data-r9-pause]{background:#30433c;color:#eef6ed}
        .r9source{font-size:12px;line-height:1.35;color:#d6e9df;overflow-wrap:anywhere}
        .r9row [data-r9-source]{background:#30433c;color:#eef6ed;max-width:100%;white-space:normal;overflow-wrap:anywhere}
        .r9job{font-size:13px;line-height:1.35;color:#d6e9df}
        .r9actions{display:flex;gap:6px;flex-wrap:wrap}
        .r9message{margin:6px 0;color:#ffd4a1;font-size:13px}
        .r9message[hidden]{display:none}
        .r9recipe{color:#c4dcd4;font-size:12px}
        .r9ctl{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}
        .r9note{color:#abc6b8;margin:8px 0 2px}
        @media(max-width:600px){.r9stock{grid-template-columns:repeat(2,minmax(0,1fr))}.r9actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.r9actions button{width:100%;white-space:normal;overflow-wrap:anywhere}.r9actions button:only-child{grid-column:1/-1}}
      `;
      document.head.appendChild(st);
      this.fab=document.createElement('button');this.fab.type='button';this.fab.className='r9ef';
      this.fab.setAttribute('aria-controls','r9Economy');this.fab.onclick=()=>this.open?this.closePanel():this.openPanel();
      this.host.appendChild(this.fab);
      this.panel=document.createElement('section');this.panel.id='r9Economy';this.panel.className='r9ep';
      this.panel.setAttribute('aria-labelledby','r9EconomyTitle');
      this.panel.innerHTML='<header class="r9eh"><div><h2 id="r9EconomyTitle">📦 City economy &amp; supply chains</h2><div data-b></div></div><button type="button" data-x>Done</button></header><div class="r9body"><p class="r9message" role="status" data-r9-message hidden></p><div class="r9stock"></div><div class="r9chain"></div><div class="r9ctl"><button type="button" data-run></button><button type="button" data-flow></button></div><p class="r9note">Map workshop lights: bright means ready with storage room; dim means waiting. Only a real +resource receipt means supplies were stored.</p><p class="r9note">Coding imports: Arrays/Strings → Materials · Hash/Structures → Trade · Trees/Graphs/Search → Research · DP/Optimization → Compute · Systems → Infrastructure · Reliability/Security → Stability.</p></div>';
      this.panel.querySelector('[data-x]').onclick=()=>this.closePanel();
      this.panel.querySelector('[data-run]').onclick=()=>{const d=C.CitySupplyModel.ensure(this.state);C.CitySupplyRuntime.setEnabled(this.state,!d.enabled);this.render()};
      this.panel.querySelector('[data-flow]').onclick=()=>{const d=C.CitySupplyModel.ensure(this.state);C.CitySupplyRuntime.setOverlay(this.state,!d.overlay);C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.();this.render()};
      this.panel.addEventListener('pointerdown',e=>{if(e.target.closest?.('[data-r9-pause],[data-r9-source]'))this.pausePress={id:e.pointerId}},true);
      const release=e=>{const press=this.pausePress;if(press?.id!==e.pointerId)return;setTimeout(()=>{if(this.pausePress!==press)return;this.pausePress=null;if(this.pauseRenderPending){this.pauseRenderPending=false;this.render()}},250)};
      window.addEventListener('pointerup',release,true);window.addEventListener('pointercancel',release,true);
      window.addEventListener('blur',()=>{this.pausePress=null;if(this.pauseRenderPending){this.pauseRenderPending=false;this.render()}});
      this.panel.addEventListener('keydown',event=>{if(event.key==='Escape'&&this.open){event.preventDefault();event.stopPropagation();this.closePanel()}});
      this.host.appendChild(this.panel);
    }
    openPanel({reviewKey=null}={}){
      if(this.open)return;this.reviewKey=reviewKey;
      C.phaserCity?.manager?.close?.();this.open=true;this.message='';this.render();
      this.panel.querySelector('.r9body').scrollTop=0;
      if(!this.focusReview(reviewKey))this.panel.querySelector('[data-x]').focus({preventScroll:true});
    }
    focusReview(key){
      const body=this.panel.querySelector('.r9body'),row=key&&[...body.querySelectorAll('[data-r9-plot]')].find(r=>r.dataset.r9Plot===key);
      if(!row)return false;
      body.scrollTop+=row.getBoundingClientRect().top-body.getBoundingClientRect().top;
      row.querySelector('strong')?.focus({preventScroll:true});return true;
    }
    closePanel(restoreFocus=true){
      this.open=false;this.reviewKey=null;this.render();
      if(restoreFocus){
        const target=this.fab?.getClientRects?.().length?this.fab:this.host?.querySelector('.hud-dock-more');
        target?.focus?.({preventScroll:true});
      }
    }
    bind(){
      for(const e of ['economy:updated','economy:cycle','economy:building-produced','economy:enabled','economy:overlay','economy:plot-paused','learning:resource-earned','learning:resources-spent','world:building-placed','world:building-unplaced','world:building-demolished','world:relocation-finished','world:city-restored','world:road-changed','world:tool','campaign:mission-started','campaign:mission-complete','campaign:ready','challenge:solved'])
        C.events?.on?.(e,()=>this.render());
    }
    fmt(items){
      const d=C.ConceptResources?.RESOURCE_DEFS||{};
      return Object.entries(items||{}).filter(([,n])=>n>0).map(([id,n])=>n+' '+(d[id]?.name||id)).join(' · ')||'None';
    }
    issueKey(issue){return [issue.id,issue.x,issue.y,issue.placedAt].join(':')}
    currentShortage(issue){
      const w=this.world;
      if((w.world?.tool?.mode||'inspect')!=='inspect'||!Number.isFinite(issue?.placedAt))return null;
      const building=w.placedBuildings?.().find(b=>b.id===issue.id&&b.x===issue.x&&b.y===issue.y&&b.tile?.placedAt===issue.placedAt);
      if(!building||(typeof w.constructionProgress==='function'&&w.constructionProgress(building.tile)<1))return null;
      const row=w.buildingSupplyStatus?.(issue.x,issue.y)||C.CitySupplyModel?.status?.(this.state,w,issue.x,issue.y);
      if(row?.state!=='shortage'||!Object.values(row.missing||{}).some(n=>n>0))return null;
      return {...row,placedAt:issue.placedAt};
    }
    reviewShortage(issue){
      if(this.open||!this.currentShortage(issue))return false;
      this.openPanel({reviewKey:this.issueKey(issue)});
      return true;
    }
    // The shortage row already supplies an eligible coding route. This
    // independent production route exposes the actual local recipe chain.
    // No inference from district labels, and no promise of a full grant.
    sourceFor(row,model){
      if(row?.state!=='shortage'||!Number.isFinite(row.placedAt))return null;
      const recipes=C.CitySupplyModel.RECIPES,order=C.CitySupplyModel.ORDER,
        resource=Object.keys(row.missing||{}).find(id=>row.missing[id]>0&&order.some(k=>(recipes[k]?.outputs?.[id]||0)>0));
      if(!resource)return null;
      const ids=order.filter(id=>(recipes[id]?.outputs?.[resource]||0)>0);
      const rank=r=>r.state==='running'||r.state==='waiting'?(r.outputStorage||[]).some(v=>v.id===resource&&v.fits<=0)?2:0:
        r.state==='construction'?3:1;
      const candidates=model.filter(r=>ids.includes(r.id)&&Number.isFinite(r.placedAt)).sort((a,b)=>rank(a)-rank(b)||order.indexOf(a.id)-order.indexOf(b.id)||a.y-b.y||a.x-b.x);
      const r=candidates[0];
      if(r)return {kind:'plot',resource,id:r.id,name:r.name,x:r.x,y:r.y,placedAt:r.placedAt,state:r.state,
        quantity:recipes[r.id].outputs[resource],storage:C.CitySupplyModel.outputStorageWarning(r)||null};
      // A legacy row without a provable identity is still a placed source.
      // Never claim it is unbuilt or route a click to an unverified plot.
      if(model.some(r=>ids.includes(r.id)))return null;
      const id=ids[0],name=this.world.buildingDef?.(id)?.name||id;
      return {kind:'catalog',resource,id,name,quantity:recipes[id].outputs[resource]};
    }
    sourceOffer(issue){
      if(!this.open)return null;
      const row=this.currentShortage(issue);if(!row)return null;
      const plots=this.world.placedBuildings?.()||[],model=(C.CitySupplyRuntime.summary(this.state,this.world).rows||[]).map(r=>({...r,
        placedAt:plots.find(b=>b.id===r.id&&b.x===r.x&&b.y===r.y)?.tile?.placedAt??null}));
      return this.sourceFor(row,model);
    }
    sourceKey(source){return source&&JSON.stringify([source.kind,source.resource,source.id,source.x,source.y,source.placedAt])}
    sourceText(source){
      const resource=C.ConceptResources?.RESOURCE_DEFS?.[source.resource]?.name||source.resource;
      if(source.kind==='catalog')return 'Local '+resource+' source: '+source.name+' · not placed. Recipe up to '+source.quantity+' '+resource+' per eligible cycle.';
      const status={running:'Ready for recipe cycle',waiting:'Waiting for next cycle',shortage:'Needs recipe inputs',disconnected:'No road connection',
        budget:'Needs Coins',paused:'Economy paused','plot-paused':'Recipe paused',construction:'Not commissioned'}[source.state]||'Review current production';
      return 'Local '+resource+' source: '+source.name+' · tile '+source.x+', '+source.y+' · '+status+(source.storage?' · '+source.storage:'')+'. Recipe up to '+source.quantity+' '+resource+' per eligible cycle.';
    }
    reviewSource(issue,expected){
      const current=this.sourceOffer(issue);
      if(!current||this.sourceKey(current)!==this.sourceKey(expected)){this.message='Supply needs or source changed. Review this row again.';this.render();return false}
      if(current.kind==='plot'){
        // Intentional own-panel review occurs after the native press is
        // validated. Do not leave a deferred row redraw behind this action.
        this.pausePress=null;this.pauseRenderPending=false;
        this.message='';this.reviewKey=this.issueKey(current);this.render();
        return this.focusReview(this.reviewKey);
      }
      const catalog=C.phaserCity?.catalog;if(!catalog?.open)return false;
      this.pausePress=null;this.pauseRenderPending=false;
      this.closePanel(false);this.host?.querySelector('.hud-dock-open > .hud-dock-more')?.click();
      catalog.open(null,{reviewId:current.id});return true;
    }
    supplyOffer(issue){
      const w=this.world;
      if(!this.open||(w.world?.tool?.mode||'inspect')!=='inspect'||!Number.isFinite(issue?.placedAt))return null;
      // The shared exact-plot offer checks real operating shortage, placed
      // identity, fresh editor-eligible problem, reward type and active job.
      return C.InterviewCityCampaign?.plotSupplyOffer?.(this.state,w,issue)||null;
    }
    startSupplyIssue(issue,expectedChallengeId){
      const campaign=C.InterviewCityCampaign,offer=this.supplyOffer(issue);
      if(!expectedChallengeId||offer?.challenge?.id!==expectedChallengeId||!offer.need||typeof campaign?.start!=='function'){
        this.message='Supply needs or the suggested job changed. Review this row again.';this.render();return false;
      }
      // The generic campaign launch owns origin selection, editor transfer,
      // saved draft and exact receipt. No camera movement or selection before
      // validation, no debit or reward just for starting from this row.
      const result=campaign.start(this.state,this.world,offer.need,{expectedChallengeId});
      if(!result?.ok){this.message=result?.reason||'That supply job is unavailable.';this.render();return false}
      this.message='';this.closePanel(false);
      this.host?.querySelector('.hud-dock-open > .hud-dock-more')?.click();
      return true;
    }
    inspectIssue(issue){
      const w=this.world;
      if(!this.open||(w.world?.tool?.mode||'inspect')!=='inspect'||!Number.isFinite(issue?.placedAt)||typeof w.select!=='function')return false;
      const building=w.placedBuildings?.().find(b=>b.id===issue.id&&b.x===issue.x&&b.y===issue.y&&b.tile?.placedAt===issue.placedAt);
      const row=C.CitySupplyRuntime.summary(this.state,w).rows?.find(r=>r.id===issue.id&&r.x===issue.x&&r.y===issue.y);
      if(!building||!ALERTS.has(row?.state)&&!row?.plotPaused){this.render();return false}
      this.closePanel(false);
      // The expanded tools tray should not cover the selected inspector.
      // Use its existing toggle so measured dock height and accessibility sync.
      this.host?.querySelector('.hud-dock-open > .hud-dock-more')?.click();
      w.select(issue.x,issue.y);
      C.get?.('Phase44MobileCamera')?.focusSelection?.();
      const title=C.phaserCity?.manager?.el?.querySelector('.p1-manager-title');
      if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
      return true;
    }
    render(){
      if(!C.CitySupplyRuntime||!C.CitySupplyModel)return;
      const s=C.CitySupplyRuntime.summary(this.state,this.world),defs=C.ConceptResources?.RESOURCE_DEFS||{},
        rows=s.rows||[],budgetBlocked=(s.rows||[]).filter(r=>r.state==='budget').length,
        bad=(Number(s.shortage)||0)+(Number(s.disconnected)||0)+budgetBlocked;
      this.panel.classList.toggle('show',this.open);this.fab.classList.toggle('alert',bad>0);
      this.fab.setAttribute('aria-expanded',String(this.open));
      const firstShort=rows.find(r=>r.state==='shortage'&&Object.values(r.missing||{}).some(n=>n>0));
      const named=firstShort&&Object.fromEntries(Object.entries(firstShort.missing).filter(([,n])=>n>0).slice(0,1));
      const fabText=bad?'⚠️ Economy '+bad+(named?' · '+this.fmt(named):''):'📦 Economy';
      if(this.fab.textContent!==fabText)this.fab.textContent=fabText;
      this.panel.querySelector('[data-b]').textContent='Coins '+Math.round(Number(this.state.money)||0)
        +' · taxes +'+s.taxForecast+' · net '+(s.budget.net>=0?'+':'')+s.budget.net;
      const stock=this.panel.querySelector('.r9stock');
      const stockKey=JSON.stringify(s.balances);
      if(stockKey!==this._stockKey){
        this._stockKey=stockKey;stock.replaceChildren(...Object.entries(defs).map(([id,d])=>{
          const cell=document.createElement('div'),label=document.createElement('span'),value=document.createElement('b');
          label.textContent=d.icon+' '+d.name;value.textContent=String(s.balances[id]||0);cell.append(label,value);return cell;
        }));
      }
      const plots=this.world.placedBuildings?.()||[],model=rows.map(r=>({...r,
        placedAt:plots.find(b=>b.id===r.id&&b.x===r.x&&b.y===r.y)?.tile?.placedAt??null}));
      const offers=new Map(model.filter(r=>r.state==='shortage').map(r=>[this.issueKey(r),this.supplyOffer(r)]));
      const sources=new Map(model.filter(r=>r.state==='shortage').map(r=>[this.issueKey(r),this.sourceFor(r,model)]));
      const key=JSON.stringify([this.reviewKey,model.map(r=>{const offer=offers.get(this.issueKey(r));return [r.id,r.x,r.y,r.placedAt,r.name,r.state,r.constructionStatus,r.canPause,r.plotPaused,r.recipe,r.missing,r.budgetShort,C.CitySupplyModel.outputStorageWarning(r),
        offer?.challenge?.id,offer?.resource,offer?.blockedByActive,!!this.state.interviewCityCampaign?.active,sources.get(this.issueKey(r))]})]);
      const chain=this.panel.querySelector('.r9chain');
      if(key!==this._rowKey&&this.pausePress!=null)this.pauseRenderPending=true;
      else if(key!==this._rowKey){
        const active=chain.contains(document.activeElement)?document.activeElement:null;
        const focused=active?.dataset?.r9Inspect||active?.dataset?.r9Earn||active?.dataset?.r9Pause||active?.dataset?.r9Source||null,
          focusKind=active?.dataset?.r9Earn?'r9Earn':active?.dataset?.r9Pause?'r9Pause':active?.dataset?.r9Source?'r9Source':'r9Inspect';
        this._rowKey=key;const children=model.map(r=>{
          const row=document.createElement('div'),title=document.createElement('strong'),recipe=document.createElement('div'),status=document.createElement('div');
          const alert=ALERTS.has(r.state);
          row.className='r9row'+(alert?' bad':'');title.textContent=r.name;
          row.dataset.r9Plot=this.issueKey(r);row.dataset.r9SupplyState=r.state;
          if(this.reviewKey===row.dataset.r9Plot){row.dataset.r9Review='';title.tabIndex=-1}
          recipe.className='r9recipe';recipe.textContent='Inputs: '+this.fmt(r.recipe.inputs)+' → Produces: '+this.fmt(r.recipe.outputs);
          status.className='r9status';status.textContent=r.state==='shortage'?'Needs '+this.fmt(r.missing)
            :r.state==='disconnected'?'No road connection':r.state==='budget'?'Needs '+r.budgetShort+' Coins'
            :r.state==='construction'?(r.constructionStatus==='queued'?'Waiting for builder · Production starts after completion':'Under construction · Production starts after completion')
            :r.state==='plot-paused'?'Paused at this plot · Recipe uses no supplies':r.state==='paused'?(r.plotPaused?'Economy paused · This plot also paused':'Economy paused'):r.state==='waiting'?'Waiting for next cycle':'Flowing';
          const warning=C.CitySupplyModel.outputStorageWarning(r);
          if(warning){row.dataset.r9OutputLimited='';status.textContent=warning}
          row.append(title,recipe,status);
          const actions=document.createElement('div');actions.className='r9actions';
          const offer=offers.get(this.issueKey(r));
          if(offer){
            const info=document.createElement('div');info.className='r9job';
            if(offer.challenge){
              const resource=defs[offer.resource]?.name||offer.resource,job=offer.challenge;
              info.textContent='Suggested: '+(job.title||job.id)+' · earns '+resource;
              const earn=document.createElement('button');earn.type='button';
              earn.dataset.r9Earn=this.issueKey(r);earn.dataset.r9Challenge=job.id;
              earn.textContent=this.state.interviewCityCampaign?.active?'Resume '+resource+' job':'Earn '+resource;
              earn.onclick=()=>this.startSupplyIssue(r,job.id);actions.append(earn);
            }else info.textContent=offer.blockedByActive?'Finish your active city job first.':'No fresh matching coding job available right now.';
            row.append(info);
          }
          if((alert||r.plotPaused)&&Number.isFinite(r.placedAt)){
            const button=document.createElement('button');button.type='button';button.textContent='Inspect '+r.name;
            button.dataset.r9Inspect=this.issueKey(r);button.onclick=()=>this.inspectIssue(r);actions.append(button);
          }
          if(r.canPause&&Number.isFinite(r.placedAt)){
            const toggle=document.createElement('button');toggle.type='button';toggle.dataset.r9Pause=this.issueKey(r);
            toggle.textContent=r.plotPaused?'Resume recipe':'Pause recipe';
            toggle.setAttribute('aria-label',toggle.textContent+' at '+r.name+' plot '+r.x+', '+r.y);
            toggle.setAttribute('aria-pressed',String(r.plotPaused));
            toggle.onclick=()=>{if(!this.open||(this.world.world?.tool?.mode||'inspect')!=='inspect')return;
              const current=this.world.buildingSupplyStatus?.(r.x,r.y);
              if(current?.canPause&&current.plotPaused===r.plotPaused)C.CitySupplyModel.setPlotPaused(this.state,this.world,r,!r.plotPaused)};
            actions.append(toggle);
          }
          if(actions.childElementCount)row.append(actions);
          const source=sources.get(this.issueKey(r));
          if(source){
            const info=document.createElement('div'),review=document.createElement('button');
            info.className='r9source';info.textContent=this.sourceText(source);row.append(info);
            review.type='button';review.dataset.r9Source=this.issueKey(r);review.dataset.r9SourceKind=source.kind;
            review.dataset.r9SourceId=source.id;if(source.kind==='plot')review.dataset.r9SourcePlot=this.issueKey(source);
            review.textContent=source.kind==='plot'?'Review '+source.name+' source':'Review '+source.name;
            review.setAttribute('aria-label',review.textContent+' for '+(defs[source.resource]?.name||source.resource));
            review.onclick=()=>this.reviewSource(r,source);row.append(review);
          }
          return row;
        });
        if(!children.length){const row=document.createElement('div');row.className='r9row';row.textContent='Build production facilities to create a supply network.';children.push(row)}
        chain.replaceChildren(...children);
        if(focused&&document.activeElement===document.body){
          const button=[...chain.querySelectorAll('[data-r9-inspect],[data-r9-earn],[data-r9-pause],[data-r9-source]')].find(b=>b.dataset[focusKind]===focused);
          (button||this.panel.querySelector('[data-x]'))?.focus({preventScroll:true});
        }
      }
      const message=this.panel.querySelector('[data-r9-message]');
      if(message){message.textContent=this.message||'';message.hidden=!this.message}
      this.panel.querySelector('[data-run]').textContent=s.enabled?'⏸ Pause production':'▶ Resume production';
      this.panel.querySelector('[data-flow]').textContent=s.overlay?'👁 Flow overlay':'◌ Flow overlay';
    }
  }
  C.CityEconomyUI=CityEconomyUI;
})(window.Codeopolis);
