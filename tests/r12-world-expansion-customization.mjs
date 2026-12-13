import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const emitted=[];const C={events:{on(){},emit:(e,p)=>emitted.push([e,p])},AgeProgression:{current:s=>({level:s.eraLevel||1})},game:null};const ctx={window:{Codeopolis:C},Date,Math};ctx.window.window=ctx.window;vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/civilization/world-customization.js','utf8'),ctx);const W=C.WorldCustomization;
class FakeWorld{constructor(state){this.state=state;this.world={width:12,height:8,tiles:{'2,2':{buildingId:'house'}},camera:{},tool:{mode:'inspect'},stats:{}}}inside(x,y){return x>=0&&y>=0&&x<this.world.width&&y<this.world.height}tile(x,y){return this.world.tiles[`${x},${y}`]||null}anchorFor(x,y){return{x,y}}buildingDef(id){return{id,name:id}}canPlaceBuilding(){return{ok:true}}setRoad(){return{ok:true,changed:true}}placedBuildings(){return[{x:2,y:2,id:'house',def:{id:'house'},tile:this.tile(2,2)}]}beginCityEdit(){return true}commitCityEdit(){return true}ensureEditState(){return{tx:null}}}
const state={money:0,eraLevel:6,population:0,mastery:{kept:true},learningResources:{balances:{infrastructure:100}}},world=new FakeWorld(state);const mastery=JSON.stringify(state.mastery);assert.equal(W.install(state,world),true);assert.equal(world.customizationSummary().width,12);const ex=world.expandCity({free:true});assert.equal(ex.ok,true);assert.equal(world.world.width,16);assert.equal(world.world.height,11);assert.equal(world.tile(2,2).buildingId,'house');assert.equal(state.cityCustomization.expansionLevel,1);
assert.equal(world.setCustomTerrain(0,0,'water',{free:true}).ok,true);assert.equal(world.customTerrainAt(0,0),'water');assert.equal(world.placeDecoration(1,1,'tree',{free:true}).ok,true);assert.equal(world.decorationAt(1,1).id,'tree');assert.equal(world.canPlaceBuilding('house',1,1).ok,false);assert.equal(world.setRoad(1,1,true).ok,false);assert.ok(W.decorationBonus(state,world).happiness>0);assert.equal(world.removeDecoration(1,1).ok,true);assert.equal(world.decorationAt(1,1),null);assert.equal(world.setBuildingVisualStyle(2,2,'frontier').ok,true);assert.equal(world.buildingVisualStyle(2,2),'frontier');assert.equal(JSON.stringify(state.mastery),mastery);assert.ok(emitted.some(([e])=>e==='world:expanded'));assert.ok(emitted.some(([e])=>e==='customization:building-style'));
const adapter=fs.readFileSync('src/civilization/phaser/world-adapter.js','utf8'),svc=fs.readFileSync('src/civilization/phaser/service-visuals.js','utf8'),ui=fs.readFileSync('src/civilization/world-customization-ui.js','utf8'),vis=fs.readFileSync('src/civilization/phaser/world-customization-visuals.js','utf8'),pop=fs.readFileSync('src/civilization/population-simulation.js','utf8');assert.match(adapter,/customTerrainAt/);assert.match(adapter,/decorations:this\.decorations/);assert.match(adapter,/visualVariant/);assert.match(adapter,/customizationSummary/);assert.match(svc,/world-customization\.js/);assert.match(svc,/world-customization-ui\.js/);assert.match(svc,/world-customization-visuals\.js/);assert.match(ui,/Unlock .*×/);assert.match(ui,/Landscape/);assert.match(ui,/Decorations/);assert.match(ui,/Building style/);assert.match(vis,/heritage/);assert.match(vis,/frontier/);assert.match(pop,/beautification/);// The event must refresh the expanded layout before delegating camera framing.
const visualsOrder=[],visualEvents=new Map(),visualsTimers=[];
const scene={layout:{worldWidth:400,worldHeight:300},refresh(){
  this.layout={worldWidth:540,worldHeight:420};
  visualsOrder.push('refresh');
},syncCameraBounds(){visualsOrder.push(['frame',this.layout.worldWidth,this.layout.worldHeight]);}};
const visualRoot={PhaserCityScene:class{},phaserCity:{game:{scene:{getScene:()=>scene}}},events:{
  on:(name,handler)=>visualEvents.set(name,handler),emit:(name,data)=>{
    if(name==='r12:camera-bounds-updated')visualsOrder.push(['reported',data.width,data.height]);
  }
}};
vm.runInNewContext(vis,{window:{Codeopolis:visualRoot},setTimeout:fn=>visualsTimers.push(fn)});
// Install requires no rendered objects: model the renderer as absent during
// initialization, then attach the expanded City before its event arrives.
const city=visualRoot.phaserCity;
visualRoot.phaserCity=null;
assert.equal(visualRoot.WorldCustomizationVisuals.install(),true);
visualRoot.phaserCity=city;
visualEvents.get('world:expanded')();
assert.equal(visualsTimers.length,1);
visualsTimers[0]();
assert.deepEqual(visualsOrder,['refresh',['frame',540,420],['reported',540,420]]);
console.log('R12 world expansion and customization: ok');
