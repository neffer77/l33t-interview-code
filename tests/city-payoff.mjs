import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
/* The solve -> city payoff: what one solve did to the city is collected for the reward
   card, the mentor's reaction is folded into that card instead of a second popup, and the
   moment waits for the city to be on screen. Rendering needs Phaser; the bookkeeping does not. */
const ctx={window:{},console,setTimeout:()=>0,clearTimeout(){},setInterval:()=>1,clearInterval(){},Date,Math,JSON,document:{getElementById:id=>id==='rewardOverlay'?{}:null,visibilityState:'visible',querySelector:()=>null}};
ctx.window.window=ctx.window;vm.createContext(ctx);const run=f=>vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
run('src/core/namespace.js');const C=ctx.window.Codeopolis;run('src/progression/concept-resources.js');run('src/integration/city-payoff.js');
const P=C.CityPayoff,emit=(n,p)=>C.events.emit(n,p);
C.game={phase8:{characters:{def:id=>id==='marcus'?{name:'Marcus Reed',role:'Engineering Manager',icon:'🎙️'}:null}}};
C.LearningCityLoop={contract:()=>({next:{text:'Earn 10 more Materials (20 total)'}})};
const challenge={id:'two-sum',title:'Two Sum',pattern:'Hash Map',district:'hash'};
emit('learning:mastered',{challenge,first:true,x:8,y:2});
const beat={kind:'reaction',title:'Marcus Reed reacts',text:'Two Sum is now part of your toolkit.',characterId:'marcus',meta:{challengeId:'two-sum'}};emit('story:beat',beat);
emit('coding:rewarded',{resourceId:'trade',granted:11});
emit('city-growth:applied',{ok:true,kind:'upgrade',id:'market',name:'Hash Market',x:8,y:2,level:2});
emit('world:construction-boost-earned',{ms:5000});
const rows=P.summary();
assert.deepEqual([...rows.map(r=>r.key)],['resource','growth','boost','goal'],'the card lists what the solve did to the city, in order');
assert.equal(rows[0].text,'+11 Trade');assert.equal(rows[1].text,'Hash Market → Level 2');assert.equal(rows[2].text,'+5s build boost');
assert.equal(P.summary(undefined,{returnPlot:{x:8,y:2}}).find(r=>r.key==='growth').text,'Hash Market → Level 2');
assert.equal(P.summary(undefined,{returnPlot:{x:5,y:2}}).find(r=>r.key==='growth').detail,'Free bonus · upgraded automatically');
assert.equal(rows[0].detail,'for your city','earned resources stay separate from the free city bonus');
assert.equal(beat.inRewardCard,true,'the mentor reaction is claimed by the reward card, not a second popup');
assert.equal(P.mentor().name,'Marcus Reed');assert.equal(P.mentor().text,'Two Sum is now part of your toolkit.');
assert.equal(P.worthShowing(),true);assert.equal(P.pending().length,1,'the moment waits for the city to be on screen');
const other={kind:'reaction',title:'Ada reacts',text:'x',meta:{challengeId:'something-else'}};emit('story:beat',other);
assert.notEqual(other.inRewardCard,true,'a reaction to a different challenge keeps its own popup');
emit('learning:mastered',{challenge:{id:'review',title:'Review'},first:false});
assert.equal(P.worthShowing(),false,'a solve that changed nothing in the city does not send the player there');
assert.deepEqual([...P.summary().map(r=>r.key)],['goal']);
C.game.world={tile:(x,y)=>x===6&&y===3?{buildingId:'house',placedAt:42,constructionStatus:'complete'}:null};
emit('world:construction-complete',{id:'house',x:6,y:3,placedAt:42});emit('world:construction-complete',{id:'house',x:6,y:3,placedAt:42});
assert.equal(P.pending().filter(m=>m.type==='complete').length,1,'one completion is queued once');
for(let i=0;i<6;i++)emit('learning:mastered',{challenge:{id:'c'+i,title:'C'+i},first:true});
assert.ok(P.pending().length<=4,'the queue is bounded');
// The smaller neighborhood presentation still finishes a visible payoff. An
// accepted result alone is not completion, and consuming the cinematic must
// neither lose the completion nor fire it twice from the global queue.
const visible=[];
C.events.on('city-payoff:played',e=>visible.push(JSON.parse(JSON.stringify(e))));
const depot={id:'max-profit',title:'Stock'};
emit('learning:mastered',{challenge:depot,first:true});
emit('coding:rewarded',{resourceId:'trade',granted:4});
emit('city-growth:applied',{ok:true,kind:'build',id:'market',x:8,y:2});
assert.equal(P.summary().find(r=>r.key==='growth').text,'Bonus market','ordinary wins identify automatic growth, not a purchase');
assert.equal(P.summary().find(r=>r.key==='growth').detail,'Free bonus · construction started');
const fromAnotherLot=P.summary(undefined,{returnPlot:{x:6,y:3}}).find(r=>r.key==='growth');
assert.equal(fromAnotherLot.text,'Bonus market');
assert.equal(fromAnotherLot.detail,'Construction started automatically on another lot · free');
assert.equal(fromAnotherLot.separateBonus,true);
const anotherPark={type:'solve',growth:{kind:'build',name:'Recovery Park',x:8,y:2}};
assert.equal(P.summary(anotherPark,{returnPlot:{buildingId:'park',x:6,y:3}}).find(r=>r.key==='growth').text,
  'Bonus Recovery Park','matching names cannot obscure separate plots');
