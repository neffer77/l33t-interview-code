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

// A missing input can also be resolved through genuine city production.
// The exact source is a named real producer or the existing catalog quote,
// not an invented grant, auto-purchase, new job, or selected map tile.
{
 const f={money:100,population:0,solved:[],attempts:{current:'kept draft'},buildings:['solar']};
 C.ConceptResources.ensure(f);const w=new W(f,['solar']);
 w.world={tool:{mode:'inspect'},selected:null};w.items[0].tile.placedAt=12;
 const origin={id:'solar',x:0,y:1,placedAt:12},v=Object.assign(Object.create(C.CityEconomyUI.prototype),{state:f,world:w,open:true,render(){},closePanel(){this.open=false},focusReview(key){this.focused=key;return true}});
 const purchases=[],old=C.phaserCity;C.phaserCity={catalog:{open:(tile,options)=>purchases.push(options.reviewId)}};
 assert.equal(typeof v.sourceOffer,'function','Real shortage needs a way to review the producer');
 let source=v.sourceOffer(origin);
 assert.equal(source.resource,'compute');assert.equal(source.id,'lab');assert.equal(source.kind,'catalog');assert.equal(source.quantity,2);
 const snapshot=JSON.stringify(f);
 assert.equal(v.reviewSource(origin,source),true);assert.deepEqual(purchases,['lab']);assert.equal(JSON.stringify(f),snapshot);
 // Current same-name source (including cold durable placedAt), not a stale
 // quote when the missing input already has an actual producer.
 v.open=true;w.roads=w.roads.filter(p=>p.x!==2);w.items.push({id:'lab',x:2,y:1,def:{name:'Compute Lab'},tile:{buildingId:'lab',placedAt:20,footprint:{w:1,h:1}}});
 assert.equal(v.reviewSource(origin,source),false,'new source invalidates old catalog action');
 source=v.sourceOffer(origin);assert.equal(source.kind,'plot');assert.equal(source.placedAt,20);assert.equal(source.state,'disconnected');
 assert.equal(v.reviewSource(origin,source),true);assert.equal(v.focused,'lab:2:1:20');
 assert.equal(JSON.stringify(f),snapshot);assert.equal(w.world.selected,null);
 w.items[1].tile.placedAt=21;assert.equal(v.reviewSource(origin,source),false,'replacement must not inherit old action');
 delete w.items[1].tile.placedAt;assert.equal(v.sourceOffer(origin),null,'legacy unidentified source is not falsely called unbuilt');
 w.items[1].tile.placedAt=21;source=v.sourceOffer(origin);w.world.tool.mode='road';assert.equal(v.reviewSource(origin,source),false);
 w.world.tool.mode='inspect';C.CitySupplyModel.grant(f,{compute:1},'test:actual-shortfall-resolved');
 assert.equal(v.sourceOffer(origin),null);assert.equal(v.reviewSource(origin,source),false);
 C.phaserCity=old;
}
console.log('Economy source review: real recipe producer, current exact plot/catalog, stale replacement/changed shortage/road guards and no spend or selection: OK');

