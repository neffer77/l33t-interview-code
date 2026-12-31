import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=process.cwd(),failures=[],ok=(v,m)=>{if(!v)failures.push(m)};
const listeners={};const events={emit(n,p){for(const f of listeners[n]||[])f(p)},on(n,f){(listeners[n]||(listeners[n]=[])).push(f)}};
const Codeopolis={util:{key:(x,y)=>`${x},${y}`,clamp:(v,a,b)=>Math.min(b,Math.max(a,v))},events,registry:new Map(),register(n,v){this.registry.set(n,v)},get(n){return this.registry.get(n)}};
const BUILDINGS=[{id:'array-yard',name:'Array Yard',icon:'🪵',cost:220,district:'arrays'},{id:'graph-lab',name:'Graph Lab',icon:'🔬',cost:330,district:'graphs',researchRate:8},{id:'reliability-center',name:'Reliability Center',icon:'🛡️',cost:440,district:'reliability'}];
const context=vm.createContext({window:{Codeopolis},Codeopolis,BUILDINGS,console,Date,Math,Number,Object,Array,Map,Set,JSON,productionRates:undefined});const run=p=>vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context,{filename:p});
run('src/game/world.js');run('src/progression/concept-resources.js');run('src/civilization/building-registry.js');run('src/civilization/placement-model.js');Codeopolis.get('PlacementModel').install();run('src/civilization/building-management.js');Codeopolis.get('BuildingManagement').install();run('src/progression/multi-resource-economy.js');Codeopolis.MultiResourceEconomy.install();
const state={money:1000,population:30,energy:30,buildings:[],learningResources:{balances:{materials:100,trade:100,research:100,compute:100,infrastructure:100,stability:100},capacity:{materials:250,trade:250,research:250,compute:250,infrastructure:250,stability:250},earned:{},history:[]},world:{version:3,width:10,height:8,migrated:true,tiles:{},camera:{zoom:1,panX:0,panY:0},stats:{}}};
const World=Codeopolis.get('WorldSystem'),world=new World(state),E=Codeopolis.MultiResourceEconomy,R=Codeopolis.ConceptResources;
// Exercise the real legacy sticker check alongside the actual modern quote.
context.buildingLockedReason=b=>b.requiresTech?'Requires research':state.money<b.cost?'Not enough money':'';
state.money=121;
const exactPrice=Codeopolis.BuildingRegistry.status(world,state,'array-yard');
ok(!exactPrice.locked&&exactPrice.affordable&&exactPrice.canAcquire,'modern exact quoted 121 Coins cannot be blocked by obsolete 220-Coin sticker');
ok(Codeopolis.BuildingRegistry.lockReason(state,exactPrice.def)==='Not enough money','legacy free-growth/lockReason callers still use their existing gate');
ok(Codeopolis.BuildingRegistry.lockReason(state,{...exactPrice.def,requiresTech:'arrays'},{useEconomyPrice:true})==='Requires research','modern quote never bypasses a genuine research lock');
state.money=120;const shortQuote=Codeopolis.BuildingRegistry.status(world,state,'array-yard');
ok(!shortQuote.locked&&!shortQuote.affordable&&shortQuote.missing.money===1,'one Coin real quote shortfall is an affordability reason, not a mastery lock');
state.money=1000;
delete context.buildingLockedReason;
const arrayCost=E.buildCost(Codeopolis.BuildingRegistry.definition(world,'array-yard'));ok(arrayCost.money===121,'building money cost should be reduced to 55% of legacy cost');ok(arrayCost.resources.materials>0&&arrayCost.resources.trade>0,'array building should require materials plus trade support');
const graphCost=E.buildCost(Codeopolis.BuildingRegistry.definition(world,'graph-lab'));ok(graphCost.resources.research>0&&graphCost.resources.materials>0,'graph building should require research plus materials');
const reliabilityCost=E.buildCost(Codeopolis.BuildingRegistry.definition(world,'reliability-center'));ok(reliabilityCost.resources.stability>0&&reliabilityCost.resources.infrastructure>0,'reliability building should require stability plus infrastructure');
const moneyBefore=state.money,balancesBefore=R.balances(state);let p=E.purchaseBuilding(world,state,'graph-lab');ok(p.ok,'affordable building purchase should succeed');ok(state.buildings.includes('graph-lab'),'purchase should add building ownership');ok(state.money===moneyBefore-graphCost.money,'purchase should deduct money component');ok(R.balances(state).research===balancesBefore.research-graphCost.resources.research,'purchase should deduct primary resource');
const poor={money:999,population:10,energy:10,buildings:[],learningResources:{balances:{materials:0,trade:0,research:0,compute:0,infrastructure:0,stability:0},capacity:{},earned:{},history:[]},world:{version:3,width:10,height:8,migrated:true,tiles:{},camera:{zoom:1,panX:0,panY:0},stats:{}}};const poorWorld=new World(poor),poorMoney=poor.money,poorBalances=R.balances(poor);p=E.purchaseBuilding(poorWorld,poor,'graph-lab');ok(!p.ok,'purchase should fail when learning resources are missing');ok(poor.money===poorMoney,'failed purchase must not deduct money');ok(JSON.stringify(R.balances(poor))===JSON.stringify(poorBalances),'failed purchase must not partially deduct resources');
state.buildings.push('graph-lab');ok(world.placeBuilding('graph-lab',2,2,{construction:false}).ok,'owned graph lab should place');const up=world.multiResourceUpgradeCost(2,2);ok(up.money>0&&up.resources.research>0,'upgrade should have money and resource components');const beforeUpgradeMoney=state.money,beforeUpgradeResearch=R.balances(state).research;const ur=world.upgradeBuilding(2,2,state);ok(ur.ok&&world.buildingLevel(2,2)===2,'multi-resource upgrade should increase level');ok(state.money===beforeUpgradeMoney-up.money,'upgrade should deduct its money cost');ok(R.balances(state).research===beforeUpgradeResearch-up.resources.research,'upgrade should deduct research');
// A UI snapshot before a purchase and a later one after rendering are not
// an atomic wallet receipt. Reproduce the observed extra income before/after
// a real Level 3 upgrade, then check the exact synchronous debit event.
const fundedMoney=state.money,fundedWallet=R.balances(state),nextCost=world.multiResourceUpgradeCost(2,2),source='upgrade:graph-lab:L3';
const resourcesObserved=[],coinsObserved=[];const originalSpend=R.spend;
R.spend=function(s,cost,reason){const before={money:s.money,wallet:R.balances(s)},r=originalSpend.apply(this,arguments);if(reason===source)resourcesObserved.push({before,after:{money:s.money,wallet:R.balances(s)},cost,ok:r.ok});return r};
events.on('economy:spent',e=>{if(e.source===source)coinsObserved.push(e)});
events.on('world:building-upgraded',e=>{if(e.id==='graph-lab'&&e.level===3)state.money+=3.25});
state.money+=8.5; // Unrelated income during the interval, not a purchase credit.
let finalUpgrade;try{finalUpgrade=world.upgradeBuilding(2,2,state)}finally{R.spend=originalSpend}
ok(finalUpgrade.ok&&world.buildingLevel(2,2)===3,'real second upgrade must apply once');
ok(state.money>fundedMoney-nextCost.money+2,'old cross-UI delta would falsely fail despite unrelated income');
ok(resourcesObserved.length===1&&coinsObserved.length===1,'exactly one resource call and coin transaction');
const observed=resourcesObserved[0],cash=coinsObserved[0],expectedWallet=Object.fromEntries(Object.entries(fundedWallet).map(([id,n])=>[id,n-(nextCost.resources[id]||0)]));
ok(observed.ok&&JSON.stringify(observed.cost)===JSON.stringify(nextCost.resources),'real resource debit matches quote');
ok(cash.money===observed.after.money-nextCost.money,'exact synchronous coin receipt debits actual quote, regardless of other income');
ok(JSON.stringify(cash.cost)===JSON.stringify(nextCost),'coin receipt carries same complete quote');
ok(JSON.stringify(observed.before.wallet)===JSON.stringify(fundedWallet)&&JSON.stringify(observed.after.wallet)===JSON.stringify(expectedWallet)&&JSON.stringify(cash.balances)===JSON.stringify(expectedWallet)&&JSON.stringify(R.balances(state))===JSON.stringify(expectedWallet),'actual resource balances exactly debit quote, no duplicate spend');
console.log('Upgrade transaction boundary: legitimate unrelated coin income fails a cross-UI delta, but exact one synchronous coin/resource debit remains correct');
const capState={learningResources:{balances:{materials:249},capacity:{materials:250},earned:{},history:[]}};const award=R.award(capState,{challenge:{district:'arrays',diff:'Hard'}});ok(award.amount===1&&R.balances(capState).materials===250,'awards should clamp at resource storage capacity');
const beforeRefund=R.balances(state).research;const d=world.demolishBuilding(2,2);ok(d.ok,'demolition should succeed');ok(d.resourceRefund&&Object.keys(d.resourceRefund).length>0,'demolition should refund learning resources');ok(R.balances(state).research>=beforeRefund,'demolition resource refund should restore primary resources');
if(failures.length){console.error('MULTI RESOURCE ECONOMY TESTS FAILED');for(const f of failures)console.error(' - '+f);process.exit(1)}console.log('Multi-resource economy passed: build costs, atomic spending, upgrades, storage caps, district mappings, and demolition refunds verified.');