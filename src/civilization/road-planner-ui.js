(function(C){
  'use strict';
  class RoadPlannerUI{
    constructor(host,world,scene,state){this.host=host;this.world=world;this.scene=scene;this.state=state;this.iso=C.PixelWorldProjection;this.layout=scene.layout||this.iso.layout(world.world.width,world.world.height);this.down=null;this.stroke=null;this.lastPaint=null;this.scene.roadPanMode=this.active();this.install();this.bind();this.render()}
    install(){if(document.getElementById('p1RoadFab'))return;const style=document.createElement('style');style.textContent=`.p1-road-fab{position:absolute;right:12px;bottom:112px;z-index:70;border:0;border-radius:999px;padding:11px 15px;background:#6b7c89;color:#fff;font-weight:900;box-shadow:0 5px 18px #0007;min-height:44px}.p1-road-fab.active{background:#69c58b;color:#10231a}.p1-road-hud{position:absolute;left:0;right:0;margin-inline:auto;width:min(460px,calc(100% - 20px));box-sizing:border-box;bottom:10px;z-index:84;display:none;align-items:center;justify-content:space-between;gap:10px;padding:9px 10px;background:#101d26f2;border:1px solid #4f6873;border-radius:11px;color:#fff;font:12px system-ui}.p1-road-hud.show{display:flex}.p1-road-hud.has-staged{flex-wrap:wrap;row-gap:5px}.p1-road-hud .p1-road-forecast{order:3;flex:0 0 100%;color:#c0ead1;font-size:11px;line-height:1.25;text-align:center;overflow-wrap:anywhere;pointer-events:none}.p1-road-hud .p1-road-forecast[hidden]{display:none}.p1-road-hud .p1-road-forecast[data-loss="true"]{color:#ffdfa7}.p1-road-hud .p1-road-confirm{order:4;flex:0 0 100%;background:#c4eb91;color:#16331c;min-height:44px;touch-action:manipulation}.p1-road-hud .p1-road-confirm[hidden]{display:none}.p1-road-hud .p1-road-confirm:disabled{opacity:.55}.p1-road-copy{display:grid;grid-template-columns:minmax(0,1fr);margin-top:2px}.p1-road-copy>*{grid-area:1/1}.p1-road-help{opacity:.72}.p1-road-edge{color:#ffdfa7}.p1-road-copy.has-access .p1-road-edge{color:#a5e8ba;font-weight:700}.p1-road-copy.has-access.has-loss .p1-road-edge{color:#ffdfa7}.p1-road-copy.has-access .p1-road-help,.p1-road-copy.has-access .p1-road-compact-copy,.p1-road-copy.has-access .p1-road-first-copy,.p1-road-copy.has-edge .p1-road-help,.p1-road-copy.has-edge .p1-road-first-copy,.p1-road-copy.has-edge .p1-road-compact-copy,.p1-road-copy.has-guide .p1-road-compact-copy,.p1-road-copy.has-guide .p1-road-help{visibility:hidden}.p1-road-first-copy{color:#ffe18c}.p1-road-preview-copy{min-width:0;max-width:100%;visibility:hidden;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#bdf4d1;font-weight:800}.p1-road-copy.has-preview>*{visibility:hidden}.p1-road-copy.has-preview>.p1-road-preview-copy{visibility:visible}.p1-road-copy.has-preview>.p1-road-preview-copy[data-blocked="true"]{color:#ffcfaa}.p1-road-compact-copy{display:none}.p1-first-road-guide{position:absolute;z-index:37;pointer-events:none;transform:translate(-50%,-50%);overflow:visible}.p1-road-hud button{flex:none;min-width:74px;min-height:44px;border:0;border-radius:8px;background:#304753;color:#fff;font-weight:900}.p1-road-hud .p1-road-done{order:2}.p1-road-hud .p1-road-pan{order:1;min-width:58px;padding:4px 7px}.p1-road-hud.is-panning .p1-road-pan{background:#ffe18c;color:#19232c}.p1-road-pan-copy{visibility:hidden;color:#ffe18c;font-weight:700}.p1-road-hud:not(.is-panning):has(.p1-road-locate:not([hidden])) .p1-road-pan-copy{display:none}.p1-road-hud.is-panning .p1-road-copy>*{visibility:hidden}.p1-road-hud.is-panning .p1-road-copy>.p1-road-pan-copy{visibility:visible}.p1-road-hud>div:first-child{flex:1;min-width:0}.p1-road-hud:has(.p1-road-locate:not([hidden])) .p1-road-help,.p1-road-hud:has(.p1-road-locate:not([hidden])) .p1-road-compact-copy{display:none}@media(max-width:400px){.p1-road-hud button.p1-road-done{min-width:50px}.p1-road-hud button.p1-road-pan{min-width:58px}.p1-road-hud .p1-road-locate{max-width:92px;white-space:normal;overflow-wrap:anywhere;padding:4px}}.p1-road-hud .p1-road-locate{padding:0 10px;background:#ffe18c;color:#19232c}.p1-road-hud .p1-road-locate[hidden]{display:none}.p1-road-copy.has-locator .p1-road-help,.p1-road-copy.has-locator .p1-road-compact-copy{visibility:hidden}.p1-road-copy.has-locator{font-size:11px}.p1-road-summary{position:absolute;left:10px;top:10px;z-index:38;padding:6px 9px;border-radius:9px;background:#12212ae8;color:#d9efea;font:11px system-ui;border:1px solid #3c5964;pointer-events:none}@media(max-width:600px){.p1-road-fab{right:10px;bottom:108px}}`;document.head.appendChild(style);this.host.style.position='relative';const fab=document.createElement('button');fab.id='p1RoadFab';fab.className='p1-road-fab';fab.textContent='🛣️ Roads';fab.onclick=()=>this.toggle();this.host.appendChild(fab);this.fab=fab;const hud=document.createElement('div');hud.className='p1-road-hud';hud.innerHTML='<div><b>🛣️ Road planner</b><div class="p1-road-copy"><span class="p1-road-help">Tap or drag to plan. Build or Erase roads confirms. Undo removes a full stroke; Done cancels the preview.</span><span class="p1-road-compact-copy">Tap or drag to plan. Confirm to build.</span><span class="p1-road-first-copy" aria-live="polite" hidden>Tap the outlined tile, then Build roads.</span><span class="p1-road-edge" role="status"></span><span class="p1-road-preview-copy" aria-hidden="true"></span><span class="p1-road-pan-copy" aria-live="polite" aria-hidden="true">Pan mode: drag map. No painting.</span></div></div><button type="button" class="p1-road-done">Done</button><button type="button" class="p1-road-pan" aria-label="Pan map">Pan</button><button type="button" class="p1-road-locate" hidden>Show my house</button><span class="p1-road-forecast" role="group" aria-live="polite" hidden></span><button type="button" class="p1-road-confirm" hidden disabled>Build roads</button>';hud.querySelector('.p1-road-done').onclick=()=>{this.stop();this.fab.focus({preventScroll:true})};this.host.appendChild(hud);this.hud=hud;this.panButton=hud.querySelector('.p1-road-pan');this.panCopy=hud.querySelector('.p1-road-pan-copy');this.panButton.onclick=()=>this.setPanning(!this.scene.roadPanMode);this.edgeHint=hud.querySelector('.p1-road-edge');this.previewCopy=hud.querySelector('.p1-road-preview-copy');this.firstCopy=hud.querySelector('.p1-road-first-copy');this.roadImpact=hud.querySelector('.p1-road-forecast');this.roadConfirm=hud.querySelector('.p1-road-confirm');this.roadConfirm.addEventListener('pointerdown',()=>{this.pressedStroke=this.stroke});this.roadConfirm.addEventListener('pointercancel',()=>{this.pressedStroke=null});this.roadConfirm.onclick=e=>{const expected=e.detail===0?this.stroke:this.pressedStroke;this.pressedStroke=null;this.confirmStroke(expected)};this.locate=hud.querySelector('.p1-road-locate');this.locate.onclick=()=>this.locateFirstHouse();const guide=document.createElement('div');guide.className='p1-first-road-guide';guide.hidden=true;guide.setAttribute('aria-hidden','true');guide.innerHTML='<svg width="100%" height="100%" viewBox="0 0 64 32" preserveAspectRatio="none" style="overflow:visible"><path d="M32 1 62 16 32 31 2 16Z" fill="#ffdb7158" stroke="#33261b" stroke-width="5"/><path d="M32 1 62 16 32 31 2 16Z" fill="none" stroke="#ffe18c" stroke-width="2.5"/><path d="M26 16h12M32 11v10" stroke="#fff4ce" stroke-width="2"/></svg>';this.host.appendChild(guide);this.guide=guide;const summary=document.createElement('div');summary.className='p1-road-summary';this.host.appendChild(summary);this.summary=summary}
    bind(){
      C.events.on('world:city-restored',()=>this.cancelStroke());
      for(const evt of ['world:tool','world:road-changed','world:building-placed','world:building-unplaced','world:building-upgraded','world:city-restored','world:construction-complete','city-crisis:resolved','city-crisis:triggered'])C.events.on(evt,()=>this.render());
      // Screen and Phaser geometry do not update atomically on a phone
      // resize. A previously valid overlay must not remain visible while
      // its old pixel center maps to another road tile.
      const invalidate=()=>{if(this.stroke&&!this.stroke.committing)this.cancelStroke();this.invalidateRoadGuide()};
      this.scene.scale?.on?.('resize',invalidate);
      window.addEventListener('resize',invalidate);
      window.visualViewport?.addEventListener('resize',invalidate);
      window.addEventListener('blur',()=>this.cancelStroke());
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.cancelStroke()});
      const input=this.scene.input;
      input.on('pointerdown',p=>{
        if(!this.painting())return;
        // Phaser's camera handles a pinch. It must never also edit roads.
        if(this.scene.pinch){this.cancelStroke();this.setBoundaryHint(false);return}
        this.cancelStroke();
        const tile=this.pointerTile(p);
        this.down={id:p.id,x:p.x,y:p.y,tile};
        this.setBoundaryHint(!tile);
        if(tile){this.stroke={value:!this.world.tile(tile.x,tile.y)?.road,changed:0,cells:new Map(),dragged:false};
          this.stageRoad(tile.x,tile.y);this.drawRoadPreview()}
      });
      input.on('pointermove',p=>{
        if(!this.painting()||!this.down?.tile||this.down.id!==p.id||!p.isDown||this.scene.pinch)return;
        const d=Math.abs(p.x-this.down.x)+Math.abs(p.y-this.down.y);
        if(!this.stroke||d<=8&&!this.stroke.dragged)return;
        this.stroke.dragged=true;
        const tile=this.pointerTile(p);
        if(tile){this.paintTo(tile);this.drawRoadPreview()}
      });
      input.on('pointerup',p=>this.finishPointer(p,false));
      input.on('pointerupoutside',p=>this.finishPointer(p,true));
    }
    finishPointer(p,outside){
      if(!this.painting()||!this.down||this.down.id!==p.id)return;
      if(outside||this.scene.pinch||p.event?.type==='touchcancel'){this.cancelStroke();return}
      const down=this.down,stroke=this.stroke,tile=this.pointerTile(p);
      if(!stroke||(!stroke.dragged&&(!tile||!down.tile||Math.abs(p.x-down.x)+Math.abs(p.y-down.y)>8||tile.x!==down.tile.x||tile.y!==down.tile.y))){
        this.cancelStroke();return;
      }
      if(stroke.dragged&&tile)this.paintTo(tile);
      this.down=null;stroke.staged=true;stroke.world=this.world.world;stroke.owner=this.world.state;
      this.drawRoadPreview();this.syncRoadConfirm();
    }
    syncRoadConfirm(){
      const stroke=this.stroke,button=this.roadConfirm,staged=!!stroke?.staged&&!stroke.committing;
      if(!button)return;
      const count=staged?[...stroke.cells.values()].filter(c=>c.kind==='add'||c.kind==='erase').length:0;
      this.hud?.classList.toggle('has-staged',staged);
      button.hidden=!staged;button.disabled=!count;
      if(staged)button.textContent=stroke.value?'Build roads':'Erase roads';
      this.renderRoadForecast(staged?this.forecastRoadAccess(stroke):null);
    }
    confirmStroke(expected=this.stroke){
      const stroke=this.stroke;
      if(!this.painting()||this.down||!stroke||stroke!==expected||!stroke.staged||stroke.committing||
        stroke.world!==this.world.world||stroke.owner!==this.world.state)return false;
      const ready=[...stroke.cells.values()].filter(c=>c.kind==='add'||c.kind==='erase');
      // No partial surprise if a previously approved cell has changed since
      // selection. Originally blocked/unchanged cells were never eligible.
      if(!ready.length||ready.some(c=>{const now=this.roadProposal(c.x,c.y,stroke.value);return !now.ok||!now.changed})){
        this.cancelStroke();
        if(this.edgeHint){this.edgeHint.textContent='Road plan changed. Select the tiles again.';this.edgeHint.parentElement.classList.toggle('has-edge',true)}
        return false;
      }
      stroke.committing=true;this.syncRoadConfirm();this.clearRoadPreview();
      if(!stroke.dragged&&ready.length===1){
        const c=ready[0];this.stroke=null;this.lastPaint=null;this.syncRoadConfirm();
        this.applyTile(c.x,c.y,stroke.value);return true;
      }
      const powerAccessBefore=this.powerAccessSnapshot();
      if(this.world.beginCityEdit?.(stroke.value?'Paint road stroke':'Erase road stroke')){
        for(const c of ready)this.paint(c.x,c.y);
        if(stroke.changed&&this.world.commitCityEdit?.()){
          if(stroke.value)this.showNewRoadAccess(stroke.candidates);
          else this.showLostRoadAccess(stroke.candidates);
          this.showNewPower(stroke.powerBefore);
          this.showPowerAccessChange(powerAccessBefore);
        }else this.world.cancelCityEdit?.();
      }
      if(stroke.changed){this.haptic();try{typeof persist==='function'&&persist(false)}catch{}}
      C.events.emit('road:stroke',{changed:stroke.changed,value:stroke.value});
      this.stroke=null;this.lastPaint=null;this.clearRoadPreview();this.syncRoadConfirm();
      return !!stroke.changed;
    }
    cancelStroke(){
      this.clearRoadOutcome();this.clearRoadPreview();
      this.down=null;this.stroke=null;this.lastPaint=null;this.syncRoadConfirm();
    }
    haptic(ms=10){try{navigator.vibrate?.(ms)}catch{}}
    active(){return this.world.world.tool?.mode==='road'}
    painting(){return this.active()&&!this.scene.roadPanMode}
    setPanning(value){
      if(!this.active())return false;
      value=!!value;
      if(!!this.scene.roadPanMode===value)return true;
      // A gesture belongs to the mode it began in. Discard any unfinished
      // stroke, clear stale pointer/selection state, and retain the road tool
      // and exact guide/power lot. The camera moves only from player input.
      this.cancelStroke();
      this.scene.drag=null;this.scene.groundTap=false;
      this.scene.roadPanMode=value;
      if(value){C.WorldInteractions?.close?.(this.scene);C.CitizenDialogueMentorship?.close?.(this.scene)}
      this.render();
      return true;
    }
    toggle(){this.active()?this.stop():this.start()}
    start({cityAlreadyOpen=false,guideLot,powerLot=null}={}){
      C.phaserCity?.catalog?.close?.();C.phaserCity?.manager?.close?.();
      this.scene.roadPanMode=false;this.scene.drag=null;this.scene.groundTap=false;
      this.powerLot=powerLot;this.powerPlan=powerLot?C.CityPowerGuide?.plan(this.world,powerLot):null;
      this.guideLot=guideLot===undefined?this.firstHouse():guideLot;this.world.setTool('road');
      if(!cityAlreadyOpen)try{if(typeof switchTab==='function')switchTab('city')}catch{}
      this.render();
    }
    canStartFirstHouse(expected){
      const lot=this.firstHouse();
      return this.world.world.tool?.mode==='inspect'&&expected?.buildingId==='house'&&!!lot&&
        lot.x===expected.x&&lot.y===expected.y&&Number.isFinite(lot.placedAt)&&
        lot.placedAt===expected.placedAt&&this.roadGuideOptions(lot).length>0;
    }
    startFirstHouse(expected,{keyboard=false}={}){
      if(!this.canStartFirstHouse(expected))return false;
      this.start({cityAlreadyOpen:true});
      if(keyboard)this.hud.querySelector('.p1-road-done')?.focus({preventScroll:true});
      return true;
    }
    canStartServiceLot(lot){
      return this.world.world.tool?.mode==='inspect'&&!!lot&&
        this.guideHouseAccess(lot)===false&&this.roadGuideOptions(lot).length>0;
    }
    startServiceLot(lot,{keyboard=false,locate=true}={}){
      if(!this.canStartServiceLot(lot))return false;
      this.world.select(lot.x,lot.y);
      this.start({cityAlreadyOpen:true,guideLot:{...lot}});
      if(locate)this.centerGuideLot();
      if(keyboard)this.hud.querySelector('.p1-road-done')?.focus({preventScroll:true});
      return true;
    }
    startPowerConnection(lot,{keyboard=false,locate=true}={}){
      const plan=C.CityPowerGuide?.plan(this.world,lot);
      if(this.world.world.tool?.mode!=='inspect'||plan?.kind!=='connect')return false;
      this.world.select(lot.x,lot.y);
      this.start({cityAlreadyOpen:true,guideLot:lot,powerLot:lot});
      if(locate)this.centerGuideLot();
      if(keyboard)this.hud.querySelector('.p1-road-done')?.focus({preventScroll:true});
      return true;
    }
    stop(){this.cancelStroke();this.scene.roadPanMode=false;this.scene.drag=null;this.scene.groundTap=false;this.world.setTool('inspect');this.render()}
    firstHouse(){
      if(!this.state?.r4Construction?.manualStart)return null;
      const first=this.world.placedBuildings().slice().sort((a,b)=>a.tile.placedAt-b.tile.placedAt)[0];
      return first?.id==='house'&&this.world.adjacencyStatus?.(first.x,first.y)?.roadConnected===false
        ? {x:first.x,y:first.y,placedAt:first.tile.placedAt} : null;
    }
    guideHouseAccess(lot=this.guideLot){
      const t=lot&&this.world.tile(lot.x,lot.y);
      return t?.buildingId===(lot?.id||'house')&&t.placedAt===lot.placedAt
        ? this.world.adjacencyStatus?.(lot.x,lot.y)?.roadConnected : undefined;
    }
    roadGuideOptions(lot=this.guideLot){
      if(this.powerLot)return this.powerPlan?.kind==='connect'?this.powerPlan.steps.slice(0,1):[];
      if(this.guideHouseAccess(lot)!==false)return [];
      const cells=this.world.footprintCellsAt?.(lot.x,lot.y)?.cells||[{x:lot.x,y:lot.y}];
      const seen=new Map();
      for(const cell of cells)for(const {x,y} of this.world.neighbors(cell.x,cell.y)){
        const tile=this.world.tile(x,y);
        if(!tile?.buildingId&&!tile?.occupiedBy&&!tile?.road&&!this.world.decorationAt?.(x,y))
          seen.set(x+','+y,{x,y});
      }
      return [...seen.values()];
    }
    // Project through the same inverse camera transform as actual touch input.
    // The cue must never intercept touch or suggest a tile under another HUD.
    placeRoadGuide(){
      const options=this.roadGuideOptions(),scene=this.scene,canvas=scene.game?.canvas,cam=scene.cameras?.main;
      if(!options.length||!canvas||!cam?.getWorldPoint||!scene.scale)return this.showRoadGuide(null);
      const scale=scene.scale,r=canvas.getBoundingClientRect();
      if(!r.width||!r.height)return this.showRoadGuide(null);
      const worldAt=(x,y)=>cam.getWorldPoint(scale.transformX(x+window.scrollX),scale.transformY(y+window.scrollY));
      const a=worldAt(r.left,r.top),b=worldAt(r.right,r.top),c=worldAt(r.left,r.bottom);
      const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,det=bx*cy-by*cx;
      if(!Number.isFinite(det)||Math.abs(det)<1e-6)return this.showRoadGuide(null);
      const project=p=>{const x=p.x-a.x,y=p.y-a.y;return {x:r.left+(x*cy-y*cx)/det*r.width,y:r.top+(bx*y-by*x)/det*r.height}};
      for(const tile of options){
        const at=scene.toWorld(tile.x,tile.y),p=project(at);
        if(document.elementFromPoint(p.x,p.y)!==canvas)continue;
        const corners=scene.tilePolygon(tile.x,tile.y).map(project);
        const left=Math.min(...corners.map(v=>v.x)),right=Math.max(...corners.map(v=>v.x));
        const top=Math.min(...corners.map(v=>v.y)),bottom=Math.max(...corners.map(v=>v.y));
        if(left<Math.max(0,r.left)||right>Math.min(innerWidth,r.right)||
           top<Math.max(0,r.top)||bottom>Math.min(innerHeight,r.bottom))continue;
        return this.showRoadGuide({tile,p,w:right-left,h:bottom-top});
      }
      this.showRoadGuide(null,true);
    }
    locateFirstHouse(){
      if(!this.active()||!this.guide.hidden||!this.roadGuideOptions().length)return;
      this.centerGuideLot();
      this.hud.querySelector('.p1-road-done').focus({preventScroll:true});
    }
    centerGuideLot(){
      if(!this.active()||!this.guideLot)return;
      const s=this.scene,c=s.cameras?.main,lot=this.powerPlan?.steps?.[0]||this.guideLot;
      const box=s.game?.canvas?.getBoundingClientRect(),hud=this.hud.getBoundingClientRect();
      if(!c||!box?.width||!box.height||!c.height)return;
      const left=Math.max(0,box.left),right=Math.min(innerWidth,box.right);
      const top=Math.max(0,box.top),bottom=Math.min(innerHeight,box.bottom,hud.top);
      if(right<=left||bottom<=top)return;
      const p=s.toWorld(lot.x,lot.y),zoom=Math.min(1.1,Math.max(.85,c.zoom));
      // Aim the plot between the top controls and the planner, not at the
      // center of the full canvas (part of which is covered by the dock).
      const x=(left+right)/2,y=top+(bottom-top)*.54;
      c.panEffect?.reset?.();
      c.setZoom(zoom);
      c.centerOn(p.x+(box.left+box.width/2-x)*c.width/(box.width*zoom),
        p.y+(box.top+box.height/2-y)*c.height/(box.height*zoom));
      s.syncCameraBounds?.();s.persistCamera?.();
    }
    showRoadGuide(value,hiddenTarget=false){
      if(!this.guide)return;
      this.guide.hidden=!value;
      if(value){
        const {tile,p,w,h}=value,host=this.guide.offsetParent||this.host,r=host.getBoundingClientRect();
        // Absolute coordinates are in the scrollable padding box, not the
        // viewport. A focus/scroll during City startup must not detach the cue
        // from the canvas or put it over the wrong tile for a frame.
        Object.assign(this.guide.style,{
          left:(p.x-r.left-host.clientLeft+host.scrollLeft)+'px',
          top:(p.y-r.top-host.clientTop+host.scrollTop)+'px',width:w+'px',height:h+'px'});
        const drawn=this.guide.getBoundingClientRect();
        this.guide.hidden=Math.abs(drawn.x+drawn.width/2-p.x)>1||
          Math.abs(drawn.y+drawn.height/2-p.y)>1;
        if(!this.guide.hidden){this.guide.dataset.x=tile.x;this.guide.dataset.y=tile.y}
      }
      const connected=this.active()&&(this.powerLot?this.powerPlan?.kind==='connected':this.guideHouseAccess()===true);
      const name=this.guideLot?.name||'Housing Block';
      const caption=this.powerLot?(connected?name+' powered':'Tap outlined road toward '+(this.powerPlan?.generator?.name||'the generator')+'. '+(this.powerPlan?.steps?.length||0)+' tiles. Then Build roads.'):connected?name+' connected':'Tap the outlined tile, then Build roads to connect '+name+'.';
      const locator=this.powerLot?'Show next road':this.guideLot?.name?'Show '+name:'Show my house';
      if(this.locate.textContent!==locator)this.locate.textContent=locator;
      if(this.firstCopy.textContent!==caption)this.firstCopy.textContent=caption;
      const shown=connected||!this.guide.hidden;
      const locate=!shown&&(hiddenTarget||!!value);
      this.locate.hidden=!locate;
      this.firstCopy.hidden=!shown;
      this.firstCopy.parentElement.classList.toggle('has-guide',shown);
      this.firstCopy.parentElement.classList.toggle('has-locator',locate);
    }
    invalidateRoadGuide(){
      if(!this.active()||!this.guideLot||!this.guide)return;
      this.guide.hidden=true;
      // Keep the current instruction/Done in place; don't reflow the HUD
      // during resize. Re-evaluate the target after two camera/scale frames.
      this.guideSettleFrames=2;
      this.trackRoadGuide();
    }
    trackRoadGuide(){
      if(this.guideFrame)return;
      const frame=()=>{
        this.guideFrame=0;
        if(!this.active()||!this.guideLot){this.guideSettleFrames=0;this.showRoadGuide(null);return}
        if(this.guideSettleFrames>0)this.guideSettleFrames--;
        else this.placeRoadGuide();
        this.guideFrame=requestAnimationFrame(frame);
      };
      this.guideFrame=requestAnimationFrame(frame);
    }
    pointerTile(p){const wp=p.positionToCamera(this.scene.cameras.main),q=this.scene.fromWorld?this.scene.fromWorld(wp.x,wp.y):this.iso.fromWorld(wp.x,wp.y,this.layout);return this.world.inside(q.x,q.y)?q:null}
    setBoundaryHint(outside){
      this.clearRoadOutcome();
      if(!this.edgeHint)return;
      const message=outside?'Start your road inside city limits.':'';
      // Keep the ordinary help's space reserved so Done does not move.
      if(this.edgeHint.textContent!==message)this.edgeHint.textContent=message;
      this.edgeHint.parentElement.classList.toggle('has-edge',outside);
    }
    paintTo(tile){
      // Walk tile-center crossings rather than assuming each pointer event
      // lands on a neighbor. The path stays edge-connected even on a quick drag.
      const start=this.lastPaint,dx=tile.x-start.x,dy=tile.y-start.y;
      const nx=Math.abs(dx),ny=Math.abs(dy);let ix=0,iy=0;
      while(ix<nx||iy<ny){
        if(ix<nx&&(iy===ny||(2*ix+1)*ny<=(2*iy+1)*nx))ix++;else iy++;
        this.stageRoad(start.x+ix*Math.sign(dx),start.y+iy*Math.sign(dy));
      }
    }
    roadProposal(x,y,value){
      if(this.world.canSetRoad)return this.world.canSetRoad(x,y,value);
      // The early boot/test model has no placement extension yet.
      const t=this.world.tile(x,y);
      if(this.world.inside&&!this.world.inside(x,y))return{ok:false,reason:'Outside city limits'};
      if(t?.buildingId||t?.occupiedBy)return{ok:false,reason:'A building occupies this tile'};
      if(value&&this.world.decorationAt?.(x,y))return{ok:false,reason:'Remove the decoration before building a road'};
      return{ok:true,changed:!!t?.road!==!!value};
    }
    stageRoad(x,y){
      this.lastPaint={x,y};const stroke=this.stroke;if(!stroke||stroke.committing)return;
      const key=x+','+y;if(stroke.cells.has(key))return;
      const r=this.roadProposal(x,y,stroke.value);
      stroke.cells.set(key,{x,y,kind:r.ok?(r.changed?(stroke.value?'add':'erase'):'unchanged'):'blocked',reason:r.reason||null});
    }
    clearRoadPreview(){
      const graphic=this.roadPreview;this.roadPreview=null;graphic?.destroy?.();
      if(this.previewCopy){this.previewCopy.textContent='';this.previewCopy.removeAttribute('title');this.previewCopy.removeAttribute('aria-label');
        this.previewCopy.setAttribute('aria-hidden','true');this.previewCopy.parentElement.classList.remove('has-preview')}
    }
    drawRoadPreview(){
      const stroke=this.stroke,scene=this.scene;
      if(!this.painting()||!stroke||stroke.committing||!stroke.cells.size)return;
      if(this.roadPreview&&!scene.children?.exists?.(this.roadPreview)){this.roadPreview.destroy?.();this.roadPreview=null}
      const g=this.roadPreview||(this.roadPreview=scene.add?.graphics?.()?.setDepth(10017)?.setName('road-stroke-preview'));
      if(g){g.clear();for(const c of stroke.cells.values()){
        const points=scene.tilePolygon(c.x,c.y),p=scene.toWorld(c.x,c.y);
        const color={add:0x9beaaf,erase:0xffd166,blocked:0xff8b8b,unchanged:0xa0b9c4}[c.kind];
        g.fillStyle(color,c.kind==='unchanged'?.12:.26);g.fillPoints(points,true);
        g.lineStyle(3,0x24332c,.95);g.strokePoints(points,true);
        g.lineStyle(1.5,color,1);g.strokePoints(points,true);
        g.lineStyle(2,color,1);
        if(c.kind==='blocked'){g.lineBetween(p.x-5,p.y-5,p.x+5,p.y+5);g.lineBetween(p.x-5,p.y+5,p.x+5,p.y-5)}
        else if(c.kind!=='unchanged'){g.lineBetween(p.x-6,p.y,p.x+6,p.y);if(c.kind==='add')g.lineBetween(p.x,p.y-6,p.x,p.y+6)}
      }}
      if(this.previewCopy){
        const rows=[...stroke.cells.values()],n=rows.filter(c=>c.kind==='add'||c.kind==='erase').length,
          blocked=rows.filter(c=>c.kind==='blocked'),verb=stroke.value?'Add':'Erase';
        const short=verb+' '+n+(blocked.length?' · Blocked '+blocked.length:'')+(stroke.staged?' · 0 cost':'');
        const long=verb+' '+n+' road tiles when explicitly confirmed (0 extra cost)'+(blocked.length?'. '+blocked.length+' blocked: '+[...new Set(blocked.map(c=>c.reason))].join('; '):'')+'. No road changes yet.';
        if(this.previewCopy.textContent!==short)this.previewCopy.textContent=short;
        this.previewCopy.title=long;this.previewCopy.setAttribute('aria-label',long);
        this.previewCopy.setAttribute('aria-hidden','false');this.previewCopy.dataset.blocked=String(!!blocked.length);
        this.previewCopy.parentElement.classList.add('has-preview');
      }
    }
    roadConnectedAt(x,y){
      return this.world.infrastructureStatus?.(x,y)?.roadConnected
        ?? this.world.adjacencyStatus?.(x,y)?.roadConnected;
    }
    pendingRoadAccess(x,y,connected=false){
      const lots=new Map();
      for(const n of this.world.neighbors(x,y)){
        const a=this.world.anchorFor?.(n.x,n.y)||n,tile=this.world.tile(a.x,a.y);
        if(tile?.buildingId&&Number.isFinite(tile.placedAt)&&this.roadConnectedAt(a.x,a.y)===connected)
          lots.set(`${a.x},${a.y}`,{...a,id:tile.buildingId,placedAt:tile.placedAt});
      }
      return lots;
    }
    liveRoadLot({x,y,id,placedAt},connected=true){
      const tile=this.world.tile(x,y);
      return tile?.buildingId===id&&tile.placedAt===placedAt&&this.roadConnectedAt(x,y)===connected;
    }
    showNewRoadAccess(candidates){
      if(!candidates?.size)return;
      const lots=[...candidates.values()].filter(lot=>this.liveRoadLot(lot));
      if(!lots.length)return;
      // Reuse the existing exact-lot map cue. The ordinary planner gets a
      // named result even when a roof badge is covered/offscreen; the guided
      // single-lot flow already supplies its own connected confirmation.
      this.scene.showRoadConnections?.(lots);
      if(!this.edgeHint||this.powerLot||lots.length===1&&this.guideLot
          &&lots[0].x===this.guideLot.x&&lots[0].y===this.guideLot.y
          &&lots[0].placedAt===this.guideLot.placedAt)return;
      this.setRoadOutcome(lots,true);
    }
    showLostRoadAccess(candidates){
      if(!this.active()||!candidates?.size||!this.edgeHint)return;
      const lots=[...candidates.values()].filter(lot=>this.liveRoadLot(lot,false));
      if(lots.length)this.setRoadOutcome(lots,false);
    }
    roadUndoBefore(){
      const edit=this.world.ensureEditState?.(),last=this.world.nextUndoEdit?this.world.nextUndoEdit():edit?.undo?.at(-1);
      if(!this.active()||edit?.tx||edit?.relocation||!last||!this.isRoadUndo(last.label))return null;
      const lots=new Map();
      for(const b of this.world.placedBuildings()){
        const tile=this.world.tile(b.x,b.y),lot={x:b.x,y:b.y,id:b.id,placedAt:tile?.placedAt};
        if(Number.isFinite(lot.placedAt)&&this.liveRoadLot(lot))lots.set(`${b.x},${b.y}`,lot);
      }
      return {label:last.label,lots,powerAccess:this.powerAccessSnapshot()};
    }
    isRoadUndo(label){return ['Build road','Remove road','Paint road stroke','Erase road stroke'].includes(label)}
    showRoadUndoLoss(before,result){
      if(before&&result?.ok&&result.label===before.label){
        this.showLostRoadAccess(before.lots);
        this.showPowerAccessChange(before.powerAccess);
      }
    }
    setRoadOutcome(lots,connected){
      this.clearRoadOutcome();
      const result=this.roadOutcome={lots,connected,powerLots:[],timer:null};
      this.refreshRoadOutcome();
      result.timer=setTimeout(()=>{if(this.roadOutcome===result)this.clearRoadOutcome()},3000);
    }
    // Power access is a network-component property, not adjacency to
    // the edited road. A nominal uncommissioned source is not a real
    // operating generator. Match the Citizen Needs completed-grid rule.
    // Project only the cells the explicit confirmation would actually commit.
    // Preserve the real tile insertion order because the authoritative network
    // chooses the first touching component when a lot has multiple roads.
    forecastRoadAccess(stroke){
      if(!stroke?.staged||stroke.committing||!this.world.infrastructureNetwork||!this.world.roadTiles)return null;
      const ready=[...stroke.cells.values()].filter(c=>c.kind==='add'||c.kind==='erase');
      if(!ready.length||ready.some(c=>{const v=this.roadProposal(c.x,c.y,stroke.value);return !v.ok||!v.changed}))return null;
      const current=this.world.roadTiles(),proposed=new Map(current.map(c=>[c.x+','+c.y,c]));
      for(const c of ready){const key=c.x+','+c.y;if(stroke.value)proposed.set(key,{x:c.x,y:c.y});else proposed.delete(key)}
      const ordered=[];
      for(const key of Object.keys(this.world.world?.tiles||{})){
        if(proposed.has(key)){ordered.push(proposed.get(key));proposed.delete(key)}
      }
      ordered.push(...proposed.values());
      const before=this.world.infrastructureNetwork(current),after=this.world.infrastructureNetwork(ordered),now=Date.now();
      const result={roadGained:[],roadLost:[],powerGained:[],powerLost:[]};
      const snapshot=net=>new Map(this.completedRoadLots(net,now).filter(b=>b.profile?.roadRequired!==false)
        .map(b=>[b.x+','+b.y,{id:b.id,x:b.x,y:b.y,placedAt:this.world.tile(b.x,b.y).placedAt,connected:b.roadConnected}]));
      const compare=(a,b,gain,loss)=>{
        for(const [key,lot] of b){const old=a.get(key);
          if(old?.id===lot.id&&old.placedAt===lot.placedAt&&old.connected!==lot.connected)
            (lot.connected?gain:loss).push(lot);
        }
      };
      compare(snapshot(before),snapshot(after),result.roadGained,result.roadLost);
      compare(this.powerAccessSnapshot(before,now),this.powerAccessSnapshot(after,now),result.powerGained,result.powerLost);
      return result;
    }
    renderRoadForecast(result){
      const node=this.roadImpact;if(!node)return;
      this.stagedImpact=result;
      if(!result){node.hidden=true;node.textContent='';node.removeAttribute('aria-label');node.removeAttribute('title');delete node.dataset.loss;return}
      const short=[],full=[],name=lot=>this.world.buildingDef?.(lot.id)?.name||lot.id;
      for(const [key,caption,label] of [['roadGained','Road +','Road access gained'],['roadLost','Road −','Road access lost'],['powerGained','Grid +','Powered road gained'],['powerLost','Grid −','Powered road lost']]){
        const lots=result[key];if(!lots.length)continue;short.push(caption+lots.length);
        full.push(label+': '+lots.map(lot=>name(lot)+' at plot '+lot.x+', '+lot.y).join(', ')+'.');
      }
      const text='If confirmed: '+(short.join(' · ')||'No access change');
      const detail=(full.join(' ')||'No completed building road or powered-road access change.')+' Forecast only; not full grid capacity or building output.';
      if(node.textContent!==text)node.textContent=text;
      node.title=detail;node.setAttribute('aria-label',detail);
      node.dataset.loss=String(!!(result.roadLost.length||result.powerLost.length));node.hidden=false;
    }
    completedRoadLots(net,now=Date.now()){
      return (net?.buildings||[]).filter(b=>{
        const t=this.world.tile(b.x,b.y);
        return !!t&&t.buildingId===b.id&&Number.isFinite(t.placedAt)&&!['active','queued'].includes(t.constructionStatus)
          &&(t.constructionStatus==='complete'||!Number(t.constructionMs)||(!t.constructionStatus&&now-t.placedAt>=Number(t.constructionMs)));
      });
    }
    powerAccessSnapshot(net=this.world.infrastructureNetwork?.(),now=Date.now()){
      if(!net?.buildings)return null;
      const complete=this.completedRoadLots(net,now);
      const supplied=new Set(complete.filter(b=>(b.profile?.powerSupply||0)>0&&b.component!=null).map(b=>b.component));
      return new Map(complete.filter(b=>(b.profile?.powerDemand||0)>0).map(b=>{
        const lot={id:b.id,x:b.x,y:b.y,placedAt:this.world.tile(b.x,b.y).placedAt,connected:!!b.powerConnected&&supplied.has(b.component)};
        return [b.x+','+b.y,lot];
      }));
    }
    showPowerAccessChange(before){
      if(!before||!this.active()||!this.edgeHint)return;
      const after=this.powerAccessSnapshot(),powerLots=[];
      if(!after)return;
      for(const [key,lot] of after){
        const old=before.get(key);
        if(old?.id===lot.id&&old.placedAt===lot.placedAt&&old.connected!==lot.connected)powerLots.push(lot);
      }
      if(!powerLots.length)return;
      const result=this.roadOutcome||{lots:[],connected:true,powerLots:[],timer:null};
      this.roadOutcome=result;result.powerLots=powerLots;
      this.refreshRoadOutcome();
      if(this.roadOutcome===result&&!result.timer)result.timer=setTimeout(()=>{if(this.roadOutcome===result)this.clearRoadOutcome()},3000);
    }
    refreshRoadOutcome(){
      const result=this.roadOutcome;
      if(!result)return;
      result.lots=result.lots.filter(lot=>this.liveRoadLot(lot,result.connected));
      if(result.powerLots?.length){
        const live=this.powerAccessSnapshot();
        result.powerLots=result.powerLots.filter(lot=>{
          const current=live?.get(lot.x+','+lot.y);
          return current?.id===lot.id&&current.placedAt===lot.placedAt&&current.connected===lot.connected;
        });
      }
      const power=result.powerLots||[];
      if((!result.lots.length&&!power.length)||!this.active()){this.clearRoadOutcome();return}
      const name=lot=>this.world.buildingDef?.(lot.id)?.name||C.BuildingRegistry?.definition?.(this.world,lot.id)?.name||lot.id;
      const roadNames=result.lots.map(name),gains=power.filter(lot=>lot.connected),losses=power.filter(lot=>!lot.connected);
      const prefix=result.connected?'Road access: ':'Road access lost: ';
      const short=(label,lots)=>label+name(lots[0])+(lots.length>1?' + '+(lots.length-1)+' more':'');
      const caption=[];
      if(roadNames.length)caption.push(prefix+roadNames[0]+(roadNames.length>1?' + '+(roadNames.length-1)+' more':''));
      for(const [label,marker,lots] of [['Powered road gained: ','Power +',gains],['Powered road lost: ','Power −',losses]])
        if(lots.length)caption.push(caption.length?marker+lots.length:short(label,lots));
      const full=[];
      if(roadNames.length)full.push(prefix+roadNames.join(', ')+'.');
      for(const [label,lots] of [['Powered road gained: ',gains],['Powered road lost: ',losses]])
        if(lots.length)full.push(label+lots.map(lot=>name(lot)+' at plot '+lot.x+', '+lot.y).join(', ')+'.');
      full.push(power.length?'Powered road access reflects a commissioned generator connection, not full grid capacity or building output.':'Power and other services are separate.');
      const text=caption.join(' · '),label=full.join(' ');
      if(this.edgeHint.textContent!==text)this.edgeHint.textContent=text;
      this.edgeHint.setAttribute?.('aria-label',label);
      this.edgeHint.setAttribute?.('title',label);
      this.edgeHint.parentElement.classList.toggle('has-edge',false);
      this.edgeHint.parentElement.classList.toggle('has-access',true);
      this.edgeHint.parentElement.classList.toggle('has-loss',!result.connected&&roadNames.length>0||losses.length>0);
    }
    clearRoadOutcome(){
      const result=this.roadOutcome;
      if(!result)return;
      clearTimeout(result.timer);
      this.roadOutcome=null;
      this.edgeHint.textContent='';
      this.edgeHint.removeAttribute?.('aria-label');this.edgeHint.removeAttribute?.('title');
      this.edgeHint.parentElement.classList.toggle('has-access',false);
      this.edgeHint.parentElement.classList.toggle('has-loss',false);
    }
    powerBefore(){
      return C.InterviewCityCampaign?.pendingPowerConnection?.(this.state||this.world.state,this.world);
    }
    showNewPower(receipt){
      C.InterviewCityCampaign?.confirmPowerConnection?.(this.state||this.world.state,this.world,receipt,this.scene);
    }
    paint(x,y){
      this.lastPaint={x,y};
      if(this.stroke.value&&this.stroke.powerBefore===undefined) this.stroke.powerBefore=this.powerBefore()||null;
      const possible=!!this.world.tile(x,y)?.road!==this.stroke.value?this.pendingRoadAccess(x,y,!this.stroke.value):null;
      const r=this.world.setRoad(x,y,this.stroke.value);
      if(r.ok&&r.changed){
        this.stroke.changed++;
        if(possible?.size){
          this.stroke.candidates??=new Map();
          for(const [key,lot] of possible)this.stroke.candidates.set(key,lot);
        }
        this.world.select(x,y);
      }else if(!r.ok)C.phaserCity?.catalog?.notify?.(`⚠️ ${r.reason}`);
    }
    applyAt(pointer,expected){
      if(!this.painting())return;
      const tile=this.pointerTile(pointer);if(!tile)return;
      const {x,y}=tile;if(expected&&(expected.tile.x!==x||expected.tile.y!==y))return;
      const next=expected?expected.value:!this.world.tile(x,y)?.road;
      return this.applyTile(x,y,next);
    }
    applyTile(x,y,next){
      this.clearRoadOutcome();
      const check=this.roadProposal(x,y,next);if(!check.ok){C.phaserCity?.catalog?.notify?.(`⚠️ ${check.reason}`);return}if(!check.changed)return;
      const possible=this.pendingRoadAccess(x,y,!next),powerBefore=next?this.powerBefore():null,powerAccessBefore=this.powerAccessSnapshot();
      const r=this.world.setRoad(x,y,next);
      if(!r.ok){C.phaserCity?.catalog?.notify?.(`⚠️ ${r.reason}`);return}
      this.haptic();
      this.world.select(x,y);
      if(r.changed){if(next)this.showNewRoadAccess(possible);else this.showLostRoadAccess(possible);this.showNewPower(powerBefore);this.showPowerAccessChange(powerAccessBefore)}
      try{typeof persist==='function'&&persist(false)}catch{}
      C.events.emit('road:planned',{x,y,value:next});
    }
    render(){const active=this.active();this.refreshRoadOutcome();if(!active){this.cancelStroke();this.scene.roadPanMode=false;this.setBoundaryHint(false);this.guideLot=null;this.powerLot=null;this.powerPlan=null;if(this.guideFrame)cancelAnimationFrame(this.guideFrame);this.guideFrame=0;this.guideSettleFrames=0;this.showRoadGuide(null)}if(active&&this.powerLot)this.powerPlan=C.CityPowerGuide?.plan(this.world,this.powerLot);this.host.classList.toggle('p1-first-road-mode',active&&!!this.guideLot);if(active&&this.guideLot)this.trackRoadGuide();this.fab?.classList.toggle('active',active);if(this.fab)this.fab.textContent=active?'✓ Road mode':'🛣️ Roads';this.hud?.classList.toggle('show',active);const panning=active&&!!this.scene.roadPanMode;
      this.hud?.classList.toggle('is-panning',panning);
      if(this.panButton){const text=panning?'Resume':'Pan',label=panning?'Resume painting':'Pan map';
        if(this.panButton.textContent!==text)this.panButton.textContent=text;
        this.panButton.setAttribute('aria-label',label)}
      if(this.panCopy)this.panCopy.setAttribute('aria-hidden',String(!panning));
      if(this.stroke?.staged&&!this.stroke.committing)this.syncRoadConfirm();
      const s=this.world.cityAdjacencySummary?.()||{total:0,connected:0,clustered:0,roadCoverage:0};if(this.summary)this.summary.textContent=`Road access ${s.connected}/${s.total} · District clusters ${s.clustered} · ${Math.round((s.roadCoverage||0)*100)}% coverage`}
  }
  C.RoadPlannerUI=RoadPlannerUI;
})(window.Codeopolis);
