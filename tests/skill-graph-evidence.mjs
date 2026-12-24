import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const challenges=[
  {id:'two-sum',title:'Two Sum',pattern:'Hash Map'},
  {id:'valid-parens',title:'Valid Parentheses',pattern:'Stack'},
  {id:'max-profit',title:'Best Time to Buy and Sell Stock',pattern:'One Pass'},
  {id:'binary-search',title:'Binary Search',pattern:'Binary Search'},
  {id:'contains-duplicate',title:'Contains Duplicate',pattern:'Hash Set',skillIds:['hash.sets','python.hashability','not-a-skill','hash.sets']},
  {id:'valid-anagram',title:'Valid Anagram',pattern:'Frequency Map',skillIds:['hash.frequency']}
];
const modules={}, events=[], storage=new Map([['codeopolis-phase26-skills-v1',JSON.stringify({evidence:{'hash.sets':{passes:7,challengeIds:['two-sum'],firstAt:1,lastAt:999999999}}})]]);
const C={register:(key,clazz)=>modules[key]=clazz,get:key=>modules[key],events:{emit:(name,payload)=>events.push({name,payload})}};
const window={Codeopolis:C}, localStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)};
const context=vm.createContext({window,localStorage,CHALLENGES:challenges,Date,console});
const app=fs.readFileSync('app.js','utf8');
vm.runInContext(fs.readFileSync('src/curriculum/skill-graph.js','utf8'),context);
vm.runInContext(app.slice(app.indexOf('function recordHistory('),app.indexOf('function nextChallenge(')),context);
const Graph=modules.SkillGraph;
const history=(s,c,passed,stage,coached=false,assisted=false)=>{
  context.state=s;
  context.recordHistory(c,passed,1,stage,coached,assisted);
  return s.history[0];
};
const state={history:[],hints:0,hintsByChallenge:{},rewardMeta:{passMarks:{}}};
const model=new Graph(state);
const status=id=>model.status(id);
assert.equal(status('hash.sets'),'Unseen','unverified legacy counter must not be used as independent evidence');
assert.equal(status('hash.maps'),'Unseen');
assert.equal(history(state,challenges[0],false,'hidden').skillEvidence,undefined);
assert.equal(status('hash.maps'),'Unseen');
const first=history(state,challenges[0],true,'all');
assert.equal(first.skillEvidence,'independent','canonical history write classifies actual typed acceptance');
assert.equal(status('hash.maps'),'Solved');
assert.equal(status('hash.sets'),'Unseen','Two Sum is not a Set membership solve');
assert.equal(status('complexity.time'),'Unseen','correctness tests alone do not certify runtime complexity');
const one=model.snapshot().find(x=>x.id==='hash.maps').evidence;
assert.deepEqual(Array.from(one.challengeIds),['two-sum']);
assert.equal(one.passes,1);
assert.equal(model.acceptedCount(),1);
assert.equal(one.firstAt,Date.parse(first.at));
history(state,challenges[0],true,'all');
assert.equal(model.snapshot().find(x=>x.id==='hash.maps').evidence.passes,1,'replay cannot duplicate or auto-promote');
history(state,challenges[1],true,'all',true,false);
assert.equal(status('stack.basic'),'Unseen','approach coaching is not independent');
history(state,challenges[1],true,'all',false,true);
assert.equal(status('stack.basic'),'Unseen','board or copied board is not independent');
state.hintsByChallenge['valid-parens']=1;
assert.equal(history(state,challenges[1],true,'all').skillEvidence,'hinted');
assert.equal(status('stack.basic'),'Unseen');
state.rewardMeta.passMarks['valid-parens']={hints:1};
history(state,challenges[1],true,'all');
assert.equal(status('stack.basic'),'Solved','later clean accepted Python can provide evidence');
history(state,challenges[2],true,'all');
history(state,challenges[3],true,'all');
assert.equal(status('arrays.linear_scan'),'Solved');
assert.equal(status('search.binary'),'Solved');
history(state,challenges[4],true,'all');
assert.equal(status('hash.sets'),'Solved');
assert.equal(status('python.hashability'),'Solved');
assert.equal(model.snapshot().find(x=>x.id==='hash.sets').evidence.passes,1);
assert.equal(model.snapshot().some(x=>x.id==='not-a-skill'),false);
assert.ok(model.snapshot().every(x=>['Unseen','Solved'].includes(x.status)));
assert.equal(model.record?.('valid-anagram'),false,'bare old event cannot mint evidence');
const saved=JSON.parse(JSON.stringify(state));
saved.history=[];
const cold=new Graph(saved);
assert.equal(cold.status('hash.maps'),'Solved','evidence survives capped history and cold load');
assert.equal(cold.status('stack.basic'),'Solved');
assert.equal(new Graph({history:[]}).status('hash.maps'),'Unseen','new city never leaks previous graph');
const legacy={history:[{id:'two-sum',passed:true,stage:'all',at:'2026-12-01T00:00:00Z'}]};
assert.equal(new Graph(legacy).status('hash.maps'),'Unseen','do not backfill uncertain provenance');
const explicit={history:[{...first}]};
assert.equal(new Graph(explicit).status('hash.maps'),'Solved','explicit canonical row recovers evidence if startup interrupted');
const bad={history:[{...first,assemblyAssisted:true},{...first,stage:'visible'},{...first,passed:false},{...first,id:'bogus'},{...first,at:'not-date'}]};
assert.equal(new Graph(bad).status('hash.maps'),'Unseen','reject corrupt or inconsistent evidence');
assert.equal(new Graph(explicit).olderAcceptedCount(),0);
assert.equal(new Graph(legacy).olderAcceptedCount(),1);
assert.ok(storage.has('codeopolis-phase26-skills-v1'),'legacy storage left untouched');
console.log('Independent Skill Graph evidence: authoritative accepted history, exact tags, no duplicate/promotion, provenance and isolated cold save: OK');
