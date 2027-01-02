(function(C){
  'use strict';
  // Optional hand-drawn sprite atlas. Any frame it provides replaces the
  // procedurally generated texture of the same name; anything it lacks still
  // falls back to generatePixelTextures(), so the game renders correctly with
  // no assets/ folder at all.
  const ATLAS='city';
  // The service worker caches PNGs before visiting the network. Rev both halves
  // when repacking so a returning browser never mixes new frame coordinates with old pixels.
  const ATLAS_REV='20261212-resilience-center-3';
  class PhaserCityScene extends Phaser.Scene{
    constructor(){super({key:'CodeopolisCity'});this.tile=64;this.drag=null;this.pinch=null;this.ambient=[];this.terrainSprites=[];this.propTiles=new Set();this.buildingRefs=new Map();this.lastConstructionTick=0}
    init(data){this.adapter=data.adapter;this.world=data.world;this.snapshot=this.adapter.snapshot();this.connectionCues=new Map()}
    preload(){
      this.load.atlas(ATLAS,`assets/city.png?v=${ATLAS_REV}`,`assets/city.json?v=${ATLAS_REV}`);
      this.load.image('job-address-plaque','assets/job-markers/address-plaque.png');
      this.load.image('job-wayfinding-sign','assets/job-markers/wayfinding-sign.png');
      this.load.image('job-depot-crate','assets/job-markers/depot-crate.png');
    }
    // Frame names present in the atlas. Empty when the atlas failed to load.
    art(){return this.atlasFrames||(this.atlasFrames=this.textures.exists(ATLAS)?new Set(this.textures.get(ATLAS).getFrameNames()):new Set())}
    hasArt(key){return this.art().has(key)}
    // Draw from the atlas when it has this key, otherwise the generated texture.
    sprite(x,y,key){return this.hasArt(key)?this.add.image(x,y,ATLAS,key):this.add.image(x,y,key)}
    create(){
      this.assets=C.Phase44Assets;this.iso=C.PixelWorldProjection;this.layout=this.iso.layout(this.snapshot.width,this.snapshot.height);this.tile=this.layout.tileW;this.generatePixelTextures();this.cameras.main.setBackgroundColor('#3f5138');this.renderWorld();
      const cam=this.cameras.main,s=this.world.world.camera||{};if(s.projection==='iso-pixel-v1'){cam.setZoom(Math.max(.55,Math.min(2.5,s.zoom||1)));cam.scrollX=-(s.panX||0);cam.scrollY=-(s.panY||0)}else{/* Fit on both axes. Width still leads, because losing columns off the side
     costs the player more than empty ground does now that the fill covers it,
     and the grid's own padding absorbs the overhang. Height is here to stop a
     short viewport cropping rows off the top and bottom, which measuring width
     alone did. The upper clamp mattered more than either: at 1.05 it, not the
     viewport, decided the zoom on every screen wider than the map, leaving the
     city a small island in the middle of a desktop. */
        const vw=this.scale.width||390,vh=this.scale.height||844,
          fit=Math.max(.62,Math.min(1.9,Math.min(vw/(this.layout.worldWidth*.92),vh/this.layout.worldHeight)));cam.setZoom(fit);cam.centerOn(this.layout.worldWidth/2,this.layout.worldHeight/2);s.projection='iso-pixel-v1';this.persistCamera()}
      this.syncCameraBounds();this.renderSurroundDecor();this.layoutSelectedPlotName();this.input.addPointer(2);
      this.input.on('pointerdown',(p,over)=>{
        const down=this.input.manager.pointers.filter(q=>q.isDown);
        if(down.length>=2){this.beginPinch(down[0],down[1]);this.drag=null;return}
        // The road planner owns a single pointer from press through release.
        if(this.world.world.tool?.mode==='road'&&!this.roadPanMode){this.drag=null;return}
        const marker=this.world.world.tool?.mode==='road'||over?.length?null:this.jobMarkerAt(p.positionToCamera(cam));
        this.drag={id:p.id,x:p.x,y:p.y,sx:cam.scrollX,sy:cam.scrollY,moved:false,jobSite:marker?.jobSite};
      });
      this.input.on('pointermove',p=>{const down=this.input.manager.pointers.filter(q=>q.isDown);if(down.length>=2){this.updatePinch(down[0],down[1]);return}if((this.world.world.tool?.mode==='road'&&!this.roadPanMode)||!p.isDown||!this.drag||this.drag.id!==p.id||this.pinch)return;const dx=p.x-this.drag.x,dy=p.y-this.drag.y;if(Math.abs(dx)+Math.abs(dy)>7)this.drag.moved=true;cam.scrollX=this.drag.sx-dx/cam.zoom;cam.scrollY=this.drag.sy-dy/cam.zoom;this.persistCamera()});
      this.input.on('pointerup',(p,over)=>{
        this.groundTap=false;
        const still=this.input.manager.pointers.filter(q=>q.isDown&&q.id!==p.id);
        if(this.pinch){if(still.length<2)this.pinch=null;this.drag=null;return}
        if(!['road','building'].includes(this.world.world.tool?.mode)&&this.drag&&this.drag.id===p.id&&!this.drag.moved)this.groundTap=this.selectPointer(p,over);
        this.drag=null;
      });
      this.input.on('wheel',(_p,_g,_dx,dy)=>{cam.setZoom(Math.max(.55,Math.min(2.5,cam.zoom-dy*.001)));this.persistCamera()});this.scale.on('resize',()=>this.cameras.main.setViewport(0,0,this.scale.width,this.scale.height));
      for(const evt of ['world:selected','world:road-changed','world:building-placed','world:building-unplaced','world:building-upgraded'])C.events.on(evt,()=>this.refresh());
      C.events?.on?.('r4:neighborhood-completed',()=>this.syncNeighborhoodJobMarker());
      C.events?.emit?.('r2:pixel-world-ready',{projection:this.assets.projection,tileWidth:this.layout.tileW,tileHeight:this.layout.tileH,worldWidth:this.layout.worldWidth,worldHeight:this.layout.worldHeight});
    }
    toWorld(x,y){return this.iso.toWorld(x,y,this.layout)}
    fromWorld(x,y){return this.iso.fromWorld(x,y,this.layout)}
    tilePolygon(x,y){return this.iso.corners(x,y,this.layout)}
    // Keep bounds metadata current without letting Phaser re-center or clamp
    // the live scroll against a different origin between rendered frames.
    syncCameraBounds(){
      const cam=this.cameras.main,l=this.layout;
      if(!cam||!l)return false;
      const bounds=cam.getBounds();
      if(bounds.x!==0||bounds.y!==0||bounds.width!==l.worldWidth||bounds.height!==l.worldHeight){
        const {scrollX,scrollY}=cam;
        cam.setBounds(0,0,l.worldWidth,l.worldHeight);
        cam.scrollX=scrollX;cam.scrollY=scrollY;
      }
      this.frameCamera();return true;
    }
    /* Keep centering and clamping under one policy, including controller
       callbacks between renders. Phaser would otherwise pin a small world
       to the top-left and getWorldPoint would pair new scroll with an old
       render matrix. Match Phaser's own pixel rounding before input reads. */
    frameCamera(){const cam=this.cameras.main,l=this.layout;if(!cam||!l)return;
      cam.useBounds=false;if(!cam.width||!cam.height)return;
      const z=cam.zoom||1,round=cam.roundPixels?Math.floor:(x=>x);
      cam.scrollX=round(this.frameAxis(cam.scrollX,cam.width,cam.width/z,l.worldWidth));
      cam.scrollY=round(this.frameAxis(cam.scrollY,cam.height,cam.height/z,l.worldHeight))}
    /* scrollX/Y is the unzoomed top-left, so the visible edge sits half the
       difference between view and shown width inside it. */
    frameAxis(scroll,view,shown,world){const k=(shown-view)/2;
      return shown>=world?world/2-view/2:Math.min(Math.max(scroll,k),world-shown+k)}
    update(time){this.frameCamera();if(time-this.lastConstructionTick<120)return;this.lastConstructionTick=time;this.layoutSelectedPlotName();C.ExistingSystemWorldVenues?.refreshScale?.(this);let complete=false;for(const [k,ref] of this.buildingRefs){if(ref.progress>=1)continue;const [x,y]=k.split(',').map(Number),tile=this.world.tile(x,y);if(!tile?.buildingId){complete=true;continue}const p=this.world.constructionProgress(tile);ref.progress=p;if(p>=1){complete=true}}if(complete)this.snapshot=this.adapter.snapshot()}
    pixel(g,x,y,w,h,color,alpha=1){g.fillStyle(color,alpha);g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
    texture(key,draw,w=64,h=64){if(this.hasArt(key)||this.textures.exists(key))return;const g=this.make.graphics({x:0,y:0,add:false});draw(g);g.generateTexture(key,w,h);g.destroy()}
    diamond(g,color,alpha=1,y0=0){g.fillStyle(color,alpha);g.fillTriangle(32,y0,64,y0+16,32,y0+32);g.fillTriangle(32,y0,32,y0+32,0,y0+16)}
    generatePixelTextures(){
      const A=this.assets;
      for(const [name,p] of Object.entries(A.terrain))for(let v=0;v<(A.variants[name]||1);v++)for(let f=0;f<(name==='water'?2:1);f++)this.texture(`terrain-${name}-${v}-${f}`,g=>{const base=(p.patch&&p.patch[v%p.patch.length])||p.base;this.diamond(g,base);
        // No hard grid outline on land — the tonal patchwork carries the tiling.
        // Water keeps a soft rim so the pond reads as recessed.
        if(name==='water'){g.lineStyle(1,p.edge,.5);g.strokePoints([{x:32,y:0},{x:63,y:16},{x:32,y:31},{x:1,y:16}],true)}
        const dots=name==='grass'?7:name==='dirt'?9:name==='forest'?6:4;for(let i=0;i<dots;i++){const xx=13+((i*17+v*9)%38),yy=8+((i*7+v*5)%15);this.pixel(g,xx,yy,(i+v)%3===0?3:2,1,i%2?p.light:p.dark,.5)}if(name==='water'){for(let i=0;i<3;i++){const yy=8+i*6+f*2,xx=17+((i*13+v*7)%18);this.pixel(g,xx,yy,13,1,p.light,.8)}}if(name==='grass'&&v%2===0){this.pixel(g,20+v,10,2,3,p.accent,.7);this.pixel(g,42-v,20,2,2,p.dark,.5)}},64,32);
      for(let v=0;v<5;v++)this.texture(`tree-${v}`,g=>{const P=A.props;
        g.fillStyle(0x24352e,.30);g.fillEllipse(24,57,26,8);// ground shadow so it sits on the tile
        this.pixel(g,22,40,5,17,P.treeTrunk);this.pixel(g,25,40,2,17,P.treeDark,.5);// trunk + shaded side
        // rounded canopy silhouette built from tapering rows (not stacked boxes)
        const rows=[[6,19,10],[10,15,18],[14,11,26],[18,9,30],[23,9,30],[28,11,26],[33,15,18],[37,19,10]];
        for(const row of rows)this.pixel(g,row[1],row[0],row[2],5,P.treeMid);
        this.pixel(g,24,20,16,16,P.treeDark,.5);this.pixel(g,26,32,12,6,P.treeDark,.45);// shadow on lower-right
        this.pixel(g,12+v%3,10,12,10,P.treeLight,.9);this.pixel(g,16,15,7,6,P.treeLight,.7);// highlight upper-left
        if(P.treeRim!==undefined){this.pixel(g,11,9,3,2,P.treeRim,.95);this.pixel(g,9,12,2,5,P.treeRim,.8);this.pixel(g,13,7,4,2,P.treeRim,.7)}// warm sunlit rim
        this.pixel(g,14+(v*5)%16,22,3,3,P.treeDark,.5);this.pixel(g,21+(v*3)%10,29,3,3,P.treeDark,.45);// foliage clumps, varied per tree
      },48,64);
      for(let mask=0;mask<16;mask++)this.texture(`road-${mask}`,g=>{const R=A.roads;
        // Ribbon roads: no full-diamond fill (that made every cell a tan blob that read
        // as a muddy trail). Draw only spokes toward connected neighbours so the terrain
        // shows through around a paved surface with a dark curb and a dashed centreline.
        /* Aim each spoke at the MIDPOINT OF THE SHARED EDGE, not the diamond's corner. roadMask sets bit 1 for neighbour (x,y-1), 2 for (x+1,y), 4 for (x,y+1) and 8 for (x-1,y); in screen space those sit across the tile's four edges, whose midpoints are (48,8) (48,24) (16,24) and (16,8). The old targets were the four vertices — 17.9px off each — so a spoke stopped at a corner while the neighbour's opposing spoke stopped at its own corner ~36px away. They never met; the road only looked joined because a 16px stroke is fat enough to smear over the gap, which is what made the paths read lumpy. Ending on the shared edge makes adjacent tiles join exactly. */const dirs=[[1,48,8],[2,48,24],[4,16,24],[8,16,8]];
        const spoke=(w,color,alpha)=>{g.lineStyle(w,color,alpha);for(const d of dirs){if(mask&d[0]){g.beginPath();g.moveTo(32,16);g.lineTo(d[1],d[2]);g.strokePath()}}};
        spoke(16,R.edge,1);   // curb (dark outer)
        spoke(11,R.base,1);   // paved surface
        spoke(4,R.dark,.5);   // subtle crown shading
        /* A dark disc with a lighter disc inside is a RING, and stamping one at every road tile centre printed a concentric ring the length of every road. The spokes are 16px and 11px wide and all radiate from the centre, so they already cover it — the pad is only needed for an isolated tile with no spokes at all. */if(!mask){g.fillStyle(R.edge,1);g.fillCircle(32,16,9);g.fillStyle(R.base,1);g.fillCircle(32,16,6)}// junction hub / isolated pad
        let ci=0;for(const d of dirs){if(!(mask&d[0]))continue;for(let t=.28;t<.92;t+=.2)this.pixel(g,Math.round(32+(d[1]-32)*t)-1,Math.round(16+(d[2]-16)*t)-1,2,2,(ci++%2)?R.line:R.dark,.75)}// warm cobble specks
      },64,32);
      for(const [district,colors] of Object.entries(A.buildings))this.texture(`building-${district}`,g=>{const [wall,shadow,roof]=colors,W=A.windows;g.fillStyle(0x25342e,.34);g.fillEllipse(32,58,43,11);this.pixel(g,12,31,20,24,shadow);this.pixel(g,32,31,20,24,wall);g.fillStyle(roof,1);g.fillTriangle(8,31,32,16,32,39);g.fillTriangle(32,16,56,31,32,39);
        this.pixel(g,42,19,5,10,shadow);this.pixel(g,42,19,5,3,roof);// chimney on the ridge
        this.pixel(g,16,37,10,11,W.glow,.45);this.pixel(g,37,36,10,11,W.glow,.45);// warm glow halos
        this.pixel(g,18,39,6,7,W.lit,1);this.pixel(g,39,38,6,7,W.lit,1);// lit window panes
        this.pixel(g,27,44,8,12,W.door,1);this.pixel(g,29,46,4,8,W.lit,.8)},64,64);// lit doorway
      this.texture('building-unknown',g=>{g.fillStyle(0x26352e,.35);g.fillEllipse(32,58,43,11);this.pixel(g,13,31,19,24,0x575d67);this.pixel(g,32,31,19,24,0x747c86);g.fillStyle(0xa49a86,1);g.fillTriangle(8,31,32,17,32,39);g.fillTriangle(32,17,56,31,32,39)},64,64);
    }
    beginPinch(a,b){const c=this.cameras.main,dx=b.x-a.x,dy=b.y-a.y;this.pinch={distance:Math.max(1,Math.hypot(dx,dy)),zoom:c.zoom,midX:(a.x+b.x)/2,midY:(a.y+b.y)/2,scrollX:c.scrollX,scrollY:c.scrollY}}
    updatePinch(a,b){if(!this.pinch)this.beginPinch(a,b);const c=this.cameras.main,p=this.pinch,dx=b.x-a.x,dy=b.y-a.y,dist=Math.max(1,Math.hypot(dx,dy)),next=Math.max(.55,Math.min(2.5,p.zoom*(dist/p.distance))),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,cx=c.width/2,cy=c.height/2,worldX=p.scrollX+cx+(p.midX-cx)/p.zoom,worldY=p.scrollY+cy+(p.midY-cy)/p.zoom;c.setZoom(next);c.scrollX=worldX-cx-(mx-cx)/next;c.scrollY=worldY-cy-(my-cy)/next;this.persistCamera()}
    persistCamera(){const c=this.cameras.main,w=this.world.world.camera;w.zoom=c.zoom;w.panX=-c.scrollX;w.panY=-c.scrollY;w.projection='iso-pixel-v1'}
    jobMarkerAt(wp){
      if(this.world.world.tool?.mode!=='inspect')return null;
      for(const mark of [this.neighborhoodDepotMarker,this.neighborhoodJobMarker]){
        if(!mark?.active||!mark.visible||!this.children.exists(mark))continue;
        const x=Math.floor(wp.x-mark.x+mark.displayOriginX),y=Math.floor(wp.y-mark.y+mark.displayOriginY);
        // Check the painted prop, not its transparent corners or the tile under it.
        if(x>=0&&x<mark.width&&y>=0&&y<mark.height&&this.textures.getPixelAlpha(x,y,mark.texture.key)>=128)return mark;
      }
      return null;
    }
    selectPointer(p,over){
      const wp=p.positionToCamera(this.cameras.main),tap=p.getDuration()<450&&!over?.length;
      const mark=tap&&this.drag.jobSite?this.jobMarkerAt(wp):null;
      if(mark&&mark.jobSite===this.drag.jobSite){
        const current=C.ManualConstructionLoop?.neighborhoodJobMarker?.(this.adapter.state,this.world);
        if(current&&mark.jobSite===[mark.texture.key,current.x,current.y,current.placedAt].join(':')
          &&[current.texture,current.depotTexture].includes(mark.texture.key)){
          const selected=this.world.world.selected,manager=C.phaserCity?.manager;
          if(selected?.x!==current.x||selected?.y!==current.y||!manager?.isOpen())this.world.select(current.x,current.y);
          return false;
        }
      }
      const q=this.fromWorld(wp.x,wp.y);
      if(!this.world.inside(q.x,q.y))return false;
      this.world.select(q.x,q.y);
      return tap&&this.world.world.tool?.mode==='inspect';
    }
    variant(x,y,count,salt=0){let n=Math.imul(x+17+salt,1103515245)^Math.imul(y+31,12345)^(this.snapshot.seed||1337);n=(n^(n>>>16))>>>0;return n%Math.max(1,count)}
    decorateTile(x,y,terrain,occupied){if(occupied)return;if(terrain==='water'){this.propTiles.add(`${x},${y}`);return}const p=this.toWorld(x,y),roll=this.variant(x,y,1000,71)/1000,P=this.assets.props,d=this.iso.depth(x,y,8);/* Remember which tiles carry scenery, so a citizen cutting across open ground walks round a flower bed (or a pond) instead of through it. */if(roll<.24||terrain==='forest')this.propTiles.add(`${x},${y}`);if(terrain==='forest'||roll<.10){const tree=this.sprite(p.x,p.y+9,`tree-${this.variant(x,y,5,9)}`).setOrigin(.5,.92).setDepth(d+12);this.ambient.push(tree);return}if(roll<.18){if(!this.decor(p,d,'prop-flowers')){const g=this.add.graphics().setDepth(d+3);g.fillStyle(P.flowerA,1);g.fillRect(p.x-7,p.y-4,2,2);g.fillStyle(P.flowerB,1);g.fillRect(p.x+5,p.y+3,2,2);g.fillStyle(0x497544,1);g.fillRect(p.x-6,p.y-2,1,3);this.ambient.push(g)}}else if(roll<.24){if(!this.decor(p,d,'prop-rocks')){const g=this.add.graphics().setDepth(d+3);g.fillStyle(P.stone,1);g.fillRect(p.x-5,p.y-2,8,4);g.fillStyle(P.stoneLight,.8);g.fillRect(p.x-3,p.y-3,4,2);this.ambient.push(g)}}}
    /* Scatter drawn from the atlas when it carries the art; the graphics
       fallback above still runs when it does not, so the game renders with no
       assets/ folder at all. */
    decor(p,d,key){if(!this.hasArt(key))return null;const s=this.sprite(p.x,p.y+9,key).setOrigin(.5,.92).setDepth(d+3);this.ambient.push(s);return s}
    refresh(){this.snapshot=this.adapter.snapshot();this.layout=this.iso.layout(this.snapshot.width,this.snapshot.height);// Phaser List.removeAll(true) only detaches children and skips callbacks.
      // Retire the scenery owned by this scene (including infinite water
      // tweens) explicitly, without destroying reusable overlay modules.
      const scenery=[...this.terrainSprites,...this.ambient];
      this.tweens.killTweensOf(scenery);
      for(const object of scenery)if(object.active)object.destroy();
      for(const cue of this.connectionCues.values())if(cue.label)this.tweens.killTweensOf(cue.label);
      for(const ref of this.buildingRefs.values())C.BuildingTierVisuals?.clearConstructionMark?.(ref);
      this.clearSelectedPlotName();C.ExistingSystemWorldVenues?.destroy?.(this);C.ExistingSystemWorldVenues?.clearEffects?.(this);
      this.terrainSprites=[];this.ambient=[];this.propTiles=new Set();this.buildingRefs.clear();this.children.removeAll(true);this.renderWorld();this.renderSurroundDecor();this.layoutSelectedPlotName();C.ExistingSystemWorldVenues?.render?.(this);C.LivingCityCitizens?.restoreNeighborhood?.(this,this.snapshot)}
    /* The playable grid is a wide, short diamond and no viewport shares that
       shape, so framing it always leaves empty space around it. Fill that with
       the same grass lattice, behind everything, so the city sits in a
       landscape rather than a void. The chunks are never interactive,
       and selectPointer already ignores taps outside the grid. */
    renderSurrounds(){
      if(!this.hasArt('terrain-surround'))return null;
      const l=this.layout,S=512,key='city-surround-chunk';
      // Phaser's TileSprite allocates a full-size backing canvas, even for a
      // repeating 64×32 frame. The old 4096×3072 landscape thus allocated
      // 48 MiB of RGBA backing on every refresh. Paint one reusable 1 MiB
      // texture instead, and draw ordinary images sharing that texture.
      if(!this.textures.exists(key)){
        const frame=this.textures.getFrame(ATLAS,'terrain-surround');
        const texture=this.textures.createCanvas(key,S,S);
        const ctx=texture.getContext();
        for(let y=0;y<S;y+=frame.cutHeight)for(let x=0;x<S;x+=frame.cutWidth)
          ctx.drawImage(frame.source.image,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,x,y,frame.cutWidth,frame.cutHeight);
        texture.refresh();
      }
      // Chunk sizes and original offset are exact multiples of the lattice.
      // Preserve world extent, z-order, zoom behavior, artwork and alignment.
      for(let y=-1536;y<1536;y+=S)for(let x=-2048;x<2048;x+=S)
        this.terrainSprites.push(this.add.image(l.originX+x,l.originY+y,key).setOrigin(0,0).setDepth(-1e5).setName('terrain-surround-chunk'));}
    /* Scenery over the fill, so the land beyond the grid reads as countryside
       rather than as an unfinished map. Thickens with distance from the grid,
       which frames the city. Runs after the camera is placed, because how much
       ground is on screen depends on the zoom; worldView is not current until
       the next render, so the visible rect is derived from the camera instead. */
    renderSurroundDecor(){
      if(!this.hasArt('terrain-surround'))return;
      const cam=this.cameras.main,z=cam.zoom||1,s=this.snapshot;
      if(!(cam.width>0&&cam.height>0))return;
      const vw=cam.width/z,vh=cam.height/z,mx=cam.scrollX+cam.width/2,my=cam.scrollY+cam.height/2;
      const corners=[[mx-vw/2,my-vh/2],[mx+vw/2,my-vh/2],[mx-vw/2,my+vh/2],[mx+vw/2,my+vh/2]].map(c=>this.fromWorld(c[0],c[1]));
      const xs=corners.map(c=>c.x),ys=corners.map(c=>c.y);
      const x0=Math.min(...xs)-2,x1=Math.max(...xs)+2,y0=Math.min(...ys)-2,y1=Math.max(...ys)+2;
      /* Thin the scatter out when a wide viewport puts a lot of ground on
         screen, so the sprite count stays flat instead of tracking the area. */
      const cells=Math.max(1,(x1-x0+1)*(y1-y0+1)),budget=380,thin=Math.min(1,budget/(cells*.25));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        if(x>=0&&y>=0&&x<s.width&&y<s.height)continue;
        const edge=Math.max(x<0?-x:x-s.width+1,y<0?-y:y-s.height+1,1),roll=this.variant(x,y,1000,53)/1000;
        if(roll>=Math.min(.30,.03+edge*.028)*thin)continue;
        const key=roll<.018?'surround-rocks':`surround-tree-${this.variant(x,y,5,9)}`;
        if(!this.hasArt(key))continue;
        this.ambient.push(this.sprite(this.toWorld(x,y).x,this.toWorld(x,y).y+9,key).setOrigin(.5,.92).setDepth(this.iso.depth(x,y,8)))}}
    /* One badge column per building. Every overlay module picked its own offset
       above the tile centre — roughly the same one — so a building with more
       than one status printed them on top of each other, and on top of its own
       roof. Each call returns the next free slot above the sprite's actual top,
       so they stack in the order they are drawn and never cover the art.
       Callers reserve their own height rather than a slot number, because the
       markers are not all one line tall. Keyed by cell, so an overlay anchored
       on a tile rather than a building shares the column with it. */
    badgeY(b,height=11){
      const key=`${b.x},${b.y}`,ref=this.buildingRefs?.get?.(key),img=ref?.image;
      const top=img?img.y-img.displayHeight*(img.originY??.86):this.toWorld(b.x,b.y).y-34;
      if(!this.badgeSlots)this.badgeSlots=new Map();
      const used=this.badgeSlots.get(key)||0;this.badgeSlots.set(key,used+height);
      return top-6-used}
    clearSelectedPlotName(){
      this.selectedPlotLabel?.destroy?.();
      this.selectedPlotLabel=null;this.selectedPlotIdentity=null;this.selectedPlotLayoutKey=null;
    }
    layoutSelectedPlotName(){
      const sel=this.world?.world?.selected,site=sel&&(this.world.anchorFor?.(sel.x,sel.y)||sel);
      const b=site&&this.snapshot?.buildings?.find(v=>v.x===site.x&&v.y===site.y),tile=b&&this.world.tile(b.x,b.y);
      const image=b&&this.buildingRefs?.get(b.x+','+b.y)?.image,cam=this.cameras?.main,canvas=this.game?.canvas;
      if(!b||tile?.buildingId!==b.id||!image?.active||!cam||!canvas){
        if(this.selectedPlotLabel)this.clearSelectedPlotName();return;
      }
      const identity=[b.id,b.x,b.y,tile.placedAt,b.name].join(':');
      if(identity!==this.selectedPlotIdentity){
        this.clearSelectedPlotName();this.selectedPlotIdentity=identity;
        this.selectedPlotLabel=this.add.text(0,0,b.name,{
          fontFamily:'system-ui',fontSize:'13px',fontStyle:'bold',color:'#fff2b8',backgroundColor:'#24332bf5',padding:{x:5,y:3}
        }).setOrigin(.5,1).setDepth(10050).setName('selected-plot-name').setVisible(false);
      }
      const label=this.selectedPlotLabel,tool=this.world.world.tool?.mode||'inspect',host=C.phaserCity?.host;
      // The existing 120ms City update only recomputes once a relevant
      // projection, final atlas art, overlay or tool state has actually
      // changed. No new idle geometry scan or animation/touch target.
      const key=JSON.stringify([identity,tool,image.x,image.y,image.displayWidth,image.displayHeight,image.originX,image.originY,image.frame?.name,
        cam.zoom,cam.scrollX,cam.scrollY,cam.width,cam.height,this.children.list?.length,host?.className,C.phaserCity?.manager?.el?.className,
        C.phaserCity?.catalog?.el?.className,C.phaserCity?.services?.panel?.className,this.systemVenueScale,
        typeof innerWidth==='number'?innerWidth:null,typeof innerHeight==='number'?innerHeight:null,typeof scrollX==='number'?scrollX:0,typeof scrollY==='number'?scrollY:0]);
      if(key===this.selectedPlotLayoutKey)return;
      this.selectedPlotLayoutKey=key;
      label.setVisible(false);
      if(tool!=='inspect'||typeof document==='undefined')return;
      const rect=canvas.getBoundingClientRect?.(),art=image.getBounds?.();
      if(!rect?.width||!rect.height||!cam.width||!cam.height||!art)return;
      // Camera worldView can be one render behind a native pinch; compute
      // its screen projection from the same scroll/zoom convention.
      const zoom=cam.zoom||1,ratio=Math.min(rect.width/cam.width,rect.height/cam.height),
        scale=1/(zoom*ratio),gap=5*scale;
      label.setScale(scale);
      const size=label.getBounds(),w=size.width,h=size.height;
      const centerX=art.x+art.width/2,centerY=art.y+art.height/2,above=art.y-gap;
      const blocked=[],add=box=>{if(box&&[box.x,box.y,box.width,box.height].every(Number.isFinite)&&box.width>0&&box.height>0)blocked.push(box)};
      for(const ref of this.buildingRefs.values())if(ref.image?.active)add(ref.image.getBounds?.());
      for(const road of this.snapshot.roads||[]){const p=this.toWorld(road.x,road.y);add({x:p.x-34,y:p.y-36,width:82,height:54})}
      // Other actual plot badges/warnings and venue signs retain their
      // geometry and priority; this single name finds adjacent free space.
      for(const o of this.children.list||[])if(o!==label&&o.active!==false&&o.visible!==false&&o.type==='Text'&&o.depth>=9999)add(o.getBounds?.());
      if(this.systemVenueLayer?.visible!==false)for(const a of this.systemVenueAnchors?.values?.()||[])if(a.label?.active&&a.label.visible!==false)add(a.label.getBounds?.());
      for(const citizen of this.livingCitizens||[])if(citizen.sprite?.active&&citizen.sprite.visible!==false)add(citizen.sprite.getBounds?.());
      const project=(x,y)=>({x:rect.left+((x-cam.scrollX-cam.width/2)*zoom+cam.width/2)*rect.width/cam.width,
        y:rect.top+((y-cam.scrollY-cam.height/2)*zoom+cam.height/2)*rect.height/cam.height});
      const free=box=>{
        if(blocked.some(o=>box.x+box.width+gap>o.x&&o.x+o.width+gap>box.x&&box.y+box.height+gap>o.y&&o.y+o.height+gap>box.y))return false;
        const l=project(box.x,box.y),r=project(box.x+box.width,box.y+box.height);
        if(l.x<Math.max(0,rect.left)+2||l.y<Math.max(0,rect.top)+2||r.x>Math.min(innerWidth,rect.right)-2||r.y>Math.min(innerHeight,rect.bottom)-2)return false;
        return [.08,.5,.92].every(x=>[.08,.5,.92].every(y=>document.elementFromPoint(l.x+(r.x-l.x)*x,l.y+(r.y-l.y)*y)===canvas));
      };
      // Prefer the genuine roof, stacking only as far as nearby free
      // space permits. Side slots are bounded to the actual sprite; never
      // move the camera or hide the warning/venue/roof to create room.
      // A crowded roof/side can have a free immediately below-art lane;
      // apply the same sprite, road, badge, viewport and touch protections.
      const candidates=[[centerX,above],[centerX,above-h-gap],[centerX,above-2*(h+gap)],
        [art.x-gap-w/2,centerY+h/2],[art.x+art.width+gap+w/2,centerY+h/2],
        [art.x-gap-w/2,above],[art.x+art.width+gap+w/2,above],
        [centerX,art.y+art.height+gap+h],[art.x-gap-w/2,art.y+art.height+gap+h],[art.x+art.width+gap+w/2,art.y+art.height+gap+h]];
      for(const [x,y] of candidates){
        if(!free({x:x-w/2,y:y-h,width:w,height:h}))continue;
        label.setPosition(x,y).setVisible(true);return;
      }
      // Existing inspector title is the readable fallback when all nearby
      // map positions would collide, clip, or sit under another control.
    }
    showRoadConnections(lots){this.showConnectionCues(lots,'road')}
    showPowerConnection(lot){this.showConnectionCues([lot],'power')}
    showConnectionCues(lots,kind){
      const reduced=C.CityPayoff?.reducedMotion?.()??!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      // Keep a crowded stroke from filling the map with simultaneous badges.
      // The planner's named status reports the whole committed set.
      if(kind==='road')for(const [key,cue] of this.connectionCues)if(cue.kind==='road')this.clearConnectionCue(key,cue);
      for(const lot of kind==='road'?lots.slice(0,3):lots){
        const key=`${kind}:${lot.x},${lot.y}`,old=this.connectionCues.get(key);
        if(old)this.clearConnectionCue(key,old);
        const lifetime=kind==='power'?3200:2400;
        const cue={kind,lot,label:null,animate:!reduced,expiresAt:Date.now()+lifetime};
        this.connectionCues.set(key,cue);
        cue.timer=this.time.delayedCall(lifetime,()=>this.clearConnectionCue(key,cue));
      }
      // Keep transient labels in the shared badge column; a redraw does not
      // restart their timer or earned motion.
      this.drawConnectionCues();
    }
    clearConnectionCue(key,cue){
      if(this.connectionCues.get(key)!==cue)return;
      if(cue.label?.active){this.tweens.killTweensOf(cue.label);cue.label.destroy()}
      cue.timer?.remove();this.connectionCues.delete(key);
    }
    drawConnectionCues(){
      for(const [key,cue] of this.connectionCues){
        const b=cue.lot,tile=this.world.tile(b.x,b.y);
        const power=cue.kind==='power';
        const connected=power?this.world.infrastructureStatus?.(b.x,b.y)?.powerConnected
          :this.world.adjacencyStatus?.(b.x,b.y)?.roadConnected;
        if(Date.now()>=cue.expiresAt||tile?.buildingId!==b.id||tile.placedAt!==b.placedAt||!connected){
          this.clearConnectionCue(key,cue);continue;
        }
        if(cue.label?.active&&this.children.exists(cue.label))continue;
        const p=this.toWorld(b.x,b.y),font=Math.round(13/Math.min(1,this.cameras.main.zoom||1));
        const label=this.add.text(p.x,this.badgeY(b,font+10),power?'Power connected':'Road connected',{
          fontFamily:'system-ui',fontSize:`${font}px`,fontStyle:'bold',
          color:power?'#fff0ad':'#e1ffea',backgroundColor:power?'#523819':'#153b30',padding:{x:5,y:3}
        }).setOrigin(.5,1).setDepth(10030).setName(power?'power-access-cue':'road-access-cue');
        cue.label=label;
        if(cue.animate){
          cue.animate=false;
          label.setAlpha(.25);
          this.tweens.add({targets:label,alpha:1,duration:160,ease:'Cubic.easeOut'});
        }
      }
    }
    syncJobProp(previous,job,texture,offsetX){
      const key=job&&texture?[texture,job.x,job.y,job.placedAt].join(':'):null;
      // Refresh clears the display list; a detached Image can still be active.
      if(previous?.active&&previous.jobSite===key&&this.children.exists(previous))return previous;
      if(previous?.active)previous.destroy();
      if(!key||!this.textures.exists(texture))return null;
      const p=this.toWorld(job.x,job.y);
      const sprite=this.add.image(p.x+offsetX,p.y+9,texture).setOrigin(.5,.95)
        .setDepth(this.iso.depth(job.x,job.y,112));
      sprite.jobSite=key;
      return sprite;
    }
    syncNeighborhoodJobMarker(){
      const job=C.ManualConstructionLoop?.neighborhoodJobMarker?.(this.adapter?.state,this.world);
      // Put the crate on the opposite near edge, below selection outlines.
      // The map tap handler checks them without giving either sprite its own input.
      this.neighborhoodJobMarker=this.syncJobProp(this.neighborhoodJobMarker,job,job?.texture,14);
      this.neighborhoodDepotMarker=this.syncJobProp(this.neighborhoodDepotMarker,job,job?.depotTexture,-14);
    }
    renderWorld(){
      const s=this.snapshot;this.badgeSlots=new Map();this.renderSurrounds();
      for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){const terrain=s.terrain[y][x],v=this.variant(x,y,this.assets.variants[terrain]||1),p=this.toWorld(x,y),key=`terrain-${terrain}-${v}-${terrain==='water'?this.variant(x,y,2,33):0}`,img=this.sprite(p.x,p.y,key).setDepth(this.iso.depth(x,y,0));this.terrainSprites.push(img);if(terrain==='water')this.tweens.add({targets:img,alpha:{from:.88,to:1},duration:1300+v*120,yoyo:true,repeat:-1});const tile=this.world.tile(x,y),occupied=!!(tile?.buildingId||tile?.occupiedBy||tile?.road);this.decorateTile(x,y,terrain,occupied)}
      for(const r of s.roads){const p=this.toWorld(r.x,r.y);this.terrainSprites.push(this.sprite(p.x,p.y,`road-${r.mask||0}`).setDepth(this.iso.depth(r.x,r.y,4)))}
      for(const b of s.buildings){const p=this.toWorld(b.x,b.y),key=b.known&&this.assets.buildings[b.district]?`building-${b.district}`:b.known?'building-core':'building-unknown',img=this.sprite(p.x,p.y+9,key).setOrigin(.5,.86).setDepth(this.iso.depth(b.x,b.y,30));this.buildingRefs.set(`${b.x},${b.y}`,{image:img,progress:b.progress,id:b.id})}
      this.syncNeighborhoodJobMarker();
      if(s.selected){const p=this.toWorld(s.selected.x,s.selected.y),g=this.add.graphics().setDepth(9999);g.lineStyle(3,0xffdf72,1);g.strokePoints([{x:p.x,y:p.y-16},{x:p.x+32,y:p.y},{x:p.x,y:p.y+16},{x:p.x-32,y:p.y}],true)}
      this.drawConnectionCues();
      const roads=C.phaserCity?.roads;if(roads?.scene===this)roads.drawRoadPreview?.();
      const d=s.diagnostics;if(d&&(d.outOfBounds||d.roadBuildingConflicts||d.unknownBuildings))console.warn('Codeopolis world compatibility diagnostics',d)
    }
  }
  C.PhaserCityScene=PhaserCityScene;
})(window.Codeopolis);
