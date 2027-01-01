(function(C){
  'use strict';
  const clone=v=>JSON.parse(JSON.stringify(v));
  function install(){
    const World=C.get?.('WorldSystem');if(!World||World.prototype.__p1iEditingInstalled)return false;
    const p=World.prototype;p.__p1iEditingInstalled=true;
    const rawPlace=p.placeBuilding,rawCanPlace=p.canPlaceBuilding,rawSetTool=p.setTool,rawRoad=p.setRoad,rawDemolish=p.demolishBuilding;
    p.ensureEditState=function(){
      const edit=this.__cityEdit||(this.__cityEdit={undo:[],tx:null,restoring:false});
      if(!Object.getOwnPropertyDescriptor(edit,'relocation'))Object.defineProperty(edit,'relocation',{get:()=>this.world.relocation,set:value=>{this.world.relocation=value}});
      return edit;
    };
    function sourceTile(system,move){
      const t=move?.from&&system.tile(move.from.x,move.from.y);
      return t?.buildingId===move?.id&&t?.placedAt===move?.placedAt?t:null;
    }
    // Coordinates belong to live receipts, not to the building's identity.
    // Transfer only records proven to refer to this particular instance.
    function moveReferences(state,move,x,y){
      const from=move.from,oldKey=C.util.key(from.x,from.y),newKey=C.util.key(x,y);
      if(oldKey===newKey)return;
      const exact=(r,id)=>r&&r.x===from.x&&r.y===from.y&&id===move.id&&r.placedAt===move.placedAt;
      const transfer=r=>{r.x=x;r.y=y};
      for(const key of ['neighborhoodJob','neighborhoodDraft','neighborhoodCompletion']){
        const r=state.r4Construction?.[key];if(exact(r,r?.buildingId))transfer(r);
      }
      const campaign=state.interviewCityCampaign;
      for(const r of new Set([campaign?.active,campaign?.lastCompleted,...(campaign?.history||[])])){
        if(!exact(r?.origin,r?.origin?.id))continue;
        const old=r.need?.origin;
        if(old&&old.x===from.x&&old.y===from.y&&old.id===move.id)transfer(old);
        transfer(r.origin);
      }
      const operations=state.buildingOperations,row=operations?.buildings?.[oldKey];
      if(row?.buildingId===move.id&&(row.placedAt==null||row.placedAt===move.placedAt)){operations.buildings[newKey]=row;delete operations.buildings[oldKey]}
      const repair=operations?.pendingRepair;
      if(repair?.key===oldKey&&repair.buildingId===move.id&&(repair.placedAt==null||repair.placedAt===move.placedAt)){repair.key=newKey;transfer(repair)}
      const styles=state.cityCustomization?.buildingStyles;
      if(styles&&Object.hasOwn(styles,oldKey)){styles[newKey]=styles[oldKey];delete styles[oldKey]}
    }
    function moveVerdict(system,move,x,y){
      const source=sourceTile(system,move);
      if(!source)return{ok:false,reason:'The original building changed. Cancel and try again.'};
      const fp=source.footprint||{w:1,h:1},def=C.BuildingRegistry.definition(system,move.id);
      const cells=C.BuildingRegistry.cells({...def,footprint:fp},x,y);
      const oldKey=C.util.key(move.from.x,move.from.y);
      for(const c of cells){
        if(!system.inside(c.x,c.y))return{ok:false,reason:`${def.name} needs ${fp.w}×${fp.h} open tiles`};
        const t=system.tile(c.x,c.y),own=C.util.key(c.x,c.y)===oldKey||t?.occupiedBy===oldKey;
        if(!own&&(t?.buildingId||t?.occupiedBy))return{ok:false,reason:'Another building occupies part of this footprint'};
        if(t?.road)return{ok:false,reason:'A road crosses this building footprint'};
        if(!own&&system.decorationAt?.(c.x,c.y))return{ok:false,reason:'Remove the decoration before building here'};
      }
      return{ok:true,footprint:fp,cells,def};
    }
    // Shared exact relocation of tile data and plot-bound references. This
    // helper deliberately does not select, spend, emit, persist or push Undo.
    function relocateTiles(system,move,x,y,verdict){
      const source=clone(sourceTile(system,move)),from=move.from,fp=verdict.footprint;
      for(let dy=0;dy<fp.h;dy++)for(let dx=0;dx<fp.w;dx++)delete system.world.tiles[C.util.key(from.x+dx,from.y+dy)];
      const anchor=C.util.key(x,y);
      for(const c of verdict.cells)system.world.tiles[C.util.key(c.x,c.y)]=c.anchor?source:{road:false,occupiedBy:anchor};
      moveReferences(system.state,move,x,y);
      return source;
    }
    function commitMove(system,move,x,y){
      const verdict=moveVerdict(system,move,x,y);
      if(!verdict.ok)return verdict;
      const source=relocateTiles(system,move,x,y,verdict),fp=verdict.footprint;
      system.world.selected={x,y};system.world.relocation=null;
      system.world.stats.buildingsMoved++;
      rawSetTool.call(system,'inspect');
      C.events.emit('world:building-relocated',{...move,x,y,level:source.level||1,specialization:source.specialization||null});
      C.events.emit('world:city-restored',{label:'Move building'});
      C.events.emit('world:selected',system.world.selected);
      return{ok:true,footprint:fp,relocated:true};
    }

    const roadLabels=new Set(['Build road','Remove road','Paint road stroke','Erase road stroke']);
    const protectedReason='New city progress kept; earlier edit can no longer be undone safely.';
    const refundReason='Demolition refunds kept; this edit cannot be undone safely.';
    const canonical=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
    function snapshotFence(system){
      const {camera,tool,selected,dayPhase,audioMuted,relocation,stats,...structure}=system.world;
      const state=system.state;
      // Ignore empty road-only cells left by setRoad(false), and exclude
      // presentation/time. Every other world field is a conservative guard.
      structure.tiles=Object.fromEntries(Object.entries(structure.tiles||{}).filter(([,t])=>t?.road||Object.keys(t||{}).some(k=>k!=='road')));
      return canonical({structure,buildings:state.buildings||[],solved:state.solved||[],
        solves:state.codingRewards?.solves||0,neighborhood:state.r4Construction?.neighborhoodCompletion||null,
        campaign:state.interviewCityCampaign?.lastCompleted||null});
    }
    function earnedFence(system){
      const st=system.state;
      return canonical({buildings:st.buildings||[],solved:st.solved||[],solves:st.codingRewards?.solves||0,
        neighborhood:st.r4Construction?.neighborhoodCompletion||null,campaign:st.interviewCityCampaign?.lastCompleted||null});
    }
    function placementMatches(system,s){
      const p=s.placement,t=system.tile(p.x,p.y);
      return earnedFence(system)===s.earned&&t?.buildingId===p.id&&t.placedAt===p.placedAt
        &&(t.level||1)===p.level&&(t.specialization||null)===p.specialization;
    }
    function inversePlacement(system,s){
      if(!placementMatches(system,s))return false;
      const p=s.placement,e=system.ensureEditState(),world=system.world;
      e.restoring=true;
      try{
        const moves=Number(world.stats.buildingsMoved)||0;
        const result=system.constructionJobAt?.(p.x,p.y)?system.cancelConstruction?.(p.x,p.y):system.unplaceBuilding(p.x,p.y);
        if(!result?.ok)return false;
        // Undo only the placement, not ownership/payment, the task ledger,
        // construction progress of others, or passive production.
        world.stats.buildingsPlaced=Math.max(system.placedBuildings().length,(Number(world.stats.buildingsPlaced)||0)-1);
        world.stats.buildingsMoved=moves;
        C.events.emit('world:city-restored',{label:s.label});
        C.events.emit('world:selected',world.selected);
        return true;
      }finally{e.restoring=false}
    }
    function roadMatches(system,s){
      return s.roadChanges.every(c=>{
        const t=system.tile(c.x,c.y);
        return system.inside(c.x,c.y)&&!t?.buildingId&&!t?.occupiedBy&&!!t?.road===c.after
          &&(!c.before||!system.decorationAt?.(c.x,c.y));
      });
    }
    function inverseRoad(system,s){
      if(!roadMatches(system,s))return false;
      const e=system.ensureEditState();e.restoring=true;
      try{
        let built=0;
        for(const c of s.roadChanges){
          const key=C.util.key(c.x,c.y),t=system.world.tiles[key];
          if(c.before)(t||system.ensureTile(c.x,c.y)).road=true;
          else if(t){t.road=false;if(!c.hadTile&&Object.keys(t).every(k=>k==='road'))delete system.world.tiles[key]}
          if(!c.before&&c.after)built++;
        }
        system.world.stats.roadsBuilt=Math.max(system.roadTiles().length,(Number(system.world.stats.roadsBuilt)||0)-built);
        system.world.selected=null;
        C.events.emit('world:city-restored',{label:s.label});
        C.events.emit('world:selected',system.world.selected);
        return true;
      }finally{e.restoring=false}
    }
    p.captureEditSnapshot=function(label='City edit'){
      return{label,world:clone(this.world),money:Number(this.state?.money)||0,buildings:clone(this.state?.buildings||[])};
    };
    p.restoreEditSnapshot=function(s){
      if(!s)return false;const e=this.ensureEditState();e.restoring=true;
      try{
        const restored=clone(s.world),current=this.world;
        for(const k of ['camera','dayPhase','audioMuted'])restored[k]=current[k];
        restored.stats={...current.stats};
        for(const [k,n] of Object.entries(s.statDelta||{}))restored.stats[k]=Math.max(0,(Number(restored.stats[k])||0)-n);
        for(const k of Object.keys(current))delete current[k];
        Object.assign(current,restored);this.state.world=current;
        // Placement does not debit here: the already-paid inventory is
        // retained. Never restore an absolute historical wallet.
        if(s.refund&&this.state.money===s.money+s.refund)this.state.money-=s.refund;
        this.state.buildings=clone(s.buildings);this.normalize(current);
        C.events.emit('world:city-restored',{label:s.label});C.events.emit('world:selected',current.selected);return true;
      }finally{e.restoring=false}
    };
    function discardBroad(system,reason){
      const e=system.ensureEditState();e.undo=e.undo.filter(s=>s.roadChanges||s.relocation);
      e.notice=reason;C.events.emit('world:undo-state',{available:e.undo.length>0,label:e.undo.at(-1)?.label||null,reason});
    }
    p.nextUndoEdit=function(){
      const e=this.ensureEditState();
      if(e.tx||e.restoring)return e.undo.at(-1);
      while(e.undo.length){
        const s=e.undo.at(-1);
        const valid=s.roadChanges?roadMatches(this,s):s.placement?placementMatches(this,s):s.relocation?moveVerdict(this,s.relocation,s.relocation.to.x,s.relocation.to.y).ok:
          s.fence===snapshotFence(this)&&(!s.refund||this.state.money===s.money||this.state.money===s.money+s.refund);
        if(valid)return s;
        e.undo.pop();e.notice=protectedReason;
      }
      return null;
    };
    p.pushUndo=function(s){if(!s)return;const e=this.ensureEditState();e.notice=null;e.undo.push(s);if(e.undo.length>20)e.undo.shift();C.events.emit('world:undo-state',{available:true,label:s.label})};
    p.beginCityEdit=function(label){const e=this.ensureEditState();if(e.tx)return false;e.tx=roadLabels.has(label)?{label,roadChanges:[]}:this.captureEditSnapshot(label);return true};
    p.commitCityEdit=function(){
      const e=this.ensureEditState(),s=e.tx;if(!s)return false;
      e.tx=null;
      if(!s.roadChanges){s.fence=snapshotFence(this);s.statDelta=Object.fromEntries(Object.entries(this.world.stats||{}).filter(([,v])=>Number.isFinite(v)).map(([k,v])=>[k,v-(Number(s.world.stats?.[k])||0)]))}
      if(!s.roadChanges||s.roadChanges.length)this.pushUndo(s);
      return true;
    };
    p.cancelCityEdit=function(){
      const e=this.ensureEditState(),s=e.tx;e.tx=null;
      if(!s)return false;
      if(s.roadChanges){
        if(inverseRoad(this,s))return true;
        e.notice=protectedReason;C.events.emit('world:undo-state',{available:!!this.nextUndoEdit(),reason:e.notice});return false;
      }
      // Only explicit road strokes are cancellable edits. Other snapshots
      // cannot roll back unknown changes made since their capture.
      e.notice=protectedReason;return false;
    };
    p.undoCityEdit=function(){
      const e=this.ensureEditState();if(e.relocation){this.cancelRelocation();return{ok:true,label:'Move cancelled'}}
      if(e.tx)this.cancelCityEdit();
      const s=this.nextUndoEdit();if(!s)return{ok:false,reason:e.notice||'Nothing to undo'};
      e.undo.pop();
      let ok=false;
      if(s.roadChanges)ok=inverseRoad(this,s);
      else if(s.placement)ok=inversePlacement(this,s);
      else if(s.relocation){const {to,...move}=s.relocation;ok=commitMove(this,move,to.x,to.y).ok}
      else ok=this.restoreEditSnapshot(s);
      if(!ok){e.notice=protectedReason;return{ok:false,reason:e.notice}}
      C.events.emit('world:undo-state',{available:!!this.nextUndoEdit(),label:e.undo.at(-1)?.label||null});
      return{ok:true,label:s.label};
    };
    p.beginRelocation=function(x,y){
      const e=this.ensureEditState();if(e.relocation||e.tx)return{ok:false,reason:'Finish the current city edit first'};
      const a=this.anchorFor?.(x,y)||{x,y},t=this.tile(a.x,a.y);
      if(!t?.buildingId||t.buildingId==='camp')return{ok:false,reason:'This building cannot be moved'};
      if(this.constructionJobAt?.(a.x,a.y))return{ok:false,reason:'Finish construction before moving'};
      const move={id:t.buildingId,from:{x:a.x,y:a.y},placedAt:t.placedAt};
      e.relocation=move;this.setTool('building',move.id);C.events.emit('world:relocation-started',move);return{ok:true,...move};
    };
    p.previewRelocationImpact=function(id,x,y){
      if(!this.state||!this.world.relocation||!this.infrastructureNetwork)return null;
      const w=Object.create(Object.getPrototypeOf(this));
      const {state,model}=structuredClone({state:this.state,model:this.world});
      w.world=state.world=model;w.state=w.previewEffectState=state;
      // Preview readers can normalize their copy, but construction must
      // not advance or broadcast a genuine completion from a dry forecast.
      w.updateConstruction=()=>false;
      if(C.WorldCustomization?.decorationAt)w.decorationAt=(x,y)=>C.WorldCustomization.decorationAt(state,x,y);
      const move=model.relocation,source=sourceTile(w,move);
      if(model.tool?.mode!=='building'||model.tool.buildingId!==id||id!==move.id||!source||!Number.isFinite(move.placedAt)||w.constructionJobAt?.(move.from.x,move.from.y))return null;
      const verdict=moveVerdict(w,move,x,y);
      if(!verdict.ok)return null;
      // A stale repair record contributes no service effect; don't let a
      // cloned operation normalization render the live repair editor.
      const repair=state.buildingOperations?.pendingRepair,t=repair&&w.tile(repair.x,repair.y);
      if(repair&&(!Number.isFinite(repair.placedAt)||t?.buildingId!==repair.buildingId||t?.placedAt!==repair.placedAt||repair.key!==C.util.key(repair.x,repair.y)))state.buildingOperations.pendingRepair=null;
      const at=(net,a)=>net.buildings.find(b=>b.x===a.x&&b.y===a.y&&b.id===id);
      const site=b=>({roadConnected:!!b.roadConnected,powerConnected:!!b.powerConnected,powerRatio:b.powerRatio,
        powerSupply:b.profile?.powerSupply||0,powerDemand:b.profile?.powerDemand||0});
      const before=w.infrastructureNetwork(),old=at(before,move.from);
      if(!old?.profile)return null;
      // Read exact identities before changing anchors. Other consumers are
      // compared by the same lot; pending sites are not operating consumers.
      const other=new Map(before.buildings.filter(b=>b!==old&&!w.constructionJobAt?.(b.x,b.y))
        .map(b=>[C.util.key(b.x,b.y),{...b,placedAt:w.tile(b.x,b.y)?.placedAt}]));
      relocateTiles(w,move,x,y,verdict);
      model.relocation=null;
      const after=w.infrastructureNetwork(),next=at(after,{x,y});
      if(!next?.profile)return null;
      const lostPower=[],gainedPower=[];
      for(const b of after.buildings){
        if(b===next||!(b.profile?.powerDemand>0))continue;
        const prior=other.get(C.util.key(b.x,b.y));
        if(!prior||prior.id!==b.id||prior.placedAt!==w.tile(b.x,b.y)?.placedAt||prior.powerConnected===b.powerConnected)continue;
        const lot={id:b.id,name:w.buildingDef(b.id)?.name||b.id,x:b.x,y:b.y,placedAt:prior.placedAt};
        (b.powerConnected?gainedPower:lostPower).push(lot);
      }
      return {kind:'move',id,x,y,from:{...move.from},placedAt:move.placedAt,level:source.level||1,specialization:source.specialization||null,
        cells:verdict.cells.map(c=>({x:c.x,y:c.y})),before:site(old),after:site(next),
        gridSupplyDelta:after.powerSupply-before.powerSupply,lostPower,gainedPower};
    };
    p.finishRelocation=function(){return false}; // Move commits atomically in placeBuilding.
    p.cancelRelocation=function(){
      const e=this.ensureEditState(),info=e.relocation;if(!info)return false;
      e.relocation=null;rawSetTool.call(this,'inspect');C.events.emit('world:relocation-cancelled',info);return true;
    };
    p.setTool=function(mode,id=null){
      const move=this.ensureEditState().relocation;
      if(move&&(mode!=='building'||id!==move.id))this.cancelRelocation();
      return rawSetTool.call(this,mode,id);
    };
    p.canPlaceBuilding=function(id,x,y){
      const move=this.ensureEditState().relocation;
      return move?(id===move.id?moveVerdict(this,move,x,y):{ok:false,reason:'Finish the current move first'}):rawCanPlace.call(this,id,x,y);
    };
    p.placeBuilding=function(id,x,y,opts={}){
      const e=this.ensureEditState(),move=e.relocation;
      if(opts.relocation===true){
        if(!move)return{ok:false,reason:'No move is active'};
        if(id!==move.id)return{ok:false,reason:'Finish the current move first'};
        const verdict=this.canPlaceBuilding(id,x,y);if(!verdict.ok)return verdict;
        const r=commitMove(this,move,x,y);if(!r.ok)return r;
        if(x!==move.from.x||y!==move.from.y)this.pushUndo({label:`Move ${this.buildingDef(id)?.name||id}`,
          relocation:{id,placedAt:move.placedAt,from:{x,y},to:move.from}});
        C.events.emit('world:relocation-finished',{...move,x,y});return r;
      }
      // A coding reward may place a building while the player is on another
      // tab. It must not confirm a move; cancel the harmless preview instead.
      if(move)this.cancelRelocation();
      const auto=!e.restoring&&!e.tx;if(auto)this.beginCityEdit(`Place ${this.buildingDef(id)?.name||id}`);

      const r=rawPlace.call(this,id,x,y,opts);
      if(auto){
        if(r?.ok){const t=this.tile(x,y);e.tx.placement={x,y,id,placedAt:t?.placedAt,level:t?.level||1,specialization:t?.specialization||null};e.tx.earned=earnedFence(this);this.commitCityEdit()}
        else e.tx=null;
      }
      return r;
    };
    p.setRoad=function(x,y,value=true){
      const e=this.ensureEditState(),auto=!e.restoring&&!e.tx;
      if(auto)this.beginCityEdit(value?'Build road':'Remove road');
      const t=this.tile(x,y),before=!!t?.road,hadTile=!!t;
      const r=rawRoad.call(this,x,y,value);
      if(r?.ok&&r.changed&&e.tx?.roadChanges){
        const after=!!this.tile(x,y)?.road,prior=e.tx.roadChanges.find(c=>c.x===x&&c.y===y);
        if(prior){prior.after=after;if(prior.before===after)e.tx.roadChanges.splice(e.tx.roadChanges.indexOf(prior),1)}
        else e.tx.roadChanges.push({x,y,before,after,hadTile});
      }
      if(auto){if(r?.ok&&r.changed)this.commitCityEdit();else e.tx=null}
      return r;
    };
    if(rawDemolish)p.demolishBuilding=function(x,y,opts={}){
      const e=this.ensureEditState(),auto=!e.restoring&&!e.tx;
      if(auto){const a=this.anchorFor?.(x,y)||{x,y},id=this.tile(a.x,a.y)?.buildingId,name=id&&this.buildingDef(id)?.name;this.beginCityEdit(name?'Demolish '+name:'Demolish building')}
      const r=rawDemolish.call(this,x,y,opts);
      if(auto){
        if(!r?.ok)e.tx=null;
        else if(Object.values(r.resourceRefund||{}).some(v=>Number(v)>0)){
          // A resource refund is a real ledger transaction. The old world
          // snapshot cannot reverse it, and restoring the building would
          // permit farming another refund. Keep earned balances instead.
          e.tx=null;r.undoAvailable=false;discardBroad(this,refundReason);
        }else{e.tx.refund=Number(r.refund)||0;this.commitCityEdit()}
      }
      return r;
    };
    return true;
  }
  C.register('CityEditing',{install});
})(window.Codeopolis);
