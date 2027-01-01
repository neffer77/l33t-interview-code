(function(C){
  'use strict';
  // Workshop signals describe readiness, never a production receipt.
  // Actual granted quantities still belong exclusively to SupplyChainVisuals.
  const VERSION=4,MAX_EFFECTS=12;
  const PROFILES=Object.freeze({
    materials:{kind:'smoke',color:0xe6c58e},trade:{kind:'market',color:0xffd166},
    research:{kind:'spark',color:0x9ddcf3},compute:{kind:'pulse',color:0xc6adff},
    infrastructure:{kind:'maintenance',color:0x81e1cb},stability:{kind:'beacon',color:0xf5ae9a}
  });
  function hash(x,y,seed=0){const n=Math.imul((x|0)+17,1103515245)^Math.imul((y|0)+31,12345)^(seed|0);return(n^(n>>>16))>>>0}
  function resourceFor(b){
    const s=b?.supply,outputs=s?.recipe?.outputs||{};
    return (s?.outputStorage||[]).find(r=>PROFILES[r.id]&&outputs[r.id]>0&&r.expected>0&&r.fits>0)?.id||null;
  }
  function profile(b){return PROFILES[resourceFor(b)]||null}
  function descriptor(b,seed=0){
    const s=b?.supply,resource=resourceFor(b),p=PROFILES[resource],phase=(hash(b?.x,b?.y,seed)%1000)/1000;
    // Construction, maintenance outage and the recipe's real status have
    // different meanings. No readiness glow if any required fact is absent.
    const active=!!(b?.progress>=1&&!b.construction&&Number.isFinite(b.placedAt)
      &&b.operation?.operating===true&&['healthy','maintenance','degraded'].includes(b.operation.status)&&s?.hasRecipe
      &&s.networkConnected===true&&!s.plotPaused&&['running','waiting'].includes(s.state)&&p);
    return {active,resource:active?resource:null,kind:active?p.kind:'quiet',
      mode:active?(s.state==='running'?'ready':'waiting'):'quiet',color:active?p.color:null,phase};
  }
  function forSnapshot(snapshot){
    return (snapshot?.buildings||[]).map(b=>({id:b.id,x:b.x,y:b.y,placedAt:b.placedAt,
      ...descriptor(b,snapshot?.seed||0)})).filter(b=>b.active)
      .sort((a,b)=>Number(b.mode==='ready')-Number(a.mode==='ready')||a.y-b.y||a.x-b.x||a.id.localeCompare(b.id))
      .slice(0,MAX_EFFECTS);
  }
  const key=row=>row.x+','+row.y;
  function reducedMotion(){return C.CityPayoff?.reducedMotion?.()??!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches}
  function anchor(scene,row){
    const ref=scene.buildingRefs?.get(key(row)),image=ref?.image,box=image?.getBounds?.();
    if(!image?.active||ref.stage&&ref.stage!=='complete'||!box||box.width<10||box.height<10)return null;
    // Tiny pixel workshop lamp on the actual upper-right part of the
    // tier sprite. Never a floating number or an interactive map badge.
    return {x:Math.round(box.x+box.width*.68),y:Math.round(box.y+box.height*.22),depth:(Number(image.depth)||0)+1,
      image,frame:image.frame?.name||null};
  }
  function signature(row,point,comfort){return [row.id,row.placedAt,row.resource,row.mode,point.x,point.y,point.depth,point.frame,comfort].join('|')}
  function addEffect(scene,row,point=anchor(scene,row),comfort=reducedMotion()){
    if(!point||!scene.add?.rectangle||!scene.add?.container)return null;
    const base=scene.add.rectangle(0,0,9,7,0x233031,.94),
      light=scene.add.rectangle(0,0,5,3,row.color,1),
      rim=scene.add.rectangle(-2,-3,3,1,0xe8eee3,.8);
    light.setAlpha(row.mode==='ready'?1:.52);
    const marker=scene.add.container(point.x,point.y,[base,light,rim]).setDepth(point.depth).setName('workshop-readiness');
    const animated=row.mode==='ready'&&!comfort;
    if(animated)scene.tweens?.add?.({targets:light,alpha:{from:.72,to:1},duration:1450,delay:row.phase*500,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
    return {row,marker,light,point,animated,comfort,signature:signature(row,point,comfort)};
  }
  function retire(scene,item){
    if(!item)return;
    scene.tweens?.killTweensOf?.(item.light);
    if(item.marker?.active)item.marker.destroy?.();
  }
  function clear(scene){
    if(!scene)return;
    for(const item of scene.ambientActivityByPlot?.values()||[])retire(scene,item);
    scene.ambientActivityByPlot?.clear();scene.ambientActivityRefs=[];
  }
  function live(scene,item){return !!item?.marker?.active&&scene.children?.exists?.(item.marker)!==false}
  function render(scene,snapshot){
    if(!scene)return [];
    if(C.phaserCity?.active===false||scene.scene?.isSleeping?.()){clear(scene);return []}
    // Full scene rebuild detaches Phaser objects without necessarily
    // destroying them. Retire exact detached markers rather than leaking
    // their tweens. Ordinary same-model refresh preserves live identity.
    if(!scene.ambientActivityLifecycle){
      scene.ambientActivityLifecycle=true;
      scene.events?.on?.('sleep',()=>clear(scene));scene.events?.on?.('shutdown',()=>clear(scene));scene.events?.on?.('destroy',()=>clear(scene));
    }
    const rows=forSnapshot(snapshot||scene.snapshot||scene.adapter?.snapshot?.()),comfort=reducedMotion();
    const wanted=new Map(rows.map(row=>[key(row),row])),current=scene.ambientActivityByPlot||(scene.ambientActivityByPlot=new Map());
    for(const [k,item] of current){
      const row=wanted.get(k),point=row&&anchor(scene,row);
      if(!row||!point||!live(scene,item)||point.image!==item.point.image||signature(row,point,comfort)!==item.signature){
        retire(scene,item);current.delete(k);
      }
    }
    for(const row of rows){
      const k=key(row);if(current.has(k))continue;
      const item=addEffect(scene,row,anchor(scene,row),comfort);if(item)current.set(k,item);
    }
    scene.ambientActivityRefs=[...current.values()].flatMap(item=>[item.marker,...item.marker.list]);
    return rows;
  }
  // Reconcile real state transitions which do not always rebuild the map.
  // No idle map polling and at most one fresh snapshot per event burst.
  function queueRefresh(){
    const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
    if(!scene||scene.ambientRefreshPending||C.phaserCity?.active===false)return;
    scene.ambientRefreshPending=true;
    setTimeout(()=>{
      scene.ambientRefreshPending=false;
      if(C.phaserCity?.active===false||C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')!==scene||scene.scene?.isSleeping?.())return;
      render(scene,scene.adapter?.snapshot?.()||scene.snapshot);
    },0);
  }
  function install(){
    const Scene=C.PhaserCityScene;if(!Scene?.prototype)return false;
    if(Scene.prototype.__p5cAmbientInstalled)return true;
    Scene.prototype.__p5cAmbientInstalled=true;
    const original=Scene.prototype.renderWorld;
    Scene.prototype.renderWorld=function(){const out=original.apply(this,arguments);render(this,this.snapshot);return out};
    for(const evt of ['economy:cycle','economy:enabled','economy:plot-paused'])C.events?.on?.(evt,queueRefresh);
    // A changed motion preference never needs an economy update to rest.
    C.events?.on?.('quality:preference',e=>{if(e.key==='reducedMotion')queueRefresh()});
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change',queueRefresh);
    const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
    if(scene)render(scene,scene.adapter?.snapshot?.()||scene.snapshot);
    C.events?.emit?.('living-city:ambient-ready',{version:VERSION,projection:'iso-pixel-v1'});return true;
  }
  C.AmbientCityActivity={VERSION,MAX_EFFECTS,PROFILES,hash,profile,descriptor,forSnapshot,anchor,addEffect,clear,render,install};
})(window.Codeopolis);
