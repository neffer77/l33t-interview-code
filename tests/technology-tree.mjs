import fs from'node:fs';import vm from'node:vm';import path from'node:path';
const root=process.cwd(),fail=[],ok=(v,m)=>{if(!v)fail.push(m)},listeners={},events={on(n,f){(listeners[n]||(listeners[n]=[])).push(f)},emit(n,p){for(const f of listeners[n]||[])f(p)}};
const C={events,ConceptResources:{RESOURCE_DEFS:{materials:{name:'Materials'},trade:{name:'Trade'},research:{name:'Research'},compute:{name:'Compute'},infrastructure:{name:'Infrastructure'},stability:{name:'Stability'}},balances:s=>({...s.learningResources.balances}),spend(s,c){for(const[k,n]of Object.entries(c))if((s.learningResources.balances[k]||0)<n)return{ok:false};for(const[k,n]of Object.entries(c))s.learningResources.balances[k]-=n;return{ok:true}}},ConceptMastery:{all:s=>Object.values(s.mastery||{}).map(x=>({concept:x,level:{level:x.level}}))},AgeProgression:{current:s=>({level:s.eraLevel||1})}};
C.BuildingRegistry={status(_w,s,id){return{def:{id,district:id.includes('graph')?'graphs':id.includes('optimizer')?'dp':id.includes('systems')?'systems':id.includes('reliability')?'reliability':'arrays'},owned:(s.buildings||[]).includes(id)?1:0,locked:null}}};
const ctx=vm.createContext({window:{Codeopolis:C},Codeopolis:C,console,Date,Math,Number,Object,Array,Set,Map,JSON});vm.runInContext(fs.readFileSync(path.join(root,'src/progression/technology-tree.js'),'utf8'),ctx);
const T=C.TechnologyTree,fresh=()=>({eraLevel:1,tech:[],buildings:[],learningResources:{balances:{materials:250,trade:250,research:250,compute:250,infrastructure:250,stability:250}},mastery:{a:{id:'arrays',district:'materials',level:5},a2:{id:'strings',district:'materials',level:5},b:{id:'hash',district:'trade',level:5},b2:{id:'heap',district:'trade',level:5},c:{id:'graphs',district:'research',level:5},c2:{id:'trees',district:'research',level:5},c3:{id:'bfs',district:'research',level:5},d:{id:'dp',district:'compute',level:5},d2:{id:'greedy',district:'compute',level:5},d3:{id:'optimization',district:'compute',level:5},e:{id:'systems',district:'infrastructure',level:5},e2:{id:'networking',district:'infrastructure',level:5},e3:{id:'concurrency',district:'infrastructure',level:5},f:{id:'reliability',district:'stability',level:5},f2:{id:'testing',district:'stability',level:5},f3:{id:'security',district:'stability',level:5}}});
let s=fresh();ok(T.TECHS.length>=10,'tree should contain a meaningful technology graph');for(const t of T.TECHS)for(const p of t.requires)ok(!!T.BY_ID[p],`${t.id} prerequisite ${p} must exist`);
function visit(id,stack=new Set(),done=new Set()){if(stack.has(id))return false;if(done.has(id))return true;stack.add(id);for(const p of T.BY_ID[id].requires)if(!visit(p,stack,done))return false;stack.delete(id);done.add(id);return true}for(const t of T.TECHS)ok(visit(t.id),'technology graph must be acyclic');
let st=T.status(s,'foundational_engineering');ok(st.researchable,'first technology should be researchable with mastery/resources');const before=s.learningResources.balances.materials,r=T.research(s,'foundational_engineering');ok(r.ok&&T.unlocked(s,'foundational_engineering'),'research should unlock technology');ok(s.learningResources.balances.materials===before-T.BY_ID.foundational_engineering.cost,'research should deduct resource cost');
st=T.status(s,'indexed_data');ok(!st.researchable&&st.missing.some(m=>m.type==='age'),'age should gate later technology');s.eraLevel=2;ok(T.status(s,'indexed_data').researchable,'age + prerequisite + mastery should make technology researchable');T.research(s,'indexed_data');T.research(s,'tree_structures');s.eraLevel=3;ok(T.status(s,'graph_traversal').researchable,'graph branch should unlock sequentially');
T.install(s);let bs=C.BuildingRegistry.status({},s,'graph-lab');ok(bs.locked&&bs.requiredTechnology==='graph_traversal','advanced graph buildings should require graph technology');T.research(s,'graph_traversal');bs=C.BuildingRegistry.status({},s,'graph-lab');ok(!bs.locked,'graph building should unlock after technology research');
let owned=fresh();owned.buildings=['systems-grid'];T.install(owned);let os=C.BuildingRegistry.status({},owned,'systems-grid');ok(os.owned>0&&!os.locked,'already-owned buildings must remain migration-safe');
const snap=T.snapshot(s);ok(snap.unlocked.includes('graph_traversal')&&snap.nodes.length===T.TECHS.length,'snapshot should expose unlocked technologies and all nodes');
// Both systems share the saved tech ID array; the tree must count only its own nodes.
const mixed=fresh();mixed.tech=['arrays','maps','energy'];
const initial=T.snapshot(mixed);
ok(initial.unlocked.length===0&&initial.nodes.every(n=>!n.unlocked),'ordinary city research must not inflate concept-tree progress');
mixed.learningResources.balances.trade=23;
const indexed=T.status(mixed,'indexed_data');
ok(indexed.requirements?.length===4,'Indexed Data must expose all four exact gate rows');
ok(indexed.requirements?.some(r=>r.type==='age'&&r.have===1&&r.need===2&&!r.met),'age progress must be exact');
ok(indexed.requirements?.some(r=>r.type==='mastery'&&r.have===2&&r.need===2&&r.met),'branch mastery must show fulfilled progress');
ok(indexed.requirements?.some(r=>r.type==='resource'&&r.have===23&&r.need===24&&!r.met),'spendable Trade must use the actual wallet');
ok(indexed.requirements?.some(r=>r.type==='tech'&&r.id==='foundational_engineering'&&!r.met),'actual prerequisite must be named');
const originalTrade=mixed.learningResources.balances.trade;
ok(!T.research(mixed,'indexed_data').ok&&mixed.learningResources.balances.trade===originalTrade,'locked purchase cannot charge');
const material=mixed.learningResources.balances.materials;
T.research(mixed,'foundational_engineering');T.research(mixed,'foundational_engineering');
ok(mixed.learningResources.balances.materials===material-18,'repeat purchase only spends once');
ok(T.snapshot(mixed).unlocked.join() === 'foundational_engineering','only actual concept technology appears in count');
mixed.eraLevel=2;mixed.learningResources.balances.trade=24;
ok(T.status(mixed,'indexed_data').researchable,'same genuine gate logic makes Indexed Data available');
T.research(mixed,'indexed_data');T.research(mixed,'indexed_data');
ok(mixed.learningResources.balances.trade===0&&T.snapshot(mixed).unlocked.length===2,'unlock spends Trade once and counts both concept nodes');
if(fail.length){console.error('TECHNOLOGY TREE FAILED');for(const f of fail)console.error(' - '+f);process.exit(1)}console.log('Technology tree passed: graph integrity, prerequisites, ages, mastery/resources, research costs, building gates, migration, and snapshot verified.');
// The original Research catalog and its purchase path fund the actual Wind Farm,
// independently of the advanced concept-resource technology tree above.
const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const legacy=vm.createContext({state:{tech:[],research:10,money:450,buildings:['house']},window:{},persist(){}});
vm.runInContext(app.slice(app.indexOf('const TECH='),app.indexOf('const EVENTS='))+
  app.slice(app.indexOf('function techLockedReason'),app.indexOf('function renderEvents')),legacy);
