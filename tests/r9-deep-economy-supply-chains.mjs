import fs from'node:fs';import vm from'node:vm';import assert from'node:assert/strict';const ev=[];const C={events:{on(){},emit:(e,p)=>ev.push([e,p])},game:null},ctx={window:{Codeopolis:C},Date,setTimeout,clearTimeout};ctx.window.window=ctx.window;vm.createContext(ctx);for(const f of['src/progression/concept-resources.js','src/civilization/city-supply-model.js','src/civilization/city-supply-runtime.js','src/civilization/city-supply-chain.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);class W{constructor(s,ids=['foundry','market','observatory','lab','solar','transit']){this.state=s;this.items=ids.map((id,i)=>({x:i*2,y:1,id,def:{id,name:id},tile:{buildingId:id,footprint:{w:1,h:1}}}));this.roads=Array.from({length:ids.length*2+1},(_,x)=>({x,y:2}))}placedBuildings(){return this.items}roadTiles(){return this.roads}tile(x,y){const b=this.items.find(v=>v.x===x&&v.y===y);return b?.tile||(this.roads.some(r=>r.x===x&&r.y===y)?{road:true}:null)}neighbors(x,y){return[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([a,b])=>a>=0&&b>=0).map(([x,y])=>({x,y}))}anchorFor(x,y){return{x,y}}buildingDef(id){return{id,name:id}}buildingEffects(){return{population:10,energy:10,happiness:10,moneyRate:5,researchRate:5}}serviceProfile(){return{powerSupply:10,workerDemand:10,housingCapacity:10}}}const state={money:20,population:30,mastery:{hash:.8},interviewReadiness:{score:72},solved:['two-sum']};C.ConceptResources.ensure(state);const progress=JSON.stringify({mastery:state.mastery,readiness:state.interviewReadiness,solved:state.solved}),world=new W(state),r=C.CitySupplyRuntime.cycle(state,world);assert.equal(r.entry.running,6);assert.equal(state.learningResources.balances.compute,1);assert.equal(state.learningResources.balances.infrastructure,1);assert.equal(state.learningResources.balances.stability,2);assert.equal(state.money,19);assert.equal(JSON.stringify({mastery:state.mastery,readiness:state.interviewReadiness,solved:state.solved}),progress);assert.ok(ev.some(([e])=>e==='economy:resources-produced'));const s2={money:10,population:0};C.ConceptResources.ensure(s2);const w2=new W(s2,['market']);let st=C.CitySupplyModel.status(s2,w2,0,1);assert.equal(st.state,'shortage');assert.equal(st.multiplier,.62);w2.roads=[];st=C.CitySupplyModel.status(s2,w2,0,1);assert.equal(st.state,'disconnected');assert.equal(st.multiplier,.5);C.CitySupplyRuntime.setEnabled(s2,false);assert.equal(C.CitySupplyModel.status(s2,w2,0,1).state,'paused');C.CitySupplyRuntime.setEnabled(s2,true);w2.roads=[{x:0,y:2},{x:1,y:2}];C.ConceptResources.award(s2,{challenge:{title:'Two Sum',pattern:'hash map',difficulty:'Easy'}});assert.ok(s2.learningResources.balances.trade>0);assert.equal(C.CitySupplyChain.install(s2,w2),true);assert.equal(typeof w2.buildingSupplyStatus,'function');assert.ok(w2.buildingEffects(0,1).population<10);assert.ok(w2.serviceProfile(0,1).housingCapacity<10);const svc=fs.readFileSync('src/civilization/phaser/service-visuals.js','utf8'),ad=fs.readFileSync('src/civilization/phaser/world-adapter.js','utf8'),ui=fs.readFileSync('src/civilization/city-economy-ui.js','utf8'),vis=fs.readFileSync('src/civilization/phaser/supply-chain-visuals.js','utf8');for(const p of['city-supply-model.js','city-supply-runtime.js','city-supply-chain.js','city-economy-ui.js','supply-chain-visuals.js'])assert.match(svc,new RegExp(p.replace('.','\\.')));assert.match(ad,/buildingSupplyStatus/);assert.match(ad,/supplySummary/);assert.match(ui,/Arrays\/Strings/);assert.match(ui,/Pause production/);assert.match(vis,/economy:building-produced/);console.log('R9 deep economy and supply chains: ok');

// Economy's operating problems are actionable, but inspecting a row must
// select only the actual same placed building and never alter the economy.
vm.runInContext(fs.readFileSync('src/civilization/city-economy-ui.js','utf8'),ctx);
const sheet=Object.assign(Object.create(C.CityEconomyUI.prototype),{state:s2,world:w2,open:true,render(){},closePanel(){this.open=false}});
w2.items[0].tile.placedAt=50;
w2.world={tool:{mode:'inspect'},selected:null};
w2.select=(x,y)=>{w2.world.selected={x,y}};
const issue={id:'market',x:0,y:1,placedAt:50};
const beforeInspect=JSON.stringify(s2);
assert.equal(typeof sheet.inspectIssue,'function','economy sheet needs an exact-plot action');
assert.equal(sheet.inspectIssue({...issue,placedAt:51}),false,'old row must never select a replacement');
assert.equal(sheet.open,true);
assert.equal(w2.world.selected,null);
assert.equal(sheet.inspectIssue(issue),true);
assert.deepEqual(w2.world.selected,{x:0,y:1});
assert.equal(sheet.open,false);
assert.equal(JSON.stringify(s2),beforeInspect,'inspection must not earn, spend, or adjust production');
sheet.open=true;w2.world.tool={mode:'road'};
assert.equal(sheet.inspectIssue(issue),false,'row cannot interrupt road editing');
w2.world.tool={mode:'inspect'};
C.ConceptResources.award(s2,{challenge:{pattern:'array',district:'arrays',difficulty:'Easy'}});
assert.equal(C.CitySupplyModel.status(s2,w2,0,1).state,'running');
assert.equal(sheet.inspectIssue(issue),false,'resolved alert is no longer an actionable issue');
assert.equal(sheet.open,true);
const named=sheet.fmt({materials:2,trade:3});
assert.match(named,/2 Materials/);assert.match(named,/3 Trade/);
