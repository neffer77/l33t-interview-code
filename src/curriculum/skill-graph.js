(function(C){'use strict';const SKILLS=[
['arrays.linear_scan','Linear scan','Arrays',[]],['arrays.sliding_window','Sliding window','Arrays',['arrays.linear_scan']],['arrays.invariants','Window/pointer invariants','Arrays',['arrays.linear_scan']],['arrays.intervals','Intervals','Arrays',['arrays.sorting']],['arrays.sorting','Sorting transformations','Arrays',[]],
['hash.maps','Dictionary lookup','Hashing',[]],['hash.sets','Set membership','Hashing',[]],['hash.frequency','Frequency maps','Hashing',['hash.maps']],['python.hashability','Hashability','Python',[]],['python.counter','Counter/defaultdict','Python',['hash.frequency']],['python.heapq','heapq','Python',[]],['python.deque','deque','Python',[]],['python.sort_keys','Sorting keys/tuples','Python',[]],['python.mutability','Mutability/copying','Python',[]],
['search.binary','Binary search','Search',[]],['search.boundaries','Binary-search boundaries','Search',['search.binary']],
['stack.basic','Stack semantics','Structures',[]],['stack.monotonic','Monotonic stack','Structures',['stack.basic']],['heap.top_k','Top-k heaps','Structures',['python.heapq']],
['graphs.dfs','DFS traversal','Graphs',[]],['graphs.bfs','BFS traversal','Graphs',['python.deque']],['graphs.multi_source','Multi-source BFS','Graphs',['graphs.bfs']],['graphs.cycle_detection','Cycle detection','Graphs',['graphs.dfs']],['graphs.topological','Topological sort','Graphs',['graphs.cycle_detection']],
['dp.recurrence','DP recurrence','Dynamic Programming',[]],['dp.space_optimization','DP space optimization','Dynamic Programming',['dp.recurrence']],['dp.grid','Grid DP','Dynamic Programming',['dp.recurrence']],
['complexity.time','Time complexity','Foundations',[]],['complexity.space','Space complexity','Foundations',[]],['reasoning.edge_cases','Edge-case reasoning','Foundations',[]],['testing.regression','Regression-test design','Engineering',[]]
].map(([id,name,group,prereq])=>({id,name,group,prereq}));
const BASE_MAP={
 'two-sum':['hash.maps'],'valid-parens':['stack.basic','reasoning.edge_cases'],'max-profit':['arrays.linear_scan','arrays.invariants'],'binary-search':['search.binary','reasoning.edge_cases'],'longest-substring':['arrays.sliding_window','arrays.invariants'],'three-sum':['arrays.sorting','arrays.invariants'],'num-islands':['graphs.dfs','graphs.bfs'],'coin-change':['dp.recurrence','dp.space_optimization']};
// Only canonical history rows classified by the Python submission path can
// add independent evidence. The old localStorage graph had no provenance;
// leave it intact, but never treat its counters as verified coding evidence.
const KEY='skillGraphEvidence',VERSION=1, known=new Set(SKILLS.map(s=>s.id));
const challengeOf=id=>typeof CHALLENGES!=='undefined'?CHALLENGES.find(c=>c.id===id):null;
const validDate=at=>typeof at==='string'&&Number.isFinite(Date.parse(at));
const validRow=row=>row?.passed===true&&row.stage==='all'&&row.skillEvidence==='independent'
  &&row.assemblyAssisted!==true&&row.approachAssisted!==true&&validDate(row.at);
const records=state=>{
  const data=state?.[KEY];
  return data?.version===VERSION&&data.challenges&&typeof data.challenges==='object'
    &&!Array.isArray(data.challenges)?data.challenges:null;
};
class SkillGraph{
  constructor(state){
    this.state=state||{};
    this.recovered=false;
    for(const row of [...(Array.isArray(this.state.history)?this.state.history:[])].reverse()){
      if(SkillGraph.recordAccepted(this.state,challengeOf(row?.id),row))this.recovered=true;
    }
  }
  static classify(state,id,approachAssisted,assemblyAssisted){
    if(assemblyAssisted)return'assisted';
    if(approachAssisted)return'coached';
    const hints=Number(state?.hintsByChallenge?.[id])||0;
    const prior=Number(state?.rewardMeta?.passMarks?.[id]?.hints)||0;
    return hints>prior?'hinted':'independent';
  }
  static recordAccepted(state,challenge,row){
    const canonical=challengeOf(challenge?.id);
    if(!state||!canonical||row?.id!==canonical.id||!validRow(row))return false;
    let data=records(state);
    if(!data)state[KEY]={version:VERSION,challenges:data={}};
    if(Object.hasOwn(data,canonical.id)&&validDate(data[canonical.id]?.at))return false;
    data[canonical.id]={at:row.at};
    return true;
  }
  // Public model callers cannot claim a skill from a challenge ID alone.
  record(challengeId,row){return SkillGraph.recordAccepted(this.state,challengeOf(challengeId),row)}
  challengeSkills(c){
    if(!c)return[];
    const ids=Array.isArray(c.skillIds)?c.skillIds:BASE_MAP[c.id]||[];
    return [...new Set(ids.filter(id=>known.has(id)))];
  }
  evidence(){
    const out={};
    const data=records(this.state)||{};
    for(const [id,record] of Object.entries(data)){
      const challenge=challengeOf(id);
      if(!challenge||!validDate(record?.at))continue;
      const at=Date.parse(record.at);
      for(const skill of this.challengeSkills(challenge)){
        const e=out[skill]||(out[skill]={passes:0,challengeIds:[],firstAt:at,lastAt:at});
        e.challengeIds.push(id);e.passes++;
        e.firstAt=Math.min(e.firstAt,at);e.lastAt=Math.max(e.lastAt,at);
      }
    }
    return out;
  }
  status(id){return this.evidence()[id]?'Solved':'Unseen'}
  snapshot(){
    const evidence=this.evidence();
    return SKILLS.map(s=>({...s,status:evidence[s.id]?'Solved':'Unseen',evidence:evidence[s.id]||null}));
  }
  acceptedCount(){
    return Object.entries(records(this.state)||{}).filter(([id,r])=>challengeOf(id)&&validDate(r?.at)).length;
  }
  challengeName(id){return challengeOf(id)?.title||id}
  olderAcceptedCount(){
    const current=records(this.state)||{};
    return new Set((Array.isArray(this.state.history)?this.state.history:[])
      .filter(h=>h?.passed===true&&h.stage==='all'&&!h.skillEvidence&&challengeOf(h.id)&&!Object.hasOwn(current,h.id))
      .map(h=>h.id)).size;
  }
  weakest(limit=6){return this.snapshot().sort((a,b)=>Number(!!a.evidence)-Number(!!b.evidence)).slice(0,limit)}
  grouped(){
    const out={};for(const s of this.snapshot())(out[s.group]||(out[s.group]=[])).push(s);return out;
  }
}
C.register('SkillGraph',SkillGraph);window.Phase26Skills=SKILLS;})(window.Codeopolis);
