import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';const events=[];const C={events:{emit:(e,p)=>events.push([e,p]),on(){}},phaserCity:null};const context={window:{Codeopolis:C},document:undefined,setTimeout,Date};vm.createContext(context);vm.runInContext(fs.readFileSync('src/civilization/manual-construction-loop.js','utf8'),context);const state={xp:0,solved:[],history:[],buildings:['camp'],population:12,happiness:72,world:{tiles:{'5,3':{buildingId:'camp'},'1,4':{road:true}},stats:{roadsBuilt:1,buildingsPlaced:1}}};const world={world:state.world,placedBuildings:()=>Object.entries(state.world.tiles).filter(([,t])=>t.buildingId).map(([k,t])=>({id:t.buildingId,x:+k.split(',')[0],y:+k.split(',')[1]})),roadTiles:()=>Object.entries(state.world.tiles).filter(([,t])=>t.road).map(([k])=>({x:+k.split(',')[0],y:+k.split(',')[1]}))};assert.equal(C.ManualConstructionLoop.virgin(state),true);assert.equal(C.ManualConstructionLoop.clearStarter(state,world),true);assert.equal(state.population,0);assert.equal(Array.isArray(state.buildings),true);assert.equal(state.buildings.length,0);assert.equal(Object.keys(state.world.tiles).length,0);assert.equal(state.r4Construction.manualStart,true);state.r4Construction.pendingMission=true;assert.equal(C.ManualConstructionLoop.onResource(state),true);assert.equal(state.r4Construction.stage,'build');assert.equal(state.r4Construction.resourceEarned,true);assert.ok(events.some(([e])=>e==='r4:empty-land-ready'));const p6=fs.readFileSync('src/civilization/playable-settlement-bootstrap.js','utf8');assert.match(p6,/r4Construction\?\.manualStart/);const boot=fs.readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8');assert.match(boot,/R4_URL='src\/civilization\/manual-construction-loop\.js'/);assert.match(boot,/ManualConstructionLoop\.install\(state,world\)/);console.log('R4 manual SimCity construction loop: ok');

const eventPayload = {source:'judge',amount:9};
const earned = {r4Construction:{manualStart:true, pendingMission:true, stage:'solve'}, learningResources:{balances:{trade:9, materials:0}}};
const grants = [];
C.BuildingRegistry = {definition:(_world, id)=>({id})};
C.MultiResourceEconomy = {buildCost:({id})=>({money:100,resources:{materials:id==='park'?4:3,trade:2}})};
C.ConceptResources = {
  balances: data => ({...data.learningResources.balances}),
  award(data, request) {
    grants.push(request);
    const {resourceId, amount} = request.rewardOverride;
    data.learningResources.balances[resourceId] = (data.learningResources.balances[resourceId] || 0) + amount;
    // A nested resource event must not grant the kit a second time.
    C.ManualConstructionLoop.onResource(data,{source:request.source,amount},world);
    return {amount};
  },
};
assert.equal(C.ManualConstructionLoop.onResource(earned,eventPayload,world),true);
assert.equal(earned.learningResources.balances.materials,4,'the first real win must fund either starter choice');
assert.equal(earned.learningResources.balances.trade,9,'existing resources are not topped up unnecessarily');
assert.equal(grants.length,1);
assert.equal(C.ManualConstructionLoop.onResource(earned,eventPayload,world),false);
assert.equal(grants.length,1,'replayed reward must not grant a second kit');
const zero = {r4Construction:{manualStart:true,pendingMission:true,stage:'solve'},learningResources:{balances:{}}};
assert.equal(C.ManualConstructionLoop.onResource(zero,{source:'judge',amount:0},world),false);
assert.equal(zero.r4Construction.stage,'solve','zero resources cannot finish the first job');
