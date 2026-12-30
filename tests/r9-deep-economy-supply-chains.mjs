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

// The Economy sheet can launch the same verified supply job directly
// without a redundant forced inspection or changing plot on stale offers.
assert.equal(typeof sheet.startSupplyIssue,'function','Economy needs its own explicit matching supply job action');
const originalCampaign=C.InterviewCityCampaign,launches=[];
C.ConceptResources.spend(s2,{materials:C.ConceptResources.balances(s2).materials},'fixture:empty');
const candidate={id:'array-fresh',title:'One Pass',diff:'Easy'};
const need={kind:'supply',supplyState:'shortage',resource:'materials',origin:issue};
let suggested=candidate,jobBlocked=false;
C.InterviewCityCampaign={
 plotSupplyOffer(s,w,origin){return C.CitySupplyModel.status(s,w,origin.x,origin.y)?.state==='shortage'&&origin.placedAt===w.tile(origin.x,origin.y)?.placedAt
   ?{origin,resource:'materials',missing:{materials:2},need,challenge:jobBlocked?null:suggested,blockedByActive:jobBlocked}:null},
 start(s,w,n,options){launches.push({need:n,options});return{ok:true}}
};
w2.world.selected=null;sheet.open=true;
assert.equal(sheet.supplyOffer(issue).challenge.id,candidate.id);
assert.equal(sheet.startSupplyIssue({...issue,placedAt:51},candidate.id),false,'stale replacement must not launch');
assert.equal(sheet.startSupplyIssue(issue,'different-problem'),false,'changed displayed recommendation cannot silently start another');
w2.world.tool={mode:'road'};
assert.equal(sheet.startSupplyIssue(issue,candidate.id),false,'road editor owns current interaction');
w2.world.tool={mode:'inspect'};jobBlocked=true;
assert.equal(sheet.startSupplyIssue(issue,candidate.id),false,'an active unrelated job must not be overridden');
jobBlocked=false;
assert.equal(launches.length,0);assert.equal(w2.world.selected,null);assert.equal(sheet.open,true);
const beforeDirect=JSON.stringify(s2);
assert.equal(sheet.startSupplyIssue(issue,candidate.id),true);
assert.equal(launches.length,1);assert.equal(launches[0].need,need);assert.equal(launches[0].options.expectedChallengeId,candidate.id);
assert.equal(sheet.open,false);assert.equal(w2.world.selected,null,'no forced map selection before validated campaign launch');
assert.equal(JSON.stringify(s2),beforeDirect,'no quote debit or reward at launch');
sheet.open=true;C.ConceptResources.award(s2,{challenge:{pattern:'array',district:'arrays',difficulty:'Easy'}});
assert.equal(sheet.supplyOffer(issue),null,'resolved shortage needs no new task');
assert.equal(sheet.startSupplyIssue(issue,candidate.id),false);
C.InterviewCityCampaign=originalCampaign;
console.log('Economy direct supply launch: actual exact placed identity, current shortage, current named job and no charge/credit');

// A map shortage cue is a review action, not a new mission or a
// camera/selection command. Verify exact live shortage identity on every tap.
assert.equal(typeof sheet.reviewShortage,'function','visible shortage badge must route to exact Economy row');
sheet.open=false;sheet.world.world.selected=null;
C.ConceptResources.spend(s2,{materials:C.ConceptResources.balances(s2).materials},'fixture:empty-again');
let reviewOpened=null;
sheet.openPanel=options=>{reviewOpened=options;sheet.open=true};
const reviewState=JSON.stringify(s2);
assert.equal(sheet.reviewShortage({...issue,placedAt:51}),false,'replacement cannot inherit map cue');
assert.equal(sheet.reviewShortage(issue),true);
assert.equal(reviewOpened.reviewKey,sheet.issueKey(issue));
assert.equal(sheet.world.world.selected,null);
assert.equal(JSON.stringify(s2),reviewState);
sheet.open=false;reviewOpened=null;sheet.world.world.tool={mode:'road'};
assert.equal(sheet.reviewShortage(issue),false,'road paint must retain map ownership');
sheet.world.world.tool={mode:'inspect'};
C.ConceptResources.award(s2,{challenge:{pattern:'array',district:'arrays',difficulty:'Easy'}});
assert.equal(sheet.reviewShortage(issue),false,'resolved shortage cue is no longer actionable');
assert.equal(reviewOpened,null);
console.log('Map shortage review: exact live placed issue, no selection, debit, or auto-job.');

