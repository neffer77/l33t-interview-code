(function(C){
  'use strict';
  // Quote the same economy cost the purchase consumes; starter supplies fund
  // the choice, but do not change that cost.
  function starterCostText(cost,owned){
    if(owned)return 'Already paid';
    const parts=[];
    if(cost.money)parts.push(`${cost.money} Coins`);
    for(const [id,n] of Object.entries(cost.resources||{})){
      if(n)parts.push(`${n} ${C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||id}`);
    }
    return parts.map(text=>`<span>${text}</span>`).join(' ')||'Free';
  }
  const escapeText=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  class BuildingCatalogUI{
    // Costs come from the actual purchase quote; owned inventory needs no
    // second debit. Coin deficits round upward to cents (passive income is fractional).
    static ordinaryQuote(row){
      const named=cost=>{
        const parts=[];
        if(cost.money)parts.push(`${Math.ceil(cost.money*100)/100} Coins`);
        for(const [id,n] of Object.entries(cost.resources||{}))if(n)
          parts.push(`${n} ${C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||id}`);
        return parts.join(' · ');
      };
      const status=row.locked?'Locked':row.owned?'Paid · Place':row.affordable?'Ready':'Need supplies';
      return {cost:row.owned?'Already paid · No second payment':named(row.economyCost||{money:row.def.cost})||'Free',
        missing:row.owned?'':named(row.missing||{}),status,
        action:row.locked?'Locked':row.owned?`Place owned ×${row.owned}`:row.affordable?'Build':'Need supplies'};
    }
    // Hash Market has independent purchase, research-wallet and lifetime
    // milestones. This presentation is derived from authoritative read-only
    // statuses, never substitutes one threshold for another or unlocks a gate.
    static marketAction(row){
      const ready=BuildingCatalogUI.ready(row),quote=BuildingCatalogUI.ordinaryQuote(row);
      return (row.owned?'Place owned ×'+row.owned:'Build')+(ready?'':' · '+quote.status);
    }
    static marketDecision(row,indexed,cityGate,earned={}){
      const ready=BuildingCatalogUI.ready(row),
        name=id=>C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||id,
        meter=(label,have,need,verb)=>({text:label+': '+have+' / '+need+
          (have<need?' · '+(need-have)+(verb==='wallet'?' more needed in wallet':' more to earn'):''),met:have>=need});
      const requirements=(indexed.requirements||[]).filter(r=>r.type!=='resource').map(r=>{
        if(r.type==='age')return {key:'age',text:'Age: '+r.have+' / '+r.need,met:r.met};
        if(r.type==='tech')return {key:r.id,text:C.TechnologyTree?.BY_ID?.[r.id]?.name||r.id,met:r.met};
        return {key:'mastery',text:'Data concepts at mastery '+r.level+'+: '+r.have+' / '+r.need,met:r.met};
      });
      const resource=indexed.requirements?.find(r=>r.type==='resource'),
        wallet=resource?(indexed.unlocked?{text:name(resource.id)+' in wallet: '+resource.have+' · Indexed Data already researched',met:true}:
          meter(name(resource.id)+' in wallet for Indexed Data',resource.have,resource.need,'wallet')):null;
      const rg=row.resourceGate,g=rg?.gate,lifetime=g?[
        {key:g.resourceId,...meter('Lifetime '+name(g.resourceId)+' earned',rg.earned,g.minEarned,'earn')},
        {key:'district',text:name(g.resourceId)+' district level: '+rg.districtLevel+' / '+g.minDistrictLevel,met:rg.districtLevel>=g.minDistrictLevel},
        ...Object.entries(g.support||{}).map(([id,need])=>({key:id,...meter('Lifetime '+name(id)+' earned',Number(earned[id])||0,need,'earn')}))
      ]:[];
      const action=BuildingCatalogUI.marketAction(row);
      return {action,ready,wallet,lifetime,requirements:indexed.unlocked?[]:requirements,
        indexed:'Concept Tech: Indexed Data · '+(indexed.unlocked?'Unlocked':indexed.researchable?'Ready to research':'Locked'),
        city:'City Research: Hash Infrastructure · '+(cityGate.unlocked?'Researched':
          cityGate.cost+' Research · '+cityGate.balance+' available'+(cityGate.missingPrerequisites?.length?' · Requires '+cityGate.missingPrerequisites.join(', '):''))};
    }
    // A bookmark for the next ordinary building, never a reservation,
    // a saved price, or a learning-job origin. Read the real current quote.
    static buildPlan(state,world){
      const id=state?.learningCity?.purchaseGoal?.buildingId;
      if(typeof id!=='string'||id==='camp'||!world?.buildingDef?.(id))return null;
      const row=C.BuildingRegistry?.status?.(world,state,id);
      if(!row?.def||row.def.id!==id)return null;
      return {id,name:row.def.name||id,row,quote:BuildingCatalogUI.ordinaryQuote(row)};
    }
    // A receipt is in-memory evidence for this accepted Python pass only.
    // It carries the exact goal object, not a saved entitlement or price.
    static goalQuote(plan){
      const row=plan.row,missing=row.owned?{}:row.missing||{};
      return {money:Math.ceil(Math.max(0,Number(missing.money)||0)*100)/100,
        resources:{...(missing.resources||{})},missingText:plan.quote.missing||'Nothing missing',
        status:plan.quote.status+(row.locked?' · '+row.locked:''),
        locked:!!row.locked,ready:BuildingCatalogUI.ready(row)};
    }
    static captureGoalProgress(state,world){
      const plan=BuildingCatalogUI.buildPlan(state,world);
      if(!plan||plan.row.owned||BuildingCatalogUI.ready(plan.row)||C.ManualConstructionLoop?.starterOffer?.(state,world)||C.ManualConstructionLoop?.unclaimedStarter?.(state,world))return null;
      return {owner:state.learningCity.purchaseGoal,id:plan.id,name:plan.name,...BuildingCatalogUI.goalQuote(plan)};
    }
    static currentGoalReceipt(state,world,receipt){
      if(!receipt?.owner||state?.learningCity?.purchaseGoal!==receipt.owner||C.ManualConstructionLoop?.starterOffer?.(state,world)||C.ManualConstructionLoop?.unclaimedStarter?.(state,world))return null;
      const plan=BuildingCatalogUI.buildPlan(state,world);
      return plan?.id===receipt.id?plan:null;
    }
    static goalProgress(state,world,before,payout={}){
      const plan=BuildingCatalogUI.currentGoalReceipt(state,world,before);
      if(!plan)return null;
      const positive=v=>Number.isFinite(v)&&v>0?v:0;
      const after=BuildingCatalogUI.goalQuote(plan),coins=positive(payout.coins),granted=positive(payout.granted),id=payout.resourceId;
      const coinProgress=coins>0&&after.money<before.money;
      const resourceProgress=granted>0&&id&&Number(before.resources[id]||0)>Number(after.resources[id]||0);
      const unlocked=before.locked&&!after.locked;
      // Passive wallet drift or a payout of an unrelated resource alone
      // cannot create a receipt. Genuine lock clearance can still be an
      // observable result of a judged pass without a direct payment.
      if(!coinProgress&&!resourceProgress&&!unlocked)return null;
      const parts=[];
      if(coinProgress)parts.push(coins+' Coins');
      if(resourceProgress)parts.push(granted+' '+(C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||id));
      return {owner:before.owner,id:plan.id,name:plan.name,
        beforeMissing:before.missingText,afterMissing:after.missingText,
        beforeStatus:before.status,afterStatus:after.status,newlyReady:!before.ready&&after.ready,
        payoutText:parts.join(' · ')};
    }
    static planBuilding(state,world,id){
      if(typeof id!=='string'||C.ManualConstructionLoop?.starterOffer?.(state,world)||C.ManualConstructionLoop?.unclaimedStarter?.(state,world))return false;
      const row=C.BuildingRegistry?.catalog?.(world,state)?.find(r=>r.def.id===id);
      if(!row)return false;
      const learning=state.learningCity||(state.learningCity={});
      if(learning.purchaseGoal?.buildingId===id)return false;
      learning.purchaseGoal={buildingId:id};return true;
    }
    static clearBuildPlan(state,id){
      if(typeof id!=='string'||state?.learningCity?.purchaseGoal?.buildingId!==id)return false;
      state.learningCity.purchaseGoal=null;return true;
    }
    static confirmPlannedPlacement(state,world,receipt){
      if(!receipt?.fromInventory||receipt.moved||!Number.isFinite(receipt.placedAt)||
        state?.learningCity?.purchaseGoal?.buildingId!==receipt.id)return false;
      const lot=world?.tile?.(receipt.x,receipt.y);
      return lot?.buildingId===receipt.id&&lot.placedAt===receipt.placedAt&&BuildingCatalogUI.clearBuildPlan(state,receipt.id);
    }
    static ready(row){return !row.locked&&!!(row.owned||row.affordable)}
    static visibleRows(rows,filter){return filter==="ready"?rows.filter(BuildingCatalogUI.ready):rows}
    constructor(host,world,state){this.host=host;this.world=world;this.state=state;this.selected=null;this.catalogFilter="all";this.install();this.bind();this.syncBuildPlan()}
    install(){
      if(document.getElementById('p1BuildingCatalog'))return;
      const style=document.createElement('style');style.textContent=`
        .p1-build-fab{position:absolute;right:12px;bottom:62px;z-index:70;border:0;border-radius:999px;padding:11px 15px;background:#f0c95a;color:#17222a;font-weight:900;box-shadow:0 5px 18px #0007;min-height:44px}
        .p1-catalog{position:absolute;left:8px;right:8px;bottom:8px;z-index:80;background:#101b25f5;border:1px solid #496474;border-radius:15px;box-shadow:0 10px 35px #000a;max-height:min(72%,520px);display:flex;flex-direction:column;color:#eef5f3;overflow:hidden}.p1-catalog.hidden{display:none}.p1-catalog-head{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:12px;border-bottom:1px solid #314752}.p1-catalog-head h3{margin:0;font-size:15px}.p1-catalog-close{min-width:42px;min-height:42px;border:0;border-radius:10px;background:#263845;color:#fff;font-size:20px}.p3-learning-feedback{display:none;margin:10px 10px 0;padding:11px;border-radius:12px;background:#183429;border:1px solid #5db982;box-shadow:0 0 0 1px #5db98233,0 8px 22px #0006}.p3-learning-feedback.show{display:block;animation:p3FeedbackIn .36s ease}.p3-feedback-title{font-weight:900;font-size:14px}.p3-feedback-detail{font-size:11px;color:#cfe9d9;margin-top:4px}.p3-feedback-track{height:8px;background:#0f201a;border-radius:99px;overflow:hidden;margin-top:8px}.p3-feedback-fill{height:100%;background:#72d99a;transition:width .5s ease}.p3-feedback-action{margin-top:9px;border:0;border-radius:8px;padding:8px 10px;font-weight:900;background:#f0c95a;color:#17222a}@keyframes p3FeedbackIn{from{transform:translateY(-8px);opacity:0}to{transform:none;opacity:1}}
        .p1-catalog-grid{padding:10px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:9px}.p1-building-card{background:#172733;border:1px solid #35505e;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:7px;min-height:150px}.p1-building-card.locked{border-color:#765f38}.p1-building-card.just-unlocked{border-color:#72d99a;box-shadow:0 0 0 2px #72d99a55}.p1-building-title{font-weight:900}.p1-building-meta{display:flex;gap:6px;flex-wrap:wrap;font-size:11px}.p1-building-chip{background:#263b47;border-radius:999px;padding:3px 7px}.p1-building-desc{font-size:11px;color:#bad0d2;line-height:1.35;flex:1}.p1-building-reason{font-size:11px;color:#ffb8ad}.p1-building-learning{font-size:11px;line-height:1.35;padding:7px;border-radius:8px;background:#1d3140;color:#dbeff2}.p1-building-cost{font-size:11px;color:#e7d7a0;line-height:1.4}.p1-building-action,.p3-learning-action{border:0;border-radius:9px;min-height:40px;padding:8px;font-weight:900}.p1-building-action{background:#65c887;color:#10231a}.p1-building-action[disabled]{background:#344752;color:#91a4aa}.p3-learning-action{background:#f0c95a;color:#17222a}.p1-construction-toast{position:absolute;left:0;right:0;margin-inline:auto;width:max-content;max-width:80vw;bottom:calc(env(safe-area-inset-bottom,0px) + 96px);z-index:210;text-align:center;padding:9px 14px;border-radius:12px;background:#101d27;color:#fff;border:1px solid #6f8b95;font-size:13px;line-height:1.3;box-shadow:0 6px 20px #0007;pointer-events:none;opacity:0;transition:opacity .2s}.p1-construction-toast.show{opacity:1}
        /* The regular catalog is a map sheet, above City HUDs and action stacks.
           Keep the earned first-build comparison in its existing layer. */
        .p1-catalog:not(.p1-catalog--starter){z-index:125}
        .p1-catalog:not(.p1-catalog--starter) .p1-catalog-head{flex:none}
        .p1-catalog-filters{display:flex;flex:none;gap:6px;padding:0 10px 6px;border-bottom:1px solid #314752}
        .p1-catalog-filters[hidden],.p1-catalog--starter .p1-catalog-filters{display:none}
        .p1-catalog-filters button{min-height:44px;min-width:0;flex:1;border:1px solid #46616c;border-radius:9px;background:#20343f;color:#d9e7e5;font-weight:800;font-size:13px}
        .p1-catalog-filters button[aria-pressed="true"]{background:#f0c95a;color:#17222a;border-color:#f0c95a}
        .p1-catalog-filters button:focus-visible{outline:2px solid #fff2b6;outline-offset:2px}
        .p1-catalog-filters button[data-catalog-jobs]{border-color:#a58c55;color:#ffe2a0;background:#2e362b}
        .p1-building-ready{color:#b9edca;background:#214733}
        .p1-catalog-empty{grid-column:1/-1;margin:0;padding:14px;color:#d5e4e0;font-size:14px;line-height:1.35}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-action{min-height:44px;font-size:14px}
        .p1-catalog-goal{min-height:44px;border:1px solid #54796c;border-radius:9px;color:#d9eadf;background:#20343f;font:700 13px/1.2 system-ui}
        .p1-catalog-goal[aria-pressed="true"]{border-color:#f0c95a;color:#ffe6a6;background:#384334}
        .p1-catalog-goal:focus-visible{outline:2px solid #fff2b6;outline-offset:-2px}
        .p1-catalog-goal-status{font:700 13px/1.35 system-ui;color:#ffe6a6;overflow-wrap:anywhere}
        .p1-build-fab[data-planned-building]{display:inline-flex;flex-direction:column;justify-content:center;gap:1px;max-width:144px;min-height:44px;box-sizing:border-box;padding-block:3px;font-size:12px;line-height:1.1}
        .p1-build-fab[data-planned-building] .p1-build-goal-detail{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px}
        .p1-build-fab[data-plan-ready="true"]{background:#93d99f}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-card{min-width:0;gap:6px}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-title{font-size:16px;line-height:1.25}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-meta{font-size:12px;line-height:1.35}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-desc,
        .p1-catalog:not(.p1-catalog--starter) .p1-building-cost,
        .p1-catalog:not(.p1-catalog--starter) .p1-building-reason,
        .p1-catalog:not(.p1-catalog--starter) .p1-building-learning,
        .p1-catalog:not(.p1-catalog--starter) .p1-wind-materials{font:14px/1.4 system-ui;overflow-wrap:anywhere}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-desc{flex:none;color:#dce8e7}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-cost{padding:7px 8px;border-radius:8px;background:#20343f;color:#ffe4a1}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-cost b{color:#e6efec}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-missing{color:#ffccb2;margin-top:4px}
        .p1-catalog:not(.p1-catalog--starter) .p1-building-blocked{background:#392e29;color:#ffccb2}
        .p1-catalog:not(.p1-catalog--starter) .p3-learning-action{font-size:14px;min-height:44px}
        @media(min-width:431px) and (max-width:600px) and (max-height:550px){
          .p1-catalog:not(.p1-catalog--starter) .p1-catalog-grid{grid-template-columns:1fr!important}
        }

        .p1-catalog:not(.p1-catalog--starter) .p1-catalog-grid{min-height:0;grid-auto-rows:max-content;align-content:start;overscroll-behavior:contain}
        .p1-catalog:not(.p1-catalog--starter) .p1-catalog-close{min-width:44px;min-height:44px;flex:none}
        /* The same grid held a scrolled full catalog before coding. When
           the Wind Farm jumps to the first row, don't anchor to that old row. */
        .p1-catalog:has([data-review-card="solar"]) .p1-catalog-grid{overflow-anchor:none}
        .p1-catalog:has([data-review-card="market"]) .p1-catalog-grid{overflow-anchor:none}

        .p1-wind-materials{min-width:0;display:grid;gap:3px;padding:6px;border:1px solid #54796c;border-radius:7px;
          background:#1d372f;color:#e3f5e8;font:11px/1.3 system-ui}
        .p1-wind-materials progress{width:100%;height:6px;accent-color:#91dda8}
        .p1-wind-research,.p1-wind-training,.p1-market-tech{min-height:44px;white-space:normal;overflow-wrap:anywhere}
        .p1-market-actions{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:6px;align-items:stretch}
        .p1-market-actions:not(:has(.p1-market-tech)){grid-template-columns:1fr}
        .p1-market-actions>button{min-width:0;min-height:44px;white-space:normal;overflow-wrap:anywhere}
        .p1-building-learning[data-market-research]{font:14px/1.35 system-ui;display:grid;gap:5px}
        [data-market-research] [data-met="false"]{color:#ffcfba}
        [data-market-research] [data-met="true"]{color:#bdeccb}
        [data-market-research] .p1-market-lifetime{border-top:1px solid #49636d;padding-top:6px}
        @media(max-width:360px){.p1-market-actions{grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:5px}.p1-market-actions>button{padding:5px;font-size:13px!important}}

        .p1-market-tech:focus-visible,.p1-build-fab:focus-visible,
        .p1-catalog .p1-catalog-close:focus-visible{outline:2px solid #f0c95a;outline-offset:2px}
        @media(prefers-reduced-motion:no-preference){
          .p1-catalog.p1-catalog--enter:not(.p1-catalog--starter){animation:p1CatalogIn .14s ease-out both}
        }
        @keyframes p1CatalogIn{from{opacity:.72}to{opacity:1}}
        .p1-catalog-title{display:flex;gap:6px;align-items:center;min-width:0}
        .p1-catalog-title .p1-catalog-name{min-width:0;overflow-wrap:anywhere}
        /* The shared City canvas rule also matches nested atlas canvases. */
        .p1-catalog-title>.p1-catalog-preview{display:block;width:40px!important;height:36px!important;
          flex:none;object-fit:contain;object-position:center bottom;image-rendering:pixelated;pointer-events:none}
        .p1-starter-choices{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
        .p1-starter-choices .p1-building-card{min-width:0;overflow-wrap:anywhere;gap:5px}
        .p1-starter-choices .p1-building-desc{font-size:13px;color:#e4edeb}
        .p1-starter-job-preview{font-size:12px;line-height:1.25;color:#e4edeb}
        .p1-starter-job-preview b{color:#9fddcb}
        .p1-starter-choices .p1-building-cost{display:flex;flex-wrap:wrap;column-gap:6px}
        .p1-starter-choices .p1-building-cost span{white-space:nowrap}
        .p1-starter-choices .p1-building-action{min-height:44px}
        .p1-starter-choices .p1-building-card[data-starter-paid] .p1-building-action:not([disabled]){background:#f0c95a;color:#17222a}
        .p1-starter-choices .p1-building-action:focus-visible{outline:2px solid #f0c95a;outline-offset:2px}
        .p1-starter-heading{display:grid;gap:6px;min-width:0}
        .p1-starter-art{height:80px;display:flex;justify-content:center;align-items:flex-end;padding:4px;
          border-radius:8px;background:linear-gradient(150deg,#263c43,#172e27);box-sizing:border-box;pointer-events:none}
        .p1-starter-art>.p1-starter-preview{display:block;width:min(100%,82px)!important;height:100%!important;
          object-fit:contain;object-position:center bottom;image-rendering:pixelated}
        .p1-starter-heading.has-preview .p1-starter-emoji{display:none}
        @media(max-height:550px) and (max-width:899px){
          .p1-catalog:not(.p1-catalog--starter){max-height:85%}
          .p1-catalog:not(.p1-catalog--starter) .p1-catalog-head{padding:8px 10px}
        }
        @media(max-height:440px) and (max-width:899px){
          .p1-starter-heading.has-preview{grid-template-columns:50px minmax(0,1fr);align-items:center}
          .p1-starter-art{height:42px;padding:2px}
          .p1-catalog--starter .p1-catalog-head,.p1-catalog--starter .p1-catalog-grid,.p1-starter-choices .p1-building-card{padding:8px}
          .p1-starter-choices .p1-building-card{gap:4px}
          .p1-starter-choices .p1-building-title{font-size:14px}
        }
        @media(max-width:600px){.p1-catalog-grid{grid-template-columns:1fr 1fr}.p1-catalog{bottom:6px;max-height:67%}.p1-build-fab{right:10px;bottom:58px}}
      `;document.head.appendChild(style);
      this.host.style.position='relative';
      const fab=document.createElement('button');fab.className='p1-build-fab';fab.id='p1BuildFab';fab.textContent='🏗️ Build';
      fab.setAttribute('aria-controls','p1BuildingCatalog');fab.setAttribute('aria-expanded','false');
      fab.onclick=()=>this.open(null,{focusClose:true,opener:fab});this.host.appendChild(fab);
      const panel=document.createElement('section');panel.className='p1-catalog hidden';panel.id='p1BuildingCatalog';
      panel.setAttribute('aria-labelledby','p1CatalogHeading');
      panel.innerHTML='<div class="p1-catalog-head"><div><h3 id="p1CatalogHeading">🏗️ Build in Codeopolis</h3><small id="p1CatalogTile">Choose a structure</small></div><button class="p1-catalog-close" aria-label="Close building catalog">×</button></div><div class="p1-catalog-filters" role="group" aria-label="Building availability" hidden><button type="button" data-catalog-filter="all" aria-pressed="true">All buildings</button><button type="button" data-catalog-filter="ready" aria-pressed="false">Ready to build</button><button type="button" data-catalog-jobs>Earn supplies</button></div><div class="p3-learning-feedback" id="p3LearningFeedback"></div><div class="p1-catalog-grid"></div>';
      this.host.appendChild(panel);
      this.fab=fab;this.fabTitle=document.createElement('span');this.fabTitle.textContent='🏗️ Build';
      this.fabDetail=document.createElement('span');this.fabDetail.className='p1-build-goal-detail';this.fabDetail.hidden=true;
      fab.replaceChildren(this.fabTitle,this.fabDetail);this.closeButton=panel.querySelector('.p1-catalog-close');
      this.closeButton.onclick=()=>this.close({returnFocus:true});
      panel.addEventListener('keydown',e=>{
        if(e.key!=='Escape'||e.defaultPrevented||panel.classList.contains('hidden'))return;
        e.preventDefault();e.stopPropagation();this.close({returnFocus:true});
      });
      const toast=document.createElement('div');toast.id='p1ConstructionToast';toast.className='p1-construction-toast';this.host.appendChild(toast);
      this.panel=panel;this.grid=panel.querySelector('.p1-catalog-grid');
      this.filters=panel.querySelector('.p1-catalog-filters');
      this.filters.querySelectorAll('[data-catalog-filter]').forEach(button=>button.onclick=()=>{
        if(!this.isOrdinaryOpen())return;
        this.catalogFilter=button.dataset.catalogFilter;this.reviewId=null;
        this.render();this.grid.scrollTop=0;
      });this.filters.querySelector('[data-catalog-jobs]').onclick=()=>this.openSupplyJobs();this.tileLabel=panel.querySelector('#p1CatalogTile');this.heading=panel.querySelector('#p1CatalogHeading');this.feedback=panel.querySelector('#p3LearningFeedback');
    }
    bind(){
      C.events.on('world:selected',s=>{
        this.placementReturn=null;this.selected=s;const t=s?this.world.selectedTile():null;
        // A first-run map tap is still a normal selection, but the player has
        // not earned permission to build yet. Don't automatically replace
        // the only supplies CTA with a locked catalog. Explicit catalog opens
        // and ordinary/post-supply selected plots retain their existing path.
        const waiting=C.ManualConstructionLoop?.unclaimedStarter?.(this.state,this.world);
        if(s&&t&&!t.buildingId&&!t.occupiedBy&&!t.road&&this.world.world.tool?.mode==='inspect'&&!waiting)this.open(s);
        else this.render();
      });
      C.events.on('world:tool',()=>{
        const mark=this.placementReturn,tool=this.world.world.tool;
        if(mark&&tool?.mode!=='inspect'&&(mark.phase!=='placing'||tool?.mode!=='building'||tool.buildingId!==mark.id))
          this.placementReturn=null;
        this.render();
      });C.events.on('learning:resource-earned',()=>this.render());C.events.on('learning:resources-spent',()=>this.render());C.events.on('learning-city:installed',()=>this.render());
      C.events.on('learning-city:visible-consequence',r=>this.showLearningFeedback(r));
      C.events.on('world:building-placed',e=>{this.placementReturn=null;this.close();this.notify(`🏗️ ${e.def?.name||e.id} construction started`,e)});
      C.events.on('world:construction-complete',e=>{const d=this.world?.buildingDef?.(e.id)||{};if(C.CityPayoff?.completionHandled){if(!C.CityPayoff.completionHandled(e))return}else this.notify(`${d.icon||'🏠'} ${d.name||e.id} built`);C.game?.audio?.complete?.()});
      C.events.on('placement:confirmed',receipt=>{
        if(BuildingCatalogUI.confirmPlannedPlacement(this.state,this.world,receipt)){this.persistBuildPlan();this.syncBuildPlan()}
      });
      // Tick only re-quotes the previously selected goal and updates its
      // existing label in place. Never remount a live control during a touch.
      for(const event of ['economy:updated','economy:spent','economy:refunded','coding:rewarded','world:city-restored'])
        C.events.on(event,()=>{if(this.state?.learningCity?.purchaseGoal)this.syncBuildPlan()});
      C.events.on('placement:rejected',e=>{
        // The paid placement strip already exposes the exact reason; a
        // second toast would compete with the retry and Cancel controls.
        if(!C.phaserCity?.placement?.hud?.classList.contains('p1-placement-hud--paid'))this.notify(`⚠️ ${e.reason}`);
      });
    }
    persistBuildPlan(){try{typeof persist==='function'&&persist(false)}catch{}}
    syncBuildPlan(){
      if(!this.fabTitle||!this.fabDetail)return;
      const plan=BuildingCatalogUI.buildPlan(this.state,this.world),old=this.fab.dataset.plannedBuilding;
      if(!plan){
        if(old){delete this.fab.dataset.plannedBuilding;delete this.fab.dataset.planReady;this.fabTitle.textContent='🏗️ Build';this.fabDetail.hidden=true;this.fabDetail.textContent='';this.fab.removeAttribute('aria-label');this.fab.removeAttribute('title')}
        return;
      }
      const {id,name,row,quote}=plan,status=row.locked?'Locked':row.owned?'Place paid':row.affordable?'Ready':'Need supplies';
      const details=name,short='Build · '+(row.locked?'Locked':row.owned?'Paid':row.affordable?'Ready':'Need');
      const full='Build goal: '+name+' · '+status+' · '+quote.cost+(quote.missing?' · Still needed: '+quote.missing:'')+(row.locked?' · '+row.locked:'');
      if(old!==id)this.fab.dataset.plannedBuilding=id;
      const ready=String(!row.locked&&!!(row.owned||row.affordable));if(this.fab.dataset.planReady!==ready)this.fab.dataset.planReady=ready;
      if(this.fabTitle.textContent!==short)this.fabTitle.textContent=short;
      if(this.fabDetail.hidden)this.fabDetail.hidden=false;
      if(this.fabDetail.textContent!==details)this.fabDetail.textContent=details;
      if(this.fab.getAttribute('aria-label')!==full)this.fab.setAttribute('aria-label',full);
      if(this.fab.title!==full)this.fab.title=full;
      const statusNode=[...this.grid?.querySelectorAll?.('[data-build-plan-status]')||[]].find(n=>n.dataset.buildPlanStatus===id);
      const line='Your build goal · '+status+(quote.missing?' · Still needed: '+quote.missing:'')+(row.locked?' · '+row.locked:'');
      if(statusNode&&statusNode.textContent!==line)statusNode.textContent=line;
    }
    toggleBuildPlan(id){
      if(!this.isOrdinaryOpen())return false;
      const old=this.state?.learningCity?.purchaseGoal?.buildingId;
      const changed=old===id?BuildingCatalogUI.clearBuildPlan(this.state,id):BuildingCatalogUI.planBuilding(this.state,this.world,id);
      if(!changed)return false;
      this.persistBuildPlan();this.reviewId=id;this.catalogFilter='all';this.render();
      this.grid.scrollTop=0;this.focusReview();return true;
    }
    isOrdinaryOpen(){return !!this.panel&&!this.panel.classList.contains('hidden')&&!this.panel.classList.contains('p1-catalog--starter')}
    openSupplyJobs(){
      if(!this.isOrdinaryOpen())return false;
      const campaign=C.phaserCity?.campaign;
      if(typeof campaign?.openPanel!=='function'){
        this.notify('City jobs are still opening. Try again shortly.');
        return false;
      }
      // Browse real eligible jobs without starting a particular problem,
      // spending supplies, or assigning the currently selected plot.
      this.close();
      this.host.querySelector('.hud-dock-open .hud-dock-more')?.click();
      campaign.openPanel({returnFocus:this.fab});
      return true;
    }
    // A bookmark is only a navigation detail for this page lifetime. It
    // never becomes a saved entitlement, selection, or automatic placement.
    rememberPlacementOrigin(id){
      this.placementReturn=null;
      if(!this.isOrdinaryOpen()||!this.grid||!this.world.inventory?.().some(r=>r.id===id&&r.count>0))return;
      const action=this.grid.querySelector(`[data-build-id="${id}"]`);
      if(!action||action.disabled)return;
      this.placementReturn={id,phase:'placing',filter:this.catalogFilter,reviewId:this.reviewId,
        scrollTop:this.grid.scrollTop,offset:action.getBoundingClientRect().top-this.grid.getBoundingClientRect().top};
    }
    markPlacementCancelled(id){
      const mark=this.placementReturn;
      if(!mark||mark.phase!=='placing'||mark.id!==id||!this.world.inventory?.().some(r=>r.id===id&&r.count>0)){
        this.placementReturn=null;return false;
      }
      mark.phase='cancelled';return true;
    }
    restorePlacementOrigin(mark){
      const action=this.grid.querySelector(`[data-build-id="${mark.id}"]`);
      if(!action||action.disabled||!action.getClientRects().length)return false;
      // Restore the card at its previous visible offset; clamp for a quote
      // whose height changed when the paid inventory replaced its price.
      this.grid.scrollTop=mark.scrollTop;
      const box=this.grid.getBoundingClientRect(),r=action.getBoundingClientRect(),
        offset=Math.max(0,Math.min(mark.offset,this.grid.clientHeight-r.height));
      this.grid.scrollTop+=r.top-box.top-offset;
      action.focus({preventScroll:true});
      return true;
    }
    focusReview(){
      const title=this.grid?.querySelector('[data-review-card] .p1-building-title');
      if(!title?.getClientRects().length)return false;
      title.focus({preventScroll:true});
      return document.activeElement===title;
    }
    open(tile=null,{focusClose=false,reviewId=null,opener=null}={}){
      if(!this.panel)return;
      // The player asked to browse/review a project. A solve can have selected
      // an unrelated bonus plot while Code was visible; its inspector must not
      // compete with this sheet. Keep the actual world selection and upgrade.
      // Selecting a building on the map transfers ownership back to its
      // inspector (BuildingManagementUI.onSelection closes this catalog).
      const manager=C.phaserCity?.manager;
      if(manager?.isOpen?.())manager.close();
      const pending=this.state?.learningCity?.pending;
      const mark=this.placementReturn;
      // Only the explicit normal Build opener can consume a cancelled
      // origin. Explicit selected tile/research destinations take priority.
      const returning=!tile&&!reviewId&&focusClose&&opener===this.fab&&mark?.phase==='cancelled'
        &&this.world.world.tool?.mode==='inspect'&&this.world.inventory?.().some(r=>r.id===mark.id&&r.count>0)?mark:null;
      this.placementReturn=null;
      if(returning)reviewId=returning.reviewId;
      // Restore one saved return on the first ordinary Build open after reload.
      // Explicit destinations and empty-tile placement still take priority.
      if(!returning&&!tile&&!reviewId&&focusClose&&!this.windReviewSeen
        &&pending?.buildingId==='solar'&&pending.windMaterials)reviewId='solar';
      if(!returning&&!tile&&!reviewId&&focusClose&&pending?.catalogReturn&&pending.returnPending)reviewId=pending.buildingId;
      if(!returning&&!tile&&!reviewId&&focusClose&&opener===this.fab)reviewId=BuildingCatalogUI.buildPlan(this.state,this.world)?.id||null;
      if(reviewId==='solar'&&pending?.windMaterials)this.windReviewSeen=true;
      if(!returning&&(tile||reviewId))this.selected=tile;
      this.reviewId=reviewId;
      const opening=this.panel.classList.contains('hidden');
      if(opening||reviewId||tile)this.catalogFilter=returning?.filter||'all';
      if(opening||opener)this.opener=opener;
      this.panel.classList.remove('hidden');this.fab.setAttribute('aria-expanded','true');
      this.render();
      if(this.grid?.querySelector('.p1-starter-choices'))this.grid.scrollTop=0;
      if(pending)this.showLearningFeedback(pending);
      if(!this.isOrdinaryOpen()){
        if(focusClose)this.closeButton.focus({preventScroll:true});
        return;
      }
      if(opening&&!C.CityPayoff?.reducedMotion?.())this.panel.classList.add('p1-catalog--enter');
      if(returning){
        const toast=typeof document!=='undefined'&&document.getElementById('p1ConstructionToast');
        if(toast?.textContent==='Paid building saved. Open Build to return to its card.'){
          clearTimeout(this.toastTimer);toast.classList.remove('show');toast.hidden=true;
        }
        if(!this.restorePlacementOrigin(returning))this.closeButton.focus({preventScroll:true});
      }else if(reviewId){
        this.grid.scrollTop=0;
        if(!this.focusReview())requestAnimationFrame(()=>{
          if(this.reviewId===reviewId&&this.isOrdinaryOpen()&&!this.focusReview())
            this.closeButton.focus({preventScroll:true});
        });
      }else if(focusClose)this.closeButton.focus({preventScroll:true});
    }
    close({returnFocus=false}={}){
      if(!this.panel)return;
      const restore=returnFocus&&!this.panel.classList.contains('hidden')
        &&(this.opener||this.isOrdinaryOpen());
      const opener=this.opener;
      this.opener=null;
      this.reviewId=null;
      this.panel.classList.add('hidden');this.panel.classList.remove('p1-catalog--enter');
      this.fab.setAttribute('aria-expanded','false');
      if(restore){
        // Let the City receipt become visible before testing its opener.
        C.events?.emit?.('catalog:closed');
        // The City receipt can disappear if the player no longer has a paid
        // placement to resume. Never focus a disconnected or hidden opener.
        for(const target of [opener,this.fab]){
          if(!target?.isConnected||target.disabled||!target.getClientRects().length)continue;
          target.focus({preventScroll:true});
          if(document.activeElement===target)break;
        }
      }
    }
    notify(text,placement=null){const el=document.getElementById('p1ConstructionToast');if(!el)return;el.hidden=false;this.placementToast=placement?[placement.id,placement.x,placement.y].join(':'):null;el.textContent=text;el.classList.add('show');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>{el.classList.remove('show');this.placementToast=null},2100)}
    dismissPlacementToast(placement){if(this.placementToast!==[placement.id,placement.x,placement.y].join(':'))return false;clearTimeout(this.toastTimer);this.placementToast=null;const el=document.getElementById('p1ConstructionToast');if(el){el.classList.remove('show');el.hidden=true}return true}
    showLearningFeedback(result){if(!this.feedback||!result)return;if(result.buildingId==='solar'&&result.windMaterials){this.feedback.replaceChildren();this.feedback.classList.remove('show');this.render();return}const f=result.feedback||C.LearningCityLoop?.feedbackModel?.(result);if(!f)return;if(f.buildReady&&!C.GoalCompletionBuildFlow?.ready?.(this.state,result.buildingId)){this.feedback.replaceChildren();this.feedback.classList.remove('show');return}this.lastFeedback=result;this.feedback.innerHTML=`<div class="p3-feedback-title">${f.icon} ${f.title}</div><div class="p3-feedback-detail">${f.detail}${result.granted?` · +${result.granted} learning resource`:''}</div><div class="p3-feedback-track"><div class="p3-feedback-fill" style="width:${f.percent}%"></div></div>${f.buildReady?`<button class="p3-feedback-action" data-feedback-build="${result.buildingId}">🏗️ Review building & cost</button>`:''}`;this.feedback.classList.add('show');this.feedback.querySelector('[data-feedback-build]')?.addEventListener('click',()=>this.open(null,{reviewId:result.buildingId}));this.render()}
    acquire(id){
      const s=C.BuildingRegistry.status(this.world,this.state,id);
      if(s.locked){this.notify(`🔒 ${s.locked}`);return false}
      if(!s.owned){
        const r=C.MultiResourceEconomy?.purchaseBuilding?.(this.world,this.state,id);
        if(!r?.ok){this.notify(`⚠️ ${r?.reason||'Cannot afford this building'}`);return false}
        C.LearningCityLoop?.cancelPurchaseFunding?.(this.state,id);
        try{typeof persist==='function'&&persist(false)}catch{}
        C.phaserCity?.resources?.render?.();
      }else if(C.LearningCityLoop?.cancelPurchaseFunding?.(this.state,id)){
        try{typeof persist==='function'&&persist(false)}catch{}
      }
      return this.beginPlacement(id);
    }
    placeOwnedStarter(id,{focusPlacement=false}={}){
      // Starting this exact owned starter placement never purchases again.
      const current=C.ManualConstructionLoop?.paidStarterOffer?.(this.state,this.world,'two-sum');
      if(current?.id!==id)return false;
      const row=C.BuildingRegistry.status(this.world,this.state,id);
      if(!row.owned||row.locked)return false;
      return this.beginPlacement(id,{directStarter:true,focusPlacement});
    }
    beginPlacement(id,{directStarter=false,focusPlacement=false}={}){
      if(!directStarter)this.rememberPlacementOrigin(id);
      else this.placementReturn=null;
      this.world.setTool('building',id);
      if(directStarter){if(C.ManualConstructionLoop.currentView()!=='city')C.ManualConstructionLoop.go('city')}
      else try{if(typeof switchTab==='function')switchTab('city')}catch{}
      const tile=directStarter?null:this.selected;
      const placement=C.phaserCity?.placement;
      if(tile&&placement){placement.lastTile={x:tile.x,y:tile.y};placement.drawPreview(tile.x,tile.y,id)}
      this.close();
      if(focusPlacement)placement?.focusPaidStarterPrompt?.();
      return true;
    }
    train(id,index=0){const r=C.LearningCityLoop?.train?.(this.state,this.world,id,index);if(!r?.ok){this.notify(`⚠️ ${r?.reason||'No training mission available'}`);return false}this.notify(`🎯 Training for ${r.contract?.building?.name||id}`);return true}
    drawStarterPreviews(){
      const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      for(const heading of this.grid.querySelectorAll('[data-starter-art]')){
        const key=`bld-${heading.dataset.starterArt}-1`;
        if(!scene?.hasArt?.(key))continue;
        const canvas=C.BuildingTierVisuals?.atlasPreview?.(scene,key);
        if(!canvas)continue;
        canvas.className='p1-starter-preview';canvas.dataset.starterFrame=key;
        const well=document.createElement('div');
        well.className='p1-starter-art';well.setAttribute('aria-hidden','true');
        well.append(canvas);heading.prepend(well);heading.classList.add('has-preview');
      }
    }
    drawCatalogPreviews(){
      const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
      if(!scene)return;
      for(const title of this.grid.querySelectorAll('[data-catalog-art]')){
        // Choose the same dedicated finished Tier I frame as the map;
        // don't substitute a generic district building for missing art.
        const key=C.BuildingTierVisuals?.ownFrame?.(scene,{id:title.dataset.catalogArt,level:1},'complete');
        const canvas=C.BuildingTierVisuals?.atlasPreview?.(scene,key);
        if(!canvas)continue;
        canvas.className='p1-catalog-preview';canvas.dataset.catalogFrame=key;
        canvas.setAttribute('aria-hidden','true');
        title.prepend(canvas);title.querySelector('.p1-catalog-emoji').hidden=true;
      }
    }
    render(){
      if(!this.grid)return;
      const activeAction=this.isOrdinaryOpen()&&this.grid.contains?.(document.activeElement)
        ?document.activeElement:null;
      const activeBox=activeAction?.dataset?.buildId?activeAction.getBoundingClientRect():null;
      const gridBox=activeBox?this.grid.getBoundingClientRect():null;
      const focusedAction=activeBox?{
        id:activeAction.dataset.buildId,scrollTop:this.grid.scrollTop,offset:activeBox.top-gridBox.top,
        visible:activeBox.top>=gridBox.top-1&&activeBox.bottom<=gridBox.bottom+1}:null;
      const keepReviewFocus=this.reviewId&&this.grid.querySelector('[data-review-card] .p1-building-title')===document.activeElement;
      const tile=this.selected,pending=this.state?.learningCity?.pending;this.tileLabel.textContent=tile?`Selected tile ${tile.x}, ${tile.y} · choose what to place`:'Choose a structure to build or place';
      const list=C.BuildingRegistry.catalog(this.world,this.state);
      const pair=C.ManualConstructionLoop?.starterOffer?.(this.state,this.world)
        ?list.filter(s=>s.def.id==='house'||s.def.id==='park'):[];
      const comparing=pair.length===2;
      const paid=comparing?pair.filter(s=>s.owned):[];
      const ordered=paid.length?[...paid,...pair.filter(s=>!s.owned)]:pair;
      this.panel.classList.toggle('p1-catalog--starter',comparing);
      const ready=BuildingCatalogUI.visibleRows(list,'ready');
      if(comparing)this.catalogFilter='all';
      if(this.filters){
        this.filters.hidden=comparing;
        for(const b of this.filters.querySelectorAll('[data-catalog-filter]')){
          const all=b.dataset.catalogFilter==='all';
          b.textContent=all?`All buildings (${list.length})`:`Ready to build (${ready.length})`;
          b.setAttribute('aria-pressed',String(b.dataset.catalogFilter===this.catalogFilter));
        }
      }
      if(comparing)this.panel.classList.remove('p1-catalog--enter');
      this.heading.textContent=comparing?(paid.length?'Place your first building':'Choose your first building'):'🏗️ Build in Codeopolis';
      const previews=new Map(comparing?pair.map(s=>[s.def.id,C.ManualConstructionLoop?.starterNeighborhoodPreview?.(this.state,this.world,s.def.id)]):[]);
      const commonPreview=previews.get('house');
      if(comparing){
        if(paid.length)this.tileLabel.textContent='Already paid. No second payment to place.';
        else if(pair.every(s=>s.canAcquire))this.tileLabel.textContent=commonPreview
          ?'Starter supplies cover either build. Both lead to '+commonPreview.challengeTitle+'.'
          :'Starter supplies cover either build.';
        else this.tileLabel.textContent='Check the supplies needed for each building.';
      }
      const plannedId=!comparing&&!C.ManualConstructionLoop?.unclaimedStarter?.(this.state,this.world)?this.state?.learningCity?.purchaseGoal?.buildingId:null;
      const allowPlan=!comparing&&!C.ManualConstructionLoop?.unclaimedStarter?.(this.state,this.world);
      const renderCard=(s,starter=false)=>{const d=s.def,cost=s.economyCost||{money:d.cost,resources:{}},quote=BuildingCatalogUI.ordinaryQuote(s),costText=C.MultiResourceEconomy?.format?.(cost)||`💰 ${d.cost}`,missing=C.MultiResourceEconomy?.formatMissing?.(this.state,cost)||'',action=s.owned?`Place owned ×${s.owned}`:s.locked?'Locked':s.affordable?`Build · ${costText}`:`Need ${missing}`,disabled=!BuildingCatalogUI.ready(s),contract=C.LearningCityLoop?.contract?.(this.state,this.world,d.id),next=contract?.next,mission=next?.recommendation?.challenge,
        windNeed=!comparing&&C.LearningCityLoop?.windMaterialsNeed?.(this.state,s),
        trainingOffer=disabled&&C.LearningCityLoop?.catalogTraining?.(this.state,this.world,d.id,contract,s),
        learning=s.locked&&next?`<div class="p1-building-learning"><b>Learning contract:</b> ${next.text}${!trainingOffer&&mission?`<br>🎯 ${escapeText(mission.title||mission.name||mission.id)} · ${escapeText(mission.diff||mission.difficulty||'')}`:''}</div>`:'',
        training=trainingOffer
          ? trainingOffer.challenge?`<div class="p1-building-learning">${trainingOffer.requirement.purchaseFunding?'Earn missing '+escapeText(C.LearningCityLoop.label(trainingOffer.requirement.id))+' for this purchase. Other costs may remain.'+(trainingOffer.requirement.type==='coins'?' First accepted solves and eligible Daily Quest completions can pay Coins.':''):d.id==='solar'?'Pick a coding job that can earn Materials. No specific problem is required.':'Choose an eligible coding job for this project. Other requirements may remain.'}</div>${[trainingOffer.challenge,...trainingOffer.alternatives].map((job,i)=>`<button type="button" class="p3-learning-action p1-wind-training" data-train-build-id="${d.id}" data-training-challenge="${escapeText(job.id)}">${d.id==='solar'&&!trainingOffer.requirement.purchaseFunding?(i?'Another Materials job':'Practice for Materials'):(i?'Another eligible job':(trainingOffer.requirement.purchaseFunding?'Earn ':'Train for ')+escapeText(C.LearningCityLoop.label(trainingOffer.requirement.id)))}: ${escapeText(job.title)}${trainingOffer.coinPayouts?.[job.id]?' · '+trainingOffer.coinPayouts[job.id].total+' Coins on '+(trainingOffer.coinPayouts[job.id].base?'eligible first pass':'typed Daily Quest completion'):''}</button>`).join('')}`
            :`<div class="p1-building-learning">${escapeText(trainingOffer.reason)}</div>`
          :'',goal=!comparing&&C.GoalCompletionBuildFlow?.ready?.(this.state,d.id),highlight=goal&&!disabled?'just-unlocked':'',verb=s.owned?'Place':'Build',
        resume=starter&&s.owned&&!disabled?'Place your paid '+d.name:null,
        shortAction=starter?(resume||(!disabled?`${verb} ${d.id==='house'?'house':'park'}`:action)):comparing?action:quote.action,
        preview=starter&&previews.get(d.id),
        meter=!comparing&&d.id==='solar'&&C.LearningCityLoop?.windMaterialsProgress?.(this.state,s),
        wallet=windNeed?`<div class="p1-building-learning" data-wind-wallet>${meter?'':`Materials to spend: ${windNeed.balance} / ${windNeed.cost} · `}${windNeed.remaining?`Need ${windNeed.remaining} more Materials to build`:'Enough Materials to build'}</div>`:'',
        progress=meter?`<section class="p1-wind-materials" aria-label="Wind Farm Materials progress">
          <b>Materials earned toward unlock: ${meter.earned} / ${meter.target}</b>
          <progress aria-label="Materials earned toward Wind Farm" value="${Math.min(meter.earned,meter.target)}" max="${meter.target}"></progress>
          <span>Last farm job: ${meter.granted?'+'+meter.granted+' Materials':'no new Materials'}</span>
          <span>Materials to spend: ${meter.balance} · Build cost: ${meter.cost} Materials</span>
          </section>`:'',
        research=!comparing&&d.id==='solar'&&typeof windFarmResearch==='function'&&windFarmResearch(),
        marketCard=!comparing&&d.id==='market',
        market=marketCard&&typeof cityResearchPath==='function'&&C.TechnologyTree?.status?.(this.state,'indexed_data'),
        cityGate=market&&cityResearchPath('maps').at(-1),
        // Keep the real Build action alongside the separate review action,
        // not at the bottom of a long list of unlock requirements.
        marketDecision=market&&cityGate?BuildingCatalogUI.marketDecision(s,market,cityGate,this.state.learningResources?.earned):null,
        marketReview=marketDecision?'<button type="button" class="p3-learning-action p1-market-tech">Review Indexed Data</button>':'',
        marketGates=marketDecision?'<section class="p1-building-learning" data-market-research>'+
          '<b>Two research gates</b><div data-market-city>'+escapeText(marketDecision.city)+'</div>'+
          '<div data-market-indexed>'+escapeText(marketDecision.indexed)+'</div>'+
          (marketDecision.wallet?'<div data-market-wallet-trade data-met="'+marketDecision.wallet.met+'">'+escapeText(marketDecision.wallet.text)+'</div>':'')+
          (marketDecision.wallet&&!marketDecision.wallet.met?'<div>Earn supplies opens available City jobs. Choose one that pays Trade.</div>':'')+
          marketDecision.requirements.map(r=>'<div data-market-indexed-requirement="'+escapeText(r.key)+'" data-met="'+r.met+'">'+(r.met?'✓ ':'○ ')+escapeText(r.text)+'</div>').join('')+
          (marketDecision.lifetime.length?'<div class="p1-market-lifetime"><b>Separate lifetime unlock milestones</b><div>Spending does not reduce lifetime earned.</div></div>'+
            marketDecision.lifetime.map(r=>'<div data-market-lifetime="'+escapeText(r.key)+'" data-met="'+r.met+'">'+escapeText(r.text)+'</div>').join(''):'')+
          '</section>':'',
        housingQuote=!comparing&&d.id==='house'&&!this.panel.classList.contains('hidden')&&C.MultiResourceEconomy?.previewHousing?.(this.world)?.build,
        housingPreview=housingQuote?`<div class="p1-building-learning" data-housing-preview><b>Housing estimate</b><br>Example completed home at tile ${housingQuote.x}, ${housingQuote.y}: capacity ${housingQuote.before.capacity} → ${housingQuote.after.capacity}; shortage ${housingQuote.before.shortage} → ${housingQuote.after.shortage} at ${housingQuote.before.residents} residents. Buying alone does not create residents or usable housing. Location, supply and migration can change the estimate.</div>`:'',
        name=`${d.name}${highlight?' ✨':''}`,
        label=comparing
          ?`<div class="p1-building-title">${starter?`<span class="p1-starter-emoji" aria-hidden="true">${d.icon}</span>`:d.icon} ${name}</div>`
          :`<div class="p1-building-title p1-catalog-title" data-catalog-art="${d.id}" ${this.reviewId===d.id?'tabindex="-1"':''}><span class="p1-catalog-emoji" aria-hidden="true">${d.icon}</span><span class="p1-catalog-name">${name}</span></div>`;
      const costMarkup=`<div class="p1-building-cost">${starter?starterCostText(cost,s.owned):comparing?costText:`<b>${s.owned?'Inventory':'Build cost'}</b><div data-catalog-cost>${escapeText(quote.cost)}</div>${quote.missing?`<div class="p1-building-missing ${s.locked?'':'p1-building-reason'}" data-catalog-missing><b>Still needed:</b> ${escapeText(quote.missing)}</div>`:''}`}</div>`;
      const buildAction=`<button class="p1-building-action" data-build-id="${d.id}" ${starter?`aria-label="${resume||((disabled?action:verb)+' '+d.name)}"`:comparing?'':`aria-label="${escapeText(marketCard?BuildingCatalogUI.marketAction(s):quote.action)} · ${escapeText(d.name)}"`} ${disabled?'disabled':''}>${escapeText(marketCard?BuildingCatalogUI.marketAction(s):shortAction)}</button>`;
      return `<article ${resume?'data-starter-paid':''} ${!comparing&&this.reviewId===d.id?`data-review-card="${d.id}"`:''} class="p1-building-card ${disabled?'locked':''} ${highlight}">${starter?`<div class="p1-starter-heading" data-starter-art="${d.id}">${label}</div>`:label}${marketCard?`<div class="p1-market-actions">${buildAction}${marketReview}</div>${costMarkup}`:""}${progress}${wallet}${starter?`<div class="p1-building-desc">${d.desc}</div>${preview?`<div class="p1-starter-job-preview"><b>City job:</b> check ${preview.target}</div>`:''}`:`<div class="p1-building-meta"><span class="p1-building-chip">${d.footprint.w}×${d.footprint.h}${comparing?'':' tiles'}</span><span class="p1-building-chip">${d.district}</span>${comparing?(!disabled?`<span class="p1-building-chip p1-building-ready">${s.owned?'Paid · Place':'Ready'}</span>`:''):`<span class="p1-building-chip ${disabled?'p1-building-blocked':'p1-building-ready'}">${goal&&!disabled?(s.owned?'Paid goal · Place':'Goal ready'):quote.status}</span>`}</div>`}${starter?'':`<div class="p1-building-desc">${d.desc||'Civilization infrastructure.'}</div>`}${marketCard?'':costMarkup}${housingPreview}${marketGates}${s.locked?`<div class="p1-building-reason">🔒 ${s.locked}</div>`:(comparing&&!s.owned&&!s.affordable?`<div class="p1-building-reason">Missing ${missing}</div>`:'')}${research?`<div class="p1-building-learning">Research: ${research.step.name}${research.shortage?` · ${research.shortage} more Research needed`:''}</div><button type="button" class="p3-learning-action p1-wind-research">Review Wind Farm research</button>`:''}${learning}${training||''}${marketCard?'':buildAction}${allowPlan?`${plannedId===d.id?`<div class="p1-catalog-goal-status" data-build-plan-status="${d.id}">Your build goal</div>`:''}<button type="button" class="p1-catalog-goal" data-plan-building="${d.id}" aria-pressed="${plannedId===d.id}" aria-label="${plannedId===d.id?'Remove build goal: ':'Plan building: '}${escapeText(d.name)}">${plannedId===d.id?'Remove goal':'Plan this build'}</button>`:''}</article>`};
      const review=!comparing&&list.find(s=>s.def.id===this.reviewId);
      const rest=comparing?list.filter(s=>!pair.includes(s)):review?[review,...list.filter(s=>s!==review)]:list;
      const starterHTML=comparing?`<section class="p1-starter-choices" aria-label="First building options">${ordered.map(s=>renderCard(s,true)).join('')}</section>`:'';
      const visible=BuildingCatalogUI.visibleRows(rest,comparing?'all':this.catalogFilter);
      this.grid.innerHTML=(starterHTML+visible.map(s=>renderCard(s)).join(''))||
        (this.catalogFilter==='ready'?'<p class="p1-catalog-empty" role="status">No buildings ready yet. Choose All buildings to see what supplies or research you need.</p>':'<div>No buildings available yet.</div>');
      this.syncBuildPlan();
      this.grid.querySelectorAll('[data-plan-building]').forEach(b=>b.onclick=()=>this.toggleBuildPlan(b.dataset.planBuilding));
      if(comparing)this.drawStarterPreviews();
      else if(!this.panel.classList.contains('hidden'))this.drawCatalogPreviews();
      if(focusedAction){
        if(focusedAction.visible){
          if(!this.restorePlacementOrigin(focusedAction))this.closeButton?.focus({preventScroll:true});
        }else{
          // A player can scroll away from a previously focused control.
          // Refreshes must not pull them back to the old card.
          const next=this.grid.querySelector(`[data-build-id="${focusedAction.id}"]`);
          this.grid.scrollTop=focusedAction.scrollTop;
          if(next&&!next.disabled)next.focus({preventScroll:true});
          else this.closeButton?.focus({preventScroll:true});
        }
      }else if(keepReviewFocus)this.focusReview();
      const marketButton=this.grid.querySelector('.p1-market-tech');
      if(marketButton)marketButton.onclick=()=>{
        if(!C.phaserCity?.technologies?.show?.({market:true,tile:this.selected,opener:this.opener}))
          this.notify('City technology is still opening. Try again shortly.');
      };
      const researchButton=this.grid.querySelector('.p1-wind-research');
      if(researchButton)researchButton.onclick=()=>{if(!windFarmResearch())return;this.close();showWindFarmResearch()};
      this.grid.querySelectorAll('[data-build-id]').forEach(b=>b.onclick=()=>this.acquire(b.dataset.buildId));this.grid.querySelectorAll('[data-train-build-id]').forEach(b=>b.onclick=()=>{
        const {trainBuildId,trainingChallenge}=b.dataset;
        if(!trainingChallenge)return this.train(trainBuildId);
        const result=C.LearningCityLoop.trainCatalog(this.state,this.world,trainBuildId,trainingChallenge,this.selected);
        if(result.ok)this.close();
        else{
          this.notify(result.reason);this.render();
          (this.grid.querySelector('.p1-wind-training')||this.closeButton).focus();
        }
      });
    }
  }
  C.BuildingCatalogUI=BuildingCatalogUI;
})(window.Codeopolis);
