(function(C){
  'use strict';
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  class CityServicesUI{
    constructor(host,world){this.host=host;this.world=world;this.install();this.bind();this.render()}
    install(){
      if(document.getElementById('p1ServicesFab'))return;
      const style=document.createElement('style');
      style.textContent=`
        .p1-services-fab{position:absolute;right:12px;bottom:162px;z-index:70;border:0;border-radius:999px;padding:11px 15px;background:#526c80;color:#fff;font-weight:900;box-shadow:0 5px 18px #0007;min-height:44px}
        .p1-services-fab.warn{background:#a65d35;color:#fff}
        .p1-services{position:absolute;left:8px;right:8px;bottom:8px;z-index:128;box-sizing:border-box;max-height:calc(100% - 16px);overflow:auto;overscroll-behavior:contain;background:#101b25;border:1px solid #496474;border-radius:15px;color:#eef5f3;padding:0 12px 12px;box-shadow:0 10px 35px #000a;font:13px/1.4 system-ui}
        .p1-services.hidden{display:none}
        .p1-services-head{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 0;background:#101b25;border-bottom:1px solid #35505a}
        .p1-services-head h2{font-size:16px;margin:0}
        .p1-services-head p{font-size:12px;color:#c9d5d7;margin:2px 0}
        .p1-services-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:10px}
        .p1-service-card{padding:8px;border-radius:10px;background:#172733;border:1px solid #314a57;font-size:12px}
        .p1-service-card b{display:block;font-size:13px}
        .p1-service-numbers{display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 8px;margin-top:4px}
        .p1-service-numbers strong{color:#fff}
        .p1-service-meter{height:6px;background:#273b46;border-radius:99px;overflow:hidden;margin-top:6px}
        .p1-service-meter i{display:block;height:100%;background:#66c98d}
        .p1-service-card.short .p1-service-meter i{background:#efb073}
        .p1-service-difference{color:#b9efcc;margin-top:3px;font-weight:700}
        .p1-service-card.short .p1-service-difference{color:#ffcf9b}
        .p1-services-issues{margin-top:10px;color:#e9f0eb}
        .p1-services-issues h3{font-size:14px;margin:0 0 4px}
        .p1-services-lot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px;background:#192b36;border:1px solid #39586a;border-radius:9px;margin-top:6px}
        .p1-services-lot small{display:block;color:#c8d7dc}
        .p1-services button{min-height:44px;min-width:44px;border:1px solid #587684;border-radius:8px;background:#294553;color:#fff;padding:5px 9px;font-weight:700;touch-action:manipulation}
        .p1-services button:focus-visible{outline:2px solid #ffe6a0;outline-offset:2px}
        .p1-services button[data-service-plan]{background:#f3d08a;color:#251e12}
        .p1-services button:disabled{opacity:.65}
        .p1-service-migration{margin-top:10px;padding:9px;background:#192b36;border:1px solid #39586a;border-radius:10px;color:#e9f0eb;overflow-wrap:anywhere}
        .p1-service-migration h3{font-size:14px;margin:0 0 5px}
        .p1-service-migration p{margin:4px 0}
        .p1-service-migration small{display:block;color:#c8d7dc;margin-top:5px}
        .p1-service-migration .migration-counts{display:flex;flex-wrap:wrap;gap:5px 14px}
        .p1-service-housing-action{display:grid;gap:4px;margin-top:8px;color:#ffd2a8}
        .phaser-city-host:has(>.p1-services:not(.hidden))>.hud-dock,.phaser-city-host:has(>.p1-services:not(.hidden))>.r12-custom-fab{visibility:hidden}
        @media(max-width:899px){.p1-services-fab{right:10px;bottom:158px}.p1-services-grid{grid-template-columns:1fr}.p1-service-card{padding:6px 8px}.p1-services{max-height:calc(100% - 16px)}}
      `;
      document.head.appendChild(style);
      const fab=document.createElement('button');fab.id='p1ServicesFab';fab.className='p1-services-fab';fab.onclick=()=>this.toggle();fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-controls','p1ServicesPanel');this.host.appendChild(fab);this.fab=fab;
      const panel=document.createElement('section');panel.className='p1-services hidden';panel.id='p1ServicesPanel';panel.setAttribute('aria-label','City Services');this.host.appendChild(panel);this.panel=panel;
    }
    bind(){for(const e of ['world:road-changed','world:building-placed','world:building-unplaced','world:building-upgraded','world:building-demolished','world:city-restored','world:construction-complete','world:tool','population:updated','population:demand-changed','population:simulation-ready','economy:updated','building:operations-updated','city-crisis:resolved','city-crisis:triggered','planning:overlay-changed'])C.events.on(e,()=>this.render())}
    toggle(){if(this.panel?.classList.contains('hidden')){this.panel.classList.remove('hidden');this.fab.setAttribute('aria-expanded','true');this.render();this.panel.scrollTop=0;this.panel.querySelector('.p1-services-close')?.focus({preventScroll:true})}else this.close(true)}
    close(restore=false){this.panel?.classList.add('hidden');this.fab?.setAttribute('aria-expanded','false');if(restore)this.fab?.focus({preventScroll:true})}
    collapseDock(){const more=this.host.querySelector('.hud-dock-open .hud-dock-more');if(more)more.click()}
    meter(r){return Math.max(0,Math.min(100,Math.round((r||0)*100)))}
    card(key,icon,name,demand,capacity,ratio,dlabel,slabel){
      const d=Math.round(demand),cap=Math.round(capacity),delta=Math.round(capacity-demand);
      return `<div class="p1-service-card ${delta<0?'short':''}" data-service-card="${key}"><b>${icon} ${name}</b><div class="p1-service-numbers"><span>${dlabel} <strong>${d}</strong></span><span>${slabel} <strong>${cap}</strong></span></div><div class="p1-service-meter" aria-label="${this.meter(ratio)}% of demand covered"><i style="width:${this.meter(ratio)}%"></i></div><div class="p1-service-difference">${Math.abs(delta)} ${delta<0?'short':'available'}</div></div>`;
    }
    migration(s){
      const state=this.world.state||C.game?.state;
      const m=state&&C.PopulationSimulation?.summary?.(state,this.world);
      const floor=Math.round(s.workforceFloor),extra=Math.round(s.workforceFloorContribution);
      const workforce=`<small>Minimum workforce ${floor}: ${Math.round(s.workers)} workers available${extra>0?`, including ${extra} from the minimum`:''}. Workers are not a resident count.</small>`;
      if(!m?.migration)return `<p>Residents ${Math.round(s.population)} · Migration projection loading.</p>${workforce}`;
      const f=m.migration,gap=m.netMigration,direction=gap>0?'Moving in':gap<0?'Moving out':'At target';
      const targetBase=Math.round(f.baseCapacity*10)/10;
      const limit=f.housing<=f.jobSupport?'Building housing limits the starting population.':f.noJobsFallback?'No non-housing jobs yet: migration starts from 25% of building housing.':'Non-housing jobs limit the starting population.';
      const basePlaces=Math.max(0,Math.round(s.housingCapacity-m.housingCapacity));
      const crisis=f.crisisAffected?`<small>${f.crisisAffected} crisis-affected building${f.crisisAffected===1?'':'s'}. Effective building capacities already include crisis effects.</small>`:'';
      return `<p class="migration-counts"><strong>Residents ${m.population}</strong><strong>Target ${m.targetPopulation}</strong></p>
        <p><b>${direction}</b>${gap?` · ${Math.abs(gap)} ${gap>0?'below':'above'} target`:''}. This is the current pressure, not an instant move.</p>
        <p>Building housing ${m.housingCapacity} · Jobs ${m.jobs} · Roads ${Math.round(m.roadCoverage*100)}% · Power ${Math.round(m.powerCoverage*100)}% · Modeled happiness ${m.happiness}%</p>
        <small>${limit} Base ${targetBase} × desirability ${(f.desirability*100).toFixed(1)}% gives target ${m.targetPopulation}. Desirability reflects happiness, roads and power; crowding and employment affect happiness.</small>
        ${basePlaces?`<small>Service housing includes ${basePlaces} extra baseline places; migration uses building housing.</small>`:''}
        ${crisis}${workforce}`;
    }
    powerGuidance(s){
      const o=C.CityPowerGuide?.overview(this.world);
      if(!o?.net)return {html:'<h3>Powered roads</h3><p>Grid data is loading.</p>',action:null};
      const connected=o.consumers.length-o.unpowered.length;
      const text=`<h3>Powered road connection ${connected}/${o.consumers.length}</h3><p>Nominal city supply ${Math.round(s.powerSupply)} is not distributed power. Connected generators supply ${Math.round(o.net.powerSupply)} to their road network.</p>`;
      if(!o.unpowered.length)return {html:text+'<small>Every current power-consuming plot is connected. Capacity can still be limited.</small>',action:null};
      const rows=o.unpowered.map(b=>`${esc(b.name)} (tile ${b.x}, ${b.y})`).join(' · ');
      const target=o.unpowered.find(b=>!(b.profile?.powerSupply>0))||o.unpowered[0];
      const plan=C.CityPowerGuide.plan(this.world,target);
      const detail=plan.kind==='review-generator'?'No generator is placed. Review the Wind Farm’s actual cost and research requirements.':
        plan.kind==='connect'?`Connect the existing ${esc(plan.generator.name)} to ${esc(target.name)} with ${plan.steps.length} new road tile${plan.steps.length===1?'':'s'}. You choose and place every road.`:
        'No legal powered route is available through current plots. Locate the building to see its surroundings.';
      const label=plan.kind==='review-generator'?'Review Wind Farm':plan.kind==='connect'?'Locate &amp; plan powered connection':'Locate unpowered building';
      return {html:text+`<p>Unpowered: ${rows}</p><p>${detail}</p><button type="button" data-service-power-action ${this.world.world.tool?.mode==='inspect'?'':'disabled'}>${label}</button>`,action:{kind:plan.kind,target}};
    }
    powerAction(expected){
      if(this.world.world.tool?.mode!=='inspect')return;
      const current=this.powerGuidance(this.world.cityServiceSummary()).action;
      if(!current||current.kind!==expected.kind||current.target.x!==expected.target.x||current.target.y!==expected.target.y||current.target.id!==expected.target.id||current.target.placedAt!==expected.target.placedAt){this.render();return}
      const keyboard=document.activeElement?.hasAttribute?.('data-service-power-action');
      this.close();this.collapseDock();
      if(current.kind==='review-generator'){C.phaserCity?.catalog?.open?.(null,{reviewId:'solar',opener:this.fab});return}
      if(current.kind==='connect'){if(!C.phaserCity?.roads?.startPowerConnection?.(current.target,{keyboard}))this.toggle();return}
      this.world.select(current.target.x,current.target.y);
      C.get?.('Phase44MobileCamera')?.focusSelection?.();
    }
    resolution(s,receipt){
      if(!receipt)return '';
      const warnings=[];
      if(s.disconnected>0)warnings.push(s.disconnected+' building'+(s.disconnected===1?'':'s')+' without road access');
      if(s.powerDemand>s.powerSupply)warnings.push('power shortfall '+Math.round(s.powerDemand-s.powerSupply));
      if(s.workerDemand>s.workers)warnings.push('workforce shortfall '+Math.round(s.workerDemand-s.workers));
      if(s.population>s.housingCapacity)warnings.push('housing shortfall '+Math.round(s.population-s.housingCapacity));
      const spill=receipt.spilloverCount>0?'; citywide 10% penalty on '+receipt.spilloverCount+' other buildings also cleared':'';
      const previous=receipt.affectedCount?receipt.lossPct+'% crisis penalty removed on '+receipt.affectedCount+' affected building'+(receipt.affectedCount===1?'':'s'):'No remaining placed building had the named crisis penalty';
      return `<h3>✅ Last crisis resolved</h3><p><b>${esc(receipt.title)} · Level ${receipt.severity}</b></p><p>Judged Python: ${esc(receipt.challengeTitle)}</p><p>${esc(previous+spill)}.</p><small>${warnings.length?'Still needs attention: '+esc(warnings.join(' · ')):'No current road, power, workforce or housing shortage.'} The coding response removed the crisis modifier, not all underlying causes.</small>`;
    }
    currentLot(x,y){return this.world.cityServiceSummary?.().disconnectedBuildings?.find(b=>b.x===x&&b.y===y)}
    locate(lot,plan,keyboard=false){
      const current=this.currentLot(lot.x,lot.y);
      if(!current||current.id!==lot.id||current.placedAt!==lot.placedAt||this.world.world.tool?.mode!=='inspect'){this.render();return}
      const roads=C.phaserCity?.roads;
      if(plan&&!roads?.canStartServiceLot?.(current)){this.render();return}
      this.close();this.collapseDock();
      if(plan){
        if(!roads.startServiceLot(current,{keyboard})){this.toggle();return}
      }else{
        this.world.select(current.x,current.y);
        C.get?.('Phase44MobileCamera')?.focusSelection?.();
      }
    }
    powerMapActive(){return C.phaserCity?.planning?.mode==='power'}
    powerMapAction(){
      const planning=C.phaserCity?.planning;
      if(!planning||this.world.world.tool?.mode!=='inspect')return;
      planning.setMode(this.powerMapActive()?'none':'power',{openPanel:false});
      this.close();this.collapseDock();
    }
    render(){
      const s=this.world.cityServiceSummary?.();if(!s)return;
      if(this.fab){const label=this.powerMapActive()?'⚡ Power map':s.healthy?'⚡ Services':'⚠️ Services';if(this.fab.textContent!==label)this.fab.textContent=label;this.fab.classList.toggle('warn',!s.healthy);this.fab.setAttribute('aria-label',this.powerMapActive()?'City services · Power map active':'City services')}
      if(!this.panel||this.panel.classList.contains('hidden'))return;
      const road=C.phaserCity?.roads,inspect=this.world.world.tool?.mode==='inspect';
      const lots=s.disconnectedBuildings||[],housing=s.housingRatio<.999&&!!C.phaserCity?.catalog,
        quote=housing?C.MultiResourceEconomy?.previewHousing?.(this.world):null,
        build=quote?.build,upgrade=quote?.upgrade,
        buildText=build?`Example finished home at tile ${build.x}, ${build.y}: capacity ${build.before.capacity} → ${build.after.capacity}; shortage ${build.before.shortage} → ${build.after.shortage} at today's ${build.before.residents} residents.`: 'No legal Housing Block estimate is available yet.',
        upgradeText=upgrade?`Upgrade House at tile ${upgrade.x}, ${upgrade.y} (Level ${upgrade.level} → ${upgrade.nextLevel}): capacity +${upgrade.delta}; shortage ${upgrade.before.shortage} → ${upgrade.after.shortage}. Cost: ${C.MultiResourceEconomy.format(upgrade.cost)}.`:'',
        gap='Housing pressure: '+Math.round(s.population-s.housingCapacity)+' more places needed.',
        cards=this.card('power','⚡','Power',s.powerDemand,s.powerSupply,s.powerRatio,'Demand','Supply')+
          this.card('workforce','👷','Workforce',s.workerDemand,s.workers,s.workerRatio,'Workers needed','Workers available')+
          this.card('housing','🏠','Housing',s.population,s.housingCapacity,s.housingRatio,'Residents','Capacity'),
        power=this.powerGuidance(s),migration=this.migration(s),receipt=C.CityCrisisSystem?.lastResolution?.(this.world.state||C.game?.state),
        receiptMarkup=this.resolution(s,receipt),
        layoutKey=JSON.stringify([power.action?.kind||null,power.action?.target?.id,power.action?.target?.x,power.action?.target?.y,power.action?.target?.placedAt,receipt?.crisisId||null,inspect,this.powerMapActive(),!!C.phaserCity?.planning,s.roadRequiredTotal,lots.map(b=>[b.x,b.y,b.id,b.name,b.placedAt,!!road?.canStartServiceLot?.(b)]),housing,!!(build?.reduction>0),upgrade?.reduction>0&&[upgrade.x,upgrade.y,upgrade.placedAt,upgrade.level],s.healthy]);
      // Population and economy ticks must not remove a button while a player
      // scrolls, taps, or uses the keyboard. Update only the numeric cards
      // unless the actual actionable lot identities/capabilities change.
      if(this.layoutKey===layoutKey&&this.panel.querySelector('.p1-services-grid')){
        if(this.cardMarkup!==cards){this.panel.querySelector('.p1-services-grid').innerHTML=cards;this.cardMarkup=cards}
        const migrationBody=this.panel.querySelector('[data-service-migration-body]');
        if(migrationBody&&this.migrationMarkup!==migration){migrationBody.innerHTML=migration;this.migrationMarkup=migration}
        const powered=this.panel.querySelector('[data-service-power]');
        if(powered&&this.powerMarkup!==power.html){
          const template=document.createElement('template');template.innerHTML=power.html;
          const currentButton=powered.querySelector('[data-service-power-action]'),nextButton=template.content.querySelector('[data-service-power-action]');
          if(currentButton&&nextButton){
            for(const child of [...powered.children])if(child!==currentButton)child.remove();
            nextButton.remove();powered.insertBefore(template.content,currentButton);
          }else powered.innerHTML=power.html;
          this.powerMarkup=power.html;
        }
        const receiptEl=this.panel.querySelector('[data-service-crisis-receipt]');if(receiptEl&&this.receiptMarkup!==receiptMarkup){receiptEl.innerHTML=receiptMarkup;this.receiptMarkup=receiptMarkup}
        const label=this.panel.querySelector('[data-service-housing-gap]');if(label&&label.textContent!==gap)label.textContent=gap;
        for(const [selector,value] of [['[data-service-housing-preview]',buildText],['[data-service-housing-upgrade-preview]',upgradeText]]){const el=this.panel.querySelector(selector);if(el&&el.textContent!==value)el.textContent=value}
        return;
      }
      this.layoutKey=layoutKey;this.cardMarkup=cards;this.migrationMarkup=migration;this.receiptMarkup=receiptMarkup;this.powerMarkup=power.html;
      const html=`<div class="p1-services-head"><div><h2>🏙️ City Services</h2><p>Citywide capacity and the roads buildings need.</p></div><button type="button" class="p1-services-close" aria-label="Close services">×</button></div>

        ${receipt?'<section class="p1-service-migration" data-service-crisis-receipt>'+receiptMarkup+'</section>':''}
        <div class="p1-services-issues"><h3>Road access ${s.roadRequiredTotal-s.disconnected}/${s.roadRequiredTotal}</h3>
        ${lots.length?'<p>Connect a building to improve its service. You choose where to build the road.</p>':'<p>All road-required buildings have road access.</p>'}
        ${lots.map(b=>{const plan=!!road?.canStartServiceLot?.(b);return `<div class="p1-services-lot" data-service-lot="${b.x},${b.y}" data-service-instance="${esc(b.id)}:${esc(b.placedAt)}"><div id="p1-service-lot-${b.x}-${b.y}"><b>${esc(b.name)}</b><small>Tile ${b.x}, ${b.y} · No road access</small></div><button type="button" aria-describedby="p1-service-lot-${b.x}-${b.y}" ${plan?'data-service-plan':'data-service-locate'} ${inspect?'':'disabled'}>${plan?'Locate &amp; plan road':'Locate building'}</button></div>`}).join('')}
        </div>
        <div class="p1-services-grid">${cards}</div><section class="p1-service-migration" data-service-power>${power.html}</section>
        ${C.phaserCity?.planning?`<section class="p1-service-migration" data-service-power-map><h3>Local power map</h3><p>Green: connected · red: no powered road · amber: limited or isolated · blue: connected generator · gray: no demand · purple: construction. This shows grid access, not guaranteed building output.</p><button type="button" data-power-map-toggle aria-pressed="${this.powerMapActive()}" ${inspect?'':'disabled'}>${this.powerMapActive()?'Close power map':'Show power map'}</button></section>`:''}
        <div class="p1-services-issues">
        ${housing?`<div class="p1-service-housing-action"><span data-service-housing-gap>${gap}</span><span data-service-housing-preview>${esc(buildText)}</span><small>Buying alone adds no residents or housing. Finish construction; service, supply, crises and migration can change the estimate.</small>${build?.reduction>0?`<button type="button" data-service-housing ${inspect?'':'disabled'}>Review Housing Block</button>`:'<small>Do not buy a home just to fix this shortage until a useful plot is available.</small>'}${upgrade?.reduction>0?`<span data-service-housing-upgrade-preview>${esc(upgradeText)}</span><button type="button" data-service-housing-upgrade ${inspect?'':'disabled'}>Review house upgrade</button>`:''}</div>`:''}
        ${s.healthy?'<p>✅ All city services are healthy.</p>':''}</div><section class="p1-service-migration" data-service-migration><h3>Population &amp; migration</h3><div data-service-migration-body>${migration}</div></section>`;
      const active=document.activeElement,row=active?.closest?.('[data-service-lot]'),lotKey=row?.dataset.serviceLot;
      const focusMap=active?.hasAttribute?.('data-power-map-toggle'),focusPower=active?.hasAttribute?.('data-service-power-action'),focusClose=active?.classList?.contains('p1-services-close'),focusHousing=active?.hasAttribute?.('data-service-housing'),focusUpgrade=active?.hasAttribute?.('data-service-housing-upgrade');
      const scroll=this.panel.scrollTop;
      // The migration heading is also the player's scroll destination.
      // Keep that section physically attached when a real road/housing
      // action changes the other sections. Only its live numeric body is
      // replaced. The sticky header and other controls remain direct
      // children of the same scroll surface.
      const stableMigration=this.panel.querySelector('[data-service-migration]');
      if(stableMigration){
        const template=document.createElement('template');template.innerHTML=html;
        template.content.querySelector('[data-service-migration]')?.remove();
        for(const child of [...this.panel.children])if(child!==stableMigration)child.remove();
        this.panel.insertBefore(template.content,stableMigration);
        const body=stableMigration.querySelector('[data-service-migration-body]');if(body)body.innerHTML=migration;
      }else this.panel.innerHTML=html;
      this.panel.scrollTop=scroll;
      this.panel.querySelector('.p1-services-close').onclick=()=>this.close(true);
      this.panel.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();this.close(true)}};
      for(const row of this.panel.querySelectorAll('[data-service-lot]')){
        const lot=lots.find(b=>row.dataset.serviceLot===b.x+','+b.y),button=row.querySelector('button');
        button.onclick=e=>this.locate(lot,button.hasAttribute('data-service-plan'),e.detail===0);
      }
      const mapButton=this.panel.querySelector('[data-power-map-toggle]');if(mapButton)mapButton.onclick=()=>this.powerMapAction();
      const powerButton=this.panel.querySelector('[data-service-power-action]');if(powerButton)powerButton.onclick=()=>this.powerAction(power.action);
      const house=this.panel.querySelector('[data-service-housing]');
      if(house)house.onclick=()=>{if(this.world.world.tool?.mode!=='inspect'||!(C.MultiResourceEconomy?.previewHousing?.(this.world)?.build?.reduction>0)){this.render();return}this.close();this.collapseDock();C.phaserCity.catalog.open(null,{reviewId:'house',opener:this.fab})};
      const upgradeButton=this.panel.querySelector('[data-service-housing-upgrade]');
      if(upgradeButton)upgradeButton.onclick=()=>{
        const latest=C.MultiResourceEconomy?.previewHousing?.(this.world)?.upgrade;
        if(this.world.world.tool?.mode!=='inspect'||!latest||latest.reduction<=0||latest.x!==upgrade.x||latest.y!==upgrade.y||latest.placedAt!==upgrade.placedAt||latest.level!==upgrade.level){this.render();return}
        this.close();this.collapseDock();this.world.select(latest.x,latest.y);
        C.get?.('Phase44MobileCamera')?.focusSelection?.();
        const manager=C.phaserCity?.manager;
        if(manager?.hasOpenPeek?.())manager.togglePlotDetails?.(true);
      };
      const nextFocus=focusMap?mapButton:focusPower?powerButton:focusClose?this.panel.querySelector('.p1-services-close'):focusHousing?house:focusUpgrade?upgradeButton:lotKey?[...this.panel.querySelectorAll('[data-service-lot]')].find(el=>el.dataset.serviceLot===lotKey)?.querySelector('button'):null;
      nextFocus?.focus({preventScroll:true});
    }
  }
  C.CityServicesUI=CityServicesUI;
})(window.Codeopolis);
