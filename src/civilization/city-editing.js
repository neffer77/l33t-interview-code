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
      if(row?.buildingId===move.id){operations.buildings[newKey]=row;delete operations.buildings[oldKey]}
      const repair=operations?.pendingRepair;
      if(repair?.key===oldKey&&repair.buildingId===move.id){repair.key=newKey;transfer(repair)}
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
    function commitMove(system,move,x,y){
      const verdict=moveVerdict(system,move,x,y);
      if(!verdict.ok)return verdict;
      const source=clone(sourceTile(system,move)),from=move.from,fp=verdict.footprint;
      for(let dy=0;dy<fp.h;dy++)for(let dx=0;dx<fp.w;dx++)delete system.world.tiles[C.util.key(from.x+dx,from.y+dy)];
      const anchor=C.util.key(x,y);
      for(const c of verdict.cells)system.world.tiles[C.util.key(c.x,c.y)]=c.anchor?source:{road:false,occupiedBy:anchor};
      moveReferences(system.state,move,x,y);
      system.world.selected={x,y};system.world.relocation=null;
      system.world.stats.buildingsMoved++;
      rawSetTool.call(system,'inspect');
      C.events.emit('world:building-relocated',{...move,x,y,level:source.level||1,specialization:source.specialization||null});
      C.events.emit('world:city-restored',{label:'Move building'});
      C.events.emit('world:selected',system.world.selected);
      return{ok:true,footprint:fp,relocated:true};
    }

    p.captureEditSnapshot=function(label='City edit'){
      return{label,world:clone(this.world),money:Number(this.state?.money)||0,buildings:clone(this.state?.buildings||[])};
    };
    p.restoreEditSnapshot=function(s){if(!s)return false;const e=this.ensureEditState();e.restoring=true;try{const restored=clone(s.world);for(const k of Object.keys(this.world))delete this.world[k];Object.assign(this.world,restored);this.state.world=this.world;this.state.money=s.money;this.state.buildings=clone(s.buildings);this.normalize(this.world);C.events.emit('world:city-restored',{label:s.label});C.events.emit('world:selected',this.world.selected);return true}finally{e.restoring=false}};
    p.pushUndo=function(s){if(!s)return;const e=this.ensureEditState();e.undo.push(s);if(e.undo.length>20)e.undo.shift();C.events.emit('world:undo-state',{available:true,label:s.label})};
    p.beginCityEdit=function(label){const e=this.ensureEditState();if(e.tx)return false;e.tx=this.captureEditSnapshot(label);return true};
    p.commitCityEdit=function(){const e=this.ensureEditState();if(!e.tx)return false;this.pushUndo(e.tx);e.tx=null;return true};
    p.cancelCityEdit=function(){const e=this.ensureEditState(),s=e.tx;e.tx=null;return s?this.restoreEditSnapshot(s):false};
    p.undoCityEdit=function(){
      const e=this.ensureEditState();if(e.relocation){this.cancelRelocation();return{ok:true,label:'Move cancelled'}}
      if(e.tx)this.cancelCityEdit();
      const s=e.undo.pop();if(!s)return{ok:false,reason:'Nothing to undo'};
      if(s.relocation){
        const {to,...move}=s.relocation,r=commitMove(this,move,to.x,to.y);
        if(!r.ok){e.undo.push(s);return r}
        C.events.emit('world:undo-state',{available:e.undo.length>0,label:e.undo.at(-1)?.label||null});
        return{ok:true,label:s.label};
      }
      // Road undo restores tiles, not the brush or camera the player left.
      // Clear the edited selection so inspect mode does not open the catalog.
      const snapshot=s.world.tool?.mode==='road'
        ? {...s,world:{...s.world,tool:this.world.tool,camera:this.world.camera,selected:null}} : s;
      this.restoreEditSnapshot(snapshot);
      C.events.emit('world:undo-state',{available:e.undo.length>0,label:e.undo.at(-1)?.label||null});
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
      const r=rawPlace.call(this,id,x,y,opts);if(auto){if(r?.ok)this.commitCityEdit();else e.tx=null}return r;
    };
    p.setRoad=function(x,y,value=true){const e=this.ensureEditState(),auto=!e.restoring&&!e.tx;if(auto)this.beginCityEdit(value?'Build road':'Remove road');const r=rawRoad.call(this,x,y,value);if(auto){if(r?.ok&&r.changed)this.commitCityEdit();else e.tx=null}return r};
    if(rawDemolish)p.demolishBuilding=function(x,y,opts={}){const e=this.ensureEditState(),auto=!e.restoring&&!e.tx;if(auto){const a=this.anchorFor?.(x,y)||{x,y},id=this.tile(a.x,a.y)?.buildingId,name=id&&this.buildingDef(id)?.name;this.beginCityEdit(name?'Demolish '+name:'Demolish building')}const r=rawDemolish.call(this,x,y,opts);if(auto){if(r?.ok)this.commitCityEdit();else e.tx=null}return r};
    return true;
  }
  C.register('CityEditing',{install});
})(window.Codeopolis);