// Actual stored output, not the recipe maximum, is the last producer receipt.
const productionState={money:20,population:0};C.ConceptResources.ensure(productionState);
const productionWorld=new W(productionState,['market']);const plot=productionWorld.items[0];plot.tile.placedAt=123;
const latest=()=>C.CitySupplyRuntime.latestProduction?.(productionState,productionWorld,0,1);
assert.equal(latest(),undefined,'old save must not invent a production result');
C.CitySupplyModel.grant(productionState,{materials:4,trade:productionState.learningResources.capacity.trade-1},'fixture');
const partial=C.CitySupplyModel.status(productionState,productionWorld,0,1);
assert.equal(partial.state,'running','forecast never modifies operating decision');
assert.deepEqual(JSON.parse(JSON.stringify(partial.outputStorage)),[{id:'trade',expected:3,stored:productionState.learningResources.capacity.trade-1,capacity:productionState.learningResources.capacity.trade,fits:1}]);
assert.match(C.CitySupplyModel.outputStorageWarning(partial),/Only 1 of 3 Trade/);
const actual=C.CitySupplyRuntime.cycle(productionState,productionWorld);
assert.equal(actual.rows[0].produced.trade,1,'capacity limits the real grant');
assert.equal(latest()?.outputs.trade,1,'last receipt must report the one actually stored, not recipe three');
assert.equal(latest().inputs.materials,2);assert.equal(latest().cycle,actual.entry.cycle);
assert.equal(latest().placedAt,123);
const captured=latest(),beforeRead=JSON.stringify(productionState);
captured.outputs.trade=99;assert.equal(latest().outputs.trade,1);assert.equal(JSON.stringify(productionState),beforeRead,'read does not mutate or credit');
const fullStatus=C.CitySupplyModel.status(productionState,productionWorld,0,1);
assert.equal(fullStatus.outputStorage[0].fits,0);
assert.match(C.CitySupplyModel.outputStorageWarning(fullStatus),/Storage full: Trade/);
assert.match(C.CitySupplyModel.outputStorageWarning(fullStatus),/Pause/);
const unchangedFull=JSON.stringify(productionState);
assert.equal(C.CitySupplyModel.outputStorageWarning({...fullStatus,state:'plot-paused'}),'');
assert.equal(C.CitySupplyModel.outputStorageWarning({...fullStatus,state:'disconnected'}),'');
assert.equal(C.CitySupplyModel.outputStorageWarning({...fullStatus,state:'construction'}),'');
assert.equal(C.CitySupplyModel.outputStorageWarning({...fullStatus,state:'shortage'}),'');
assert.equal(JSON.stringify(productionState),unchangedFull,'forecast read cannot spend or award');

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

// Paid sites must not run or create a shortage until the authoritative
// builder queue commissions them, even when roads, stock and Coins permit it.
{
 const s={money:50,population:0,solved:['two-sum'],attempts:{'two-sum':'draft'},buildings:['market','market','foundry']};
 const w=new W(s,['market','market','foundry']);w.items.forEach((b,i)=>b.tile.placedAt=900+i);
 const jobs=new Map([[0,{status:'active'}],[2,{status:'queued'}],[4,{status:'active'}]]);
 w.constructionJobAt=(x,y)=>jobs.get(x)||null;
 C.ConceptResources.ensure(s);C.CitySupplyModel.grant(s,{materials:12},'fixture:stock');
 const locked=()=>JSON.stringify({money:s.money,resources:C.ConceptResources.balances(s),solved:s.solved,attempts:s.attempts,owned:s.buildings});
 const initial=locked(),previousEvents=ev.length,first=C.CitySupplyRuntime.cycle(s,w);
 assert.equal(first.rows[0].state,'construction','Road-connected funded active Foundry must not produce before commissioned');
 assert.equal(first.summary.construction,3);assert.equal(first.entry.running,0);assert.equal(first.entry.cost,0);assert.equal(first.entry.revenue,0);
 assert.equal(first.entry.shortages.length,0);assert.equal(locked(),initial);
 assert.equal(ev.slice(previousEvents).filter(([e])=>e==='economy:building-produced').length,0);
 for(const b of w.items){const r=C.CitySupplyModel.status(s,w,b.x,b.y);assert.equal(r.state,'construction');assert.equal(r.constructionStatus,jobs.get(b.x).status);assert.equal(r.due,false);assert.deepEqual(Object.keys(r.missing),[]);assert.equal(r.budgetShort,0);assert.equal(C.CitySupplyRuntime.latestProduction(s,w,b.x,b.y),undefined)}
 // Real commission promotes the first and keeps the second gated.
 jobs.delete(0);jobs.get(2).status='active';
 const after=C.CitySupplyRuntime.cycle(s,w);assert.equal(after.entry.running,1);
 const receipt=C.CitySupplyRuntime.latestProduction(s,w,0,1);
 assert.equal(receipt.outputs.trade,3);assert.equal(receipt.inputs.materials,2);assert.equal(receipt.placedAt,900);
 assert.equal(C.ConceptResources.balances(s).materials,10);assert.equal(C.ConceptResources.balances(s).trade,3);assert.equal(s.money,52);
 assert.equal(C.CitySupplyRuntime.latestProduction(s,w,2,1),undefined);assert.equal(C.CitySupplyRuntime.latestProduction(s,w,4,1),undefined);
 // Commissioning is not itself an immediate production payout; it just
 // changes eligibility at the next real cycle. Queue status outranks pause,
 // missing inputs and disconnected road, and no fake production receipt is saved.
 C.CitySupplyRuntime.setEnabled(s,false);w.roads=[];
 assert.equal(C.CitySupplyModel.status(s,w,2,1).state,'construction');
 assert.equal(C.CitySupplyModel.status(s,w,0,1).state,'paused');
 const saved=JSON.parse(JSON.stringify(s));assert.equal(C.CitySupplyModel.status(saved,w,2,1).constructionStatus,'active');
 assert.deepEqual(JSON.parse(JSON.stringify(C.CitySupplyRuntime.latestProduction(saved,w,0,1))),JSON.parse(JSON.stringify(receipt)));
 console.log('R9 commissioning: actual funded recipes deferred active/queued, no cost, output, shortage or receipt; exact completed Market runs once');
}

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

