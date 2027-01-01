(function(C){'use strict';const VERSION=1,CYCLE_SECONDS=30;const RECIPES=Object.freeze({foundry:{label:'Fabrication',inputs:{},outputs:{materials:2},moneyCost:2},market:{label:'Trade conversion',inputs:{materials:2},outputs:{trade:3},moneyRevenue:2},observatory:{label:'Research pipeline',inputs:{trade:2},outputs:{research:2},moneyCost:1},lab:{label:'Compute research',inputs:{research:2},outputs:{compute:2},moneyCost:2},solar:{label:'Grid fabrication',inputs:{compute:1},outputs:{infrastructure:2},moneyCost:1},transit:{label:'Reliability logistics',inputs:{infrastructure:1,trade:1},outputs:{stability:2},moneyCost:1,moneyRevenue:1},academy:{label:'Training programs',inputs:{trade:1,stability:1},outputs:{research:1},moneyCost:1,cadence:2},house:{label:'Household supply',inputs:{materials:1,stability:1},outputs:{},cadence:3,consumer:true},park:{label:'Civic services',inputs:{stability:1},outputs:{},cadence:3,consumer:true}});const ORDER=['foundry','market','observatory','lab','solar','transit','academy','house','park'];function k(x,y){return`${x},${y}`}function ensure(state){const e=state.citySupplyChain||(state.citySupplyChain={version:VERSION,enabled:true,overlay:true,cycle:0,lastCycleAt:Date.now(),budget:{revenue:0,cost:0,net:0,totalRevenue:0,totalCost:0},history:[]});e.version=VERSION;e.enabled=e.enabled!==false;e.overlay=e.overlay!==false;e.cycle=Math.max(0,Math.floor(Number(e.cycle)||0));e.budget=Object.assign({revenue:0,cost:0,net:0,totalRevenue:0,totalCost:0},e.budget||{});e.history=Array.isArray(e.history)?e.history.slice(-49):[];return e}function balances(state){return C.ConceptResources?.balances?.(state)||{...(state.learningResources?.balances||{})}}function recipeFor(id){return RECIPES[typeof id==='string'?id:id?.id]||null}function footprint(b){const fp=b?.tile?.footprint||b?.footprint||b?.def?.footprint||{w:1,h:1},out=[];for(let y=0;y<(fp.h||1);y++)for(let x=0;x<(fp.w||1);x++)out.push({x:b.x+x,y:b.y+y});return out}function roadComponents(world){const roads=world?.roadTiles?.()||[],set=new Set(roads.map(r=>k(r.x,r.y))),seen=new Set(),out=[];for(const r of roads){if(seen.has(k(r.x,r.y)))continue;const q=[r],cells=[],keys=new Set();seen.add(k(r.x,r.y));while(q.length){const p=q.shift();keys.add(k(p.x,p.y));cells.push(p);for(const n of world.neighbors?.(p.x,p.y)||[]){const nk=k(n.x,n.y);if(set.has(nk)&&!seen.has(nk)){seen.add(nk);q.push(n)}}}out.push({id:out.length,set:keys,cells,size:cells.length})}return out}function componentFor(world,b,components=roadComponents(world)){const touch=[];for(const c of footprint(b))for(const n of world.neighbors?.(c.x,c.y)||[])if(world.tile?.(n.x,n.y)?.road)touch.push(k(n.x,n.y));return components.find(c=>touch.some(t=>c.set.has(t)))?.id??null}function missing(state,inputs){if(C.ConceptResources?.missing)return C.ConceptResources.missing(state,inputs||{});const b=balances(state),out={};for(const[id,n]of Object.entries(inputs||{}))if((b[id]||0)<n)out[id]=n-(b[id]||0);return out}
// Store the choice on the exact anchor, not a coordinate-only side table.
// Move/Undo copies the anchor; a fresh placement has a new identity.
 function setPlotPaused(state,world,plot,paused){
   const t=world?.tile?.(plot?.x,plot?.y),recipe=recipeFor(plot?.id);
   if(!state||!Number.isFinite(plot?.placedAt)||t?.buildingId!==plot.id||t.placedAt!==plot.placedAt
     ||world.constructionJobAt?.(plot.x,plot.y)||!Object.values(recipe?.outputs||{}).some(n=>n>0))return false;
   if((t.recipePausedAt===t.placedAt)===!!paused)return true;
   if(paused)t.recipePausedAt=t.placedAt;else delete t.recipePausedAt;
   C.events?.emit?.('economy:plot-paused',{id:plot.id,x:plot.x,y:plot.y,placedAt:plot.placedAt,paused:!!paused});
   if(typeof persist==='function')persist(false);
   return true;
 }
 // A forecast is current storage headroom, not a production receipt.
 // Do not alter the established recipe policy: the player may explicitly
 // pause a plot to avoid consuming inputs when output is capacity-limited.
 function outputStorage(state,recipe){
   const wallet=state.learningResources||{},rows=[];
   for(const [id,n0] of Object.entries(recipe?.outputs||{})){
     const expected=Math.max(0,Math.round(Number(n0)||0));if(!expected)continue;
     const capacity=Number(wallet.capacity?.[id])||250,stored=Number(wallet.balances?.[id])||0;
     rows.push({id,expected,stored,capacity,fits:Math.min(expected,Math.max(0,capacity-stored))});
   }
   return rows;
 }
 function outputStorageWarning(row){
   if(!['running','waiting'].includes(row?.state))return '';
   const defs=C.ConceptResources?.RESOURCE_DEFS||{},limited=(row.outputStorage||[]).filter(r=>r.fits<r.expected);
   if(!limited.length)return '';
   const details=limited.map(r=>{const name=defs[r.id]?.name||r.id;
     return r.fits===0?'Storage full: '+name+' ('+r.stored+'/'+r.capacity+')':'Only '+r.fits+' of '+r.expected+' '+name+' fits ('+r.stored+'/'+r.capacity+' stored)'});
   return details.join(' · ')+'. Recipe may still spend inputs or Coins. Pause this recipe to avoid waste.';
 }
 function status(state,world,x,y,{cycle,components}={}){const a=world.anchorFor?.(x,y)||{x,y},tile=world.tile?.(a.x,a.y);if(!tile?.buildingId)return null;const b=(world.placedBuildings?.()||[]).find(v=>v.x===a.x&&v.y===a.y)||{x:a.x,y:a.y,id:tile.buildingId,tile,def:world.buildingDef?.(tile.buildingId)},recipe=recipeFor(b.id);if(!recipe)return{version:VERSION,x:a.x,y:a.y,id:b.id,name:b.def?.name||b.id,hasRecipe:false,state:'idle',multiplier:1};const data=ensure(state),n=cycle??data.cycle,component=componentFor(world,b,components||roadComponents(world)),network=b.id==='camp'||component!==null;
  // The builder queue owns commissioning. A paid/placed site is not an
  // operating recipe yet, even with enough inputs, Coins and a road. Keep
  // the core construction effects neutral rather than applying a second
  // supply penalty or publishing fake operating shortages.
  const job=world.constructionJobAt?.(a.x,a.y);
  if(job)return{version:VERSION,x:a.x,y:a.y,id:b.id,name:b.def?.name||b.id,hasRecipe:true,recipe,component,networkConnected:network,missing:{},budgetShort:0,due:false,state:'construction',constructionStatus:job.status,multiplier:1};
  const canPause=Object.values(recipe.outputs||{}).some(n=>n>0)&&Number.isFinite(tile.placedAt),plotPaused=canPause&&tile.recipePausedAt===tile.placedAt;
  // Recipe pause does not turn off services or erase their existing constraints.
  const short=missing(state,recipe.inputs),budgetShort=Math.max(0,(recipe.moneyCost||0)-(Number(state.money)||0)),due=!recipe.cadence||n%recipe.cadence===0;let mode='running';if(!data.enabled)mode='paused';else if(!network)mode='disconnected';else if(budgetShort)mode='budget';else if(Object.keys(short).length)mode='shortage';else if(!due)mode='waiting';const multiplier=mode==='running'||mode==='waiting'?1:mode==='paused'?.92:mode==='shortage'?.62:mode==='budget'?.68:.5;return{version:VERSION,x:a.x,y:a.y,id:b.id,name:b.def?.name||b.id,hasRecipe:true,recipe,component,networkConnected:network,missing:short,budgetShort,due:plotPaused?false:due,state:data.enabled&&plotPaused?'plot-paused':mode,multiplier,canPause,plotPaused,outputStorage:outputStorage(state,recipe)}}function grant(state,items,source){const r=C.ConceptResources?.ensure?.(state)||state.learningResources,out={};if(!r)return out;for(const[id,n0]of Object.entries(items||{})){const n=Math.max(0,Math.round(Number(n0)||0)),cap=Number(r.capacity?.[id])||250,before=Number(r.balances?.[id])||0,g=Math.min(n,Math.max(0,cap-before));if(g){r.balances[id]=before+g;out[id]=g}}if(Object.keys(out).length)C.events?.emit?.('economy:resources-produced',{resources:out,source,balances:{...r.balances}});return out}C.CitySupplyModel={VERSION,CYCLE_SECONDS,RECIPES,ORDER,ensure,balances,recipeFor,roadComponents,componentFor,missing,status,grant,setPlotPaused,outputStorage,outputStorageWarning};})(window.Codeopolis);