// Actual stored output, not the recipe maximum, is the last producer receipt.
const productionState={money:20,population:0};C.ConceptResources.ensure(productionState);
const productionWorld=new W(productionState,['market']);const plot=productionWorld.items[0];plot.tile.placedAt=123;
const latest=()=>C.CitySupplyRuntime.latestProduction?.(productionState,productionWorld,0,1);
assert.equal(latest(),undefined,'old save must not invent a production result');
C.CitySupplyModel.grant(productionState,{materials:4,trade:productionState.learningResources.capacity.trade-1},'fixture');
const actual=C.CitySupplyRuntime.cycle(productionState,productionWorld);
assert.equal(actual.rows[0].produced.trade,1,'capacity limits the real grant');
assert.equal(latest()?.outputs.trade,1,'last receipt must report the one actually stored, not recipe three');
assert.equal(latest().inputs.materials,2);assert.equal(latest().cycle,actual.entry.cycle);
assert.equal(latest().placedAt,123);
const captured=latest(),beforeRead=JSON.stringify(productionState);
captured.outputs.trade=99;assert.equal(latest().outputs.trade,1);assert.equal(JSON.stringify(productionState),beforeRead,'read does not mutate or credit');
const full=C.CitySupplyRuntime.cycle(productionState,productionWorld);
assert.deepEqual(Object.keys(full.rows[0].produced),[]);
assert.deepEqual(Object.keys(latest().outputs),[],'full storage is not a new payout');assert.equal(latest().cycle,full.entry.cycle);
const saved=JSON.parse(JSON.stringify(productionState));
assert.equal(C.CitySupplyRuntime.latestProduction(saved,productionWorld,0,1).cycle,full.entry.cycle,'receipt survives reload');
const shortage=C.CitySupplyRuntime.cycle(productionState,productionWorld);assert.equal(shortage.rows[0].ran,false);assert.equal(latest().cycle,full.entry.cycle,'shortage is not a completed cycle');
C.CitySupplyRuntime.setEnabled(productionState,false);C.CitySupplyRuntime.cycle(productionState,productionWorld);assert.equal(latest().cycle,full.entry.cycle,'paused production is not a payout');
plot.tile.placedAt=124;assert.equal(latest(),undefined,'same-id replacement must not inherit the result');
C.CitySupplyRuntime.cycle(productionState,productionWorld);assert.equal(Object.keys(productionState.citySupplyChain.lastProduction).length,0,'remove stale plots even during paused cycles');
console.log('R9 exact actual production receipt: ok');

// Real capacity-limited output is a bounded map cue, not a forecast. A scene
// redraw destroys Phaser children, but must not restart the cue's lifetime.
const cueState={money:100,population:0};C.ConceptResources.ensure(cueState);
const cueWorld=new W(cueState,['market','market','market','market']);
cueWorld.items.forEach((b,i)=>b.tile.placedAt=500+i);cueWorld.world={tool:{mode:'inspect'}};
C.CitySupplyModel.grant(cueState,{materials:12},'fixture');
const cueCycle=C.CitySupplyRuntime.cycle(cueState,cueWorld);const outputs=cueCycle.rows.map(r=>r.row);
const canvas={getBoundingClientRect:()=>({left:0,top:0,width:390,height:500})};
let hit=canvas,visible=true,reduced=true,tweens=0;
ctx.window.document={elementFromPoint:()=>hit};ctx.document=ctx.window.document;
C.CityPayoff={cityVisible:()=>visible,reducedMotion:()=>reduced};
vm.runInContext(fs.readFileSync('src/civilization/phaser/supply-chain-visuals.js','utf8'),ctx);
const scene={adapter:{state:cueState},world:cueWorld,snapshot:{buildings:cueWorld.items},toWorld:(x,y)=>({x:80+x*25,y:200}),badgeY:()=>170,
  game:{canvas},cameras:{main:{width:390,height:500,scrollX:0,scrollY:0,zoom:1}},time:{delayedCall:(ms,fn)=>({ms,fn,remove(){}})},
  tweens:{add(){tweens++},killTweensOf(){}},add:{text(x,y,text){return {x,y,text,active:true,setOrigin(){return this},setDepth(){return this},setName(){return this},setScale(){return this},setAlpha(){return this},setPosition(a,b){this.x=a;this.y=b;return this},getBounds(){return{x:this.x-35,y:this.y-22,width:70,height:22}},destroy(){this.active=false}}}}};