// Count actual expensive calls on a large occupied fixture while the camera
// and HUD are stationary. This is deterministic work-count evidence, not FPS.
{
  const measured={sprite:0,rect:0,hit:0,status:0};
  const reset=()=>Object.keys(measured).forEach(k=>measured[k]=0);
  const counts=()=>({...measured});
  const callbacks={},listeners={},shutdown=[];
  const label={active:true,visible:true,setVisible(v){this.visible=v},getBounds(){return{x:140,y:95,width:80,height:16}}};
  const canvas={getBoundingClientRect(){measured.rect++;return {left:0,top:0,right:390,bottom:500,width:390,height:500}}};
  const node={hidden:true,dataset:{},style:{},textContent:'',setAttribute(){},contains(el){return el===this},
    getBoundingClientRect(){measured.rect++;return{left:parseFloat(this.style.left)||0,top:parseFloat(this.style.top)||0,width:130,height:44}},
    addEventListener(e,fn){listeners[e]=fn},remove(){this.removed=true}};
  const host={children:[canvas],classList:{contains:()=>false},querySelector:()=>null,
    contains(el){return el===node||el===canvas},appendChild(el){this.children.push(el)},
    getBoundingClientRect(){measured.rect++;return{left:0,top:0,right:390,bottom:500,width:390,height:500}}};
  const doc={visibilityState:'visible',body:{contains:()=>true},createElement:()=>node,
    elementsFromPoint(){measured.hit++;return[node,canvas]},elementFromPoint(){measured.hit++;return canvas},addEventListener(){},removeEventListener(){}};
  class MO{constructor(f){callbacks.mutation=f}observe(){}disconnect(){callbacks.moClosed=true}}
  class RO{constructor(f){callbacks.resize=f}observe(){}disconnect(){callbacks.roClosed=true}}
  class Scene{update(){}}
  const state={money:5,citySupplyChain:{overlay:true}},origin={id:'market',x:1,y:1,placedAt:20};
  let actual={state:'shortage',missing:{materials:2}},reviewed=0;
  C.phaserCity={host,economy:{open:false,currentShortage(){measured.status++;return actual},reviewShortage(){reviewed++;return true}}};
  C.PhaserCityScene=Scene;Scene.prototype.renderWorld=function(){};
  C.CityPayoff={cityVisible:()=>true};
  ctx.document=doc;ctx.window.document=doc;ctx.MutationObserver=MO;ctx.ResizeObserver=RO;
  ctx.innerWidth=390;ctx.innerHeight=500;ctx.window.addEventListener=(e,f)=>listeners['window:'+e]=f;ctx.window.removeEventListener=()=>{};
  V.install();
  const s=new Scene();Object.assign(s,{adapter:{state},world:{world:{tool:{mode:'inspect'}}},snapshot:{roads:[]},
    game:{canvas},cameras:{main:{width:390,height:500,scrollX:0,scrollY:0,zoom:1}},events:{once:(e,fn)=>shutdown.push(fn)},
    toWorld:()=>({x:180,y:200}),shortageLabels:[{origin,label,name:'Hash Market'}],buildingRefs:new Map()});
  for(let i=0;i<200;i++)s.buildingRefs.set('other'+i,{image:{active:true,getBounds(){measured.sprite++;return{x:-500-i*30,y:-500,width:22,height:35}}}});
  s.buildingRefs.set('1,1',{image:{active:true,getBounds(){measured.sprite++;return{x:150,y:130,width:60,height:70}}}});
  s.update(130);assert.equal(node.hidden,false,'initial fitting shortage');
  const initial=counts();assert.ok(initial.sprite>=201&&initial.hit>=9&&initial.rect>=3,initial);
  reset();for(let t=260;t<=2600;t+=130)s.update(t);
  const idle=counts();console.log('R9 large-city stationary 19 frames of 130ms:',JSON.stringify(idle));
  assert.deepEqual(idle,{sprite:0,rect:0,hit:0,status:0},'unchanged map must perform no repeated layout/lookup pass');
  // Resize and HUD mutation must invalidate; observer notifications from
  // the shortage control itself must not trigger a self-sustaining loop.
  callbacks.mutation([{target:node,type:'attributes',attributeName:'style',oldValue:''}]);s.update(2730);assert.deepEqual(counts(),idle);
  callbacks.resize();s.update(2860);assert.ok(measured.sprite>=201&&measured.hit>=9,counts());reset();
  callbacks.mutation([{target:host,type:'attributes',attributeName:'class',oldValue:'before'}]);s.update(2990);assert.ok(measured.sprite>=201);reset();
  s.cameras.main.scrollX=10;s.update(3120);assert.ok(measured.sprite>=201||node.hidden,'camera movement invalidates old map placement');
  s.update(3250);assert.equal(node.hidden,false,'stationary camera refits');reset();
  s.drag={};s.update(3251);assert.equal(node.hidden,true,'drag hides before the next expensive periodic check');
  delete s.drag;s.update(3380);assert.equal(node.hidden,false,'gesture ends and refits');
  s.world.world.tool.mode='road';s.update(3381);assert.equal(node.hidden,true,'road tool hides immediately');
  s.world.world.tool.mode='inspect';s.update(3510);assert.equal(node.hidden,false);
  state.interviewCityCampaign={active:{challengeId:'other'}};s.update(3511);assert.equal(node.hidden,true,'another live job hides immediately');
  delete state.interviewCityCampaign;s.update(3640);assert.equal(node.hidden,false);
  listeners.pointerdown({target:node});s.cameras.main.scrollX=80;listeners.click({detail:1,pointerType:'touch'});assert.equal(reviewed,0,'changed camera cannot activate old placement');
  s.update(3770);s.update(3900);assert.equal(node.hidden,false);
  listeners.pointerdown({target:node});actual=null;listeners.click({detail:1,pointerType:'touch'});assert.equal(reviewed,0,'resolved shortage cannot launch');
  callbacks.resize();s.update(4030);assert.equal(node.hidden,true,'resolved cannot render');
  actual={state:'shortage',missing:{materials:2}};V.invalidateShortageLayout(s);s.update(4160);assert.equal(node.hidden,false);
  reset();state.money=6;s.update(4290);assert.deepEqual(counts(),idle,'passive coins above every recipe threshold cannot change layout');
  state.money=0;s.update(4420);assert.ok(measured.sprite>=201,'crossing an actual recipe budget threshold refits');
  state.citySupplyChain.enabled=false;s.update(4421);assert.equal(node.hidden,true,'pause clears live cue immediately');
  state.citySupplyChain.enabled=true;s.update(4550);assert.equal(node.hidden,false);
  reset();V.invalidateShortageLayout(s);s.update(4680);assert.ok(measured.sprite>=201,'actual tier art application invalidates cached occupied sprite bounds');
  shutdown.forEach(fn=>fn());assert.ok(callbacks.moClosed&&callbacks.roClosed&&node.removed,'scene shutdown detaches diagnostics and observers');
  console.log('R9 shortage layout: idle zero projection, resize/HUD/camera/gesture/road/job invalidation, exact stale tap rejection and shutdown');
}

