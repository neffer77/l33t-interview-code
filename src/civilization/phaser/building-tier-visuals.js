(function(C){'use strict';const VERSION=5,ATLAS='city';function position(scene,b){return scene.iso.footprintCenter({footprint:b.footprint||{w:1,h:1}},b.x,b.y,scene.layout)}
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
  function apply(scene,b,ref){if(!ref?.image||!C.BuildingAssetSystem)return null;const ageLevel=b.ageLevel||scene.snapshot?.age?.level||C.BuildingAssetSystem.currentAge?.(),
    stage=C.BuildingAssetSystem.stageFor?.(b.progress)||'complete',own=ownFrame(scene,b,stage),frame=own||sheetFrame(scene,b,stage),
    /* Only generate when the drawing is what gets shown; otherwise this made a
       texture per district that nothing ever drew. */
    asset=frame?null:C.BuildingAssetSystem.generate(scene,{...b,ageLevel}),p=position(scene,b);
    /* An outbuilding and a rank marker both describe a finished site, so a plot
       still under construction gets neither. */
    /* A building's own drawing already shows its level and its whole plot, so it
       needs no pips, no outbuilding and no separate crane. */
    if(own){const k=cells(b),fr=scene.textures?.getFrame?.(ATLAS,own),h=fr?.height||ref.image.height||1;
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
    ref.assetKey=frame||asset.key;ref.stage=stage;ref.level=b.level||1;ref.age=asset?asset.recipe.age:(C.BuildingAssetSystem.currentAge?.(ageLevel)||ageLevel||1);ref.footprint=b.footprint||{w:1,h:1};
    if(ref.dust){ref.dust.setPosition(p.x,p.y-6);ref.dust.setDepth(scene.iso.depth(b.x,b.y,42))}
    C.SupplyChainVisuals?.invalidateShortageLayout?.(scene);
    return asset||{key:frame,stage,recipe:{age:ref.age},sheet:true}}function render(scene){for(const b of scene.snapshot?.buildings||[]){const ref=scene.buildingRefs?.get?.(`${b.x},${b.y}`);apply(scene,b,ref)}return scene.buildingRefs}function install(){const Scene=C.PhaserCityScene;if(!Scene?.prototype)return false;if(Scene.prototype.__p1cTierVisuals)return true;Scene.prototype.__p1cTierVisuals=true;const original=Scene.prototype.renderWorld;Scene.prototype.renderWorld=function(){const out=original.apply(this,arguments);render(this);return out};const originalUpdate=Scene.prototype.update;Scene.prototype.update=function(time,delta){const out=originalUpdate?.call(this,time,delta);if(time-(this.__r3AssetTick||0)<150)return out;this.__r3AssetTick=time;const snap=this.adapter?.snapshot?.()||this.snapshot,age=snap?.age?.level||C.BuildingAssetSystem?.currentAge?.();for(const b of snap?.buildings||[]){const ref=this.buildingRefs?.get?.(`${b.x},${b.y}`);if(!ref)continue;const stage=C.BuildingAssetSystem?.stageFor?.(b.progress);const own=ownFrame(this,b,stage);if(stage!==ref.stage||Number(b.level||1)!==Number(ref.level||1)||Number(age||1)!==Number(ref.age||1)||(own&&own!==ref.assetKey))apply(this,{...b,ageLevel:age},ref)}return out};const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');if(scene)render(scene);C.events?.emit?.('r3:building-assets-ready',{version:VERSION,...(C.BuildingAssetSystem?.audit?.()||{})});return true}C.BuildingTierVisuals={VERSION,BASE_PAD,position,ownFrame,atlasPreview,apply,render,install};})(window.Codeopolis);