const V=C.SupplyChainVisuals;
assert.equal(V.shortageText({missing:{materials:2,trade:1}}),'2 Materials · 1 Trade');
// The canvas owns every DOM sample even over roads/roof art. Reserve the
// actual map envelopes before placing a DOM button, including curb props.
const geometryScene={snapshot:{roads:[{x:8,y:4}]},toWorld:()=>({x:200,y:220}),
  buildingRefs:new Map([['other',{image:{active:true,getBounds:()=>({x:90,y:100,width:60,height:80})}}]])};
const protectedArt=V.protectedMapArt(geometryScene,(x,y)=>({x,y}));
assert.equal(V.clearMapArt({left:184,top:193,right:242,bottom:240},protectedArt),false,'road and raised curb fixture must remain unoccluded');
assert.equal(V.clearMapArt({left:100,top:110,right:144,bottom:154},protectedArt),false,'another building is a real map target, not free canvas');
assert.equal(V.clearMapArt({left:250,top:100,right:294,bottom:144},protectedArt),true,'empty adjacent canvas still supports review');

let badgeReviews=0;
const originalPhaser=C.phaserCity;
C.phaserCity={host:{classList:{contains:()=>false},querySelector:()=>null},
 economy:{open:false,currentShortage:origin=>origin.placedAt===500?{state:'shortage'}:null,reviewShortage:()=>{badgeReviews++;return true}}};