// A player may pause just a commissioned producer; never the whole city.
{
 const s={money:100,population:0,solved:['two-sum'],attempts:{'two-sum':'draft'},buildings:['market','foundry','house']};
 const w=new W(s,s.buildings),[market,foundry,house]=w.items;w.items.forEach((b,i)=>b.tile.placedAt=910+i);
 C.ConceptResources.ensure(s);C.CitySupplyModel.grant(s,{materials:10,stability:10},'fixture');
 const plot={id:'market',x:0,y:1,placedAt:910},M=C.CitySupplyModel,R=C.CitySupplyRuntime;
 const before=JSON.stringify([s.money,s.learningResources,s.solved,s.attempts,s.buildings]);
 assert.equal(M.setPlotPaused?.(s,w,plot,true),true,'Exact completed producer can be locally paused');
 assert.equal(JSON.stringify([s.money,s.learningResources,s.solved,s.attempts,s.buildings]),before);
 assert.equal(M.status(s,w,0,1).state,'plot-paused');assert.equal(M.status(s,w,2,1).state,'running');
 assert.equal(M.status(s,w,0,1).plotPaused,true);assert.equal(M.setPlotPaused(s,w,{...plot,placedAt:909},false),false);
 assert.equal(M.setPlotPaused(s,w,{id:'house',x:4,y:1,placedAt:912},true),false);
 const first=R.cycle(s,w);assert.equal(first.rows.find(r=>r.id==='market').ran,false);
 assert.equal(first.rows.find(r=>r.id==='foundry').ran,true);
 assert.equal(s.money,98);assert.equal(s.learningResources.balances.materials,12);assert.equal(s.learningResources.balances.trade,0);
 assert.equal(R.latestProduction(s,w,0,1),undefined);assert.equal(first.summary['plot-paused'],1);
 const savedTile=JSON.parse(JSON.stringify(market.tile));market.tile=savedTile;
 assert.equal(M.status(s,w,0,1).state,'plot-paused','saved tile round-trip retains the exact pause');
 R.setEnabled(s,false);assert.equal(M.status(s,w,0,1).state,'paused');assert.equal(M.status(s,w,0,1).plotPaused,true);
 R.setEnabled(s,true);assert.equal(M.status(s,w,0,1).state,'plot-paused');
 assert.equal(M.setPlotPaused(s,w,plot,false),true);const resumed=R.cycle(s,w);
 assert.equal(resumed.rows.find(r=>r.id==='market').ran,true);assert.equal(s.learningResources.balances.trade,3);
 assert.equal(R.latestProduction(s,w,0,1).outputs.trade,3);
 assert.equal(M.setPlotPaused(s,w,plot,true),true);
 // Move copies the exact anchor object; replacement starts clean.
 market.x=6;assert.equal(M.status(s,w,6,1).plotPaused,true);
 market.tile={buildingId:'market',placedAt:999,footprint:{w:1,h:1}};
 assert.equal(M.status(s,w,6,1).plotPaused,false);
 w.constructionJobAt=()=>({status:'active'});assert.equal(M.setPlotPaused(s,w,{id:'market',x:6,y:1,placedAt:999},true),false);
}
console.log('Exact commissioned producer recipe pause: no charge, separate producer, resume, persisted anchor, no stale replacement: OK');