const l=legacy.state;
const run=s=>vm.runInContext(s,legacy);
const read=()=>run('windFarmResearch()');
const market=()=>run("cityResearchPath('maps')");
const oldRead=JSON.stringify(l);
const gates=market();
if(gates.map(x=>x.id).join()!=='arrays,maps'||gates[0].balance!==10||gates[1].missingPrerequisites.join()!=='Array Engineering'||gates[1].unlocked)
  throw Error('Hash Market must report the exact ordinary path, balance, and prerequisite');
if(JSON.stringify(l)!==oldRead)throw Error('Opening city research must not mutate the save');

if(read().step.id!=='arrays'||read().shortage!==30)throw Error('Wind Farm should first name 30 more Research for Array Engineering');
run("buyTech('energy')");
if(l.research!==10||l.tech.length)throw Error('The actual purchase must refuse skipping Array Engineering');
l.research=41;
run("buyTech('arrays')");
if(l.research!==1||l.tech.join()!=='arrays'||read().step.id!=='energy'||read().shortage!==119)throw Error('Only explicit Array research may advance the review to Grid Engineering');
l.research=120;
run("buyTech('energy'); buyTech('energy')");
if(l.research!==0||l.tech.join()!=='arrays,energy'||read()!==null||l.money!==450||l.buildings.join()!=='house')throw Error('Grid Engineering should spend exactly once without buying a Wind Farm');
console.log('Wind Farm legacy research guidance: exact prerequisite, deficit, and explicit one-time purchases: ok');