assert.equal(P.summary(undefined,{returnPlot:{x:8,y:2}}).find(r=>r.key==='growth').text,'Bonus market');
emit('city-growth:applied',{ok:false,kind:'build',id:'park',name:'Recovery Park',x:9,y:1});
assert.equal(P.summary(undefined,{returnPlot:{x:6,y:3}}).find(r=>r.key==='growth').text,'Bonus market','failed placement cannot become the advertised bonus');
const depotMoment=P.pending().find(m=>m.challenge?.id==='max-profit');
const plot={x:6,y:3,challengeId:'max-profit'};
const cue={setPosition(){return this},setDepth(){return this},lineStyle(){},strokePoints(){},once(){},destroy(){}};
const phaser={toWorld:(x,y)=>({x:x*64,y:y*32}),add:{graphics:()=>cue},tweens:{add(){}}};
C.phaserCity={game:{scene:{getScene:()=>phaser}}};
P.beginNeighborhoodReturn(plot);
assert.equal(visible.length,0,'no completion until the exact plot cue is presented');
assert.ok(!P.pending().includes(depotMoment),'the unrelated cinematic is consumed');
P.neighborhoodReturnCue(plot);
assert.deepEqual(visible,[{type:'solve',challenge:'max-profit',growth:'build',resource:'trade',x:6,y:3,presentation:'neighborhood-return'}]);
assert.equal(P.play(depotMoment),false,'an already scheduled cinematic cannot fire');
P.neighborhoodReturnCue(plot);
assert.equal(visible.length,1,'a retry cannot double-count the visible payoff');
const bonusTile={buildingId:'park',placedAt:777},picks=[];
const bonusWorld={tile:(x,y)=>x===8&&y===2?bonusTile:null,select:(x,y)=>picks.push([x,y])};
C.game.world=bonusWorld;
emit('learning:mastered',{challenge:{id:'utility',title:'Valid Parentheses'},first:true});
emit('city-growth:applied',{ok:true,kind:'build',id:'park',name:'Recovery Park',x:8,y:2});
const campaign={challengeId:'utility',origin:{id:'house',x:6,y:3,placedAt:555}};
assert.equal(P.campaignBonusPlot(bonusWorld,{...campaign,challengeId:'older'}),null);
assert.equal(P.campaignBonusPlot(bonusWorld,{...campaign,origin:{x:8,y:2}}),null);
const destination=P.campaignBonusPlot(bonusWorld,campaign);
assert.equal(destination.placedAt,777);
assert.equal(P.showCampaignBonus(bonusWorld,destination),true);
assert.deepEqual(picks,[[8,2]]);
bonusTile.placedAt++;
assert.equal(P.showCampaignBonus(bonusWorld,destination),false,'same kind at same coordinates is not the same bonus building');
assert.equal(P.campaignBonusPlot(bonusWorld,campaign),null);
assert.deepEqual(picks,[[8,2]],'a stale secondary action never changes the selected plot');
console.log('City payoff bookkeeping: ok');

