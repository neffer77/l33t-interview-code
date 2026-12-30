(function(C){
  'use strict';
  const MAX_CUES=3,LIFETIME=2200;
  const keyFor=(x,y)=>`${x},${y}`;
  function center(scene,b){return scene.iso?.footprintCenter?.({footprint:b.footprint||{w:1,h:1}},b.x,b.y,scene.layout)||scene.toWorld?.(b.x,b.y)}
  function shortageText(row){
    const defs=C.ConceptResources?.RESOURCE_DEFS||{};
    return Object.entries(row?.missing||{}).filter(([,n])=>n>0)
      .map(([id,n])=>n+' '+(defs[id]?.name||id)).join(' · ');
  }
  function draw(scene){
    const state=C.game?.state||window.state,model=C.CitySupplyModel;
    scene.shortageLabels=[];
    if(!state||!model?.ensure(state).overlay){clearShortageAction(scene);return}
    for(const b of scene.snapshot?.buildings||[]){
      const s=scene.world?.buildingSupplyStatus?.(b.x,b.y)||b.supply;if(!s?.hasRecipe)continue;
      if(['shortage','disconnected','budget'].includes(s.state)){
        const p=center(scene,b),text=s.state==='shortage'?(shortageText(s)||'SUPPLY'):s.state==='disconnected'?'LOGISTICS':'BUDGET';
        // Reserve the existing shared badge column; replace at most one
        // readable shortage label with an accessible map action when it fits.
        const label=scene.add.text(p.x,scene.badgeY?.(b)??p.y-58,`⚠ ${text}`,{fontFamily:'monospace',fontSize:'8px',fontStyle:'bold',color:'#fff2df',backgroundColor:'#8e4338',padding:{x:4,y:2}}).setOrigin(.5,1).setDepth(10025);
        if(s.state==='shortage'&&Number.isFinite(b.placedAt))
          scene.shortageLabels.push({origin:{id:b.id,x:b.x,y:b.y,placedAt:b.placedAt},label,name:b.name||b.id});
      }
    }
    updateShortageAction(scene);
  }
  function clearShortageAction(scene){
    const cue=scene.shortageAction;if(!cue)return;
    if(cue.row?.label?.active)cue.row.label.setVisible?.(true);
    cue.row=null;cue.press=null;cue.node.hidden=true;
  }
  function shortageAllowed(scene){
    const p=C.phaserCity,state=scene.adapter?.state;
    return !!p?.economy&&allowed(scene)&&!p.host?.classList?.contains('hud-map-clear')
      &&!state?.interviewCityCampaign?.active&&!state?.r4Construction?.neighborhoodJob
      &&!state?.townCenterAdvancement?.practiceId&&!state?.worldOriginMissions?.active
      &&!state?.learningCity?.active&&!state?.cityCrises?.active
      &&!scene.drag&&!scene.pinch&&!scene.productionCues?.size
      &&!p.host?.querySelector?.('.city-completion-cue,.p1-road-hud.show,.p2-supplies-panel:not([hidden]),.r11-crisis-panel.show');
  }
  function reviewBadge(scene,origin){
    if(!shortageAllowed(scene))return false;
    const economy=C.phaserCity?.economy;
    if(!economy?.currentShortage?.(origin))return false;
    clearShortageAction(scene);
    return economy.reviewShortage(origin);
  }
  function ensureShortageAction(scene){
    if(scene.shortageAction)return scene.shortageAction;
    const host=C.phaserCity?.host;if(!host||typeof document==='undefined')return null;
    const node=document.createElement('button');node.type='button';node.className='r9-map-shortage';
    node.hidden=true;node.setAttribute('aria-controls','r9Economy');host.appendChild(node);
    const cue=scene.shortageAction={node,row:null,press:null};
    const bounds=()=>{const r=node.getBoundingClientRect();return [r.left,r.top,r.width,r.height]};
    const key=r=>r&&[r.origin.id,r.origin.x,r.origin.y,r.origin.placedAt].join(':');
    node.addEventListener('pointerdown',e=>{
      cue.press=cue.row&&node.contains(e.target)?{key:key(cue.row),bounds:bounds()}:null
    });
    node.addEventListener('pointercancel',()=>{cue.press=null});
    node.addEventListener('click',e=>{
      const press=cue.press;cue.press=null;const row=cue.row;
      if(!row||node.hidden)return;
      // A moving camera, changed lot or stale target must not turn this tap
      // into another building's review. Keyboard activation remains genuine.
      if(!(e.detail===0&&!e.pointerType)&&(!press||press.key!==key(row)||bounds().some((n,i)=>Math.abs(n-press.bounds[i])>2)))return;
      reviewBadge(scene,row.origin);
    });
    scene.events?.once?.('shutdown',()=>{node.remove();scene.shortageAction=null});
    return cue;
  }
  // A DOM hit test only identifies the canvas, not what has been painted
  // inside it. Keep the touch target outside occupied building sprites and
  // road/curb art, including the age fixtures on the road's raised right edge.
  function protectedMapArt(scene,project){
    const boxes=[];
    function add(x,y,w,h){
      const a=project(x,y),b=project(x+w,y+h);
      if([a.x,a.y,b.x,b.y].every(Number.isFinite))boxes.push({left:a.x,top:a.y,right:b.x,bottom:b.y});
    }
    for(const {image} of scene.buildingRefs?.values?.()||[]){
      const b=image?.active&&image.getBounds?.();if(b)add(b.x,b.y,b.width,b.height);
    }
    for(const r of scene.snapshot?.roads||[]){
      const p=scene.toWorld(r.x,r.y);if(!p)continue;
      // Road diamond ±32 by ±16. All age fixture recipes share the curb
      // anchor (+21,-5), reaching up 24px and right at most 10px; keep
      // additional breathing room for the raised fixture and surrounding road.
      add(p.x-34,p.y-36,82,54);
    }
    return boxes;
  }
  function clearMapArt(rect,protectedArt){
    return protectedArt.every(b=>rect.right+3<=b.left||rect.left-3>=b.right||rect.bottom+3<=b.top||rect.top-3>=b.bottom);
  }
  function updateShortageAction(scene){
    if(!scene.shortageLabels?.length||!shortageAllowed(scene)){clearShortageAction(scene);return false}
    const host=C.phaserCity.host,canvas=scene.game?.canvas,cam=scene.cameras?.main,bounds=canvas?.getBoundingClientRect?.(),hr=host?.getBoundingClientRect?.();
    if(!bounds?.width||!bounds.height||!cam?.width||!cam.height||!hr){clearShortageAction(scene);return false}
    const cue=ensureShortageAction(scene);if(!cue)return false;
    const z=cam.zoom||1,cx=cam.scrollX+cam.width/2,cy=cam.scrollY+cam.height/2;
    const project=(x,y)=>({x:bounds.left+((x-cx)*z+cam.width/2)*bounds.width/cam.width,
      y:bounds.top+((y-cy)*z+cam.height/2)*bounds.height/cam.height});
    const area={left:Math.max(0,bounds.left,hr.left)+3,top:Math.max(0,bounds.top,hr.top)+3,
      right:Math.min(innerWidth,bounds.right,hr.right)-3,bottom:Math.min(innerHeight,bounds.bottom,hr.bottom)-3};
    const node=cue.node,protectedArt=protectedMapArt(scene,project);
    for(const row of scene.shortageLabels){
      const actual=C.phaserCity.economy.currentShortage(row.origin),label=row.label;
      if(!actual||!label?.active||!isVisiblePlot(scene,center(scene,row.origin)))continue;
      const text='Needs '+shortageText(actual);
      if(!text.trim())continue;
      if(node.textContent!==text)node.textContent=text;
      node.setAttribute('aria-label',row.name+' · '+text+' · Review operating supplies');
      // Measure without creating a new visible control while computing fit.
      if(node.hidden){node.style.visibility='hidden';node.hidden=false}
      const size=node.getBoundingClientRect(),w=size.width,h=size.height;
      if(w<44||h<44)continue;
      const b=label.getBounds?.(),sprite=scene.buildingRefs?.get(keyFor(row.origin.x,row.origin.y))?.image?.getBounds?.();
      if(!b||!sprite)continue;
      const a=project(sprite.x,sprite.y),c=project(sprite.x+sprite.width,sprite.y+sprite.height),
        q=project(b.x+b.width/2,b.y+b.height),gap=5;
      // Same badge slot first, then only adjacent free canvas outside the
      // actual sprite; never put a floating action over another HUD control.
      const candidates=[[q.x-w/2,q.y-h],[q.x-w/2,a.y-h-gap],[q.x-w/2,c.y+gap],
        [c.x+gap,(a.y+c.y-h)/2],[a.x-w-gap,(a.y+c.y-h)/2],
        [c.x+gap,a.y-h-gap],[a.x-w-gap,a.y-h-gap],
        [c.x+gap,c.y+gap],[a.x-w-gap,c.y+gap]];
      for(const [x,y] of candidates){
        if(x<area.left||y<area.top||x+w>area.right||y+h>area.bottom)continue;
        if(!clearMapArt({left:x,top:y,right:x+w,bottom:y+h},protectedArt))continue;
        const below=(px,py)=>document.elementsFromPoint?.(px,py)?.find(el=>el!==node&&!node.contains(el))||document.elementFromPoint(px,py);
        const owned=[.08,.5,.92].every(i=>[.08,.5,.92].every(j=>below(x+w*i,y+h*j)===canvas));
        if(!owned)continue;
        if(cue.row?.label!==label&&cue.row?.label?.active)cue.row.label.setVisible?.(true);
        const same=cue.row&&[cue.row.origin.id,cue.row.origin.x,cue.row.origin.y,cue.row.origin.placedAt].join(':')===[row.origin.id,row.origin.x,row.origin.y,row.origin.placedAt].join(':');
        if(!same)cue.press=null;
        cue.row=row;label.setVisible?.(false);
        node.dataset.plot=[row.origin.id,row.origin.x,row.origin.y,row.origin.placedAt].join(':');
        node.style.left=(x-hr.left)+'px';node.style.top=(y-hr.top)+'px';
        node.style.visibility='visible';return true;
      }
    }
    clearShortageAction(scene);return false;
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
    // Committed output briefly owns the cue surface, not the standing alert.
    clearShortageAction(scene);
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
    const update=Scene.prototype.update;Scene.prototype.update=function(time){update?.apply(this,arguments);if(time-(this.lastProductionCueCheck||0)>120){this.lastProductionCueCheck=time;if(this.productionCues?.size)drawProduction(this);updateShortageAction(this)}};
    if(!install._events){install._events=true;C.events?.on?.('economy:building-produced',e=>burst(C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity'),e));C.events?.on?.('economy:updated',()=>C.CityVisualRefresh?C.CityVisualRefresh.request({map:true}):C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.());C.events?.on?.('economy:overlay',()=>C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.())}
    return true;
  }
  C.SupplyChainVisuals={install,draw,burst,drawProduction,gateState,shortageText,reviewBadge,updateShortageAction,protectedMapArt,clearMapArt};
})(window.Codeopolis);
