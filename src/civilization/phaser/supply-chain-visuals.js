(function(C){
  'use strict';
  const MAX_CUES=3,LIFETIME=2200;
  const keyFor=(x,y)=>`${x},${y}`;
  function center(scene,b){return scene.iso?.footprintCenter?.({footprint:b.footprint||{w:1,h:1}},b.x,b.y,scene.layout)||scene.toWorld?.(b.x,b.y)}
  function draw(scene){
    const state=C.game?.state||window.state,model=C.CitySupplyModel;
    if(!state||!model?.ensure(state).overlay)return;
    for(const b of scene.snapshot?.buildings||[]){
      const s=scene.world?.buildingSupplyStatus?.(b.x,b.y)||b.supply;if(!s?.hasRecipe)continue;
      if(['shortage','disconnected','budget'].includes(s.state)){
        const p=center(scene,b),text=s.state==='shortage'?'SUPPLY':s.state==='disconnected'?'LOGISTICS':'BUDGET';
        // Reserve the shared badge column; never pulse a whole street of warnings.
        scene.add.text(p.x,scene.badgeY?.(b)??p.y-58,`⚠ ${text}`,{fontFamily:'monospace',fontSize:'8px',fontStyle:'bold',color:'#fff2df',backgroundColor:'#8e4338',padding:{x:4,y:2}}).setOrigin(.5,1).setDepth(10025);
      }
    }
  }
  function gateState(scene){
    const ui=C.phaserCity,panelOpen=p=>!!p&&!p.classList?.contains('hidden');
    const gate={city:C.CityPayoff?.cityVisible?.()===true,inspect:scene.world?.world?.tool?.mode==='inspect',
      overlay:scene.adapter?.state?.citySupplyChain?.overlay!==false,manager:!!ui?.manager?.isOpen?.(),
      economy:!!ui?.economy?.open,campaign:!!ui?.campaign?.open,catalog:panelOpen(ui?.catalog?.panel),services:panelOpen(ui?.services?.panel)};
    return {...gate,allowed:gate.city&&gate.inspect&&gate.overlay&&!gate.manager&&!gate.economy&&!gate.campaign&&!gate.catalog&&!gate.services};
  }
  const allowed=scene=>gateState(scene).allowed;
  // Keep only the last decision. This is local renderer diagnostics, no player
  // state or logs persist; it distinguishes a gated effect from a bad projection.
  function decision(scene,code,row,detail={}){scene.productionCueDecision={code,plot:row&&{id:row.id,x:row.x,y:row.y,cycle:row.cycle},...detail};return false}
  function actual(scene,e){
    const row=C.CitySupplyRuntime?.latestProduction?.(scene.adapter?.state,scene.world,e.x,e.y);
    return row&&row.id===e.id&&row.placedAt===e.placedAt&&row.cycle===e.cycle&&row.at===e.at?row:null;
  }
  // Phaser camera zooms about its centre; project the label bounds to the
  // actual CSS canvas and require every sampled point to be unobstructed.
  function clearCanvas(scene,label){
    const canvas=scene.game?.canvas,cam=scene.cameras?.main,r=canvas?.getBoundingClientRect?.(),b=label.getBounds?.();
    const z=cam?.zoom||1;if(!r||!b||r.width<=0||r.height<=0||!cam.width||!cam.height){scene.productionCueProjection={valid:false};return false}
    const wx=cam.scrollX+cam.width/2,wy=cam.scrollY+cam.height/2;
    const px=x=>r.left+((x-wx)*z+cam.width/2)*r.width/cam.width;
    const py=y=>r.top+((y-wy)*z+cam.height/2)*r.height/cam.height;
    const fullFit=px(b.x)>=r.left&&px(b.x+b.width)<=r.left+r.width&&py(b.y)>=r.top&&py(b.y+b.height)<=r.top+r.height;
    const points=[.08,.5,.92].flatMap(fx=>[.08,.5,.92].map(fy=>{
      const x=px(b.x+b.width*fx),y=py(b.y+b.height*fy);
      const inCanvas=x>=r.left&&x<r.left+r.width&&y>=r.top&&y<r.top+r.height;
      const hit=inCanvas?document.elementFromPoint(x,y):null;
      return {x,y,owned:inCanvas&&hit===canvas,hit:hit?{tag:hit.tagName,id:hit.id,cls:String(hit.className||'').slice(0,120)}:null};
    }));
    scene.productionCueProjection={valid:true,fullFit,points,viewport:{width:r.width,height:r.height,left:r.left,top:r.top},camera:{scrollX:cam.scrollX,scrollY:cam.scrollY,width:cam.width,height:cam.height,zoom:z},bounds:{x:b.x,y:b.y,width:b.width,height:b.height}};
    return fullFit&&points.every(p=>p.owned);
  }
  function isVisiblePlot(scene,p){
    const cam=scene.cameras?.main,z=cam?.zoom||1;
    if(!cam?.width||!cam?.height)return false;
    const x=(p.x-cam.scrollX-cam.width/2)*z+cam.width/2;
    const y=(p.y-cam.scrollY-cam.height/2)*z+cam.height/2;
    return x>=0&&x<cam.width&&y>=0&&y<cam.height;
  }
  function placeCue(scene,cue,b,p,z){
    const label=cue.label;
    cue.placement='badge';cue.primaryProjection=null;
    if(!isVisiblePlot(scene,p)){scene.productionCueProjection={valid:false,reason:'plot-offscreen'};return false}
    if(clearCanvas(scene,label))return true;
    cue.primaryProjection=scene.productionCueProjection;
    // An otherwise visible edge building can have its entire badge column
    // behind the top resource strip. Try only adjacent positions outside its
    // real sprite, not a detached HUD notification or automatic camera pan.
    const sprite=scene.buildingRefs?.get(keyFor(b.x,b.y))?.image?.getBounds?.(),box=label.getBounds?.();
    if(!sprite||!box||!box.width||!box.height)return false;
    const gap=7/z,midY=sprite.y+sprite.height*.7+box.height/2;
    const tries=[
      ['below',p.x,sprite.y+sprite.height+gap+box.height],
      ['right',sprite.x+sprite.width+gap+box.width/2,midY],
      ['left',sprite.x-gap-box.width/2,midY]
    ];
    for(const [placement,x,y] of tries){
      label.setPosition(x,y);
      if(clearCanvas(scene,label)){cue.placement=placement;return true}
    }
    return false;
  }
  function retire(scene,key,cue){
    if(scene.productionCues?.get(key)!==cue)return;
    cue.timer?.remove?.();if(cue.label?.active){scene.tweens?.killTweensOf?.(cue.label);cue.label.destroy?.()}
    scene.productionCues.delete(key);
  }
  function drawCue(scene,key,cue){
    if(Date.now()>=cue.expiresAt||!allowed(scene)||!actual(scene,cue.row)){
      const code=Date.now()>=cue.expiresAt?'expired':!allowed(scene)?'draw-gated':'draw-stale';retire(scene,key,cue);return decision(scene,code,cue.row,{gate:gateState(scene)});
    }
    if(cue.label?.active&&scene.children?.exists?.(cue.label)!==false){if(clearCanvas(scene,cue.label))return true;retire(scene,key,cue);return decision(scene,'existing-obstructed',cue.row,{projection:scene.productionCueProjection})}
    const b=scene.snapshot?.buildings?.find(v=>v.x===cue.row.x&&v.y===cue.row.y&&v.id===cue.row.id);
    if(!b){retire(scene,key,cue);return decision(scene,'missing-building',cue.row)}
    const p=center(scene,b),z=scene.cameras?.main?.zoom||1;
    const label=scene.add.text(p.x,scene.badgeY?.(b,26/z)??p.y-42,cue.text,{
      fontFamily:'system-ui',fontSize:'14px',fontStyle:'bold',color:'#e7ffe7',backgroundColor:'#1c4d38',padding:{x:6,y:3}
    }).setOrigin(.5,1).setScale(1/z).setDepth(10035).setName('supply-production-cue');
    cue.label=label;
    if(!placeCue(scene,cue,b,p,z)){retire(scene,key,cue);return decision(scene,'new-obstructed',cue.row,{projection:scene.productionCueProjection,primaryProjection:cue.primaryProjection})}
    // Only the first display animates; an ordinary map redraw preserves the
    // original timer and never restarts motion. Saved Comfort is static.
    if(!cue.shown&&!C.CityPayoff?.reducedMotion?.()){
      label.setAlpha(.4);scene.tweens?.add?.({targets:label,alpha:1,duration:160,ease:'Sine.easeOut'});
    }
    cue.shown=true;decision(scene,'visible',cue.row,{placement:cue.placement,projection:scene.productionCueProjection,primaryProjection:cue.primaryProjection});cue.lastDecision=scene.productionCueDecision;return true;
  }
  function drawProduction(scene){for(const [key,cue] of scene.productionCues||[])drawCue(scene,key,cue)}
  function burst(scene,e){
    if(!scene||!e)return false;
    if(!allowed(scene)){drawProduction(scene);return decision(scene,'event-gated',e,{gate:gateState(scene)})}
    const row=actual(scene,e);if(!row)return decision(scene,'event-stale',e,{latest:C.CitySupplyRuntime?.latestProduction?.(scene.adapter?.state,scene.world,e.x,e.y)||null});
    const defs=C.ConceptResources?.RESOURCE_DEFS||{},text=Object.entries(row.outputs||{}).filter(([,n])=>n>0)
      .map(([id,n])=>`+${n} ${defs[id]?.name||id}`).join(' · ');
    if(!text)return decision(scene,'zero-output',row);
    const key=keyFor(row.x,row.y),identity=[row.id,row.placedAt,row.cycle,row.at].join(':');
    const seen=scene.productionSeen||(scene.productionSeen=new Map());if(seen.get(key)===identity)return decision(scene,'duplicate',row);
    seen.set(key,identity);if(seen.size>64)seen.delete(seen.keys().next().value);
    const cues=scene.productionCues||(scene.productionCues=new Map()),old=cues.get(key);
    if(old)retire(scene,key,old);
    const cue={row,text,shown:false,label:null,timer:null,expiresAt:Date.now()+LIFETIME};cues.set(key,cue);
    if(!drawCue(scene,key,cue))return false;
    if(cues.size>MAX_CUES){const [oldKey,oldCue]=cues.entries().next().value;retire(scene,oldKey,oldCue)}
    cue.timer=scene.time.delayedCall(LIFETIME,()=>retire(scene,key,cue));return true;
  }
  function install(){
    const Scene=C.PhaserCityScene;if(!Scene||Scene.prototype.__r9SupplyVisuals)return false;
    Scene.prototype.__r9SupplyVisuals=true;
    const old=Scene.prototype.renderWorld;Scene.prototype.renderWorld=function(){old.apply(this,arguments);draw(this);drawProduction(this)};
    const update=Scene.prototype.update;Scene.prototype.update=function(time){update?.apply(this,arguments);if(this.productionCues?.size&&time-(this.lastProductionCueCheck||0)>120){this.lastProductionCueCheck=time;drawProduction(this)}};
    if(!install._events){install._events=true;C.events?.on?.('economy:building-produced',e=>burst(C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity'),e));C.events?.on?.('economy:updated',()=>C.CityVisualRefresh?C.CityVisualRefresh.request({map:true}):C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.());C.events?.on?.('economy:overlay',()=>C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.())}
    return true;
  }
  C.SupplyChainVisuals={install,draw,burst,drawProduction,gateState};
})(window.Codeopolis);