// Independent model fixture reproduces the owner's apparent 5/24 wallet
// and 11-more-earned mismatch using the actual resource, registry, research
// and purchase code. No fixture credits are described as human/earned play.
{
  const model={events:{emit(){},on(){}},AgeProgression:{current:s=>({level:s.eraLevel})},
    ConceptMastery:{all:s=>s.mastery},CurriculumDistricts:{summary:()=>({trade:{maturity:{level:1}}})}};
  const context=vm.createContext({window:{Codeopolis:model}});
  for(const file of ['src/progression/concept-resources.js','src/progression/multi-resource-economy.js',
    'src/civilization/building-registry.js','src/progression/resource-gated-buildings.js',
    'src/progression/technology-tree.js','src/civilization/building-catalog-ui.js'])
    vm.runInContext(fs.readFileSync(file,'utf8'),context);
  const state={eraLevel:1,tech:['arrays','maps'],money:936,buildings:[],
    learningResources:{balances:{trade:5,materials:26},earned:{trade:13,materials:26}},
    mastery:[{concept:{district:'arrays'},level:{level:2}},{concept:{district:'hash'},level:{level:2}}]};
  const def={id:'market',name:'Hash Market',district:'hash',cost:320,requiresTech:'maps'};
  const world={buildingDef:()=>def,placedBuildings:()=>[],inventory:()=>state.buildings.includes('market')?[{id:'market',count:1}]:[]};
  model.ConceptResources.ensure(state);model.ResourceGatedBuildings.install();model.TechnologyTree.install(state);
  const legacy={unlocked:true,cost:70,balance:0,missingPrerequisites:[]};
  const info=()=>{const row=model.BuildingRegistry.status(world,state,'market'),indexed=model.TechnologyTree.status(state,'indexed_data');
    return {row,indexed,display:model.BuildingCatalogUI.marketDecision(row,indexed,legacy,state.learningResources.earned)}};
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  let x=info();
  check(x.row.affordable&&!!x.row.locked&&!x.display.ready,'wallet can already afford building even while lifetime/research gates lock');
  check(x.indexed.requirements.find(r=>r.type==='resource').have===5&&x.row.resourceGate.earned===13,'actual independent wallet and lifetime gate inputs');
  check(x.display.wallet.text.includes('5 / 24')&&x.display.wallet.text.includes('19 more needed in wallet')&&
    x.display.lifetime[0].text.includes('13 / 24')&&x.display.lifetime[0].text.includes('11 more to earn'),'exact distinct owner-screen counts');
  const saved=JSON.stringify(state);
  check(!model.MultiResourceEconomy.purchaseBuilding(world,state,'market').ok&&JSON.stringify(state)===saved,'locked Build cannot charge or grant inventory');
  check(!model.TechnologyTree.research(state,'indexed_data').ok&&JSON.stringify(state)===saved,'locked review/research cannot consume wallet');
  // Explicit actual model research and resource transactions (fixture only).
  state.eraLevel=2;state.mastery.push({concept:{district:'structures'},level:{level:2}});
  check(model.TechnologyTree.research(state,'foundational_engineering').ok,'actual foundational research');
  model.ConceptResources.award(state,{source:'model-fixture',rewardOverride:{resourceId:'trade',amount:19}});
  check(state.learningResources.balances.trade===24&&state.learningResources.earned.trade===32,'actual award increases both independently');
  x=info();check(x.indexed.researchable&&x.display.wallet.met&&x.display.lifetime[0].met,'actual prerequisites and lifetime met');
  check(model.TechnologyTree.research(state,'indexed_data').ok,'explicit concept research');
  x=info();
  check(x.indexed.unlocked&&state.learningResources.balances.trade===0&&state.learningResources.earned.trade===32,'research spends wallet not lifetime earned');
  check(!x.row.locked&&!x.row.affordable&&x.display.action==='Build · Need supplies'&&x.display.wallet.met&&x.display.lifetime[0].met,'unlocked research not the same as funded construction');
  const insufficient=JSON.stringify(state);
  check(!model.MultiResourceEconomy.purchaseBuilding(world,state,'market').ok&&JSON.stringify(state)===insufficient,'no premature purchase when wallet spent on research');
  model.ConceptResources.award(state,{source:'model-fixture',rewardOverride:{resourceId:'trade',amount:4}});
  x=info();check(x.display.action==='Build'&&x.display.ready,'separate actual building quote ready');
  const money=state.money,materials=state.learningResources.balances.materials;
  const bought=model.MultiResourceEconomy.purchaseBuilding(world,state,'market');
  check(bought.ok&&state.money===money-176&&state.learningResources.balances.trade===0&&state.learningResources.balances.materials===materials-2,'explicit Build exact independent quote debit');
  check(info().display.action==='Place owned ×1','paid inventory explicit Place, not a new research purchase');
  const paid=JSON.stringify(state);check(model.MultiResourceEconomy.purchaseBuilding(world,state,'market').owned&&JSON.stringify(state)===paid,'paid inventory does not charge twice');
  console.log('Hash Market actual model fixture: 5/24 wallet vs 13/24 lifetime; locked rejection, research consumes wallet only, independent purchase and no double debit.');
}
