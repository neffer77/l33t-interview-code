(function(C){
  'use strict';
  const PHASER_URL='vendor/phaser/dist/phaser.min.js',AUDIT_URL='src/quality/r1-production-audit.js',R4_URL='src/civilization/manual-construction-loop.js',DIAGNOSTICS_URL='src/civilization/phaser/map-diagnostics.js',REGISTRY_URL='src/civilization/building-registry.js',CATALOG_UI_URL='src/civilization/building-catalog-ui.js',MANAGEMENT_URL='src/civilization/building-management.js',MANAGEMENT_UI_URL='src/civilization/building-management-ui.js',EDITING_URL='src/civilization/city-editing.js',EDITING_UI_URL='src/civilization/city-editing-ui.js',ADJACENCY_URL='src/civilization/adjacency-system.js',SERVICES_URL='src/civilization/city-services.js',SPECIALIZATIONS_URL='src/civilization/building-specializations.js',SPECIALIZATION_UI_URL='src/civilization/building-specialization-ui.js',CONSTRUCTION_URL='src/civilization/construction-system.js',CONSTRUCTION_UI_URL='src/civilization/construction-queue-ui.js',PLANNING_URL='src/civilization/planning-overlays.js',PLANNING_UI_URL='src/civilization/planning-overlay-ui.js',INTEGRATION_URL='src/civilization/phase1-integration.js',GUIDE_UI_URL='src/civilization/phase1-guide-ui.js',RESOURCE_URL='src/progression/concept-resources.js',REWARD_PIPELINE_URL='src/progression/coding-reward-pipeline.js',ECONOMY_URL='src/progression/multi-resource-economy.js',DISTRICT_URL='src/civilization/curriculum-districts.js',DISTRICT_UI_URL='src/civilization/curriculum-district-ui.js',RESOURCE_GATE_URL='src/progression/resource-gated-buildings.js',RESOURCE_UI_URL='src/progression/concept-resource-ui.js',SERVICES_UI_URL='src/civilization/city-services-ui.js',ROAD_UI_URL='src/civilization/road-planner-ui.js',PLACEMENT_MODEL_URL='src/civilization/placement-model.js',PLACEMENT_CONTROLLER_URL='src/civilization/phaser/placement-controller.js',ASSET_URL='src/civilization/phaser/city-assets.js',BUILDING_ASSET_URL='src/civilization/phaser/building-asset-system.js',SCENE_URL='src/civilization/phaser/city-scene.js',CITIZENS_URL='src/civilization/phaser/living-city-citizens.js',TIER_VISUALS_URL='src/civilization/phaser/building-tier-visuals.js',ADJ_VISUALS_URL='src/civilization/phaser/adjacency-visuals.js',SERVICE_VISUALS_URL='src/civilization/phaser/service-visuals.js',SPEC_VISUALS_URL='src/civilization/phaser/specialization-visuals.js',DISTRICT_VISUALS_URL='src/civilization/phaser/curriculum-district-visuals.js',PLANNING_RENDERER_URL='src/civilization/phaser/planning-overlay-renderer.js';
  const BUILDINGS_UI_URL='src/civilization/city-buildings-ui.js';
  const PHASER_BOOT_TIMEOUT_MS=30000,PHASER_SCENE_TIMEOUT_MS=20000;
  // The renderer is not published until its real scene is ready. Track its
  // pending resources so a slow or failed initialization cannot orphan a host.
  let booting=false,pendingRenderer=null;
  // Only presentation work is queued. Model updates, resource receipts and
  // saves stay synchronous; hidden City keeps dirty flags until real resume.
  let visualPending={},visualScheduled=false;
  function flushVisuals(){
    visualScheduled=false;
    const p=C.phaserCity,scene=p?.game?.scene?.getScene?.('CodeopolisCity');
    if(!scene||p.active===false)return false;
    const flags=visualPending;visualPending={};
    if(flags.districts)p.districts?.render?.();
    if(flags.catalog)p.catalog?.render?.();
    if(flags.map)scene.refresh?.();
    if(flags.age)C.AgeVisualEvolution?.apply?.(C.game?.state||window.state,scene);
    if(flags.citizens)C.LivingCityCitizens?.refresh?.();
    return true;
  }
  function scheduleVisuals(){
    if(visualScheduled||!Object.keys(visualPending).length||!C.phaserCity?.game||C.phaserCity.active===false)return;
    visualScheduled=true;setTimeout(flushVisuals,0);
  }
  C.CityVisualRefresh={request(flags={}){for(const [key,value] of Object.entries(flags))if(value)visualPending[key]=true;scheduleVisuals()},resume:scheduleVisuals};

  function loadScriptOnce(src,key){if(key&&window[key])return Promise.resolve();const existing=document.querySelector(`script[data-phase44-src="${src}"]`);if(existing)return new Promise((resolve,reject)=>{if(existing.dataset.loaded==='1')resolve();else{existing.addEventListener('load',resolve,{once:true});existing.addEventListener('error',reject,{once:true})}});return new Promise((resolve,reject)=>{const started=Date.now(),s=document.createElement('script');C.events?.emit?.('civilization:phaser-load',{stage:'start',src});s.src=src;s.dataset.phase44Src=src;s.onload=()=>{s.dataset.loaded='1';C.events?.emit?.('civilization:phaser-load',{stage:'loaded',src,durationMs:Date.now()-started});resolve()};s.onerror=err=>{s.remove();C.events?.emit?.('civilization:phaser-load',{stage:'error',src,durationMs:Date.now()-started,error:String(err?.message||err||'load error')});reject(err)};document.head.appendChild(s)})}
  async function loadScript(src,key){
    try{return await loadScriptOnce(src,key)}catch(error){
      // The engine entry can fail before any game object exists. Retry
      // only that failed entry once, on the same URL and within the existing
      // boot budget. Never duplicate a successful script or hide a failure.
      if(src!==PHASER_URL)throw error;
      C.events?.emit?.('civilization:phaser-load',{stage:'retry',src,attempt:2});
      await new Promise(resolve=>setTimeout(resolve,300));
      return loadScriptOnce(src,key);
    }
  }
  async function loadRuntime(){
    if(!C.R1ProductionAudit)await loadScript(AUDIT_URL);if(!C.ManualConstructionLoop)await loadScript(R4_URL);
    if(!C.Phase44Diagnostics)await loadScript(DIAGNOSTICS_URL);if(!C.BuildingRegistry)await loadScript(REGISTRY_URL);if(!C.BuildingCatalogUI)await loadScript(CATALOG_UI_URL);if(!C.ConceptResources)await loadScript(RESOURCE_URL);if(!C.CodingRewardPipeline)await loadScript(REWARD_PIPELINE_URL);if(!C.MultiResourceEconomy)await loadScript(ECONOMY_URL);if(!C.CurriculumDistricts)await loadScript(DISTRICT_URL);if(!C.ResourceGatedBuildings)await loadScript(RESOURCE_GATE_URL);C.ResourceGatedBuildings?.install?.();
    if(!C.get?.('PlacementModel'))await loadScript(PLACEMENT_MODEL_URL);C.get?.('PlacementModel')?.install?.();if(!C.get?.('ConstructionSystem'))await loadScript(CONSTRUCTION_URL);C.get?.('ConstructionSystem')?.install?.();if(!C.get?.('BuildingManagement'))await loadScript(MANAGEMENT_URL);C.get?.('BuildingManagement')?.install?.();C.MultiResourceEconomy?.install?.();if(!C.get?.('CityEditing'))await loadScript(EDITING_URL);C.get?.('CityEditing')?.install?.();if(!C.get?.('AdjacencySystem'))await loadScript(ADJACENCY_URL);C.get?.('AdjacencySystem')?.install?.();if(!C.get?.('CityServices'))await loadScript(SERVICES_URL);C.get?.('CityServices')?.install?.();if(!C.get?.('BuildingSpecializations'))await loadScript(SPECIALIZATIONS_URL);C.get?.('BuildingSpecializations')?.install?.();if(!C.get?.('PlanningOverlays'))await loadScript(PLANNING_URL);C.get?.('PlanningOverlays')?.install?.();if(!C.get?.('Phase1Integration'))await loadScript(INTEGRATION_URL);C.get?.('Phase1Integration')?.install?.();
    if(!C.CityBuildingsUI)await loadScript(BUILDINGS_UI_URL);if(!C.BuildingManagementUI)await loadScript(MANAGEMENT_UI_URL);if(!C.CityEditingUI)await loadScript(EDITING_UI_URL);if(!C.BuildingSpecializationUI)await loadScript(SPECIALIZATION_UI_URL);if(!C.ConstructionQueueUI)await loadScript(CONSTRUCTION_UI_URL);if(!C.CityServicesUI)await loadScript(SERVICES_UI_URL);if(!C.PlanningOverlayUI)await loadScript(PLANNING_UI_URL);if(!C.Phase1GuideUI)await loadScript(GUIDE_UI_URL);if(!C.ConceptResourceUI)await loadScript(RESOURCE_UI_URL);if(!C.CurriculumDistrictUI)await loadScript(DISTRICT_UI_URL);
    await loadScript(PHASER_URL,'Phaser');if(!C.Phase44Assets)await loadScript(ASSET_URL);if(!C.BuildingAssetSystem)await loadScript(BUILDING_ASSET_URL);if(!C.PhaserCityScene)await loadScript(SCENE_URL);if(!C.LivingCityCitizens)await loadScript(CITIZENS_URL);if(!C.BuildingTierVisuals)await loadScript(TIER_VISUALS_URL);C.BuildingTierVisuals?.install?.();if(!C.AdjacencyVisuals)await loadScript(ADJ_VISUALS_URL);C.AdjacencyVisuals?.install?.();if(!C.ServiceVisuals)await loadScript(SERVICE_VISUALS_URL);C.ServiceVisuals?.install?.();if(!C.SpecializationVisuals)await loadScript(SPEC_VISUALS_URL);C.SpecializationVisuals?.install?.();if(!C.CurriculumDistrictVisuals)await loadScript(DISTRICT_VISUALS_URL);C.CurriculumDistrictVisuals?.install?.();if(!C.get?.('PlanningOverlayRenderer'))await loadScript(PLANNING_RENDERER_URL);C.get?.('PlanningOverlayRenderer')?.install?.();if(!C.PlacementController)await loadScript(PLACEMENT_CONTROLLER_URL);if(!C.RoadPlannerUI)await loadScript(ROAD_UI_URL);
    if(!window.Phaser||!C.PhaserCityScene||!C.Phase44Assets||!C.BuildingAssetSystem||!C.ManualConstructionLoop||!C.PlacementController||!C.BuildingCatalogUI||!C.BuildingManagementUI||!C.CityEditingUI||!C.BuildingSpecializationUI||!C.ConstructionQueueUI||!C.RoadPlannerUI||!C.CityServicesUI||!C.PlanningOverlayUI||!C.Phase1GuideUI||!C.ConceptResources||!C.CodingRewardPipeline||!C.MultiResourceEconomy||!C.CurriculumDistricts||!C.CurriculumDistrictUI||!C.ResourceGatedBuildings||!C.ConceptResourceUI||!C.LivingCityCitizens)throw new Error('Phaser city runtime failed to load');
  }
  function waitForCityScene(game,timeoutMs=PHASER_SCENE_TIMEOUT_MS){
    return new Promise((resolve,reject)=>{
      let pollTimer=null,done=false;
      const deadline=setTimeout(()=>finish(null,new Error(`Phaser City scene initialization timeout after ${timeoutMs}ms`)),timeoutMs);
      function finish(scene,error){
        if(done)return;done=true;
        clearTimeout(deadline);clearTimeout(pollTimer);
        if(error)reject(error);else resolve(scene);
      }
      function poll(){
        if(done)return;
        let scene=null;
        try{scene=game?.scene?.getScene?.('CodeopolisCity')||null}catch{}
        if(scene?.layout&&scene?.input&&scene?.cameras?.main)return finish(scene);
        // A real scene readiness check, independent of animation-frame
        // throttling in a slow/temporarily backgrounded browser.
        pollTimer=setTimeout(poll,50);
      }
      poll();
    });
  }
  // Phaser 3.90 RESIZE mode derives the backing size from cached
  // parentSize. Its resize(w,h) API is for NONE: refresh() inside it can
  // overwrite w/h with an old parentSize, then consume the parent change
  // at the end of updateScale(). A later Phaser poll sees no change.
  function createHostSizeSync(game,host){
    let pending=null,stopped=false,retries=0;
    const visible=()=>{const rect=host.getBoundingClientRect();return host.clientWidth>0&&host.clientHeight>0&&rect.width>0&&rect.height>0};
    const fits=()=>{const w=host.clientWidth,h=host.clientHeight,s=game.scale,c=game.canvas;
      return !!w&&!!h&&Math.abs(c.width-w)<=1&&Math.abs(c.height-h)<=1
        &&Math.abs(s.width-w)<=1&&Math.abs(s.height-h)<=1};
    function sync(){
      if(stopped||!visible())return false;
      const scale=game.scale;
      // The normal Phaser scale step calls getParentBounds BEFORE refresh.
      // Even if the cache was already updated, repair a mismatched backing.
      const changed=scale.getParentBounds();
      if(changed||!fits())scale.refresh();
      const ready=fits();
      // Layout can settle again during refresh. Coalesce one pending frame
      // and allow at most two follow-ups per external request, never a
      // hidden/zero-area or continuously repeated healthy resize.
      if(!ready&&visible()&&retries>0){retries--;
        pending=requestAnimationFrame(()=>{pending=null;sync()});
      }
      return ready;
    }
    function request(){
      if(stopped||pending!==null||!visible())return false;
      retries=2;return sync();
    }
    function dispose(){
      stopped=true;
      if(pending!==null)cancelAnimationFrame(pending);
      pending=null;retries=0;
    }
    return {request,dispose};
  }
  // A desktop page or nested scroller can translate the canvas without
  // resizing it. Phaser's input transform reads cached page-space bounds.
  // Synchronize before the native input event reaches Phaser's handler,
  // rather than resizing the canvas, moving the camera, or guessing a tile.
  function createCanvasInputSync(game){
    const canvas=game.canvas,scale=game.scale,options={capture:true,passive:true};
    const inputEvents=['pointerdown','mousedown','mousemove','mouseup','touchstart','touchmove','touchend','touchcancel','wheel'];
    const sync=()=>{
      const rect=canvas?.getBoundingClientRect?.(),bounds=scale?.canvasBounds;
      if(!rect?.width||!rect.height||!bounds||!scale.updateBounds)return false;
      const left=rect.left+(window.pageXOffset||0)-(document.documentElement.clientLeft||0);
      const top=rect.top+(window.pageYOffset||0)-(document.documentElement.clientTop||0);
      if(Math.abs(bounds.left-left)<.01&&Math.abs(bounds.top-top)<.01
          &&Math.abs(bounds.width-rect.width)<.01&&Math.abs(bounds.height-rect.height)<.01)return true;
      scale.updateBounds();
      // Phaser 3.90 refresh computes this same ratio, but refreshing size
      // would reallocate a healthy backing and emit unrelated resize events.
      if(scale.baseSize?.width>0&&scale.baseSize?.height>0)
        scale.displayScale?.set(scale.baseSize.width/bounds.width,scale.baseSize.height/bounds.height);
      return true;
    };
    // Scroll events do not bubble from nested scroll regions; capture them.
    window.addEventListener('scroll',sync,options);
    for(const event of inputEvents)canvas.addEventListener(event,sync,options);
    sync();
    // Phaser 3.90 also registers a window touchstart which allocates real
    // input pointers for off-canvas HTML buttons. If their DOM is replaced
    // mid-press, the matching bubbling touchend may never reach Phaser.
    // Do not let UI touches become map gestures. Keep its canvas listeners,
    // window end/cancel and desktop mouse lifecycle intact.
    const touch=game.input?.touch;
    if(touch?.onTouchStartWindow){
      const listenerWindow=touch.isTop?window.top:window;
      listenerWindow?.removeEventListener('touchstart',touch.onTouchStartWindow);
    }
    const touchEvents=['touchstart','touchmove','touchend','touchcancel'];
    let endTimer=null,epoch=0;
    const contacts=()=>Array.from(game.input?.pointers||[]).filter(p=>p.id!==0&&(p.active||p.isDown));
    function abortGesture(pointers){
      if(!pointers.length)return;
      const ids=new Set(pointers.map(p=>p.id)),scene=game.scene?.getScene?.('CodeopolisCity'),city=C.phaserCity;
      if(scene){
        if(scene.drag&&ids.has(scene.drag.id)||scene.pinch){scene.drag=null;scene.pinch=null}
        scene.groundTap=false;
      }
      // An abandoned native contact is cancellation, not a fabricated
      // pointerup: never commit the dry preview, place or pay on recovery.
      if(city?.placement?.down&&ids.has(city.placement.down.id))city.placement.abortPress?.();
      if(city?.roads?.down&&ids.has(city.roads.down.id))city.roads.cancelStroke?.();
    }
    function reconcile(live){
      const abandoned=contacts().filter(p=>!live.has(p.identifier));
      abortGesture(abandoned);
      for(const p of abandoned)p.reset();
    }
    function cancelTouches(){
      epoch++;clearTimeout(endTimer);endTimer=null;
      reconcile(new Set());
    }
    function nativeTouch(event){
      if(event.isTrusted===false||!event.touches||!event.changedTouches)return;
      const token=++epoch;clearTimeout(endTimer);endTimer=null;
      const live=new Set(Array.from(event.touches).filter(t=>t.target===canvas).map(t=>t.identifier));
      const changed=new Set(Array.from(event.changedTouches).map(t=>t.identifier));
      if(event.type==='touchstart'){
        // A changed identifier here is a NEW physical contact, even if
        // the browser reused an ID from an abandoned earlier gesture.
        for(const id of changed)live.delete(id);
        reconcile(live);
      }else if(event.type==='touchmove')reconcile(live);
      else{
        // While the real TouchManager is about to handle cancel, fence
        // the map gesture itself so its pointerup cannot select/edit.
        if(event.type==='touchcancel')abortGesture(contacts().filter(p=>changed.has(p.identifier)));
        // Normal releases must reach Phaser first; only retire contacts
        // whose native endpoint failed to do so. A newer event owns its
        // own snapshot and cannot be reset by a late callback.
        endTimer=setTimeout(()=>{endTimer=null;if(token===epoch)reconcile(live)},0);
      }
    }
    const visibility=()=>{if(document.hidden)cancelTouches()};
    for(const event of touchEvents)window.addEventListener(event,nativeTouch,options);
    window.addEventListener('blur',cancelTouches,options);
    document.addEventListener?.('visibilitychange',visibility,options);
    return {cancelTouches,dispose(){
      cancelTouches();window.removeEventListener('scroll',sync,options);
      for(const event of inputEvents)canvas.removeEventListener(event,sync,options);
      for(const event of touchEvents)window.removeEventListener(event,nativeTouch,options);
      window.removeEventListener('blur',cancelTouches,options);
      document.removeEventListener?.('visibilitychange',visibility,options);
    }};
  }
  function fallback(reason){
    const p=C.phaserCity||pendingRenderer,canvas=p?.legacyCanvas||document.getElementById('cityCanvas');
    // Clear references before destroy; an aborted scene must never be reused.
    C.phaserCity=null;pendingRenderer=null;
    try{p?.construction?.timer&&clearInterval(p.construction.timer)}catch{}
    try{p?.sizeSync?.dispose?.();p?.inputSync?.dispose?.();p?.resizeObserver?.disconnect?.()}catch{}
    try{p?.game?.destroy?.(true)}catch{}
    if(p?.host)p.host.remove();
    if(canvas)canvas.style.display='';
    console.warn('Phaser city unavailable; retaining Canvas2D renderer.',reason);
    C.events.emit('civilization:phaser-fallback',{error:String(reason||'unknown renderer failure')});
  }
  function setActive(active){const p=C.phaserCity;if(!p?.game)return;const scene=p.game.scene.getScene('CodeopolisCity');if(!scene)return;if(active){p.active=true;if(scene.scene.isSleeping())scene.scene.wake();if(scene.scene.isPaused())scene.scene.resume();p.game.loop.wake();p.resize?.();p.catalog?.render?.();p.manager?.render?.();p.editing?.render?.();p.roads?.render?.();p.services?.render?.();p.specializations?.render?.();p.construction?.render?.();p.buildingsDirectory?.render?.();p.planning?.render?.();p.guide?.render?.();p.resources?.render?.();p.districts?.render?.();C.LivingCityCitizens?.refresh?.()}else{p.buildingsDirectory?.close?.();p.inputSync?.cancelTouches?.();if(p.roads?.stroke)p.roads.cancelStroke();if(scene.scene.isActive())scene.scene.sleep();p.game.loop.sleep()}p.active=!!active;if(active)C.CityVisualRefresh.resume()}
  function sceneHealthy(scene){return!!scene?.layout&&!!scene?.input&&!!scene?.cameras?.main&&!!scene?.sys?.game?.canvas}
  // Hidden Code/City transitions can transiently collapse the host. A zero-area
  // drawing buffer is not a valid WebGL framebuffer; visible sizes still fit the host.
  // Phaser 3.90 otherwise uses a cached, one-time device touch probe.
  // Actual native TouchEvents may arrive after cold restore or a hybrid
  // device changes input. Enable its native TouchManager explicitly;
  // mouse remains enabled and createCanvasInputSync excludes HTML starts.
  async function start(world,state){const canvas=document.getElementById('cityCanvas');if(!canvas||C.phaserCity||booting)return false;booting=true;try{C.events?.emit?.('civilization:phaser-load',{stage:'boot-start',timeoutMs:PHASER_BOOT_TIMEOUT_MS});await Promise.race([loadRuntime(),new Promise((_,reject)=>setTimeout(()=>reject(new Error(`Phaser runtime load timeout after ${PHASER_BOOT_TIMEOUT_MS}ms`)),PHASER_BOOT_TIMEOUT_MS))]);C.CodingRewardPipeline.install(state);C.ConceptResources.install(state);C.MultiResourceEconomy.install();C.ResourceGatedBuildings.install();C.ManualConstructionLoop.install(state,world);const Adapter=C.get('CivilizationWorldAdapter'),adapter=new Adapter(world,state),host=document.createElement('div');host.id='phaserCityHost';host.className='phaser-city-host';pendingRenderer={host,legacyCanvas:canvas};canvas.insertAdjacentElement('afterend',host);canvas.style.display='none';const mobileRenderer=window.matchMedia?.('(max-width: 899px)')?.matches===true,rendererType=mobileRenderer?Phaser.CANVAS:Phaser.AUTO;const game=new Phaser.Game({type:rendererType,parent:host,input:{touch:true},backgroundColor:'#132c31',pixelArt:true,roundPixels:true,antialias:false,scale:{mode:Phaser.Scale.RESIZE,width:'100%',height:'100%',min:{width:1,height:1}},scene:[]});pendingRenderer.game=game;game.scene.add('CodeopolisCity',C.PhaserCityScene,false);game.scene.start('CodeopolisCity',{adapter,world});const sceneStartedAt=Date.now();C.events?.emit?.('civilization:phaser-load',{stage:'scene-wait',timeoutMs:PHASER_SCENE_TIMEOUT_MS});const scene=await waitForCityScene(game);const inputSync=pendingRenderer.inputSync=createCanvasInputSync(game);C.events?.emit?.('civilization:phaser-load',{stage:'scene-ready',durationMs:Date.now()-sceneStartedAt});const placement=new C.PlacementController(scene,world),catalog=new C.BuildingCatalogUI(host,world,state),manager=new C.BuildingManagementUI(host,world,state),editing=new C.CityEditingUI(host,world),specializations=new C.BuildingSpecializationUI(host,world,state),construction=new C.ConstructionQueueUI(host,world,state),buildingsDirectory=new C.CityBuildingsUI(host,world),roads=new C.RoadPlannerUI(host,world,scene,state),services=new C.CityServicesUI(host,world),planning=new C.PlanningOverlayUI(host,world,scene),guide=new C.Phase1GuideUI(host,world),resources=new C.ConceptResourceUI(host,state),districts=new C.CurriculumDistrictUI(host,world,state),sizeSync=createHostSizeSync(game,host);C.phaserCity={game,adapter,placement,catalog,manager,editing,specializations,construction,buildingsDirectory,roads,services,planning,guide,resources,districts,host,legacyCanvas:canvas,active:true,rendererBackend:mobileRenderer?'canvas':'auto',sizeSync,inputSync,resize:sizeSync.request,setActive};pendingRenderer=null;C.ManualConstructionLoop.install(state,world);C.LivingCityCitizens.install();const rerender=()=>C.CityVisualRefresh.request({map:true,districts:true,catalog:true,citizens:true});for(const evt of ['learning:resource-earned','world:building-upgraded'])C.events.on(evt,rerender);const renderCanvas=game.canvas;if(!mobileRenderer)renderCanvas?.addEventListener?.('webglcontextlost',e=>{e.preventDefault?.();fallback(new Error('WebGL context lost'))},{once:true});const resizeObserver=new ResizeObserver(sizeSync.request);C.phaserCity.resizeObserver=resizeObserver;resizeObserver.observe(host);sizeSync.request();setTimeout(()=>{const p=C.phaserCity;if(!p?.game)return;const current=p.game.scene.getScene('CodeopolisCity'),dormant=p.active===false||current?.scene?.isSleeping?.()||current?.scene?.isPaused?.();if(!sceneHealthy(current)&&!dormant)fallback(new Error('Phaser City scene failed health check'));else{C.Phase44Diagnostics?.installControls?.(host);if(!dormant)C.LivingCityCitizens?.refresh?.()}},1800);C.CityVisualRefresh.resume();C.events.emit('civilization:phaser-ready',{renderer:'phaser',rendererBackend:mobileRenderer?'canvas':'auto',version:Phaser.VERSION,placement:true,catalog:true,management:true,editing:true,undo:true,roadDrag:true,tiers:true,roads:true,adjacency:true,services:true,specializations:true,constructionQueue:true,planningOverlays:true,phase1Guide:true,phase1Schema:1,conceptResources:true,multiResourceEconomy:true,codingRewardPipeline:true,curriculumDistricts:true,resourceGatedBuildings:true,phase2Schema:5,livingCityCitizens:true,r3BuildingAssets:true,r4ManualConstruction:true});return true}catch(err){fallback(err);return false}finally{booting=false}}
  C.register('PhaserCivilizationBootstrap',{start,setActive,fallback,loadRuntime,waitForCityScene,sceneHealthy,PHASER_BOOT_TIMEOUT_MS,PHASER_SCENE_TIMEOUT_MS});
})(window.Codeopolis);
