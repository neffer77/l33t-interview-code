import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const emitted=[];const state={eraLevel:1};const C={events:{on(){},emit(n,p){emitted.push([n,p])}},AgeProgression:{snapshot:s=>({current:{level:s.eraLevel,short:'Foundations'},next:s.eraLevel===1?{level:2,short:'Data Structures',icon:'🏘️'}:null,readiness:s.ready?{ready:true,missing:[]}:{ready:false,missing:[{type:'mastery'}]},maxed:s.eraLevel>1}),formatMissing:()=> 'mastery incomplete',advance(s){if(!s.ready)return{ok:false};const from={level:s.eraLevel,short:'Foundations'},to={level:++s.eraLevel,short:'Data Structures',icon:'🏘️'};return{ok:true,from,to}}}};const ctx={window:{Codeopolis:C},console};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/progression/town-center-advancement.js','utf8'),ctx);const T=C.TownCenterAdvancement;
assert.equal(T.status(state,{}).ready,false);assert.equal(T.advance(state,{}).ok,false);state.ready=true;const out=T.advance(state,{});assert.equal(out.ok,true);assert.equal(state.eraLevel,2);assert.equal(out.ceremony.level,2);assert.equal(T.ensure(state).history.length,1);assert.equal(emitted.some(([n])=>n==='town-center:advanced'),true);assert.equal(emitted.some(([n])=>n==='town-center:ceremony'),true);T.clearCeremony(state);assert.equal(T.ensure(state).lastCeremony,null);console.log('P4-B Town Center advancement: ok');

// Only authoritative matched judge events can write the selected route's receipt.
const practice={eraLevel:1,current:'valid-parens'};
let have=0;
C.AgeProgression.townshipProgress=()=>[{id:'introduced',have,need:3}];
const stack={challengeId:'valid-parens',source:'judge',concept:{id:'stack',name:'Stack'},
  xp:10,previousLevel:{level:0},level:{level:1}};
T.selectPractice(practice,'valid-parens');
assert.equal(T.recordPractice(practice,{},stack),null);
T.selectPractice(practice,'valid-parens','town-center');
assert.equal(T.recordPractice(practice,{},{...stack,source:'example'}),null);
assert.equal(T.recordPractice(practice,{},{...stack,challengeId:'two-sum'}),null);
assert.equal(T.practiceReceipt(practice,T.status(practice,{})),null);
have=1;
assert.equal(T.recordPractice(practice,{},stack).kind,'introduced');
assert.equal(T.practiceReceipt(practice,T.status(practice,{})).have,1);
const saved=JSON.parse(JSON.stringify(practice));
assert.equal(T.practiceReceipt(saved,T.status(saved,{})).concept,'Stack');
assert.equal(T.recordPractice(saved,{},{...stack,xp:0,previousLevel:{level:1}}).kind,'already');
T.selectPractice(saved,'valid-parens');
assert.equal(T.recordPractice(saved,{},stack),null);
assert.equal(T.practiceReceipt(saved,{current:{level:2},next:{level:3}}),null);
T.selectPractice(practice,'valid-parens','town-center');
have=0;
assert.equal(T.recordPractice(practice,{},{...stack,xp:0,level:{level:0}}).kind,'not-credited');
console.log('Town Center practice attribution: source and challenge guard, persisted once-per-concept receipt, no credit for blocked pass: OK');
