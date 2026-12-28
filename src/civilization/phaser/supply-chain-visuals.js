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
  function allowed(scene){
    const ui=C.phaserCity,panelOpen=p=>!!p&&!p.classList?.contains('hidden');
    return C.CityPayoff?.cityVisible?.()===true&&scene.world?.world?.tool?.mode==='inspect'
      &&scene.adapter?.state?.citySupplyChain?.overlay!==false
      &&!ui?.manager?.isOpen?.()&&!ui?.economy?.open&&!ui?.campaign?.open
      &&!panelOpen(ui?.catalog?.panel)&&!panelOpen(ui?.services?.panel);
  }
  function actual(scene,e){
    const row=C.CitySupplyRuntime?.latestProduction?.(scene.adapter?.state,scene.world,e.x,e.y);
    return row&&row.id===e.id&&row.placedAt===e.placedAt&&row.cycle===e.cycle&&row.at===e.at?row:null;
  }
  // Phaser camera zooms about its centre; project the label bounds to the
  // actual CSS canvas and require every sampled point to be unobstructed.
  function clearCanvas(scene,label){
    const canvas=scene.game?.canvas,cam=scene.cameras?.main,r=canvas?.getBoundingClientRect?.(),b=label.getBounds?.();
    const z=cam?.zoom||1;if(!r||!b||r.width<=0||r.height<=0||!cam.width||!cam.height)return false;
    const wx=cam.scrollX+cam.width/2,wy=cam.scrollY+cam.height/2;
    return [.08,.5,.92].every(fx=>[.08,.5,.92].every(fy=>{
      const x=r.left+((b.x+b.width*fx-wx)*z+cam.width/2)*r.width/cam.width;
      const y=r.top+((b.y+b.height*fy-wy)*z+cam.height/2)*r.height/cam.height;
      return x>=r.left&&x<r.left+r.width&&y>=r.top&&y<r.top+r.height&&document.elementFromPoint(x,y)===canvas;
    }));
  }
  function retire(scene,key,cue){
    if(scene.productionCues?.get(key)!==cue)return;
    cue.timer?.remove?.();if(cue.label?.active){scene.tweens?.killTweensOf?.(cue.label);cue.label.destroy?.()}
    scene.productionCues.delete(key);
  }
  function drawCue(scene,key,cue){
    if(Date.now()>=cue.expiresAt||!allowed(scene)||!actual(scene,cue.row)){retire(scene,key,cue);return false}
    if(cue.label?.active&&scene.children?.exists?.(cue.label)!==false){if(clearCanvas(scene,cue.label))return true;retire(scene,key,cue);return false}
    const b=scene.snapshot?.buildings?.find(v=>v.x===cue.row.x&&v.y===cue.row.y&&v.id===cue.row.id);
    if(!b){retire(scene,key,cue);return false}
    const p=center(scene,b),z=scene.cameras?.main?.zoom||1;
    const label=scene.add.text(p.x,scene.badgeY?.(b,26/z)??p.y-42,cue.text,{
      fontFamily:'system-ui',fontSize:'14px',fontStyle:'bold',color:'#e7ffe7',backgroundColor:'#1c4d38',padding:{x:6,y:3}
    }).setOrigin(.5,1).setScale(1/z).setDepth(10035).setName('supply-production-cue');
    cue.label=label;
    if(!clearCanvas(scene,label)){retire(scene,key,cue);return false}
    // Only the first display animates; an ordinary map redraw preserves the
    // original timer and never restarts motion. Saved Comfort is static.
    if(!cue.shown&&!C.CityPayoff?.reducedMotion?.()){
      label.setAlpha(.4);scene.tweens?.add?.({targets:label,alpha:1,duration:160,ease:'Sine.easeOut'});
    }
    cue.shown=true;return true;
  }
  function drawProduction(scene){for(const [key,cue] of scene.productionCues||[])drawCue(scene,key,cue)}
  function burst(scene,e){
    if(!scene||!e)return false;
    if(!allowed(scene)){drawProduction(scene);return false}
    const row=actual(scene,e);if(!row)return false;
    const defs=C.ConceptResources?.RESOURCE_DEFS||{},text=Object.entries(row.outputs||{}).filter(([,n])=>n>0)
      .map(([id,n])=>`+${n} ${defs[id]?.name||id}`).join(' · ');
    if(!text)return false;
    const key=keyFor(row.x,row.y),identity=[row.id,row.placedAt,row.cycle,row.at].join(':');
    const seen=scene.productionSeen||(scene.productionSeen=new Map());if(seen.get(key)===identity)return false;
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
  C.SupplyChainVisuals={install,draw,burst,drawProduction};
})(window.Codeopolis);
