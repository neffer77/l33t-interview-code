(function(C){
  'use strict';
  const STARTER_CANCEL_NOTE='Select a tile, then Build. Cancel saves this building for later.';
  const PAID_CANCEL_NOTE='Select a tile, then Build. Drag to pan. Cancel keeps your paid building.';
  class PlacementController{
    // A site estimate is not an operating receipt or proof of full power.
    // The underlying numbers come from the detached completed plot model.
    static impactText(impact){
      if(!impact)return '';
      if(impact.kind==='move'){
        const {before,after,lostPower,gainedPower,gridSupplyDelta}=impact;
        const road=after.roadConnected?'Road connected':'No road';
        const parts=[before.roadConnected===after.roadConnected?road:(after.roadConnected?'Road access gained':'Road access lost')];
        if(before.powerDemand||after.powerDemand||before.powerSupply||after.powerSupply){
          if(before.powerConnected!==after.powerConnected)parts.push(after.powerConnected?'Powered road gained':'Powered road lost');
          else if(after.powerConnected)parts.push('Powered road');
          else if(after.roadConnected)parts.push('No powered road');
          if(after.powerConnected&&after.powerRatio<.999)parts.push('Grid constrained');
        }
        if(gridSupplyDelta)parts.push((gridSupplyDelta>0?'+':'')+gridSupplyDelta+' grid power');
        if(lostPower.length)parts.push(lostPower.length===1?lostPower[0].name+' loses powered-road access':lostPower.length+' other plots lose powered-road access');
        if(gainedPower.length)parts.push(gainedPower.length===1?gainedPower[0].name+' gains powered-road access':gainedPower.length+' other plots gain powered-road access');
        return parts.join(' · ');
      }
      const p=impact,parts=[p.roadConnected?'Road connected':'No road'];
      if(p.id==='solar'||p.dedicatedSupply>0){
        const n=p.gridSupplyDelta;
        parts.push(`${n>0?'+':''}${n} grid power`);
        if(p.roadConnected){
          const count=p.newlyPowered.length;
          parts.push(`${count} more plot${count===1?'':'s'} with powered-road access`);
          if(p.powerRatio<.999)parts.push('grid constrained');
        }
      }else{
        if(p.housingCapacity>0)parts.push(`+${p.housingCapacity} housing capacity`);
        if(p.happiness>0)parts.push(`+${p.happiness} happiness contribution`);
        if(p.powerDemand>0){
          if(p.roadConnected&&!p.powerConnected)parts.push('no powered road');
          else if(p.powerConnected&&p.powerRatio<.999)parts.push('grid constrained');
          parts.push(`${p.powerDemand} power demand`);
        }
        if(p.workerDemand>0)parts.push(`${p.workerDemand} worker demand`);
      }
      return parts.join(' · ');
    }
    setImpact(impact){
      this.impactPreview=impact||null;
      const region=this.hud?.querySelector('[data-placement-impact]');
      if(!region)return;
      const text=PlacementController.impactText(impact);
      region.hidden=!text;
      region.textContent=text?(impact.kind==='move'?'Move estimate today: ':'Completed-site estimate today: ')+text:'';
      const named=impact?.kind==='move'?[...impact.lostPower.map(b=>'Loses powered-road access: '+b.name+' at plot '+b.x+', '+b.y),...impact.gainedPower.map(b=>'Gains powered-road access: '+b.name+' at plot '+b.x+', '+b.y)]:[];
      if(named.length)region.setAttribute('aria-label',region.textContent+'. '+named.join('. '));else region.removeAttribute('aria-label');
      region.style.color=impact?.kind==='move'&&(impact.lostPower.length||impact.before.roadConnected&&!impact.after.roadConnected||impact.before.powerConnected&&!impact.after.powerConnected)?'#ffd4a1':'#e8e0b3';
    }
    constructor(scene,world){this.scene=scene;this.world=world;this.iso=C.PixelWorldProjection;this.layout=scene.layout||this.iso.layout(world.world.width,world.world.height);this.preview=null;this.down=null;this.lastTile=null;this.hud=null;this.bind();this.installHud();this.syncTool()}
    bind(){
      const input=this.scene.input;
      input.on('pointerdown',p=>{
        const tool=this.tool();
        if(tool.mode!=='building'||!tool.buildingId)return;
        if(this.scene.pinch||input.manager?.pointers?.filter(q=>q.isDown).length>1){this.abortPress();return}
        const tile=this.pointerTile(p);
        this.stagedPlacement=null;this.syncConfirm();
        this.down={id:p.id,x:p.x,y:p.y,tile,buildingId:tool.buildingId,moved:false};
        this.lastTile=tile;
        this.drawPreview(tile.x,tile.y,tool.buildingId);
      });
      input.on('pointermove',p=>{
        if(this.scene.pinch||input.manager?.pointers?.filter(q=>q.isDown).length>1){if(this.down)this.abortPress();return}
        if(this.down&&this.down.id===p.id){
          if(Math.abs(p.x-this.down.x)+Math.abs(p.y-this.down.y)>7){
            if(!this.down.moved){this.clearPreview();this.idleStatus()}
            this.down.moved=true;
          }
          // A drag pans the camera; it must not follow the finger with a
          // misleading footprint. The original dry press stays exact.
          return;
        }
        if(!this.stagedPlacement&&!p.wasTouch&&!p.isDown)this.updatePreview(p);
      });
      input.on('pointerup',p=>{
        const down=this.down;
        if(!down||down.id!==p.id)return;
        this.down=null;
        const tool=this.tool(),tile=this.pointerTile(p);
        if(down.moved||p.event?.type==='touchcancel'||this.scene.pinch
          ||tool.mode!=='building'||tool.buildingId!==down.buildingId
          ||Math.abs(p.x-down.x)+Math.abs(p.y-down.y)>7
          ||tile.x!==down.tile.x||tile.y!==down.tile.y){this.abortPress();return}
        if(this.world.ensureEditState?.()?.relocation)this.confirm(p);
        else this.stagePlacement(tile.x,tile.y,tool.buildingId);
      });
      // Phaser's window listener emits an outside mouseup for HTML
      // controls too, including the separate Build click. Cancel only a
      // real map press still owned by that pointer, never a released ghost.
      input.on('pointerupoutside',p=>{if(this.down?.id===p.id)this.abortPress()});
      const cancel=()=>this.abortPress();
      this.scene.game?.canvas?.addEventListener?.('touchcancel',cancel,{capture:true,passive:true});
      this.scene.scale?.on?.('resize',cancel);this.scene.events?.on?.('sleep',cancel);
      window.addEventListener('blur',cancel);
      document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
      C.events.on('world:tool',()=>{this.down=null;this.clearPreview();this.syncTool()});
      C.events.on('world:city-restored',cancel);
      C.events.on('world:building-placed',()=>this.clearPreview());
      C.events.on('world:building-unplaced',()=>this.refreshPreview());
      C.events.on('world:road-changed',()=>this.refreshPreview());
      for(const event of ['world:building-upgraded','world:building-specialized','world:construction-complete','building:operations-updated','economy:updated'])
        C.events.on(event,()=>{if(this.impactPreview?.kind==='move'&&this.lastTile)this.refreshPreview()});
      C.events.on('placement:rejected',e=>this.setHudStatus(this.blockedStatus(e.reason),false));
    }
    inventoryCount(id){return this.world.inventory?.().find(v=>v.id===id)?.count||0}
    syncConfirm(){
      const button=this.hud?.querySelector('[data-placement-confirm]');if(!button)return;
      const moving=!!this.world.ensureEditState?.()?.relocation,target=this.stagedPlacement,preview=this.previewTarget;
      button.hidden=moving;button.disabled=!target||!preview?.ok||preview.id!==target.id||preview.x!==target.x||preview.y!==target.y;
      if(target)button.setAttribute('aria-label','Build selected '+C.BuildingRegistry.definition(this.world,target.id).name);
      else button.setAttribute('aria-label','Build selected building');
    }
    stagePlacement(x,y,id){
      const verdict=this.world.canPlaceBuilding(id,x,y);
      this.stagedPlacement=verdict.ok?{x,y,id,world:this.world.world,owner:this.world.state,count:this.inventoryCount(id)}:null;
      this.lastTile={x,y};this.drawPreview(x,y,id);this.syncConfirm();
      if(!verdict.ok){this.haptic(18);C.events.emit('placement:rejected',{x,y,id,reason:verdict.reason})}
      return verdict.ok;
    }
    confirmStaged(expected=this.stagedPlacement){
      const target=this.stagedPlacement,tool=this.tool();
      if(!target||target!==expected||this.down||tool.mode!=='building'||tool.buildingId!==target.id||
        this.world.world!==target.world||this.world.state!==target.owner||this.world.ensureEditState?.()?.relocation)return false;
      const checked=this.world.canPlaceBuilding(target.id,target.x,target.y);
      if(!checked.ok||this.inventoryCount(target.id)!==target.count){
        this.stagedPlacement=null;this.drawPreview(target.x,target.y,target.id);
        this.setHudStatus(this.blockedStatus(checked.reason||'Paid inventory changed. Select the tile again.'),false);this.syncConfirm();return false;
      }
      this.stagedPlacement=null;this.syncConfirm();
      this.confirmTile({x:target.x,y:target.y});return true;
    }
    blockedStatus(reason){return this.hud?.classList.contains('p1-placement-hud--paid')?'Blocked · '+reason:reason}
    idleStatus(){
      if(this.tool().mode!=='building')return;
      const starter=this.hud?.classList.contains('p1-placement-hud--starter'),moving=!!this.world.ensureEditState?.()?.relocation;
      this.setHudStatus(starter?STARTER_CANCEL_NOTE:moving?'Touch a tile to preview; release to move. Cancel restores the original.':PAID_CANCEL_NOTE,true);
    }
    abortPress(){this.down=null;this.clearPreview();this.idleStatus()}
    tool(){return this.world.world.tool||{mode:'inspect',buildingId:null}}
    haptic(ms=10){try{navigator.vibrate?.(ms)}catch{}}
    installHud(){const host=this.scene.game?.canvas?.parentElement;if(!host||host.querySelector('.p1-placement-hud'))return;host.style.position=host.style.position||'relative';const hud=document.createElement('div');hud.className='p1-placement-hud';hud.style.cssText='position:absolute;left:10px;right:10px;bottom:10px;z-index:30;display:none;align-items:center;justify-content:space-between;gap:10px;padding:9px 10px;background:rgba(13,28,35,.92);border:1px solid rgba(255,255,255,.16);border-radius:10px;color:#fff;font:12px system-ui;backdrop-filter:blur(8px);pointer-events:auto';hud.innerHTML='<div><b data-placement-title>Place building</b><div data-placement-status role="status" aria-live="polite" aria-atomic="true" style="margin-top:2px">Move over the map, then tap a green footprint.</div><div data-placement-impact role="status" aria-live="polite" aria-atomic="true" hidden style="color:#e8e0b3;font-size:12px;line-height:1.25;margin-top:4px"></div></div><div class="p1-placement-actions" style="display:grid;gap:4px;flex:none;pointer-events:none"><button type="button" data-placement-confirm disabled style="min-width:72px;min-height:44px;border-radius:8px;border:1px solid #9ec98a;background:#c4eb91;color:#16331c;font-weight:900;pointer-events:auto;touch-action:manipulation">Build</button><button type="button" data-placement-cancel style="min-width:72px;min-height:44px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:#243944;color:#fff;font-weight:800;pointer-events:auto">Cancel</button></div>';host.appendChild(hud);hud.querySelector('[data-placement-cancel]').onclick=e=>this.cancel(e.detail===0);this.hud=hud;
      const build=hud.querySelector('[data-placement-confirm]');
      build.addEventListener('pointerdown',()=>{this.pressedPlacement=this.stagedPlacement});
      build.addEventListener('pointercancel',()=>{this.pressedPlacement=null});
      build.onclick=e=>{const expected=e.detail===0?this.stagedPlacement:this.pressedPlacement;this.pressedPlacement=null;this.confirmStaged(expected)};
      this.syncConfirm();
      const fit=()=>this.fitMoveHud();
      window.addEventListener('resize',fit,{passive:true});
      window.visualViewport?.addEventListener('resize',fit,{passive:true});
      window.visualViewport?.addEventListener('scroll',fit,{passive:true});
      if(window.ResizeObserver)new ResizeObserver(fit).observe(host);
    }
    fitMoveHud(){
      const hud=this.hud,style=hud?.style;
      if(!style)return;
      if(!['p1-placement-hud--move','p1-placement-hud--starter','p1-placement-hud--paid'].some(cls=>hud.classList.contains(cls))||!window.matchMedia('(max-width:899px)').matches){
        style.removeProperty('--city-move-clipped-bottom');return;
      }
      const box=hud.parentElement?.getBoundingClientRect();
      if(!box||box.width<=0||box.height<=0){style.removeProperty('--city-move-clipped-bottom');return}
      const viewport=window.visualViewport,viewBottom=viewport?viewport.offsetTop+viewport.height:innerHeight;
      const tab=document.querySelector('#codeopolisIonicShell ion-tab-bar')?.getBoundingClientRect();
      const bottom=Math.min(viewBottom,tab?.height&&tab.top>0?tab.top:viewBottom);
      style.setProperty('--city-move-clipped-bottom',Math.max(0,Math.ceil(box.bottom-bottom))+'px');
    }
    cancel(keyboard=false){const id=this.tool().buildingId,focusStarter=this.focusStarterOnCancel,paid=this.hud?.classList.contains('p1-placement-hud--paid');const moved=this.world.ensureEditState?.()?.relocation;if(moved)this.world.cancelRelocation?.();else this.world.setTool('inspect');this.clearPreview();this.haptic();if(focusStarter){
      this.focusStarterOnCancel=false;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(this.tool().mode==='inspect'&&C.ManualConstructionLoop?.currentView?.()==='city')
          C.phaserCity?.host?.querySelector('.r4-start-panel [data-r4-earn]')?.focus({preventScroll:true});
      }));
    }try{typeof persist==='function'&&persist(false)}catch{}if(moved){this.scene.refresh?.();C.phaserCity?.catalog?.notify?.('↩️ Move cancelled · building restored')}
      else if(paid){const catalog=C.phaserCity?.catalog,returning=catalog?.markPlacementCancelled?.(id);
        catalog?.notify?.(returning?'Paid building saved. Open Build to return to its card.':'Paid building saved for later.');if(keyboard)requestAnimationFrame(()=>{if(this.tool().mode==='inspect')C.phaserCity?.catalog?.fab?.focus?.({preventScroll:true})})}}
    focusPaidStarterPrompt(){
      this.focusStarterOnCancel=true;
      const id=this.tool().buildingId;
      const focus=()=>{
        if(this.tool().mode!=='building'||this.tool().buildingId!==id
          ||C.ManualConstructionLoop?.currentView?.()!=='city')return;
        this.hud?.querySelector('[data-placement-cancel]')?.focus({preventScroll:true});
      };
      // The responsive shell reparents City and wakes its canvas.
      requestAnimationFrame(()=>requestAnimationFrame(focus));
    }
    setHudStatus(text,ok=true){if(!this.hud)return;const el=this.hud.querySelector('[data-placement-status]');if(el){el.textContent=text;el.style.color=ok?'#b8f6ca':'#ffb5b5'}}
    syncTool(){
      const tool=this.tool(),placing=tool.mode==='building'&&tool.buildingId;
      if(!placing)this.focusStarterOnCancel=false;
      const moving=placing&&!!this.world.ensureEditState?.()?.relocation;
      const starter=!!(placing&&!moving&&(tool.buildingId==='house'||tool.buildingId==='park')
        &&C.ManualConstructionLoop?.starterOffer?.(this.world.state||C.game?.state,this.world));
      if(this.hud){
        this.hud.classList.toggle('p1-placement-hud--starter',starter);
        this.hud.classList.toggle('p1-placement-hud--move',moving);
        const paid=!!(placing&&!moving&&!starter);
        this.hud.classList.toggle('p1-placement-hud--paid',paid);
        this.hud.parentElement?.classList.toggle('p1-moving-building',moving);
        this.hud.parentElement?.classList.toggle('p1-placing-paid-building',paid);
        this.hud.style.display=placing?'flex':'none';
        this.fitMoveHud();
        if(placing)requestAnimationFrame(()=>requestAnimationFrame(()=>this.fitMoveHud()));
      }
      if(!placing){this.clearPreview();return}
      const def=C.BuildingRegistry.definition(this.world,tool.buildingId),title=this.hud?.querySelector('[data-placement-title]');
      if(title)title.textContent=starter?`Tap an empty tile to place ${def.name}`:`${moving?'↔️ Move':'🏗️ Place'} ${def.name} · ${def.footprint.w}×${def.footprint.h}`;
      this.idleStatus();this.syncConfirm();
      this.showCityForPlacement();
      this.refreshPreview();
    }
    showCityForPlacement(){
      const shell=document.querySelector('#codeopolisIonicShell');
      const active=shell?.dataset.view||document.querySelector('.tabs button.active[data-tab]')?.dataset.tab;
      // A City Move/Build is already on its actual interaction surface.
      // Rewriting that same tab schedules lifecycle resize and can cancel
      // an otherwise valid first touch immediately after the tool opens.
      if(active==='city')return;
      try{if(typeof switchTab==='function')switchTab('city')}catch{}
      if(shell?.dataset.view==='city')return;
      requestAnimationFrame(()=>{
        const current=document.querySelector('#codeopolisIonicShell');
        if(this.tool().mode==='building'&&current&&current.dataset.view!=='city')current.dataset.view='city';
      });
    }
    pointerTile(p){const wp=p.positionToCamera(this.scene.cameras.main),q=this.scene.fromWorld?this.scene.fromWorld(wp.x,wp.y):this.iso.fromWorld(wp.x,wp.y,this.layout);return q}
    updatePreview(p){const tool=this.tool();if(tool.mode!=='building'||!tool.buildingId){this.clearPreview();return}const tile=this.pointerTile(p);if(this.lastTile&&tile.x===this.lastTile.x&&tile.y===this.lastTile.y)return;this.lastTile=tile;this.drawPreview(tile.x,tile.y,tool.buildingId)}
    refreshPreview(){if(this.tool().mode!=='building')this.clearPreview();else if(this.lastTile)this.drawPreview(this.lastTile.x,this.lastTile.y,this.tool().buildingId)}
    clearPreview(){this.preview?.destroy?.();this.preview=null;this.previewTarget=null;this.lastTile=null;this.stagedPlacement=null;this.setImpact(null);this.syncConfirm()}
    drawPreview(x,y,id){this.preview?.destroy?.();const verdict=this.world.canPlaceBuilding(id,x,y),def=C.BuildingRegistry.definition(this.world,id),g=this.scene.add.graphics().setDepth(20000),ok=verdict.ok,color=ok?0x76e39a:0xff6b6b,cells=C.BuildingRegistry.cells(def,x,y),zoning=C.DistrictZoning?.placementStatus?.(C.game?.state||window.state,this.world,id,x,y),zoneText=zoning?` · ${zoning.label}`:'';g.fillStyle(color,.24);g.lineStyle(3,color,.96);for(const c of cells){const pts=(this.scene.tilePolygon?this.scene.tilePolygon(c.x,c.y):this.iso.corners(c.x,c.y,this.layout));g.fillPoints(pts,true);g.strokePoints(pts,true)}const center=this.iso.footprintCenter(def,x,y,this.layout),label=this.scene.add.text(center.x,center.y-26,ok?`✓ ${def.name}${zoneText}`:`✕ ${verdict.reason}`,{fontFamily:'monospace',fontSize:'10px',color:ok?'#d9ffe6':'#ffd8d8',backgroundColor:'#13202bdd',padding:{x:5,y:3},wordWrap:{width:230}}).setOrigin(.5,1).setDepth(20001);this.preview=this.scene.add.container(0,0,[g,label]).setDepth(20000);this.previewTarget={x,y,id,ok,reason:verdict.reason||null,cells:cells.map(c=>({x:c.x,y:c.y}))};
      let impact=null;
      if(ok&&(this.hud?.classList.contains('p1-placement-hud--paid')||this.hud?.classList.contains('p1-placement-hud--starter'))){
        // The forecast is optional presentation; older/malformed models may
        // lack an effect wrapper. Never prevent the actual legal placement.
        try{impact=C.MultiResourceEconomy?.previewOwnedPlacement?.(this.world,id,x,y)||null}catch{}
      }else if(ok&&this.hud?.classList.contains('p1-placement-hud--move')){
        try{impact=this.world.previewRelocationImpact?.(id,x,y)||null}catch{}
      }
      this.setImpact(impact);const moving=!!this.world.ensureEditState?.()?.relocation;
      this.setHudStatus(ok?(moving?`${this.down?'Release to move':'Tap to move'}${zoneText}`:this.stagedPlacement?`Ready · Paid inventory · 0 extra cost · tap Build${zoneText}`:`Select this tile · 0 extra cost${zoneText}`):this.blockedStatus(verdict.reason),ok);this.syncConfirm()}
    confirm(p){return this.confirmTile(this.pointerTile(p))}
    confirmTile(tile){
      const tool=this.tool();
      if(tool.mode!=='building'||!tool.buildingId)return;
      const moving=!!this.world.ensureEditState?.()?.relocation;
      const state=this.world.state||C.game?.state,campaign=C.InterviewCityCampaign;
      const powerBefore=tool.buildingId==='solar'&&!moving?campaign?.pendingPowerConnection?.(state,this.world):null;
      const starter=C.ManualConstructionLoop;
      const firstPaid=!moving&&this.world.world.stats.buildingsPlaced===0
        &&starter?.paidStarterOffer?.(state,this.world,'two-sum')?.id===tool.buildingId;
      const inventoryBefore=this.world.inventory?.().find(v=>v.id===tool.buildingId)?.count||0;
      const result=this.world.placeBuilding(tool.buildingId,tile.x,tile.y,moving?{relocation:true}:undefined);
      if(!result.ok){
        this.drawPreview(tile.x,tile.y,tool.buildingId);
        this.haptic(18);
        C.events.emit('placement:rejected',{...tile,id:tool.buildingId,reason:result.reason});
        return;
      }
      if(moving)this.world.finishRelocation?.();
      this.world.setTool('inspect');this.world.select(tile.x,tile.y);this.haptic(14);
      // The first paid mobile plot already has its own actionable receipt.
      // Do not open a competing inspector automatically; a later map tap
      // still opens the player's requested building details.
      if(firstPaid&&typeof document!=='undefined'&&document?.body?.classList?.contains('codeopolis-ionic-mobile'))
        C.phaserCity?.manager?.close?.();
      campaign?.confirmPowerConnection?.(state,this.world,powerBefore,this.scene);
      // Use the confirmed placement, not the preview or delayed construction.
      if(firstPaid&&starter.currentView()==='city')state.r4Construction.resumeTab='city';
      try{typeof persist==='function'&&persist(false)}catch{}
      try{typeof render==='function'&&render()}catch{}
      const def=C.BuildingRegistry.definition(this.world,tool.buildingId);
      const center=this.iso.footprintCenter(def,tile.x,tile.y,this.layout);
      const actual=this.world.tile(tile.x,tile.y),inventoryAfter=this.world.inventory?.().find(v=>v.id===tool.buildingId)?.count||0;
      const receipt={...tile,id:tool.buildingId,footprint:result.footprint,moved:moving,placedAt:actual?.placedAt,
        constructionStatus:actual?.constructionStatus,fromInventory:!moving&&inventoryBefore>0&&inventoryAfter===inventoryBefore-1};
      const first=C.ManualConstructionLoop?.firstPaidPlacement?.(state,this.world,receipt);
      const reduced=C.CityPayoff?.reducedMotion?.()??!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      // Keep the player’s chosen frame for ordinary new inventory. The
      // starter and relocation retain their existing dedicated behavior.
      if(moving||(first&&!reduced)||(!first&&!receipt.fromInventory))
        this.scene.cameras.main.pan(center.x,center.y,420,'Sine.easeInOut');
      C.events.emit('placement:confirmed',receipt);if(moving){this.scene.refresh?.();C.phaserCity?.catalog?.notify?.('↔️ Building moved · upgrades preserved')}this.clearPreview();
    }
  }
  C.PlacementController=PlacementController;
})(window.Codeopolis);