// The first paid starter confirmation gets one visible cue on the same lot,
// with the metric read from its real building definition. Subsequent or
// unrelated construction keeps the generic completion queue.
function firstPlacementFixture(id,{reduce=false,visible=true}={}){
  let frames=[];
  const host={getBoundingClientRect:()=>({width:390,height:500,left:0,top:48,bottom:548}),contains:node=>node===host};
  const fx=[];
  const scene={
    sys:{isActive:()=>visible},toWorld:(x,y)=>({x:x*64,y:y*32}),
    add:{graphics:()=>({setPosition(x,y){this.position=[x,y];return this},setDepth(){return this},fillStyle(){return this},lineStyle(){return this},fillPoints(){return this},strokePoints(){return this},once(){return this},destroy(){this.destroyed=true}})},
    tweens:{add(o){fx.push(o)}}
  };
  const ctx={window:{matchMedia:()=>({matches:reduce})},innerWidth:390,innerHeight:550,
    console,Date,Math,JSON,requestAnimationFrame:f=>{frames.push(f)},setTimeout:()=>0,
    setInterval:()=>1,clearInterval(){},document:{visibilityState:'visible',elementFromPoint:()=>host}};
  ctx.window.window=ctx.window;
  vm.createContext(ctx);
  for(const f of ['src/core/namespace.js','src/civilization/manual-construction-loop.js','src/integration/city-payoff.js'])
    vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
  const C=ctx.window.Codeopolis;
  const tile={buildingId:id,placedAt:100,constructionStatus:'active'};
  const where={id,x:6,y:3};
  const def={name:id==='house'?'Housing Block':'Recovery Park',population:25,happiness:8};
  const w={world:{stats:{buildingsPlaced:1},selected:{x:6,y:3}},buildingDef:()=>def,
    placedBuildings:()=>[{...where,tile}],tile:(x,y)=>x===6&&y===3?tile:null};
  C.game={state:{r4Construction:{manualStart:true,starterSuppliesIssued:true},solved:['two-sum']},world:w};
  C.phaserCity={host,game:{scene:{getScene:()=>scene}}};
  const heard=[];
  C.events.on('city-payoff:played',e=>heard.push(JSON.parse(JSON.stringify(e))));
  return {C,w,tile,where,heard,fx,scene,flush(){const pending=frames;frames=[];pending.forEach(f=>f())}};
}
for(const [id,kind,shape,amount,reduce] of [['house','capacity','roof',25,false],['park','happiness','leaf',8,true]]){
  const f=firstPlacementFixture(id,{reduce}), {C,tile,where,heard,fx,scene}=f;
  C.events.emit('placement:confirmed',{...where,moved:false});
  assert.equal(heard.length,0,'placing does not claim a completed build');
  C.events.emit('world:construction-complete',{id:'market',x:7,y:2});
  assert.ok(!C.CityPayoff.pending().some(m=>m.id==='market'&&m.type==='complete'),'an event without a live completed plot is stale');
  C.events.emit('world:construction-complete',{...where,x:8});
  tile.constructionStatus='complete';
  C.events.emit('world:construction-complete',where);
  C.events.emit('world:construction-complete',where);
  f.flush();
  assert.equal(heard.length,1,'only one first-placement payoff is shown');
  assert.equal(heard[0].presentation,'first-paid-placement');
  assert.deepEqual([heard[0].id,heard[0].x,heard[0].y,heard[0].placedAt],[id,6,3,100]);
  assert.deepEqual([heard[0].effect,heard[0].shape,heard[0].amount,heard[0].reducedMotion],[kind,shape,amount,reduce]);
  assert.deepEqual([...scene.firstPaidPlacementCue.position],[384,108]);
  assert.equal(fx.length,reduce?0:1,'reduced motion must hold a still cue');
  assert.ok(!C.CityPayoff.pending().some(m=>m.id===id&&m.x===6&&m.y===3),'no generic replay for the same building');
}
for(const condition of ['changed tile','not first','moved','without confirm','not visible']){
  const f=firstPlacementFixture('house',{visible:condition!=='not visible'}), {C,w,where,tile}=f;
  if(condition==='not first')w.world.stats.buildingsPlaced=2;
  if(condition!=='without confirm')C.events.emit('placement:confirmed',{...where,moved:condition==='moved'});
  if(condition==='changed tile')tile.placedAt++;
  tile.constructionStatus='complete';
  C.events.emit('world:construction-complete',where);
  f.flush();
  assert.equal(f.heard.length,0,condition);
  assert.equal(C.CityPayoff.pending().some(m=>m.id==='house'),condition!=='not visible',condition);
}
{
  const f=firstPlacementFixture('park'),{C,tile,where}=f;
  C.events.emit('placement:confirmed',where);
  tile.constructionStatus='complete';
  C.events.emit('world:construction-complete',where);
  tile.placedAt++;
  f.flush();
  assert.equal(f.heard.length,0,'replacing the lot before the next frame must cancel the cue');
}
console.log('First paid placement gives one exact, accessible City cue: ok');

