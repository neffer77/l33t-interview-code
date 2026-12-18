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