const badgeOrigin={id:'market',x:0,y:1,placedAt:500};
assert.equal(V.reviewBadge(scene,badgeOrigin),true);
cueState.interviewCityCampaign={active:{challengeId:'other'}};
assert.equal(V.reviewBadge(scene,badgeOrigin),false,'another active job owns attention');
delete cueState.interviewCityCampaign;
cueWorld.world.tool={mode:'road'};assert.equal(V.reviewBadge(scene,badgeOrigin),false,'road editing owns map');
cueWorld.world.tool={mode:'inspect'};assert.equal(V.reviewBadge(scene,{...badgeOrigin,placedAt:900}),false,'stale plot cannot review');
C.phaserCity.economy.open=true;assert.equal(V.reviewBadge(scene,badgeOrigin),false,'existing panel owns review');
assert.equal(badgeReviews,1);
C.phaserCity=originalPhaser;
assert.equal(V.burst(scene,outputs[0]),true,'actual committed producer output creates a readable cue');
const k='0,1',firstCue=scene.productionCues.get(k),firstLabel=firstCue.label,timer=firstCue.timer;
assert.equal(firstLabel.text,'+3 Trade');assert.equal(tweens,0,'saved Comfort is static');
assert.equal(V.burst(scene,outputs[0]),false,'duplicate event cannot restart cue');
firstLabel.active=false;V.drawProduction(scene);assert.notEqual(firstCue.label,firstLabel);assert.equal(firstCue.timer,timer,'ordinary redraw keeps original lifetime');
for(const row of outputs.slice(1))V.burst(scene,row);
assert.equal(scene.productionCues.size,3,'only three visible output cues at once');
assert.equal(scene.productionCues.has(k),false,'oldest cue retired');
const expired=scene.productionCues.get('2,1');expired.timer.fn();assert.equal(scene.productionCues.has('2,1'),false,'cue expires without a redraw');
assert.equal(V.burst(scene,outputs[1]),false,'expired event cannot restart');
const newest=scene.productionCues.get('6,1');cueWorld.items[3].tile.placedAt=900;
V.drawProduction(scene);assert.equal(scene.productionCues.has('6,1'),false,'replacement cannot inherit cue');
C.phaserCity={manager:{isOpen:()=>true}};V.drawProduction(scene);assert.equal(scene.productionCues.size,0,'open inspector owns attention');
assert.equal(scene.productionCueDecision.code,'draw-gated');assert.equal(scene.productionCueDecision.gate.manager,true);
C.phaserCity=null;visible=false;V.drawProduction(scene);assert.equal(scene.productionCues.size,0,'hidden City cannot retain cues');
visible=true;hit={tagName:'BUTTON',id:'fixture-control'};
C.CitySupplyModel.grant(cueState,{materials:10},'fixture');
const blocked=C.CitySupplyRuntime.cycle(cueState,cueWorld).rows[0].row;
assert.equal(V.burst(scene,blocked),false,'do not paint a new actual output under a map control');
assert.equal(scene.productionCueDecision.code,'new-obstructed');assert.ok(scene.productionCueDecision.projection.points.every(p=>!p.owned&&p.hit.id==='fixture-control'));
C.CitySupplyModel.grant(cueState,{materials:10,trade:10000},'fixture');
const zero=C.CitySupplyRuntime.cycle(cueState,cueWorld).rows[0].row;
assert.deepEqual(Object.keys(zero.outputs),[]);assert.equal(V.burst(scene,zero),false);assert.equal(scene.productionCueDecision.code,'zero-output');
C.ConceptResources.spend(cueState,{trade:5},'fixture');C.CitySupplyModel.grant(cueState,{materials:10},'fixture');
const next=C.CitySupplyRuntime.cycle(cueState,cueWorld).rows[0].row;hit=canvas;reduced=false;
assert.equal(V.burst(scene,next),true);assert.equal(tweens,1,'one gentle animation outside Comfort');
const nextCue=scene.productionCues.get(k);nextCue.label.active=false;V.drawProduction(scene);assert.equal(tweens,1,'redraw does not restart animation');
nextCue.expiresAt=Date.now()-1;V.drawProduction(scene);assert.equal(scene.productionCues.size,0,'wall expiry holds even after suspended scene timer');
// Reproduce the hosted 390×500 edge: the above-roof badge projects partly
// outside the canvas and into the top resource strip (y45..64). The actual
// producer itself is visible below it. Recover at a nearby safe plot anchor,
// without moving the camera or weakening the full nine-point hit test.
C.ConceptResources.spend(cueState,{trade:5},'fixture');C.CitySupplyModel.grant(cueState,{materials:10},'fixture');
const edge=C.CitySupplyRuntime.cycle(cueState,cueWorld).rows[0].row;
canvas.getBoundingClientRect=()=>({left:0,top:48,width:390,height:397});
scene.cameras.main={width:390,height:397,scrollX:101,scrollY:0,zoom:1};
scene.toWorld=()=>({x:296,y:74});scene.badgeY=()=>18;
scene.buildingRefs=new Map([[k,{image:{getBounds:()=>({x:268,y:16,width:56,height:61})}}]]);
ctx.document.elementFromPoint=(x,y)=>y<90?{tagName:'SPAN',className:'p2-resource-chip'}:canvas;
reduced=true;const cameraBefore=JSON.stringify(scene.cameras.main);
assert.equal(V.burst(scene,edge),true,'visible edge producer deserves a nearby clear fallback when roof badge is covered');
const edgeCue=scene.productionCues.get(k);assert.notEqual(edgeCue.placement,'badge');
assert.ok(edgeCue.label.getBounds().y>=77,'fallback below the actual building avoids the roof and top resource strip');
assert.ok(scene.productionCueDecision.projection.points.every(p=>p.owned));
assert.equal(JSON.stringify(scene.cameras.main),cameraBefore,'production never pans the camera');
const edgeTimer=edgeCue.timer;edgeCue.label.active=false;V.drawProduction(scene);assert.equal(edgeCue.timer,edgeTimer);
assert.ok(scene.productionCueDecision.projection.points.every(p=>p.owned));
console.log('R9 bounded actual map production cues: ok');