// inspectIssue closes the expanded HUD by a synchronous nested .click().
// Browser event order is capture(original), capture(nested), bubble(nested),
// bubble(original). The former once-bubble observer was consumed by nested.
// Execute the actual acceptance trace with a minimal phase dispatcher.
{
 const original={isTrusted:true,target:{closest:s=>s==='[data-r9-inspect]',className:'inspect'}};
 const nested={isTrusted:false,target:{closest:()=>false,className:'hud-dock-more'}};
 const makeDoc=()=>{
   const listeners=[];
   return {listeners,addEventListener(type,fn,options){listeners.push({type,fn,capture:options===true||!!options?.capture,once:!!options?.once})},
     removeEventListener(type,fn){const i=listeners.findIndex(l=>l.type===type&&l.fn===fn);if(i>=0)listeners.splice(i,1)},
     dispatch(e,action=()=>{}){for(const capture of [true,false]){
       if(!capture)action();
       for(const l of listeners.slice()){if(l.capture!==capture||!listeners.includes(l))continue;if(l.once)this.removeEventListener(l.type,l.fn);l.fn(e)}
     }}};
 };
 const old=makeDoc(),oldTrace={};
 old.addEventListener('click',e=>{if(e.target.closest('[data-r9-inspect]'))oldTrace.before=true},{capture:true,once:true});
 old.addEventListener('click',e=>{if(e.target.closest('[data-r9-inspect]'))oldTrace.after=true},{once:true});
 old.dispatch(original,()=>old.dispatch(nested));
 assert.equal(oldTrace.before,true);assert.equal(oldTrace.after,undefined,'RED reproduce consumed once-listener');
 const source=fs.readFileSync('scripts/nonstarter-placement-acceptance.py','utf8').match(/RECIPE_TOUCH_TRACE = r"""([\s\S]*?)"""/)?.[1];
 assert.ok(source,'actual acceptance observer must be testable');
 const doc=makeDoc(),traceWindow={},testState={money:10,solved:['two-sum'],attempts:{},buildings:['solar'],current:'two-sum'};
 const local=vm.createContext({window:traceWindow,document:doc,state:testState,Codeopolis:{game:{world:{placedBuildings:()=>[{id:'solar',x:1,y:5,tile:{placedAt:42}}]}},ConceptResources:{balances:()=>({compute:1})}}});
 vm.runInContext('('+source+')("[data-r9-inspect]")',local);
 doc.dispatch(original,()=>doc.dispatch(nested));
 assert.equal(traceWindow.__recipeTouch.trusted,true);
 assert.deepEqual(traceWindow.__recipeTouch.before,traceWindow.__recipeTouch.after);
 assert.equal(traceWindow.__recipeTouch.nested.length,1);
 assert.equal(traceWindow.__recipeTouch.nested[0].trusted,false);
 assert.equal(traceWindow.__recipeTouch.nested[0].target,'hud-dock-more');
 traceWindow.__recipeTouchCleanup();assert.equal(doc.listeners.length,0);
 console.log('Exact trusted inspect trace: RED former once-bubble consumed by nested dock click; GREEN actual observer preserves original before/after and cleanup');
}