// The early starter receipt can make a short phone's bottom inspector taller
// than half its canvas. Keep the plot below the map's top, above the sheet,
// without changing the ordinary focal point or motion preference.
for(const reduce of [true,false]){
  const {C,scene,where}=firstPlacementFixture('park',{reduce});
  const calls=[],camera={y:0,height:794,zoomY:1.25,
    centerOn:(x,y)=>calls.push(['center',x,y]),
    pan:(x,y,time,ease,overwrite)=>calls.push(['pan',x,y,time,ease,overwrite])};
  scene.cameras={main:camera};
  scene.scale={height:794};
  scene.game={canvas:{getBoundingClientRect:()=>({top:48,height:397})}};
  let top=205.8125,row=true;
  C.phaserCity.manager={
    hasOpenPeek:()=>true,
    el:{getBoundingClientRect:()=>({top}),querySelector:()=>row?{}:null}
  };
  // Each fixture's window keeps reduced motion independent from this module's main fixture.
  assert.equal(C.CityPayoff.frameNeighborhoodReturn(where),true);
  assert.equal(calls.length,1,'a return uses one center or pan, not a second camera move');
  const [method,x,y]=calls[0], p=scene.toWorld(where.x,where.y);
  assert.equal(method,reduce?'center':'pan');
  assert.equal(x,p.x);
  const projected=246.5-(y-p.y)*1.25*397/794;
  assert.ok(projected<=top-24&&projected>=48+24,
    `Exact plot must clear the enlarged inspector, projected ${projected}, sheet ${top}`);
  row=false;
  C.CityPayoff.frameNeighborhoodReturn(where);
  assert.equal(calls[1][2],p.y,'ordinary receipts keep the same center');
  row=true;top=290;
  C.CityPayoff.frameNeighborhoodReturn(where);
  assert.equal(calls[2][2],p.y,'a sheet that already clears the map does not move its focal point');
}
console.log('Short starter return keeps the exact plot above its extra receipt row: ok');
// A saved Comfort preference is live even with OS motion enabled.
{
  const f=firstPlacementFixture('house',{reduce:false}),{C,tile,where,heard,fx}=f;
  C.game.state.quality={reducedMotion:true};
  C.events.emit('placement:confirmed',where);
  tile.constructionStatus='complete';
  C.events.emit('world:construction-complete',where);
  f.flush();
  assert.equal(heard.length,1,'the actual cue still earns one completion presentation');
  assert.equal(heard[0].reducedMotion,true,'saved Comfort preference suppresses motion immediately');
  assert.equal(fx.length,0,'no animated first-placement cue when saved Comfort is on');
}

