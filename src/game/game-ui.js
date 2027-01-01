(function(C){
  'use strict';
  const ROAD_COST=15;
  const STACK_GUARD_LESSON=Object.freeze({
    title:'Why check if the stack is empty?',
    body:'<p>If the input starts with <code>]</code>, there’s no opener to match. <code>if not stack</code> returns <code>False</code> before <code>stack.pop()</code>, which would raise <code>IndexError</code> on an empty list. After the loop, <code>return not stack</code> checks for unmatched openers, like <code>[</code>.</p>'
  });
  class GameUI{
    constructor(world,camera,renderer,audio,rewards){this.world=world;this.camera=camera;this.renderer=renderer;this.audio=audio;this.rewards=rewards;this.rewardTimer=null;this.install();this.bindEvents()}
    install(){
      const canvas=document.getElementById('cityCanvas');if(!canvas)return;
      if(!canvas.parentElement.classList.contains('city-stage')){
        const stage=document.createElement('div');stage.className='city-stage';canvas.parentNode.insertBefore(stage,canvas);stage.appendChild(canvas);
        const toolbar=document.createElement('div');toolbar.id='cityToolbar';toolbar.className='city-toolbar';stage.appendChild(toolbar);
        const tip=document.createElement('div');tip.id='cityHoverTip';tip.className='city-hover-tip hidden';stage.appendChild(tip);
      }
      if(!document.getElementById('rewardOverlay')){
        const overlay=document.createElement('div');overlay.id='rewardOverlay';overlay.className='reward-overlay';overlay.inert=true;overlay.setAttribute('aria-hidden','true');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','rewardHeading');overlay.innerHTML='<div class="reward-card" id="rewardCard"></div>';document.body.appendChild(overlay);overlay.addEventListener('click',e=>{if(e.target.closest('[data-reward-neighborhood]')){
          const job=this.neighborhoodReturn;this.hideReward();
          const target=C.ManualConstructionLoop?.returnToNeighborhood?.(C.game?.state||this.rewards?.state,this.world,job,{focusReceipt:e.detail===0});
          if(target)this.toast(`✓ ${target.confirmation}`,'neighborhood');
          return;
        }if(e.target.closest('[data-reward-repair]')){
          const receipt=this.repairReturn;
          if(!C.BuildingOperations?.returnToRepair?.(C.game?.state||this.rewards?.state,this.world,receipt)){const action=overlay.querySelector('[data-reward-repair]');if(action){action.disabled=true;action.textContent='Original plot no longer available';}return;}
          this.hideReward();return;
        }if(e.target.closest('[data-reward-campaign]')){
          const state=C.game?.state||this.rewards?.state,receipt=this.campaignReturn;
          if(!receipt||!C.InterviewCityCampaign?.returnToServicePlot?.(state,this.world,{expected:receipt,navigate:true})){
            const status=overlay.querySelector('[data-campaign-reward-status]');
            if(status)status.textContent='The original plot is no longer available. No other building was selected.';
            const action=overlay.querySelector('[data-reward-campaign]');
            if(action){action.hidden=true;overlay.querySelector('[data-close-reward]')?.focus?.({preventScroll:true})}
            return;
          }
          this.hideReward();
          if(receipt.need?.kind==='upgrade'){
            const quote=C.phaserCity?.manager?.el?.querySelector('.p1-upgrade-quote');
            if(quote){quote.tabIndex=-1;quote.focus({preventScroll:true})}
          }else{
            const roads=C.phaserCity?.roads?.fab, fallback=C.phaserCity?.campaign?.fab;
            (roads?.getClientRects().length?roads:fallback)?.focus?.({preventScroll:true});
          }
          return;
        }if(e.target.closest('[data-reward-campaign-bonus]')){
          const chosen=this.campaignBonus;
          if(!C.CityPayoff?.showCampaignBonus?.(this.world,chosen)){
            const action=overlay.querySelector('[data-reward-campaign-bonus]');
            if(action){action.disabled=true;action.textContent='Bonus building is no longer available'}
            return;
          }
          this.hideReward();
          const heading=C.phaserCity?.manager?.el?.querySelector('.p1-manager-title');
          if(heading?.getClientRects().length){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true})}
          return;
        }if(e.target.closest('[data-reward-build-goal]')){
          const action=e.target.closest('[data-reward-build-goal]');
          if(!this.reviewGoalReward(action.dataset.rewardBuildGoal)){
            const receipt=this.goalReturn,state=C.game?.state||this.rewards?.state;
            const waiting=receipt?.id===action.dataset.rewardBuildGoal&&receipt.challengeId===state?.current
              &&C.BuildingCatalogUI?.currentGoalReceipt?.(state,this.world,receipt)&&!C.phaserCity?.catalog?.open;
            action.disabled=!waiting;
            const status=overlay.querySelector('[data-build-goal-review-status]');
            if(status)status.textContent=waiting?'City is still loading or unavailable. Your build goal is saved; try again when ready.':'The build goal changed or is unavailable. No building was selected.';
          }
          return;
        }if(e.target.closest('[data-reward-wind-farm],[data-reward-catalog]')){
          C.LearningCityLoop?.returnCatalog?.(C.game?.state||this.rewards?.state,this.world,()=>this.hideReward());
          return;
        }if(e.target.closest('[data-starter-handoff-button]')){this.useStarterHandoff();return}if(e.target.closest('[data-reward-first-build]')){this.hideReward();if(C.ionicShell?.go)C.ionicShell.go('city');else if(typeof switchTab==='function')switchTab('city');C.phaserCity?.catalog?.open?.();return}if(e.target.closest('[data-reward-city]')){this.hideReward();C.CityPayoff?.show?.();return}if(e.target.closest('[data-reward-next]')){this.hideReward();if(typeof nextChallenge==='function')nextChallenge();return}if(e.target===overlay||e.target.closest('[data-close-reward]'))this.hideReward()});document.addEventListener('keydown',e=>{if(overlay.inert||!overlay.classList.contains('show'))return;if(e.key==='Escape'){e.preventDefault();this.hideReward()}else GameUI.trapModalTab(e,overlay)});
      }
      const stats=document.querySelector('.top .stats');if(stats&&!document.getElementById('momentumPill')){const pill=document.createElement('div');pill.id='momentumPill';pill.className='pill momentum-pill';stats.appendChild(pill)}
      this.camera.onTap=(tile)=>this.handleTileTap(tile);this.camera.onHover=(tile)=>this.handleHover(tile);this.refresh();
    }
    bindEvents(){
      C.events.on('r4:first-resource-earned',()=>this.refreshStarterHandoff());
      C.events.on('civilization:phaser-ready',()=>{
        this.cityStartFailed=false;this.refreshStarterHandoff();
      });
      C.events.on('civilization:phaser-fallback',()=>{
        this.cityStartFailed=true;this.refreshStarterHandoff();
      });
      C.events.on('world:building-placed',()=>this.refreshStarterHandoff());
      C.events.on('reward:celebration',e=>this.showReward(e));C.events.on('reward:micro',e=>this.toast(`🧠 ${e.label}${Number.isFinite(e.momentum)?` · Momentum ${e.momentum}`:''}`));
      C.events.on('world:selected',()=>this.refreshInspector());C.events.on('world:tool',()=>this.refresh());C.events.on('audio:muted',()=>this.refreshToolbar());
      C.events.on('world:building-placed',e=>{this.audio?.build();this.toast(`${e.def?.icon||'🏗️'} Construction started: ${e.def?.name||e.id}`)});
    }
    tool(){return this.world.world.tool||{mode:'inspect',buildingId:null}}
    setTool(mode,buildingId=null){this.world.setTool(mode,buildingId);this.audio?.click();this.refresh()}
    refresh(){this.refreshToolbar();this.refreshMomentum();this.decorateBuildTab();this.decorateCityTab();this.refreshStarterHandoff()}
    refreshMomentum(){const el=document.getElementById('momentumPill');if(el)el.innerHTML=`⚡ Momentum <b>${Math.round(this.rewards.meta.momentum)}</b>`}
    refreshToolbar(){
      const el=document.getElementById('cityToolbar');if(!el)return;const t=this.tool(),label=t.mode==='building'?`Place ${this.world.buildingDef(t.buildingId)?.name||'building'}`:t.mode==='road'?'Build road':t.mode==='bulldoze'?'Remove road':'Inspect';
      el.innerHTML=`<div class="city-tool-status"><span class="tool-dot ${t.mode}"></span><b>${label}</b><small>${t.mode==='inspect'?'Tap a tile · drag to pan · pinch/scroll to zoom':t.mode==='road'?`Roads cost 💰 ${ROAD_COST} per tile`:'Tap a valid tile to place'}</small></div><div class="city-camera-actions"><button class="icon-btn" data-city-action="zoom-out" aria-label="Zoom out">−</button><button class="icon-btn" data-city-action="reset" aria-label="Reset camera">⌂</button><button class="icon-btn" data-city-action="zoom-in" aria-label="Zoom in">+</button><button class="icon-btn" data-city-action="sound" aria-label="Toggle sound">${this.audio?.muted?'🔇':'🔊'}</button></div>`;
      el.querySelectorAll('[data-city-action]').forEach(b=>b.onclick=()=>{const action=b.dataset.cityAction;if(action==='zoom-in')this.camera.zoomBy(1.15);if(action==='zoom-out')this.camera.zoomBy(.87);if(action==='reset')this.world.resetCamera();if(action==='sound')this.audio?.toggle();this.audio?.click();this.refreshToolbar()});
    }
    decorateBuildTab(){const root=document.getElementById('buildTab');if(!root||root.querySelector('.phase6-build-note'))return;root.insertAdjacentHTML('afterbegin','<div class="phase6-build-note">🏗️ <b>Phase 6 placement:</b> buying a building adds it to your city inventory, then switches you to placement mode on the interactive map.</div>')}
    decorateCityTab(){
      const root=document.getElementById('cityTab');if(!root)return;let panel=root.querySelector('.phase6-city-controls');if(!panel){panel=document.createElement('div');panel.className='phase6-city-controls';root.insertAdjacentElement('afterbegin',panel)}
      const inv=this.world.inventory().filter(x=>x.id!=='camp');const t=this.tool();
      panel.innerHTML=`<div class="city-control-head"><div><h3>🗺️ City Planner</h3><div class="muted">Your solved patterns shape the skyline. Place owned buildings and connect districts with roads.</div></div><div class="city-planner-tools"><button class="btn mini ${t.mode==='inspect'?'active-tool':''}" data-tool="inspect">👆 Inspect</button><button class="btn mini ${t.mode==='road'?'active-tool':''}" data-tool="road">🛣️ Road · ${ROAD_COST}</button><button class="btn mini ${t.mode==='bulldoze'?'active-tool':''}" data-tool="bulldoze">🚧 Remove road</button></div></div><div class="placement-inventory"><b>Placement inventory</b><div class="inventory-buttons">${inv.length?inv.map(v=>`<button class="btn inventory-btn ${t.mode==='building'&&t.buildingId===v.id?'active-tool':''}" data-building="${v.id}">${v.def?.icon||'🏢'} ${v.def?.name||v.id} <span>×${v.count}</span></button>`).join(''):'<span class="muted">Everything you own is placed. Buy another building to expand.</span>'}</div></div><div id="tileInspector" class="tile-inspector"></div>`;
      panel.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>this.setTool(b.dataset.tool));panel.querySelectorAll('[data-building]').forEach(b=>b.onclick=()=>this.setTool('building',b.dataset.building));this.refreshInspector();
    }
    refreshInspector(){
      const el=document.getElementById('tileInspector');if(!el)return;const s=this.world.selectedTile();if(!s){el.innerHTML='<span class="muted">Select a tile on the map to inspect it.</span>';return}
      const def=s.buildingId?this.world.buildingDef(s.buildingId):null;
      el.innerHTML=`<div><span class="tag">Tile ${s.x}, ${s.y}</span> ${s.road?'<span class="tag">Road</span>':''}</div><div class="tile-inspector-body">${def?`<div class="inspector-icon">${def.icon||'🏢'}</div><div><b>${def.name||s.buildingId}</b><div class="muted">${def.district||'core'} district</div>${s.buildingId!=='camp'?'<button class="btn mini" data-move-building>Move building</button>':''}</div>`:`<div class="muted">${s.road?'Connected road tile.':'Open land ready for construction.'}</div>`}</div>`;
      const move=el.querySelector('[data-move-building]');if(move)move.onclick=()=>{const result=this.world.unplaceBuilding(s.x,s.y);if(result.ok){this.world.setTool('building',result.id);persist(false);this.refresh();this.toast('Building picked up. Tap a new tile to relocate it.')}};
    }
    handleHover(tile){this.renderer.setHover(tile);const tip=document.getElementById('cityHoverTip');if(!tip)return;if(!this.world.inside(tile.x,tile.y)){tip.classList.add('hidden');return}const t=this.world.tile(tile.x,tile.y),def=t?.buildingId?this.world.buildingDef(t.buildingId):null;tip.textContent=def?`${def.icon||'🏢'} ${def.name}`:t?.road?'🛣️ Road':`Tile ${tile.x}, ${tile.y}`;tip.classList.remove('hidden')}
    handleTileTap(tile){
      if(!this.world.inside(tile.x,tile.y))return;const tool=this.tool();
      if(tool.mode==='inspect'){this.world.select(tile.x,tile.y);persist(false);this.refreshInspector();return}
      if(tool.mode==='road'){
        const existing=this.world.tile(tile.x,tile.y);if(existing?.road){this.world.select(tile.x,tile.y);this.toast('Road already built here.');return}
        if((state.money||0)<ROAD_COST){this.toast('Not enough money for this road tile.');return}
        const r=this.world.setRoad(tile.x,tile.y,true);if(!r.ok){this.toast(r.reason);return}state.money-=ROAD_COST;this.world.select(tile.x,tile.y);persist(false);render();this.audio?.build();return;
      }
      if(tool.mode==='bulldoze'){
        const existing=this.world.tile(tile.x,tile.y);if(!existing?.road){this.toast('There is no road on this tile.');return}this.world.setRoad(tile.x,tile.y,false);persist(false);render();return;
      }
      if(tool.mode==='building'){
        const r=this.world.placeBuilding(tool.buildingId,tile.x,tile.y);if(!r.ok){this.toast(r.reason);return}persist(false);this.world.setTool('inspect');render();this.renderer.focus({x:tile.x,y:tile.y},550);return;
      }
    }
    starterHandoffActive(){
      const state=this.rewards?.state;
      return !!(state?.r4Construction?.coldChoice&&C.ManualConstructionLoop?.starterOffer(state,this.world));
    }
    useStarterHandoff(){
      if(!this.starterHandoffActive())return;
      if(this.cityStartFailed&&!C.phaserCity?.catalog?.open){
        if(typeof persist==='function')persist(false);
        location.reload();
      }else if(C.ManualConstructionLoop?.openStarterBuild(this.rewards.state,this.world)){
        this.hideReward();
      }
    }
    starterHandoffMarkup(id){
      return `<p id="${id}" role="status" data-starter-handoff-status></p><button type="button" class="btn primary reward-continue" data-starter-handoff-button aria-describedby="${id}">Choose your first building</button>`;
    }
    refreshStarterHandoff(){
      const active=this.starterHandoffActive(),overlay=document.getElementById('rewardOverlay');
      let inline=document.getElementById('coldStarterHandoff');
      if(active&&!inline){
        const tab=document.getElementById('challengeTab');
        if(tab){
          inline=document.createElement('section');inline.id='coldStarterHandoff';
          inline.setAttribute('aria-label','Your first building');
          inline.innerHTML=this.starterHandoffMarkup('coldStarterStatus');
          inline.querySelector('button').addEventListener('click',()=>this.useStarterHandoff());
          tab.prepend(inline);
        }
      }
      if(inline)inline.hidden=!active||overlay?.classList.contains('show')===true;
      if(!active)return;
      const ready=!!C.phaserCity?.catalog?.open,failed=!ready&&this.cityStartFailed;
      const message=ready?'Starter supplies saved. Choose a Housing Block or Recovery Park.'
        :failed?'City couldn’t open. Reload to choose your building. Your Python pass is saved.'
        :'Python passed. City is still loading. Your starter supplies are saved.';
      for(const root of [inline,overlay]){
        const status=root?.querySelector('[data-starter-handoff-status]'),button=root?.querySelector('[data-starter-handoff-button]');
        if(!status||!button)continue;
        if(status.textContent!==message)status.textContent=message;
        const label=failed?'Reload City':'Choose your first building';
        if(button.textContent!==label)button.textContent=label;
        if(button.disabled!==(!ready&&!failed))button.disabled=!ready&&!failed;
      }
    }
    reviewGoalReward(id){
      const state=C.game?.state||this.rewards?.state,receipt=this.goalReturn,catalog=C.phaserCity?.catalog;
      const valid=()=>receipt?.id===id&&receipt.challengeId===state?.current
        &&(C.game?.state||this.rewards?.state)===state
        &&C.BuildingCatalogUI?.currentGoalReceipt?.(state,this.world,receipt);
      if(!valid()||!catalog?.open||!C.ionicShell?.go&&typeof switchTab!=='function')return false;
      this.hideReward();
      if(C.ionicShell?.go)C.ionicShell.go('city');
      else switchTab('city');
      const reveal=()=>{
        const shell=document.getElementById('codeopolisIonicShell');
        if(this.rewardPending||shell&&shell.dataset.view!=='city'||!valid()||C.phaserCity?.catalog!==catalog)return;
        // An explicit read-only review. The older funding/campaign/repair
        // return (if any) remains independent, and no plot is selected.
        catalog.open(null,{reviewId:id});
      };
      if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(()=>window.requestAnimationFrame(reveal));
      else reveal();
      return true;
    }
    showReward(e){
      const overlay=document.getElementById('rewardOverlay'),card=document.getElementById('rewardCard');if(!overlay||!card)return;clearTimeout(this.rewardTimer);
      const title=e.assisted||e.approachCoached?'MISSION CLEARED':e.first?'MISSION SOLVED':'REVIEW COMPLETE',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
      /* Whole numbers only: money picks up fractional multipliers on its way in, and the
         card was printing deltas like +100.99140379624077. */
      const n=v=>Math.max(0,Math.round(Number(v)||0)).toLocaleString(),I=(name,fallback,size)=>C.UIIcons?.img?.(name,{size})||fallback,stat=(icon,value,label)=>`<div><span aria-hidden="true">${icon}</span><b>${value}</b><small>${label}</small></div>`;
      const state=C.game?.state||this.rewards?.state,starter=state?.r4Construction;
      this.neighborhoodReturn=C.ManualConstructionLoop?.neighborhoodWin?.(state,this.world,e)||null;
      const cold=this.starterHandoffActive();
      const chooseFirst=!!(starter?.manualStart&&starter.stage==='build'&&starter.starterSuppliesIssued&&this.world.placedBuildings?.().length===0);
      const block=this.neighborhoodReturn,place=block&&this.world.buildingDef(block.buildingId);
      this.repairReturn=e.repairCompletion?.challengeId===e.challenge.id?e.repairCompletion:null;
      const repair=this.repairReturn,repairBack=repair?`<section class="reward-neighborhood" data-repair-receipt aria-label="Completed building repair"><div class="reward-neighborhood-label">BUILDING REPAIRED</div><b>${esc(repair.buildingName)}</b><span>Condition ${Math.round(repair.healthBefore)}% → 100%. Other road, power and supply needs may remain.</span></section><div class="reward-actions reward-block-action"><button type="button" class="btn primary reward-continue" data-reward-repair>Review repaired plot</button></div>`:'';
      const wind=e.catalogCompletion,goal=e.goalProgress;
      this.goalReturn=goal&&goal.challengeId===e.challenge.id&&goal.challengeId===state?.current
        &&C.BuildingCatalogUI?.currentGoalReceipt?.(state,this.world,goal)?goal:null;
      const goalReturn=this.goalReturn,sharedGoal=!!(goalReturn&&wind?.buildingId===goalReturn.id&&wind.returnPending&&wind.challengeId===e.challenge.id);
      const goalCopy=goalReturn?`<div class="reward-goal-progress" data-build-goal-progress="${esc(goalReturn.id)}" data-goal-ready="${goalReturn.newlyReady}" aria-label="Build goal progress"><div class="reward-neighborhood-label">YOUR BUILD GOAL · ${goalReturn.newlyReady?'NOW READY':'PROGRESS'}</div>${sharedGoal&&wind.purchaseFunding?'':`<b>${esc(goalReturn.name)}</b>`}<small>Shortfall at accepted pass → current quote</small><strong data-build-goal-shortfall>${esc(goalReturn.beforeMissing)} → ${esc(goalReturn.afterMissing)}</strong><span data-build-goal-status>${esc(goalReturn.beforeStatus===goalReturn.afterStatus?goalReturn.afterStatus:goalReturn.beforeStatus+' → '+goalReturn.afterStatus)}</span>${goalReturn.payoutText&&!(sharedGoal&&wind.purchaseFunding)?`<small>Actual mission payout: ${esc(goalReturn.payoutText)}. Not reserved.</small>`:''}${sharedGoal&&wind.purchaseFunding?'':'<small>No purchase made.</small>'}${sharedGoal?'':`<button type="button" class="btn reward-goal-action" data-reward-build-goal="${esc(goalReturn.id)}" aria-describedby="goalRewardStatus">Review build goal · ${esc(goalReturn.name)}</button><small id="goalRewardStatus" role="status" data-build-goal-review-status></small>`}</div>`:'';
      const separateGoal=goalCopy&&!(sharedGoal&&wind.purchaseFunding)?`<section class="reward-neighborhood reward-goal-receipt">${goalCopy}</section>`:'';
      const windBack=wind?.buildingId&&wind.returnPending&&wind.challengeId===e.challenge.id
        ?`${wind.purchaseFunding?`<section class="reward-neighborhood" data-purchase-funding-receipt aria-label="Purchase supplies earned"><div class="reward-neighborhood-label">BUILDING SUPPLIES · PYTHON PASSED</div><b>${esc(wind.building?.name||wind.buildingId)}</b><span>${esc(wind.feedback?.detail||'Review the current quote. No purchase made.')}</span>${sharedGoal?goalCopy:''}</section>`:''}<div class="reward-actions reward-block-action"><button type="button" class="btn primary reward-continue" ${wind.buildingId==='solar'?'data-reward-wind-farm':'data-reward-catalog'}>Review ${esc(wind.building?.name||wind.buildingId)}</button></div>`:'';
      this.campaignReturn=block?null:e.campaignCompletion||null;
      const campaign=this.campaignReturn,service=campaign&&C.InterviewCityCampaign?.serviceReceipt?.(state,this.world,campaign);
      this.campaignBonus=service&&C.CityPayoff?.campaignBonusPlot?.(this.world,campaign);
      const city=C.CityPayoff?.summary?.(undefined,{returnPlot:block||campaign?.origin})||[],coach=C.CityPayoff?.mentor?.(),canShow=!!C.phaserCity?.host&&!!C.CityPayoff?.worthShowing?.();
      const quote=coach?`<figure class="reward-mentor"><span aria-hidden="true">${esc(coach.icon)}</span><blockquote>${esc(coach.text)}</blockquote><figcaption>${esc(coach.name)}${coach.role?` · ${esc(coach.role)}`:''}</figcaption></figure>`:'';
      const cityRows=city.length?`<div class="reward-city"><div class="reward-city-head">Your city</div>${city.map(r=>`<div class="reward-city-row reward-city-${r.key}"><span aria-hidden="true">${r.ico?I(r.ico,r.icon,22):r.icon}</span><b>${esc(r.text)}</b><small>${esc(r.detail)}</small></div>`).join('')}</div>`:'';
      const placeName=place?.name||block?.buildingId;
      const receiptName=city.some(r=>r.separateBonus)?`Your original ${placeName}`:placeName;
      const back=block?`<section class="reward-neighborhood" data-block-return-receipt aria-label="Completed neighborhood job"><div class="reward-neighborhood-label">NEIGHBORHOOD JOB COMPLETE</div><b>${esc(receiptName)}</b><span>${esc(block.confirmation)}</span></section><div class="reward-actions reward-block-action"><button class="btn primary reward-continue" data-reward-neighborhood>Back to your block →</button></div>`:'';
      const campaignCredit=service&&C.InterviewCityCampaign?.rewardReceiptLabel?.(campaign);
      const campaignBack=service?`<section class="reward-neighborhood" aria-label="Completed Campaign job" data-supply-outcome="${esc(service.supplyOutcome||'')}"><div class="reward-neighborhood-label">CAMPAIGN · PYTHON PASSED</div><b>${esc(campaign.need?.title)}</b>${campaignCredit?`<strong class="reward-campaign-credit" data-campaign-reward-credit>${esc(campaignCredit)}</strong>`:''}<span id="campaignRewardStatus" role="status" data-campaign-reward-status>${esc([service.status,service.next].filter(Boolean).join(' '))}</span></section><div class="reward-actions reward-block-action">${service.canReturn?'<button type="button" class="btn primary reward-continue" data-reward-campaign aria-describedby="campaignRewardStatus">'+(campaign.need?.kind==='upgrade'?'Review upgrade':'Show original plot')+'</button>':'<button type="button" class="btn primary reward-continue" data-close-reward>Return to Codeopolis</button>'}</div>`:'';
      const bonusAction=this.campaignBonus?`<div class="reward-actions"><button type="button" class="btn reward-next" data-reward-campaign-bonus>Inspect bonus ${esc(this.campaignBonus.name)}</button></div>`:'';
      const stackExplanation=e.first&&e.fromAssemble&&e.challenge.id==='valid-parens'?[
        '<details class="reward-stack-explanation" data-stack-guard-explanation>',
        `<summary>${STACK_GUARD_LESSON.title}</summary>`,
        STACK_GUARD_LESSON.body,
        '</details>'
      ].join(''):'';
      overlay.classList.toggle('reward-local-return',!!(block||service||cold||repair));
      overlay.classList.toggle('reward-cold-starter',cold);
      overlay.classList.toggle('reward-campaign-return',!!service);
      card.innerHTML=`<button class="reward-close" data-close-reward aria-label="Close">×</button><div class="reward-kicker">${e.assisted?'ASSISTED SOLVE':e.approachCoached?'COACHED SOLVE':e.first?'NEW KNOWLEDGE':'PRACTICE REVIEW'}</div><div class="reward-title" id="rewardHeading">${title}</div><div class="reward-problem">${esc(e.challenge.title)}</div><div class="reward-pattern">${esc(e.challenge.pattern)}</div>${back}${campaignBack}${windBack}${repairBack}${separateGoal}${cold?`<div class="reward-neighborhood cold-starter-modal">${this.starterHandoffMarkup('coldStarterRewardStatus')}</div>`:""}${block?stackExplanation:""}${quote}${cityRows}${bonusAction}<div class="reward-grid">${stat(I('credits','💰',26),'+'+n(e.moneyDelta),'credits')}${stat(I('insight','🔬',26),'+'+n(e.researchDelta),'Research (tech)')}${stat('🏙️','+'+n(e.masteryDelta),'district XP')}${stat(I('momentum','⚡',26),n(e.momentum),'momentum')}</div>${e.breakthrough?`<div class="breakthrough"><span>✨ RESEARCH BREAKTHROUGH</span><b>${esc(e.breakthrough.title)}</b><p>${esc(e.breakthrough.text)}</p><small>+${n(e.breakthrough.researchBonus)} bonus research</small></div>`:''}${block||service||cold||windBack||repairBack?'':`<div class="reward-actions">${chooseFirst?'<button class="btn primary reward-continue" data-reward-first-build>Choose your first building →</button>':canShow?'<button class="btn primary reward-continue" data-reward-city>See it in your city →</button><button class="btn reward-next" data-reward-next>Next mission</button>':'<button class="btn primary reward-continue" data-close-reward>Return to Codeopolis</button>'}</div>`}${block?"":stackExplanation}`;
      /* No auto-dismiss. The card closed itself after seven seconds, often before the
         player had read it, and there is a choice to make here. */
      overlay.classList.add(`intensity-${Math.min(4,e.intensity)}`);
      this.rewardPending=true;
      if(!service&&!repair&&Number.isFinite(e.x))this.renderer.focus({x:e.x,y:e.y},800);
      if(document.getElementById('discoveryOverlay')?.classList.contains('show'))this.suspendRewardForDiscovery();
      else this.resumeRewardAfterDiscovery();
      this.refreshStarterHandoff();
    }
    // A discovery can be earned synchronously before the solve's receipt is
    // rendered. Keep its exact actions/state intact, but do not expose a
    // second interactive or painted modal until the discovery queue is done.
    suspendRewardForDiscovery(){
      const overlay=document.getElementById('rewardOverlay');if(!overlay)return;
      if(overlay.contains(document.activeElement))document.activeElement?.blur?.();
      overlay.inert=true;overlay.setAttribute('aria-hidden','true');overlay.classList.remove('show');
    }
    resumeRewardAfterDiscovery(){
      const overlay=document.getElementById('rewardOverlay'),card=document.getElementById('rewardCard');
      if(!this.rewardPending||!overlay||!card)return false;
      overlay.inert=false;overlay.removeAttribute('aria-hidden');overlay.classList.add('show');
      this.refreshStarterHandoff();
      requestAnimationFrame(()=>{
        if(!overlay.inert&&overlay.classList.contains('show'))(card.querySelector('[data-reward-city],.reward-continue:not([disabled])')||card.querySelector('.reward-close'))?.focus?.({preventScroll:true});
      });
      return true;
    }
    static trapModalTab(event,overlay){
      if(event.key!=='Tab')return;
      const controls=[...overlay.querySelectorAll('button:not([disabled]),summary,a[href],input:not([disabled]),[tabindex="0"]')].filter(el=>el.getClientRects().length&&!el.closest('[hidden],[inert]'));
      if(!controls.length)return;
      const first=controls[0],last=controls[controls.length-1],active=document.activeElement;
      if(!overlay.contains(active)||(event.shiftKey&&active===first)||(!event.shiftKey&&active===last)){
        event.preventDefault();(event.shiftKey?last:first).focus({preventScroll:true});
      }
    }
    hideReward(){
      this.rewardPending=false;
      this.neighborhoodReturn=null;this.repairReturn=null;this.campaignReturn=null;this.campaignBonus=null;this.goalReturn=null;
      const overlay=document.getElementById('rewardOverlay');
      if(overlay){
        const wasShown=overlay.classList.contains('show');
        if(overlay.contains(document.activeElement))document.activeElement?.blur?.();
        // Explicit navigation must not paint or focus an old receipt over the City.
        overlay.inert=true;
        overlay.setAttribute('aria-hidden','true');
        overlay.className='reward-overlay';
        const catalog=C.phaserCity?.catalog,pending=(C.game?.state||this.rewards?.state)?.learningCity?.pending;
        // This named return already opened its exact card under the reward.
        // Leaving the reward must not leave keyboard focus on the page body.
        const view=document.getElementById('codeopolisIonicShell')?.dataset.view;
        if(wasShown&&(!view||view==='city')&&catalog?.reviewId==='solar'&&catalog.isOrdinaryOpen?.()
          &&pending?.buildingId==='solar'&&pending.windMaterials)catalog.focusReview?.();
      }
      clearTimeout(this.rewardTimer);
      this.refreshStarterHandoff();
    }
    toast(message,tone=''){let t=document.getElementById('gameToast');if(!t){t=document.createElement('div');t.id='gameToast';t.className='game-toast';t.setAttribute('role','status');document.body.appendChild(t)}t.classList.toggle('game-toast-neighborhood',tone==='neighborhood');t.textContent=message;t.classList.remove('show');requestAnimationFrame(()=>t.classList.add('show'));clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>t.classList.remove('show'),2600)}
  }
  GameUI.stackGuardLesson=STACK_GUARD_LESSON;
  C.register('GameUI',GameUI);
})(window.Codeopolis);
