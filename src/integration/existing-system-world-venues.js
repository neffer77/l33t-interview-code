(function(C){
  'use strict';
  const VERSION=1,VENUE_DEPTH=10010;
  const VENUES=Object.freeze([
    {id:'interview-academy',domain:'career',label:'Interview Academy',icon:'🎤',view:'interview',x:.24,y:.24},
    {id:'repository-guild',domain:'engineering',label:'Repository Guild',icon:'🧰',view:'more',x:.76,y:.24},
    {id:'company-campus',domain:'company',label:'Company Campus',icon:'🏢',view:'more',x:.24,y:.76},
    {id:'team-commons',domain:'social',label:'Team Commons',icon:'🤝',view:'more',x:.76,y:.76},
    {id:'great-works',domain:'world',label:'Great Works Monument',icon:'🏛️',view:'progress',x:.5,y:.42}
  ]);
  function venueFor(domain,event=''){if(event.includes('repo-review'))return VENUES.find(v=>v.id==='repository-guild');return VENUES.find(v=>v.domain===domain)||null}
  function destroy(scene){
    scene?.systemVenueLayer?.destroy?.(true);
    if(scene){scene.systemVenueLayer=null;scene.systemVenueAnchors=null}
  }
  function switchView(name){if(typeof document==='undefined')return false;const el=document.querySelector(`[data-tab="${name}"],[data-view="${name}"]`);if(!el)return false;el.click?.();return true}
  function inspecting(scene){return (scene?.world?.world?.tool?.mode||'inspect')==='inspect'}
  function syncTool(scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')){scene?.systemVenueLayer?.setVisible?.(inspecting(scene));if(scene&&!inspecting(scene))clearEffects(scene)}
  // The map uses an isometric projection, not x*tile/y*tile. A venue is
  // wayfinding decoration, not a paid building, so place a sign on empty
  // ground rather than painting a fake building on a real occupied plot.
  const box=(x,y,w,h)=>({x,y,width:w,height:h});
  function overlaps(a,b,pad=5){return a.x+a.width+pad>b.x&&b.x+b.width+pad>a.x&&a.y+a.height+pad>b.y&&b.y+b.height+pad>a.y}
  function validBounds(b){return b&&[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>0&&b.height>0}
  function protectedArt(scene){
    const out=[],add=b=>{if(validBounds(b))out.push(b)};
    for(const ref of scene.buildingRefs?.values?.()||[])if(ref.image?.active!==false)add(ref.image?.getBounds?.());
    // Match the generous raised-curb art allowance in SupplyChainVisuals.
    for(const r of scene.snapshot?.roads||[]){const p=scene.toWorld(r.x,r.y);add(box(p.x-34,p.y-36,82,54))}
    // Higher-priority actual warnings, selected plot names and production
    // badges already rendered in the scene. Venue signs don't claim them.
    for(const o of scene.children?.list||[]){
      if(o.type==='Text'&&o.active!==false&&o.visible!==false&&o.depth>=9999)add(o.getBounds?.());
    }
    return out;
  }
  function scaleFor(scene){
    // Quantize only while zooming (not while panning); at .55–2.5 zoom
    // these 13px labels remain approximately 12–14 screen pixels.
    const z=Math.max(.55,Math.min(2.5,scene.cameras?.main?.zoom||1));
    return Math.round(20/z)/20;
  }
  function candidates(scene,v,ring=0){
    const {width:w,height:h}=scene.snapshot||{},out=[];
    if(!w||!h)return out;
    const want={x:Math.round((w-1)*v.x),y:Math.round((h-1)*v.y)};
    for(let y=-ring;y<h+ring;y++)for(let x=-ring;x<w+ring;x++){
      const outside=x<0||x>=w||y<0||y>=h;
      if(ring?(!outside||Math.max(-x,x-w+1,-y,y-h+1)!==ring):outside)continue;
      const t=outside?null:scene.world?.tile?.(x,y),k=x+','+y;
      if(t?.buildingId||t?.occupiedBy||t?.road||(!outside&&(scene.snapshot.terrain?.[y]?.[x]==='water'||scene.world?.decorationAt?.(x,y))))continue;
      const scenery=!outside&&scene.propTiles?.has?.(k);
      out.push({x,y,outside,score:Math.abs(x-want.x)+Math.abs(y-want.y)+(scenery?3:0)});
    }
    return out.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
  }
  function findAnchor(scene,v,dimensions,reserved){
    // If a very dense city fills the board, use nearby unbuildable scenery
    // rather than covering the player's buildings or pretending it was built.
    for(let ring=0;ring<=5;ring++)for(const c of candidates(scene,v,ring)){
      const p=scene.toWorld(c.x,c.y),r=box(p.x-dimensions.width/2,p.y-dimensions.height/2,dimensions.width,dimensions.height);
      if(!reserved.some(o=>overlaps(r,o)))return {...c,p,bounds:r};
    }
    return null;
  }
  function render(scene){
    if(!scene?.add||!scene?.snapshot?.width||!scene.toWorld)return false;
    destroy(scene);clearEffects(scene);const reserved=protectedArt(scene),items=[],anchors=new Map(),scale=scaleFor(scene);
    for(const v of VENUES){
      const label=scene.add.text(0,0,`${v.icon} ${v.label}`,{fontFamily:'system-ui',fontSize:'13px',fontStyle:'bold',
        align:'center',wordWrap:{width:104,useAdvancedWrap:true},color:'#f5fbff',
        backgroundColor:'#163a52',padding:{x:5,y:3}}).setOrigin(.5,.5).setScale(scale)
        .setName('system-venue:'+v.id).setAlpha(1).setDepth(VENUE_DEPTH);
      const bounds=label.getBounds(),a=findAnchor(scene,v,bounds,reserved);
      if(!a){label.destroy();continue}
      label.setPosition(a.p.x,a.p.y);
      reserved.push(a.bounds);items.push(label);
      anchors.set(v.id,{id:v.id,x:a.x,y:a.y,outside:a.outside,label});
    }
    scene.systemVenueAnchors=anchors;scene.systemVenueScale=scale;
    scene.systemVenueLayer=scene.add.container(0,0,items).setDepth(VENUE_DEPTH);
    syncTool(scene);return true;
  }
  function refreshScale(scene){
    if(!scene?.systemVenueLayer?.active||scene.children?.exists?.(scene.systemVenueLayer)===false||scene.systemVenueScale!==scaleFor(scene))render(scene);
  }
  function clearEffects(scene){
    for(const o of scene?.systemVenueEffects||[]){scene.tweens?.killTweensOf?.(o);o.destroy?.()}
    scene?.systemVenueEffects?.clear?.();
  }
  function retire(scene,o){if(scene.systemVenueEffects?.delete(o))o.destroy?.()}
  function effect(scene,o,ms,motion){
    (scene.systemVenueEffects||(scene.systemVenueEffects=new Set())).add(o);
    if(C.CityPayoff?.reducedMotion?.()||!scene.tweens?.add){o.setAlpha?.(1);scene.time?.delayedCall?.(ms,()=>retire(scene,o))}
    else scene.tweens.add({targets:o,...motion,duration:ms,onComplete:()=>retire(scene,o)});
  }
  function pulse(row={}){
    const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
    if(!scene?.sys?.isActive?.()||!inspecting(scene))return false;
    const v=venueFor(row.domain,row.event||'');if(!v)return false;
    const anchor=scene.systemVenueAnchors?.get(v.id);
    if(!anchor?.label?.active)return false;
    const p=scene.toWorld(anchor.x,anchor.y),b=anchor.label.getBounds();
    const ring=scene.add.ellipse(p.x,p.y,b.width+8,b.height+8,0xffd166,.12)
      .setStrokeStyle(2,0xffd166,1).setDepth(VENUE_DEPTH+1);
    effect(scene,ring,900,{scale:1.12,alpha:0});
    // A real event title remains available, but do not pile another floating
    // card on top of a building or an existing high-priority sign.
    if(row.title){
      const note=scene.add.text(0,0,String(row.title),{fontFamily:'system-ui',fontSize:'12px',fontStyle:'bold',
        wordWrap:{width:128,useAdvancedWrap:true},align:'center',color:'#fff3b0',backgroundColor:'#15202d',padding:{x:4,y:3}})
        .setOrigin(.5,.5).setScale(scaleFor(scene)).setDepth(VENUE_DEPTH+2);
      const size=note.getBounds(),gap=8,occupied=protectedArt(scene);
      for(const a of scene.systemVenueAnchors.values())occupied.push(a.label.getBounds());
      for(const [x,y] of [[p.x,b.y-size.height/2-gap],[p.x,b.y+b.height+size.height/2+gap],
        [b.x-size.width/2-gap,p.y],[b.x+b.width+size.width/2+gap,p.y]]){
        const rect=box(x-size.width/2,y-size.height/2,size.width,size.height);
        if(!occupied.some(o=>overlaps(rect,o))){note.setPosition(x,y);effect(scene,note,1500,{alpha:0});return true}
      }
      note.destroy();
    }
    return true;
  }
  function crisis(){
    const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');
    if(!scene?.sys?.isActive?.()||!inspecting(scene))return false;
    const p=scene.toWorld((scene.snapshot.width-1)/2,(scene.snapshot.height-1)/2),
      mark=scene.add.text(p.x,p.y,'⚠ CRISIS',{fontFamily:'system-ui',fontSize:'14px',fontStyle:'bold',color:'#ffd1d1',
        backgroundColor:'#6d1f1fcc',padding:{x:7,y:5}}).setOrigin(.5).setDepth(VENUE_DEPTH+3);
    effect(scene,mark,1500,{alpha:0});return true;
  }
  let pending=null;
  function rerender(){
    if(pending!==null)return;
    pending=setTimeout(()=>{pending=null;const s=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');if(s&&!s.systemVenueLayer?.active)render(s)},70);
  }
  function install(){
    if(install._done)return true;install._done=true;
    C.events?.on?.('civilization:phaser-ready',rerender);
    C.events?.on?.('existing-system:activity',pulse);
    C.events?.on?.('civilization:crisis',crisis);
    C.events?.on?.('world:tool',()=>syncTool());
    if(typeof window!=='undefined')window.addEventListener?.('codeopolis:repo-review-complete',e=>pulse({domain:'engineering',event:'codeopolis:repo-review-complete',title:'Repository review complete',payload:e.detail}));
    rerender();return true;
  }
  C.ExistingSystemWorldVenues={VERSION,VENUES,venueFor,render,destroy,clearEffects,refreshScale,protectedArt,scaleFor,findAnchor,pulse,crisis,rerender,switchView,syncTool,install};
})(window.Codeopolis);