// Ordinary completion uses a real completed building, not merely a generic
// coordinate. The renderer/DOM boundary is mocked; production payoff code,
// event intake, timers, and identity checks are exercised.
function ordinaryCompletionFixture({reduce=false,offscreen=false,blocked=false,tight=false}={}){
  let clock=1000,seq=0;const deadlines=new Map(),intervals=new Map(),calls=[],nodes=[],heard=[];
  const at={id:'solar',x:6,y:3,placedAt:42},tile={buildingId:at.id,placedAt:at.placedAt,constructionStatus:'complete'};
  const W=blocked?320:390,H=blocked?288:400;
  const box={left:0,top:48,width:W,height:H,right:W,bottom:48+H};
  const canvas={getBoundingClientRect:()=>box};
  const host={clientWidth:W,getBoundingClientRect:()=>box,contains:n=>n===canvas||nodes.includes(n),
    appendChild:n=>{if(!nodes.includes(n))nodes.push(n);n.parentElement=host},querySelector:()=>null};
  const headerBox={left:0,top:0,right:W,bottom:48,width:W,height:48};
  const title={textContent:'City',getBoundingClientRect:()=>({left:88,top:0,right:W-46,bottom:48,width:W-134,height:48}),closest:()=>null};
  const home={getBoundingClientRect:()=>({left:0,top:0,right:88,bottom:48,width:88,height:48})};
  const more={getBoundingClientRect:()=>({left:tight?150:W-46,top:0,right:W,bottom:48,width:tight?W-150:46,height:48})};
  const classes=new Set(),header={getBoundingClientRect:()=>headerBox,
    contains:n=>n===title,querySelector:s=>s.includes('home')?home:s.includes('More')?more:s==='ion-toolbar'?header:title,
    classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},
    appendChild:n=>{if(!nodes.includes(n))nodes.push(n);n.parentElement=header}};
  const shell={dataset:{view:'city'},querySelector:()=>header};
  const blocker={closest:()=>null};
  const cam={width:W,height:H,zoom:1,scrollX:offscreen?1000:0,scrollY:0,
    pan:()=>calls.push('pan'),zoomTo:()=>calls.push('zoom'),stopFollow:()=>calls.push('stopFollow')};
  const sprite={x:192,y:96,scaleX:1,scaleY:1,getBounds:()=>({x:172,y:56,width:40,height:40}),
    setScale:()=>calls.push('spriteScale'),setAlpha:()=>calls.push('spriteAlpha')};
  const scene={sys:{isActive:()=>true},game:{canvas},cameras:{main:cam},toWorld:(x,y)=>({x:x*32,y:y*32}),
    buildingRefs:new Map([['6,3',{image:sprite}]]),add:{},tweens:{add:()=>calls.push('tween')}};
  const w={world:{selected:{x:1,y:1},tool:{mode:'inspect'}},tile:(x,y)=>x===6&&y===3?tile:null};
  const createElement=()=>({style:{},dataset:{},attrs:{},textContent:'',className:'',get classList(){return {add:c=>{if(!this.className.split(' ').includes(c))this.className+=' '+c},remove:c=>{this.className=this.className.split(' ').filter(x=>x!==c).join(' ')}}},
    setAttribute(k,v){this.attrs[k]=v},getBoundingClientRect(){return {width:132,height:28}},
    remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1)}});
  const ctx={window:{matchMedia:()=>({matches:reduce})},document:{visibilityState:'visible',createElement,querySelector:()=>shell,elementFromPoint:(x,y)=>y<48?title:blocked?blocker:canvas},
    console,Date:{now:()=>clock},Math,JSON,innerWidth:W,innerHeight:blocked?390:500,requestAnimationFrame:f=>f(),
    setTimeout:(fn,ms)=>{deadlines.set(++seq,{fn,at:clock+ms});return seq},clearTimeout:id=>deadlines.delete(id),
    setInterval:(fn,ms)=>{intervals.set(++seq,fn);return seq},clearInterval:id=>intervals.delete(id)};
  vm.createContext(ctx);
  for(const f of ['src/core/namespace.js','src/integration/city-payoff.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
  const C=ctx.window.Codeopolis;
  C.game={world:w,state:{quality:{reducedMotion:reduce}}};C.phaserCity={host,game:{scene:{getScene:()=>scene}},manager:{close:()=>calls.push('close')}};
  C.events.on('city-payoff:played',e=>heard.push(JSON.parse(JSON.stringify(e))));
  return {C,w,at,tile,nodes,heard,calls,cam,scene,header,title,shell,classes,advance(ms){clock+=ms;for(const fn of [...intervals.values()])fn();for(const [id,d] of [...deadlines])if(d.at<=clock&&deadlines.delete(id))d.fn()}};
}
for(const [reduce,offscreen] of [[false,false],[true,false],[true,true]]){
  const f=ordinaryCompletionFixture({reduce,offscreen}),{C,at,calls,heard,nodes}=f;
  const event={...at,type:'complete',name:'Wind Farm',at:1000};
  assert.equal(C.CityPayoff.play(event),true);
  assert.deepEqual(calls,[],'ordinary completion never pans, zooms, closes inspector or mutates sprites');
  assert.equal(nodes.length,1);
  assert.equal(nodes[0].attrs.role,'status');
  assert.equal(nodes[0].dataset.placement,offscreen?'status':'plot');
  assert.equal(nodes[0].dataset.placedAt,'42');
  assert.equal(nodes[0].dataset.motion,reduce?'static':'subtle');
  assert.match(nodes[0].textContent,/Wind Farm complete/);
  assert.equal(heard.length,1);
  assert.equal(C.CityPayoff.play(event),false,'same event cannot restart its own timer');
  assert.equal(heard.length,1);
  f.advance(2500);assert.equal(nodes.length,0,'brief status cleans up');
}
{
  const f=ordinaryCompletionFixture(),{C,at,tile,nodes,heard}=f;
  C.events.emit('world:construction-complete',at);
  C.events.emit('world:construction-complete',at);
  assert.equal(C.CityPayoff.pending().filter(m=>m.type==='complete').length,1);
  tile.placedAt++;
  C.events.emit('world:building-placed',{...at,placedAt:tile.placedAt});
  assert.equal(C.CityPayoff.pending().filter(m=>m.type==='complete').length,0,'replacement retires queued old completion immediately');
  C.events.emit('world:construction-complete',at);
  assert.equal(C.CityPayoff.pending().filter(m=>m.type==='complete').length,0,'stale event identity rejected');
  f.advance(500);
  assert.equal(heard.length,0,'old completion must not play for a same-ID replacement');
  assert.equal(nodes.length,0);
  const fresh={...at,placedAt:tile.placedAt,type:'complete',name:'Wind Farm',at:1500};
  assert.equal(C.CityPayoff.play(fresh),true);
  tile.buildingId=null;
  C.events.emit('world:building-unplaced',at);
  assert.equal(nodes.length,0,'a removed plot immediately retires its visible cue');
}
// The 320×390 actual browser trace showed no free canvas rectangle at
// completion with the Park inspector open. The title lane is deliberately
// noninteractive and must make the completion readable without closing it.
{
  const f=ordinaryCompletionFixture({reduce:true,blocked:true}),{C,at,nodes,header,title,classes,calls}=f;
  const event={...at,type:'complete',name:'Wind Farm',at:1000};
  assert.equal(C.CityPayoff.play(event),true);
  assert.equal(nodes[0].dataset.placement,'status-header','fully occupied City map must retain visible status in its noninteractive title lane');
  assert.equal(nodes[0].parentElement,header);
  assert.ok(classes.has('city-completion-header-active'));
  assert.equal(title.textContent,'City','visual status leaves actual title text untouched');
  assert.deepEqual(calls,[]);
  f.advance(2500);assert.equal(nodes.length,0);assert.ok(!classes.has('city-completion-header-active'),'restore original heading without layout shift');
}
{
  const f=ordinaryCompletionFixture({blocked:true}),{C,at,nodes,classes,shell}=f;
  assert.equal(C.CityPayoff.play({...at,type:'complete',name:'Wind Farm',at:1000}),true);
  assert.ok(classes.has('city-completion-header-active'));
  shell.dataset.view='challenge';f.advance(120);
  assert.equal(nodes.length,0);assert.ok(!classes.has('city-completion-header-active'),'leaving City immediately retires its title status');
}
{
  const f=ordinaryCompletionFixture({blocked:true,tight:true}),{C,at,nodes,classes}=f;
  assert.equal(C.CityPayoff.play({...at,type:'complete',name:'Wind Farm',at:1000}),true);
  assert.equal(nodes[0].dataset.placement,'status-hidden','impossibly tight title gap must not cover a navigation action');
  assert.ok(!classes.has('city-completion-header-active'));
}
console.log('Ordinary construction: exact anchored or unobtrusive status, no camera/inspector/sprite interruption: ok');

// Purchased tier changes have their own event, not a construction or free growth cue.
for(const [reduce,blocked] of [[false,false],[true,true]]){
  const f=ordinaryCompletionFixture({reduce,blocked}),{C,at,tile,nodes,heard,calls,scene}=f;
  tile.level=2;tile.upgradedAt=1000;
  scene.buildingRefs.get('6,3').level=2;
  const e={...at,level:2,fromLevel:1,upgradedAt:1000,economyCost:{money:50,resources:{trade:2}}};
  C.events.emit('world:building-upgraded',{...e,economyCost:undefined});
  assert.equal(nodes.length,0,'free/legacy growth must not present a paid cue');
  C.events.emit('world:building-upgraded',e);
  const cue=nodes.find(n=>n.dataset.fromLevel==='1');
  assert.ok(cue,'actual paid upgrade must present a distinct level transition');
  assert.equal(cue.textContent,'✓ Level 1 → 2');
  assert.equal(cue.attrs.role,'status');
  assert.equal(cue.dataset.placement,blocked?'status-header':'plot');
  assert.equal(cue.dataset.motion,reduce?'static':'subtle');
  assert.equal(heard.find(x=>x.type==='upgrade')?.level,2);
  assert.deepEqual(calls,[],'no camera, sprite transform or inspector interference');
  const halo=nodes.find(n=>n.className==='city-upgrade-highlight');
  assert.equal(!!halo,!blocked,'only unobstructed exact art gets highlighted');
  if(halo)assert.equal(halo.dataset.motion,'subtle');
  C.events.emit('world:building-upgraded',e);
  assert.equal(heard.filter(x=>x.type==='upgrade').length,1);
  f.advance(2500);assert.equal(nodes.length,0);
  C.events.emit('world:building-upgraded',e);
  assert.equal(nodes.length,0,'expired duplicate must not replay');
  tile.level=3;tile.upgradedAt=3500;scene.buildingRefs.get('6,3').level=3;
  C.events.emit('world:building-upgraded',{...e,level:3,fromLevel:2,upgradedAt:3500});
  assert.equal(nodes.find(n=>n.dataset.fromLevel==='2')?.textContent,'✓ Level 2 → 3');
  tile.placedAt++;
  C.events.emit('world:building-placed',at);
  assert.equal(nodes.length,0,'replacement cannot inherit purchase effect');
}
console.log('Paid upgrade transition, exact identity and expiry: ok');

// Exact manual inventory placement is an immediate start receipt, not a
// construction-complete event, a free automatic bonus or a relocation.
for(const [reduce,blocked,jobStatus] of [[false,false,'active'],[true,true,'queued']]){
  const f=ordinaryCompletionFixture({reduce,blocked}),{C,at,w,tile,nodes,heard,calls}=f;
  tile.constructionStatus=jobStatus;w.buildingDef=()=>({name:'Wind Farm'});
  w.constructionJobAt=(x,y)=>x===at.x&&y===at.y?{id:at.id,x,y,enqueuedAt:at.placedAt,status:tile.constructionStatus}:null;
  C.phaserCity.catalog={dismissPlacementToast:e=>calls.push(['dismiss',e.id,e.x,e.y])};
  const e={...at,moved:false,fromInventory:true,constructionStatus:jobStatus};
  C.events.emit('world:building-placed',e);
  C.events.emit('placement:confirmed',{...e,moved:true});
  C.events.emit('placement:confirmed',{...e,fromInventory:false});
  C.events.emit('placement:confirmed',{...e,placedAt:at.placedAt-1});
  assert.equal(nodes.length,0,'preview, automatic build, relocation, wrong receipt are not a new inventory placement');
  C.events.emit('placement:confirmed',e);
  const cue=nodes.find(n=>n.className.includes('city-placement-cue'));
  assert.ok(cue,'confirmed exact live inventory placement must show its own status before construction completion');
  assert.equal(cue.textContent,jobStatus==='queued'?'✓ Wind Farm queued':'✓ Wind Farm placed');
  assert.equal(cue.dataset.constructionStatus,jobStatus);
  assert.match(cue.attrs['aria-label'],jobStatus==='active'?/Construction started/:/Queued for a builder/);
  assert.equal(cue.attrs.role,'status');
  assert.equal(cue.dataset.placement,blocked?'status-header':'plot');
  assert.equal(cue.dataset.motion,reduce?'static':'subtle');
  assert.equal(heard[0].presentation,'inventory-placement');
  assert.deepEqual([heard[0].id,heard[0].x,heard[0].y,heard[0].placedAt],[at.id,at.x,at.y,at.placedAt]);
  assert.deepEqual(calls,[['dismiss','solar',6,3]],'only matching toast dismissed; no camera, sprite or inspector changes');
  const halo=nodes.find(n=>n.className==='city-placement-highlight');
  assert.equal(!!halo,!blocked,'highlight only unobstructed actual sprite');
  if(halo)assert.equal(halo.dataset.motion,reduce?'static':'subtle');
  if(jobStatus==='queued'){tile.constructionStatus='active';f.advance(120);assert.equal(cue.dataset.constructionStatus,'active');assert.equal(cue.textContent,'✓ Wind Farm placed');assert.match(cue.attrs['aria-label'],/Construction started/)}
  C.events.emit('placement:confirmed',e);assert.equal(heard.length,1,'duplicate confirmation does not replay');
  f.advance(2500);assert.equal(nodes.length,0);
  C.events.emit('placement:confirmed',e);assert.equal(nodes.length,0,'expired confirmation cannot replay');
  tile.constructionStatus='complete';C.events.emit('world:construction-complete',at);f.advance(500);
  assert.equal(heard.filter(v=>v.presentation==='ordinary-completion').length,1,'actual completion remains a distinct event');
}
{
  const f=ordinaryCompletionFixture(),{C,at,w,tile,nodes}=f;tile.constructionStatus='active';
  w.constructionJobAt=()=>({id:at.id,enqueuedAt:at.placedAt,status:'active'});
  C.events.emit('placement:confirmed',{...at,moved:false,fromInventory:true});
  assert.ok(nodes.length);tile.placedAt++;C.events.emit('world:building-placed',at);assert.equal(nodes.length,0,'same-ID replacement retires placement immediately');
}
console.log('New inventory placement: exact live construction start, separate completion, no duplicate/move/reward/camera takeover, short-phone fallback and Comfort: ok');
