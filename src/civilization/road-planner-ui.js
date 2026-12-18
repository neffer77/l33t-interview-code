(function(C){
  'use strict';
  class RoadPlannerUI{
    constructor(host,world,scene,state){this.host=host;this.world=world;this.scene=scene;this.state=state;this.iso=C.PixelWorldProjection;this.layout=scene.layout||this.iso.layout(world.world.width,world.world.height);this.down=null;this.stroke=null;this.lastPaint=null;this.install();this.bind();this.render()}
    install(){if(document.getElementById('p1RoadFab'))return;const style=document.createElement('style');style.textContent=`.p1-road-fab{position:absolute;right:12px;bottom:112px;z-index:70;border:0;border-radius:999px;padding:11px 15px;background:#6b7c89;color:#fff;font-weight:900;box-shadow:0 5px 18px #0007;min-height:44px}.p1-road-fab.active{background:#69c58b;color:#10231a}.p1-road-hud{position:absolute;left:0;right:0;margin-inline:auto;width:min(460px,calc(100% - 20px));box-sizing:border-box;bottom:10px;z-index:84;display:none;align-items:center;justify-content:space-between;gap:10px;padding:9px 10px;background:#101d26f2;border:1px solid #4f6873;border-radius:11px;color:#fff;font:12px system-ui}.p1-road-hud.show{display:flex}.p1-road-copy{display:grid;margin-top:2px}.p1-road-copy>*{grid-area:1/1}.p1-road-help{opacity:.72}.p1-road-edge{color:#ffdfa7}.p1-road-copy.has-edge .p1-road-help{visibility:hidden}.p1-road-hud button{flex:none;min-width:74px;min-height:44px;border:0;border-radius:8px;background:#304753;color:#fff;font-weight:900}.p1-road-summary{position:absolute;left:10px;top:10px;z-index:38;padding:6px 9px;border-radius:9px;background:#12212ae8;color:#d9efea;font:11px system-ui;border:1px solid #3c5964;pointer-events:none}@media(max-width:600px){.p1-road-fab{right:10px;bottom:108px}}`;document.head.appendChild(style);this.host.style.position='relative';const fab=document.createElement('button');fab.id='p1RoadFab';fab.className='p1-road-fab';fab.textContent='🛣️ Roads';fab.onclick=()=>this.toggle();this.host.appendChild(fab);this.fab=fab;const hud=document.createElement('div');hud.className='p1-road-hud';hud.innerHTML='<div><b>🛣️ Road planner</b><div class="p1-road-copy"><span class="p1-road-help">Tap to toggle. Drag to paint. Undo removes a full stroke. Tap Done to pan.</span><span class="p1-road-edge" role="status"></span></div></div><button type="button">Done</button>';hud.querySelector('button').onclick=()=>{this.stop();this.fab.focus({preventScroll:true})};this.host.appendChild(hud);this.hud=hud;this.edgeHint=hud.querySelector('.p1-road-edge');const summary=document.createElement('div');summary.className='p1-road-summary';this.host.appendChild(summary);this.summary=summary}
    bind(){
      for(const evt of ['world:tool','world:road-changed','world:building-placed','world:building-unplaced','world:building-upgraded'])C.events.on(evt,()=>this.render());
      const input=this.scene.input;
      input.on('pointerdown',p=>{
        if(!this.active())return;
        // Phaser's camera handles a pinch. It must never also edit roads.
        if(this.scene.pinch){this.cancelStroke();this.setBoundaryHint(false);return}
        const tile=this.pointerTile(p);
        this.down={id:p.id,x:p.x,y:p.y,tile};
        this.setBoundaryHint(!tile);
      });
      input.on('pointermove',p=>{
        if(!this.active()||!this.down?.tile||this.down.id!==p.id||!p.isDown||this.scene.pinch)return;
        const d=Math.abs(p.x-this.down.x)+Math.abs(p.y-this.down.y);
        if(d<=8&&!this.stroke)return;
        if(!this.stroke){
          const first=this.down.tile;
          const value=!this.world.tile(first.x,first.y)?.road;
          if(!this.world.beginCityEdit?.(value?'Paint road stroke':'Erase road stroke'))return;
          this.stroke={value,changed:0};this.paint(first.x,first.y);
        }
        const tile=this.pointerTile(p);
        if(tile)this.paintTo(tile);
      });
      input.on('pointerup',p=>this.finishPointer(p,false));
      input.on('pointerupoutside',p=>this.finishPointer(p,true));
    }
    finishPointer(p,outside){
      if(!this.active()||!this.down||this.down.id!==p.id)return;
      if(p.event?.type==='touchcancel'){this.cancelStroke();return}
      if(this.stroke){
        if(!outside){const tile=this.pointerTile(p);if(tile)this.paintTo(tile)}
        if(this.stroke.changed){
          if(this.world.commitCityEdit?.()){
            this.showNewRoadAccess(this.stroke.candidates);
            this.showNewPower(this.stroke.powerBefore);
          }
        }else this.world.cancelCityEdit?.();
        this.haptic();
        try{typeof persist==='function'&&persist(false)}catch{}
        C.events.emit('road:stroke',{changed:this.stroke.changed,value:this.stroke.value});
      }else if(!outside&&this.down.tile&&Math.abs(p.x-this.down.x)+Math.abs(p.y-this.down.y)<=8){
        this.applyAt(p);
      }
      this.down=null;this.stroke=null;this.lastPaint=null;
    }
    cancelStroke(){
      if(this.stroke)this.world.cancelCityEdit?.();
      this.down=null;this.stroke=null;this.lastPaint=null;
    }
    haptic(ms=10){try{navigator.vibrate?.(ms)}catch{}}
    active(){return this.world.world.tool?.mode==='road'}
    toggle(){this.active()?this.stop():this.start()}
    start(){C.phaserCity?.catalog?.close?.();C.phaserCity?.manager?.close?.();this.world.setTool('road');try{if(typeof switchTab==='function')switchTab('city')}catch{}this.render()}
    stop(){this.cancelStroke();this.world.setTool('inspect');this.render()}
    pointerTile(p){const wp=p.positionToCamera(this.scene.cameras.main),q=this.scene.fromWorld?this.scene.fromWorld(wp.x,wp.y):this.iso.fromWorld(wp.x,wp.y,this.layout);return this.world.inside(q.x,q.y)?q:null}
    setBoundaryHint(outside){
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
        this.paint(start.x+ix*Math.sign(dx),start.y+iy*Math.sign(dy));
      }
    }
    pendingRoadAccess(x,y){
      const lots=new Map();
      for(const n of this.world.neighbors(x,y)){
        const a=this.world.anchorFor?.(n.x,n.y)||n,tile=this.world.tile(a.x,a.y);
        if(tile?.buildingId&&this.world.adjacencyStatus?.(a.x,a.y)?.roadConnected===false)
          lots.set(`${a.x},${a.y}`,{...a,id:tile.buildingId,placedAt:tile.placedAt});
      }
      return lots;
    }
    showNewRoadAccess(candidates){
      if(!candidates?.size)return;
      const lots=[...candidates.values()].filter(({x,y,id,placedAt})=>{
        const tile=this.world.tile(x,y);
        return tile?.buildingId===id&&tile.placedAt===placedAt&&this.world.adjacencyStatus?.(x,y)?.roadConnected;
      });
      if(lots.length)this.scene.showRoadConnections?.(lots);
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
      const possible=this.stroke.value&&!this.world.tile(x,y)?.road?this.pendingRoadAccess(x,y):null;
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
    applyAt(pointer){
      const tile=this.pointerTile(pointer);if(!tile)return;
      const {x,y}=tile,next=!this.world.tile(x,y)?.road;
      const possible=next?this.pendingRoadAccess(x,y):null,powerBefore=next?this.powerBefore():null;
      const r=this.world.setRoad(x,y,next);
      if(!r.ok){C.phaserCity?.catalog?.notify?.(`⚠️ ${r.reason}`);return}
      this.haptic();
      this.world.select(x,y);
      if(r.changed){this.showNewRoadAccess(possible);this.showNewPower(powerBefore)}
      try{typeof persist==='function'&&persist(false)}catch{}
      C.events.emit('road:planned',{x,y,value:next});
    }
    render(){const active=this.active();if(!active)this.setBoundaryHint(false);this.fab?.classList.toggle('active',active);if(this.fab)this.fab.textContent=active?'✓ Road mode':'🛣️ Roads';this.hud?.classList.toggle('show',active);const s=this.world.cityAdjacencySummary?.()||{total:0,connected:0,clustered:0,roadCoverage:0};if(this.summary)this.summary.textContent=`Road access ${s.connected}/${s.total} · District clusters ${s.clustered} · ${Math.round((s.roadCoverage||0)*100)}% coverage`}
  }
  C.RoadPlannerUI=RoadPlannerUI;
})(window.Codeopolis);
