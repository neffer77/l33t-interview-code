(function(C){
  'use strict';
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n};
  const text=(node,value)=>{if(node.textContent!==value)node.textContent=value};
  const key=r=>r.id+':'+r.x+','+r.y+':'+r.placedAt;
  class CityBuildingsUI{
    static model(world){
      return world.placedBuildings().map(b=>{
        const def=b.def||world.buildingDef(b.id)||{},job=world.constructionJobAt?.(b.x,b.y);
        // Pending sites aren't commissioned: don't report phantom service issues.
        const service=job?null:world.buildingServiceStatus?.(b.x,b.y);
        const supply=job?null:world.buildingSupplyStatus?.(b.x,b.y);
        const op=job?null:world.buildingOperationStatus?.(b.x,b.y);
        const issues=[],issueKinds=[],notes=[];
        const add=(kind,copy)=>{if(copy){issueKinds.push(kind);issues.push(copy)}};
        for(const issue of service?.issues||[])add('service',issue);
        if(supply?.state==='plot-paused')notes.push('Production paused');
        else if(supply?.state==='paused')notes.push('Economy paused');
        else if(supply?.state==='shortage')add('supply','Supplies short');
        else if(supply?.state==='budget')add('budget','Production budget short');
        // The actual recipe forecast only warns when it can run/wait;
        // deliberately paused and unfinished sites cannot waste output.
        const storage=C.CitySupplyModel?.outputStorageWarning?.(supply);
        if(storage)add('storage',storage.split('. Recipe may still')[0]);
        if(op?.operating&&op.needsAttention)add('repair',(op.status==='outage'?'Outage':'Maintenance')+' · '+Math.round(op.health)+'% condition');
        return {id:b.id,name:def.name||b.id,icon:def.icon||'🏗️',x:b.x,y:b.y,placedAt:b.tile.placedAt,
          level:world.buildingLevel?.(b.x,b.y)||1,status:job?.status||'complete',issues:[...new Set(issues)],issueKinds:[...new Set(issueKinds)],notes};
      }).sort((a,b)=>a.name.localeCompare(b.name)||a.y-b.y||a.x-b.x);
    }
    static attentionCaption(count){return count?{text:'🏘️ Buildings · '+count+'!',aria:'Buildings, '+count+(count===1?' needs attention':' need attention')}:{text:'🏘️ Buildings',aria:'Buildings'}}
    static filter(rows,filter){return rows.filter(r=>filter==='all'||filter==='construction'&&r.status!=='complete'||filter==='attention'&&r.status==='complete'&&r.issues.length||filter==='complete'&&r.status==='complete'||filter==='type:'+r.id)}
    static matches(world,row){const t=world.tile(row.x,row.y);return !!t&&t.buildingId===row.id&&t.placedAt===row.placedAt}
    constructor(host,world){this.host=host;this.world=world;this.rows=new Map();this.opened=false;this.install();this.bind();this.render()}
    install(){
      const style=el('style');style.textContent=`
        .city-buildings-fab{position:absolute;right:12px;bottom:214px;z-index:72;min-height:44px;border:1px solid #517480;border-radius:12px;background:#263e49;color:#f3f8f4;font:800 13px system-ui;padding:8px 12px;touch-action:manipulation}
        .city-buildings-fab[data-attention-count]:not([data-attention-count="0"]){color:#ffdc9d;border-color:#aa8450}
        .city-buildings-panel{position:absolute;left:8px;right:8px;top:var(--buildings-top,8px);max-height:min(560px,var(--buildings-height,calc(100% - 16px)));width:auto;z-index:151;display:flex;flex-direction:column;box-sizing:border-box;padding:10px;overflow:hidden;background:#111e27;border:1px solid #587582;border-radius:15px;color:#f1f8f3;font:14px/1.3 system-ui;box-shadow:0 10px 36px #000b}
        .city-buildings-panel[hidden]{display:none}
        .city-buildings-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none}
        .city-buildings-head h2{margin:0;font-size:18px}.city-buildings-summary{color:#c8d8df;font-size:13px}
        .city-buildings-panel button,.city-buildings-panel select{min-height:44px;min-width:44px;border:1px solid #587684;border-radius:9px;background:#294553;color:#fff;font:750 14px system-ui;touch-action:manipulation;padding:6px 10px}
        .city-buildings-panel button:focus-visible,.city-buildings-panel select:focus-visible{outline:2px solid #f5d48e;outline-offset:-2px}
        .city-buildings-filter{margin:7px 0;display:flex;align-items:center;gap:8px;flex:none}.city-buildings-filter select{min-width:0;flex:1}
        .city-buildings-body{min-height:0;overflow:auto;overscroll-behavior:contain;display:grid;gap:7px}
        .city-buildings-row{display:flex;align-items:center;gap:8px;text-align:left;width:100%;box-sizing:border-box}
        .city-buildings-art{flex:0 0 44px;height:44px;display:grid;place-items:center;font-size:22px;background:#172733;border-radius:6px;overflow:hidden}
        .city-buildings-art canvas{position:static!important;width:100%!important;height:100%!important;object-fit:contain;image-rendering:pixelated;pointer-events:none}
        .city-buildings-copy{min-width:0;flex:1;display:grid;gap:2px}.city-buildings-copy small{font-weight:500;color:#d1dce0;font-size:12px;overflow-wrap:anywhere}.city-buildings-copy .attention{color:#ffcf9b}
        .city-buildings-locate{color:#f8d98d;font-size:13px;flex:none}.city-buildings-empty{margin:5px 0;color:#c8d8df}
        .phaser-city-host:has(>.city-buildings-panel:not([hidden]))>.hud-dock,.phaser-city-host:has(>.city-buildings-panel:not([hidden]))>#p2ResourceHud,.phaser-city-host:has(>.city-buildings-panel:not([hidden]))>.r12-custom-fab{visibility:hidden}
        @media(min-width:900px){.city-buildings-panel{right:8px;left:auto;width:min(380px,calc(100% - 16px))}}
      `;document.head.append(style);
      this.fab=el('button','city-buildings-fab','🏘️ Buildings');this.fab.type='button';this.fab.id='cityBuildingsFab';this.fab.setAttribute('aria-expanded','false');this.fab.setAttribute('aria-controls','cityBuildingsPanel');this.fab.onclick=()=>this.open();this.host.append(this.fab);
      const p=this.panel=el('section','city-buildings-panel');p.id='cityBuildingsPanel';p.hidden=true;p.setAttribute('aria-labelledby','cityBuildingsHeading');
      const h=el('header','city-buildings-head'),caption=el('div'),heading=el('h2','','Buildings');heading.id='cityBuildingsHeading';this.summary=el('div','city-buildings-summary');caption.append(heading,this.summary);
      this.back=el('button','','Back');this.back.type='button';this.back.onclick=()=>this.close(true);h.append(caption,this.back);
      const filter=el('label','city-buildings-filter','Show');this.select=el('select');this.select.setAttribute('aria-label','Filter buildings');this.select.onchange=()=>{this.filterChosen=true;this.render()};filter.append(this.select);
      this.body=el('div','city-buildings-body');this.list=el('div');this.list.style.display='grid';this.list.style.gap='7px';this.empty=el('p','city-buildings-empty');this.build=el('button','','Open Build');this.build.type='button';this.build.onclick=()=>{this.close();C.phaserCity?.catalog?.open?.(null,{focusClose:true,opener:this.fab})};
      this.body.append(this.list,this.empty,this.build);p.append(h,filter,this.body);this.host.append(p);
      p.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();this.close(true)}});
      const fit=()=>this.fit();window.addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('resize',fit,{passive:true});window.visualViewport?.addEventListener('scroll',fit,{passive:true});if(window.ResizeObserver)new ResizeObserver(fit).observe(this.host);
    }
    fit(){
      if(!this.opened)return;
      const host=this.host.getBoundingClientRect(),v=window.visualViewport,top=Math.max(host.top,v?.offsetTop||0)+8,
        bottom=Math.min(host.bottom,(v?.offsetTop||0)+(v?.height||innerHeight),document.querySelector('#codeopolisIonicShell ion-tab-bar')?.getBoundingClientRect()?.top||innerHeight)-8;
      this.panel.style.setProperty('--buildings-top',Math.ceil(top-host.top)+'px');
      this.panel.style.setProperty('--buildings-height',Math.max(0,Math.floor(bottom-top))+'px');
    }
    bind(){
      // Relevant model events only; coalesce nested economy/service
      // notifications before projecting the same completed-building count.
      for(const evt of ['world:building-placed','world:building-unplaced','world:building-upgraded','world:building-demolished','world:city-restored','world:construction-queued','world:construction-started','world:construction-complete','world:construction-cancelled','world:road-changed','economy:updated','economy:cycle','economy:supply-chain-ready','economy:enabled','economy:plot-paused','learning:resource-earned','learning:resources-spent','economy:resources-produced','population:migrated','population:simulation-ready','building:operations-ready','building:operations-updated','world:building-repaired','r5:infrastructure-ready','zoning:changed','city-crisis:triggered','city-crisis:resolved'])C.events.on(evt,()=>this.schedule());
      C.events.on('civilization:phaser-ready',()=>this.schedule());
      C.events.on('world:selected',()=>this.close());C.events.on('world:tool',()=>{if(this.world.world.tool?.mode!=='inspect')this.close()});
    }
    schedule(){if(this.scheduled)return;this.scheduled=true;Promise.resolve().then(()=>{this.scheduled=false;this.render()})}
    open(){
      if(this.world.world.tool?.mode!=='inspect')return;
      const p=C.phaserCity;p?.manager?.close?.();p?.catalog?.close?.();p?.services?.close?.();p?.construction?.close?.();
      this.host.querySelector('.hud-dock-open .hud-dock-more')?.click();
      this.opened=true;this.defaultFilterPending=!this.filterChosen;this.panel.hidden=false;this.fab.setAttribute('aria-expanded','true');this.render();this.fit();this.back.focus({preventScroll:true});
    }
    close(restore=false){
      if(!this.opened)return;
      this.opened=false;this.panel.hidden=true;this.fab.setAttribute('aria-expanded','false');
      if(restore){const more=this.host.querySelector('.hud-dock-more');(more||this.fab)?.focus({preventScroll:true})}
    }
    locate(row){
      if(this.world.world.tool?.mode!=='inspect'||!CityBuildingsUI.matches(this.world,row)){this.render();return false}
      if(this.select?.value==='attention'&&!CityBuildingsUI.filter(CityBuildingsUI.model(this.world),'attention').some(r=>key(r)===key(row))){this.render();return false}
      this.close();this.world.select(row.x,row.y);C.get?.('Phase44MobileCamera')?.focusSelection?.();return true;
    }
    makeRow(row){
      const b=el('button','city-buildings-row'),art=el('span','city-buildings-art'),copy=el('span','city-buildings-copy'),name=el('strong'),meta=el('small'),status=el('small'),loc=el('span','city-buildings-locate','Locate');
      art.setAttribute('aria-hidden','true');b.type='button';copy.append(name,meta,status);b.append(art,copy,loc);
      const item={b,art,name,meta,status,row};b.onclick=()=>this.locate(item.row);return item;
    }
    updateRow(item,row){
      item.row=row;const {b,art,name,meta,status}=item;
      b.dataset.buildingId=row.id;b.dataset.x=row.x;b.dataset.y=row.y;b.dataset.placedAt=row.placedAt;b.dataset.status=row.status;b.dataset.attentionKinds=row.issueKinds.join(' ');
      b.setAttribute('aria-label',`Locate ${row.name} at plot ${row.x}, ${row.y}`);
      text(name,row.name);text(meta,`Tier ${row.level} · Plot ${row.x}, ${row.y}`);
      const details=[...row.issues,...row.notes];
      const description=row.status==='active'?'Building':row.status==='queued'?'Waiting for builder':details.length?'Complete · '+details.join(' · '):'Complete · no service issues reported';
      text(status,description);status.classList.toggle('attention',row.issues.length>0);
      b.setAttribute('aria-description',description);
      const artKey=row.id+':'+row.level;
      if(art.dataset.key!==artKey){
        art.dataset.key=artKey;
        const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity'),visuals=C.BuildingTierVisuals,frame=scene&&visuals?.ownFrame?.(scene,{id:row.id,level:row.level},'complete'),canvas=frame&&visuals.atlasPreview?.(scene,frame);
        art.replaceChildren(canvas||document.createTextNode(row.icon));if(canvas)canvas.dataset.directoryFrame=frame;
      }
    }
    render(){
      if(this.rendering)return;
      this.rendering=true;
      try{
        const all=CityBuildingsUI.model(this.world),attention=CityBuildingsUI.filter(all,'attention').length;
        if(this.fab.dataset.attentionCount!==String(attention)){
          this.fab.dataset.attentionCount=String(attention);
          const caption=CityBuildingsUI.attentionCaption(attention);
          // Keep the compact dock label out of the native Customize FAB's
          // lane on short phones; expose identical full meaning to AT.
          text(this.fab,caption.text);
          this.fab.setAttribute('aria-label',caption.aria);
          this.fab.classList.toggle('warn',attention>0);
        }
        if(!this.opened)return;
        const types=[...new Map(all.map(r=>[r.id,r.name]))];
        const opts=[['all','All buildings'],['construction','Under construction'],['complete','Completed'],['attention','Needs attention'],...types.map(([id,name])=>['type:'+id,name])];
        const signature=JSON.stringify(opts);
        if(this.optionSignature!==signature){const prior=this.select.value;this.select.replaceChildren(...opts.map(([v,n])=>{const o=el('option','',n);o.value=v;return o}));this.select.value=opts.some(([v])=>v===prior)?prior:'all';this.optionSignature=signature}
        const option=[...this.select.options].find(o=>o.value==='attention');if(option)text(option,'Needs attention ('+attention+')');
        if(this.defaultFilterPending){this.select.value=attention?'attention':'all';this.defaultFilterPending=false}
        const rows=CityBuildingsUI.filter(all,this.select.value);
        text(this.summary,`${rows.length} of ${all.length} placed`);
        const keys=new Set(rows.map(key));for(const [k,r] of this.rows)if(!keys.has(k)){r.b.remove();this.rows.delete(k)}
        rows.forEach((row,i)=>{const k=key(row);let item=this.rows.get(k);if(!item){item=this.makeRow(row);this.rows.set(k,item)}this.updateRow(item,row);if(this.list.children[i]!==item.b)this.list.insertBefore(item.b,this.list.children[i]||null)});
        this.empty.hidden=rows.length>0;this.build.hidden=all.length>0;text(this.empty,all.length?'No matching buildings.':'No buildings placed yet. Open Build to explore.');
      }finally{this.rendering=false}
    }
  }
  C.CityBuildingsUI=CityBuildingsUI;
})(window.Codeopolis);
