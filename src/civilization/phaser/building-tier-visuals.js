(function(C){'use strict';const VERSION=7,ATLAS='city';function position(scene,b){return scene.iso.footprintCenter({footprint:b.footprint||{w:1,h:1}},b.x,b.y,scene.layout)}
  /* The hand-drawn sheet holds one finished structure per district and nothing
     for a half-built one or a footprint bigger than a single cell, so it is used
     where it applies and the generated asset still covers the rest. Naming
     matches what the scene itself draws, so this re-selects the frame the scene
     already chose rather than picking a different one. */
  /* Art drawn for one building at one level, or for a 2x2 site, follows the
     importer's anchor contract (tools/import-sheets.py): centred on its base,
     with the front corner of the base BASE_PAD px per cell above the bottom. */
  const BASE_PAD=4;
  function cells(b){const f=b.footprint||{w:1,h:1};return Math.max(f.w||1,f.h||1)}
  function ownFrame(scene,b,stage){
    if(stage==='queued')return null;
    if(stage==='complete'){const k=`bld-${b.id}-${Math.max(1,Math.min(3,Number(b.level)||1))}`;return scene.hasArt?.(k)?k:null}
    if(cells(b)<2)return null;
    /* Four drawn stages for a big site: the frame stage shows bare timber, then
       canvas scaffolding over its second half. */
    const p=Math.max(0,Math.min(1,Number(b.progress)||0)),k=`build2-${stage==='frame'&&p>=.53?'scaffold':stage}`;
    return scene.hasArt?.(k)?k:null}
  function atlasPreview(scene,key){
    const frame=key&&scene?.textures?.getFrame?.(ATLAS,key);
    if(!frame?.source?.image||frame.name!==key||!frame.cutWidth||!frame.cutHeight)return null;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    if(!ctx)return null;
    canvas.width=frame.cutWidth;canvas.height=frame.cutHeight;
    ctx.drawImage(frame.source.image,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,0,0,canvas.width,canvas.height);
    return canvas;
  }
  function sheetFrame(scene,b,stage){
    /* The sheet draws each construction stage, so a half-built plot shows the
       drawn foundation, frame or shell rather than a generated scaffold. */
    if(stage!=='complete'){const k=`build-${stage}`;return scene.hasArt?.(k)?k:null}
    const key=b.known&&scene.assets?.buildings?.[b.district]?`building-${b.district}`:b.known?'building-core':'building-unknown';
    return scene.hasArt?.(key)?key:null}
  /* A plot bigger than one cell has no sprite of its own, and a generated box
     beside hand-drawn neighbours was the most obvious seam left on the map. It
     is drawn as a compound instead: the district's own structure on the plot,
     with an outbuilding on the back cell behind it. That reads as a larger site
     without inventing art the sheet does not have. */
  function annex(scene,b,ref){
    const f=b.footprint||{w:1,h:1},big=(f.w||1)>1||(f.h||1)>1;
    if(ref.annex){ref.annex.destroy?.();ref.annex=null}
    if(!big||!scene.hasArt?.('building-annex'))return null;
    const p=scene.toWorld(b.x,b.y);
    ref.annex=scene.sprite(p.x,p.y+9,'building-annex').setOrigin(.5,.86).setDepth(scene.iso.depth(b.x,b.y,29));
    return ref.annex}
  /* Tier used to be readable from the generated silhouette, which changed with
     level. The sheet has one drawing per district, so rank is shown as pips on
     the front of the plot instead: small, static, and clear of the building, so
     it does not cover the art the way a floating badge would. */
  function pips(scene,b,ref){
    if(ref.pips){for(const g of ref.pips)g.destroy?.();ref.pips=null}
    const level=Math.max(1,Number(b.level)||1);
    if(level<2)return null;
    const p=position(scene,b),n=Math.min(4,level-1),
      depth=scene.iso.depth(b.x+(b.footprint?.w||1)-1,b.y+(b.footprint?.h||1)-1,31),out=[];
    for(let i=0;i<n;i++){
      const g=scene.add.graphics().setDepth(depth),x=p.x-(n-1)*4+i*8,y=p.y+11;
      g.fillStyle(0x24332c,.5);g.fillTriangle(x,y-3.4,x+3.6,y,x,y+3.4);g.fillTriangle(x,y-3.4,x-3.6,y,x,y+3.4);
      g.fillStyle(0xffd166,1);g.fillTriangle(x,y-2.4,x+2.6,y,x,y+2.4);g.fillTriangle(x,y-2.4,x-2.6,y,x,y+2.4);
      out.push(g)}
    ref.pips=out;return out}
  /* A crane over a site big enough to have somewhere to stand. The sheet also
     draws timber, brick, sand and tool piles, but a single cell is entirely
     taken up by the structure being built on it: dropping a pile in there put
     it inside the shell rather than beside it. They stay unused until there is
     somewhere for materials to sit. */
  function site(scene,b,ref,stage){
    if(ref.site){ref.site.destroy?.();ref.site=null}
    const f=b.footprint||{w:1,h:1};
    if(stage==='complete'||((f.w||1)<2&&(f.h||1)<2))return null;
    if(!scene.hasArt?.('build-crane'))return null;
    const p=scene.toWorld(b.x,b.y);
    ref.site=scene.sprite(p.x,p.y+9,'build-crane').setOrigin(.5,.86)
      .setDepth(scene.iso.depth(b.x,b.y,29));
    return ref.site}
  function stageFor(b){
    if(b.construction?.status==='queued'&&b.progress<1)return 'queued';
    return C.BuildingAssetSystem.stageFor?.(b.progress)||'complete';
  }
  // The footprint perimeter comes from the same projection as placement;
  // the four extremal cell corners form the exact 1×1 or 2×2 outer diamond.
  function markModel(scene,b,stage){
    if(stage==='complete')return null;
    const w=b.footprint?.w||1,h=b.footprint?.h||1,x=b.x,y=b.y,
      corners=(a,c)=>scene.iso.corners(a,c,scene.layout),
      points=[corners(x,y)[0],corners(x+w-1,y)[1],corners(x+w-1,y+h-1)[2],corners(x,y+h-1)[3]],
      kind=stage==='queued'?'queued':'active',bucket=kind==='queued'?0:Math.max(0,Math.min(11,Math.floor((Number(b.progress)||0)*12)));
    return {kind,bucket,points,key:`${kind}:${bucket}:${x},${y}:${w}x${h}`,depth:scene.iso.depth(x+w-1,y+h-1,34)};
  }
  function clearConstructionMark(ref){
    ref.constructionMarker?.destroy?.();ref.constructionMarker=null;ref.constructionMark=null;
  }
  function syncConstructionMark(scene,b,ref,stage=stageFor(b)){
    const m=markModel(scene,b,stage);
    if(!m){if(ref.constructionMarker)clearConstructionMark(ref);return}
    if(ref.constructionMarker&&ref.constructionMark?.key===m.key)return;
    const g=ref.constructionMarker||(ref.constructionMarker=scene.add.graphics());
    g.clear().setDepth(m.depth);const front=m.points[2],cx=front.x,cy=front.y-8;
    if(m.kind==='queued'){
      // A dashed ground boundary + pause sign is legible without relying
      // on color and never implies a foundation or an active builder.
      for(let side=0;side<4;side++){
        const a=m.points[side],b=m.points[(side+1)%4];
        for(let n=0;n<8;n+=2){
          const f=n/8,t=(n+1)/8;
          g.lineStyle(2,0x27332c,.95);g.beginPath();g.moveTo(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);g.lineTo(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);g.strokePath();
          g.lineStyle(1,0xf5d78e,1);g.beginPath();g.moveTo(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);g.lineTo(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);g.strokePath();
        }
      }
      g.fillStyle(0x25342e,1);g.fillRect(cx-7,cy-4,14,8);
      g.fillStyle(0xf5d78e,1);g.fillRect(cx-3,cy-2,2,4);g.fillRect(cx+1,cy-2,2,4);
    }else{
      // Real quantized progress, not a looping animation. This is static
      // in Comfort and changes only when the actual construction advances.
      g.fillStyle(0x25342e,1);g.fillRect(cx-8,cy-3,16,6);
      g.fillStyle(0x6d5f48,1);g.fillRect(cx-6,cy-1,12,2);
      if(m.bucket){g.fillStyle(0xffd166,1);g.fillRect(cx-6,cy-1,m.bucket,2)}
    }
    ref.constructionMark=m;
  }
  // Light masks are small pixel clusters on the actual finished atlas
  // (House side windows, Park path lanterns), not an overlay or service claim.
  const windowPixels=(x,y)=>[[x-1,y-1,5,6,0xb68046,.45],[x,y,3,4,0xeeb15f,1],[x+1,y,2,2,0xffdc80,1]];
  const pathLamp=(x,y)=>[[x-3,y+2,7,2,0xffcf80,.3],[x,y,1,4,0x755c3f,1],[x-1,y-2,3,3,0xeeb15f,1],[x,y-2,1,2,0xffe0a0,1]];
  const NEIGHBORHOOD_LIGHT_PIXELS=Object.freeze({
    'bld-house-1':windowPixels(42,34),'bld-house-2':windowPixels(45,36),'bld-house-3':windowPixels(45,31),
    'bld-park-1':[...pathLamp(29,28),...pathLamp(43,23)],
    'bld-park-2':[...pathLamp(33,27),...pathLamp(42,20)],
    'bld-park-3':[...pathLamp(26,27),...pathLamp(44,25)]
  });
  const commissioned=b=>b?.progress>=1&&!b.construction&&b.operation?.operating===true&&['healthy','maintenance','degraded'].includes(b.operation.status);
  const component=b=>b?.infrastructure?.component;
  function poweredSourceComponents(snapshot){
    // Nominal supply and even an unfinished generator are not a rendered
    // night light. Require an actual commissioned positive-output source
    // in the target's real road component.
    return new Set((snapshot?.buildings||[]).filter(b=>commissioned(b)&&b.service?.powerSupply>0&&Number.isFinite(component(b))).map(component));
  }
  function neighborhoodLightPlan(scene,b,ref,snapshot,sources=poweredSourceComponents(snapshot),previous=null){
    const image=ref?.image,frame=ref?.assetKey,mask=NEIGHBORHOOD_LIGHT_PIXELS[frame],tile=mask?scene.world?.tile?.(b.x,b.y):null;
    const wanted='bld-'+b.id+'-'+Math.max(1,Math.min(3,Number(b.level)||1));
    if(!mask||frame!==wanted||image?.frame?.name!==frame||!image.active||!image.visible||ref.stage!=='complete'
      ||!commissioned(b)||!Number.isFinite(b.placedAt)||ref.id!==b.id||tile?.buildingId!==b.id||tile.placedAt!==b.placedAt
      ||b.service?.roadConnected!==true||b.service?.powerConnected!==true||!(b.service.powerDemand>0)
      ||!(b.infrastructure?.powerRatio>=.999)||!sources.has(component(b)))return null;
    const sx=image.scaleX||1,sy=image.scaleY||1,left=image.x-image.displayOriginX*sx,top=image.y-image.displayOriginY*sy;
    if(!Number.isFinite(left)||!Number.isFinite(top)||sx<=0||sy<=0)return null;
    // Match the existing CitySimulation midnight=.0/noon=.5 clock. Two
    // stable brightness levels, no frame animation/tween or motion in Comfort.
    const phase=Number(snapshot?.dayPhase),night=Number.isFinite(phase)&&(1-Math.cos(phase*Math.PI*2))/2<.35;
    const alpha=night?.96:.68,stamp=[frame,b.placedAt,night,left,top,sx,sy,image.depth].join(':');
    if(previous?.stamp===stamp)return previous;
    return {plot:{id:b.id,x:b.x,y:b.y,placedAt:b.placedAt},frame,night,alpha,stamp,
      pixels:mask.map(([x,y,w,h,color,opacity])=>({x:left+x*sx,y:top+y*sy,w:w*sx,h:h*sy,color,alpha:opacity*alpha}))};
  }
  function clearNeighborhoodLight(ref){
    ref.powerLight?.destroy?.();ref.powerLight=null;ref.powerLightPlan=null;
  }
  function syncNeighborhoodLight(scene,b,ref,snapshot,sources){
    if(!ref)return null;
    const p=neighborhoodLightPlan(scene,b,ref,snapshot,sources,ref.powerLightPlan);
    if(!p){if(ref.powerLight)clearNeighborhoodLight(ref);return null}
    if(ref.powerLight?.active&&ref.powerLightPlan?.stamp===p.stamp)return ref.powerLight;
    const g=ref.powerLight?.active?ref.powerLight:(ref.powerLight=scene.add.graphics());
    g.clear().setName('neighborhood-power:'+b.x+','+b.y).setDepth(ref.image.depth+.1);
    for(const q of p.pixels){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
    ref.powerLightPlan=p;return g;
  }
  function apply(scene,b,ref){if(!ref?.image||!C.BuildingAssetSystem)return null;const ageLevel=b.ageLevel||scene.snapshot?.age?.level||C.BuildingAssetSystem.currentAge?.(),
    stage=stageFor(b),own=ownFrame(scene,b,stage),frame=stage==='queued'?(scene.hasArt?.('prop-timber')?'prop-timber':null):own||sheetFrame(scene,b,stage),
    /* Only generate when the drawing is what gets shown; otherwise this made a
       texture per district that nothing ever drew. */
    asset=frame||stage==='queued'?null:C.BuildingAssetSystem.generate(scene,{...b,ageLevel}),p=position(scene,b);
    /* An outbuilding and a rank marker both describe a finished site, so a plot
       still under construction gets neither. */
    /* A building's own drawing already shows its level and its whole plot, so it
       needs no pips, no outbuilding and no separate crane. */
    ref.image.setVisible?.(stage!=='queued'||!!frame);
    if(stage==='queued'){
      if(frame)ref.image.setTexture(ATLAS,frame).setPosition(p.x,p.y+5).setOrigin(.5,.92);
      if(ref.annex){ref.annex.destroy?.();ref.annex=null}
      if(ref.pips){for(const g of ref.pips)g.destroy?.();ref.pips=null}
      if(ref.site){ref.site.destroy?.();ref.site=null}
    }
    else if(own){const k=cells(b),fr=scene.textures?.getFrame?.(ATLAS,own),h=fr?.height||ref.image.height||1;
      ref.image.setTexture(ATLAS,own);ref.image.setOrigin(.5,(h-BASE_PAD*k)/h);ref.image.setPosition(p.x,p.y+16*k);
      if(ref.annex){ref.annex.destroy?.();ref.annex=null}if(ref.pips){for(const g of ref.pips)g.destroy?.();ref.pips=null}if(ref.site){ref.site.destroy?.();ref.site=null}}
    else if(frame){ref.image.setTexture(ATLAS,frame);ref.image.setPosition(p.x,p.y+9);ref.image.setOrigin(.5,.86);
      const done=stage==='complete';
      if(done){annex(scene,b,ref);pips(scene,b,ref)}
      else{if(ref.annex){ref.annex.destroy?.();ref.annex=null}if(ref.pips){for(const g of ref.pips)g.destroy?.();ref.pips=null}}
      site(scene,b,ref,stage)}
    /* The generated asset still carries tier in its own silhouette, so pips
       there would say it twice. */
    else{ref.image.setTexture(asset.key);ref.image.setPosition(p.x,p.y+12);ref.image.setOrigin(.5,1);
      if(ref.annex){ref.annex.destroy?.();ref.annex=null}
      if(ref.pips){for(const g of ref.pips)g.destroy?.();ref.pips=null}
      if(ref.site){ref.site.destroy?.();ref.site=null}}
    ref.image.clearTint?.();ref.image.setScale?.(1);ref.image.setAlpha(1);ref.image.setDepth(scene.iso.depth(b.x+(b.footprint?.w||1)-1,b.y+(b.footprint?.h||1)-1,30));
    ref.assetKey=frame||asset?.key||'reserved-site';ref.stage=stage;ref.level=b.level||1;ref.age=asset?asset.recipe.age:(C.BuildingAssetSystem.currentAge?.(ageLevel)||ageLevel||1);ref.footprint=b.footprint||{w:1,h:1};
    if(ref.dust){scene.tweens?.killTweensOf?.(ref.dust);ref.dust.destroy?.();ref.dust=null}
    syncConstructionMark(scene,b,ref,stage);
    C.SupplyChainVisuals?.invalidateShortageLayout?.(scene);
    return asset||{key:ref.assetKey,stage,recipe:{age:ref.age},sheet:true}}function render(scene){const snap=scene.snapshot,sources=poweredSourceComponents(snap);for(const b of snap?.buildings||[]){const ref=scene.buildingRefs?.get?.(`${b.x},${b.y}`);apply(scene,b,ref);syncNeighborhoodLight(scene,b,ref,snap,sources)}return scene.buildingRefs}function install(){const Scene=C.PhaserCityScene;if(!Scene?.prototype)return false;if(Scene.prototype.__p1cTierVisuals)return true;Scene.prototype.__p1cTierVisuals=true;const original=Scene.prototype.renderWorld;Scene.prototype.renderWorld=function(){const out=original.apply(this,arguments);render(this);return out};const originalUpdate=Scene.prototype.update;Scene.prototype.update=function(time,delta){const out=originalUpdate?.call(this,time,delta);if(time-(this.__r3AssetTick||0)<150)return out;this.__r3AssetTick=time;const snap=this.adapter?.snapshot?.()||this.snapshot,age=snap?.age?.level||C.BuildingAssetSystem?.currentAge?.(),sources=poweredSourceComponents(snap);for(const b of snap?.buildings||[]){const ref=this.buildingRefs?.get?.(`${b.x},${b.y}`);if(!ref)continue;const stage=stageFor(b);const own=ownFrame(this,b,stage);if(stage!==ref.stage||Number(b.level||1)!==Number(ref.level||1)||Number(age||1)!==Number(ref.age||1)||(own&&own!==ref.assetKey))apply(this,{...b,ageLevel:age},ref);else if(stage!=='complete')syncConstructionMark(this,b,ref,stage);syncNeighborhoodLight(this,b,ref,snap,sources)}return out};const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');if(scene)render(scene);C.events?.emit?.('r3:building-assets-ready',{version:VERSION,...(C.BuildingAssetSystem?.audit?.()||{})});return true}C.BuildingTierVisuals={VERSION,BASE_PAD,position,ownFrame,atlasPreview,stageFor,markModel,syncConstructionMark,clearConstructionMark,poweredSourceComponents,neighborhoodLightPlan,syncNeighborhoodLight,clearNeighborhoodLight,apply,render,install};})(window.Codeopolis);