// Cold acceptance must wait for the real model wrappers, not just the
// independently loaded population simulation. Reproduce the exact
// partial vs fully installed Housing service projection from the failed
// protected check: 20 baseline + raw 25, then 20 + round(25 * .5).
{
  class HousingWorld{
    constructor(s){this.state=s;this.house={x:6,y:4,id:'house',tile:{buildingId:'house',placedAt:42}};}
    placedBuildings(){return [this.house]}
    tile(x,y){return x===6&&y===4?this.house.tile:null}
    anchorFor(x,y){return {x,y}}
    buildingDef(){return {name:'Housing Block',populationCapacity:25}}
    buildingLevel(){return 1}
    constructionJobAt(){return this.pending?{status:'active'}:null}
    neighbors(){return []}
    roadTiles(){return []}
    adjacencyStatus(){return {roadConnected:false}}
    buildingEffects(){return {population:25,energy:0,happiness:0,moneyRate:0,researchRate:0}}
  }
  const isolated={events:{on(){},emit(){}},get:n=>n==='WorldSystem'?HousingWorld:null,register(n,v){this[n]=v}};
  const sandbox={window:{Codeopolis:isolated},Date,setTimeout,clearTimeout};
  vm.createContext(sandbox);
  for(const f of ['src/progression/concept-resources.js','src/civilization/city-services.js','src/civilization/city-supply-model.js','src/civilization/city-supply-runtime.js','src/civilization/city-supply-chain.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);
  const s={money:200,population:6,buildings:['house'],populationSimulation:{installed:true}};
  isolated.ConceptResources.ensure(s);
  const w=new HousingWorld(s);
  isolated.CityServices.install();
  assert.equal(w.cityServiceSummary().housingCapacity,45);
  assert.ok(s.populationSimulation.installed&&!w.__r9SupplyChainInstalled,'population alone can report a partial service profile');
  isolated.CitySupplyChain.install(s,w);
  // A fully loaded model may also legitimately report 45 if the real
  // prior plot is unfinished. Its actual construction recipe is neutral;
  // commissioning changes the disconnected multiplier, not inventory.
  w.pending=true;
  assert.equal(w.serviceProfile(6,4).supply.state,'construction');
  assert.equal(w.serviceProfile(6,4).supplyMultiplier,1);
  assert.equal(w.cityServiceSummary().housingCapacity,45);
  w.pending=false;
  assert.equal(w.serviceProfile(6,4).supply.state,'disconnected');
  assert.equal(w.serviceProfile(6,4).supplyMultiplier,.5);
  assert.equal(w.cityServiceSummary().housingCapacity,33);
  const before=JSON.stringify(isolated.ConceptResources.balances(s)),plot=JSON.stringify(w.placedBuildings());
  s.buildings.push('house'); // paid inventory fixture, not a new placed plot
  assert.equal(w.cityServiceSummary().housingCapacity,33);
  assert.equal(JSON.stringify(w.placedBuildings()),plot);
  assert.equal(JSON.stringify(isolated.ConceptResources.balances(s)),before);
  console.log('Housing readiness/commissioning RED 45 vs stable commissioned 33; actual neutral construction and disconnected .5 supply modifier, paid inventory adds no places or model resources.');
}
