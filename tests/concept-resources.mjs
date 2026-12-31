import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';
const root=process.cwd(),failures=[],ok=(v,m)=>{if(!v)failures.push(m)};const handlers={};
const Codeopolis={events:{on(e,f){(handlers[e]||(handlers[e]=[])).push(f)},emit(e,p){for(const f of handlers[e]||[])f(p)}}};
const state={};const context=vm.createContext({window:{Codeopolis,state},Codeopolis,state,console,Date,Math,Number,Object,Array,Map,Set,JSON});vm.runInContext(fs.readFileSync(path.join(root,'src/progression/concept-resources.js'),'utf8'),context);
const R=Codeopolis.ConceptResources;
ok(R.conceptKey({district:'arrays'})==='materials','arrays should map to materials');
ok(R.conceptKey({district:'hash'})==='trade','hash should map to trade');
ok(R.conceptKey({district:'graphs'})==='research','graphs should map to research');
ok(R.conceptKey({district:'dp'})==='compute','dp should map to compute');
ok(R.conceptKey({pattern:'Distributed Systems'})==='infrastructure','systems keywords should map to infrastructure');
ok(R.conceptKey({pattern:'Fault Tolerant Debugging'})==='stability','reliability/debugging should map to stability');
ok(R.conceptKey({pattern:'mystery topic'})==='materials','unknown concepts should safely fall back to materials');
const easy=R.rewardFor({district:'graphs',diff:'Easy'}),medium=R.rewardFor({district:'graphs',diff:'Medium'}),hard=R.rewardFor({district:'graphs',diff:'Hard'});ok(easy.amount<medium.amount&&medium.amount<hard.amount,'difficulty should scale resource rewards');const repeat=R.rewardFor({district:'graphs',diff:'Medium',repeat:true});ok(repeat.amount<medium.amount,'repeat solves should earn reduced resources');
let a=R.award(state,{challenge:{id:'course-schedule',district:'graphs',pattern:'Topological Sort',diff:'Medium'}});ok(a.resourceId==='research'&&state.learningResources.balances.research===a.amount,'award should persist research balance');R.award(state,{challenge:{id:'house-robber',district:'dp',diff:'Medium'}});ok(state.learningResources.balances.compute>0,'dp award should persist compute');const saved=JSON.parse(JSON.stringify(state));const restored={learningResources:saved.learningResources};R.ensure(restored);ok(restored.learningResources.balances.research===state.learningResources.balances.research,'resource balances should survive save/reload');ok(Object.keys(restored.learningResources.balances).length===6,'all canonical balances should exist after normalization');
const before=restored.learningResources.balances.trade;R.award(restored,{challenge:{district:'hash',diff:'Easy'}});ok(restored.learningResources.balances.trade>before,'direct award API should support existing challenge metadata');
// The map guide uses the actual registry and live wallet, not a second currency.
vm.runInContext(fs.readFileSync(path.join(root,'src/progression/concept-resource-ui.js'),'utf8'),context);
restored.research=123;
const savedWallet=JSON.stringify(restored);
const guide=Codeopolis.ConceptResourceUI.guideSnapshot(restored);
ok(guide.rows.length===6,'guide includes empty supplies');
ok(guide.rows.every(r=>r.balance===R.balances(restored)[r.id]&&r.capacity===R.capacities(restored)[r.id]&&r.desc===R.RESOURCE_DEFS[r.id].desc),'guide matches actual wallet and registry');
ok(guide.researchPoints===123&&guide.rows.find(r=>r.id==='research').balance!==123,'Research points are separate from spendable supplies');
ok(JSON.stringify(restored)===savedWallet,'reading an initialized wallet must not change it');
const fresh={research:0},freshGuide=Codeopolis.ConceptResourceUI.guideSnapshot(fresh);
ok(freshGuide.rows.every(r=>r.balance===0&&r.capacity===R.DEFAULT_CAP),'fresh read includes all six zero supplies with default capacity');
ok(!fresh.learningResources,'guide snapshot must not initialize or mutate a fresh wallet');
// A compact map wallet is a pure read of the real spendable balances. Last
// actually earned positive grant remains the primary supply even if spent;
// a zero-capacity award, spend or refund does not invent a new focus.
const U=Codeopolis.ConceptResourceUI;
ok(typeof U.compactSnapshot==='function','mobile map wallet needs an actual coin and supply snapshot');
if(U.compactSnapshot){
  const wallet={money:99.9,research:700,learningResources:{balances:{materials:12,trade:0,research:18},capacity:{materials:250,trade:250,research:250},history:[
    {id:'research',amount:18},{id:'trade',amount:5},{id:'compute',amount:0}
  ]}};
  const raw=JSON.stringify(wallet),view=U.compactSnapshot(wallet);
  ok(view.coins===99,'whole spendable Coins must not round up beyond affordability');
  ok(view.rows[0].id==='trade'&&view.rows[0].balance===0,'last genuinely earned supply still reveals depletion');
  ok(view.rows[1].id==='materials'&&view.rows[1].balance===12,'second slot shows actual remaining stock');
  ok(U.guideSnapshot(wallet).coins===99,'full wallet guide names exact whole Coins separately');
  ok(JSON.stringify(wallet)===raw,'wallet strip must neither normalize nor mutate a model');
  const empty=U.compactSnapshot({});
  ok(empty.coins===0&&empty.rows[0].id==='materials'&&empty.rows[1].id==='trade','honest fresh fallback, no fake balances');
  ok(U.compactSnapshot({money:7,learningResources:{balances:{research:2.9}}}).rows[0].balance===2,'only whole available units shown, no rounding up');
}
// Actual compact renderer guards every text/attribute write, even when the
// ordinary economy render updates repeatedly. Coin-only changes do not
// rebuild another supply or the quick action under a player's finger.
let writes=0;
const metric=()=>{let value='';return{get textContent(){return value},set textContent(v){writes++;value=v}}};
const cell=()=>{
  const name=metric(),balance=metric();let title='';
  return{dataset:new Proxy({},{set(o,k,v){writes++;o[k]=v;return true}}),
    get title(){return title},set title(v){writes++;title=v},
    querySelector(s){return s==='span'?name:balance}};
};
const coin=metric(),slots=[cell(),cell()],fake=Object.create(U.prototype);
fake.state={money:10.8,learningResources:{balances:{materials:4,trade:2}}};
fake.compact={querySelector(s){if(s==='[data-compact-coins]')return coin;return slots[Number(s.match(/"(\d+)"/)[1])]}};
fake.refreshCompact();const firstWrites=writes;
ok(coin.textContent==='10'&&firstWrites>0,'initial compact renderer shows actual floor and supplies');
fake.refreshCompact();ok(writes===firstWrites,'unchanged wallet does zero DOM writes');
fake.state.money=11.2;fake.refreshCompact();
ok(coin.textContent==='11'&&writes===firstWrites+1,'Coin-only growth changes only existing number text');
const guideSource=fs.readFileSync(path.join(root,'src/progression/concept-resource-ui.js'),'utf8');
const layoutSource=fs.readFileSync(path.join(root,'src/platform/city-hud-layout.js'),'utf8');
ok(guideSource.includes("open.className='p2-supplies-fab'")&&guideSource.includes('this.host.append(open)'),'new guide lives in the existing dock, not inside the resource strip');
ok(layoutSource.includes("'p2-supplies-fab'"),'dock routes the 44px Supplies action');


if(failures.length){console.error('CONCEPT RESOURCE TESTS FAILED');for(const f of failures)console.error(' - '+f);process.exit(1)}console.log('Concept resources passed: taxonomy, curriculum mapping, difficulty/repeat scaling, awards, fallback, and persistence verified.');