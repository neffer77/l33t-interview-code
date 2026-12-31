(function(C){
  'use strict';
  const VERSION=1;
  const PROFILES=Object.freeze({
    1:{id:'foundations',name:'Foundations Settlement',background:0x1d3935,road:0x9a7a55,roadAccent:0xc9a46d,fixture:'wood-posts',density:'outpost',architecture:'timber workshops',capability:1},
    2:{id:'data_structures',name:'Data Structures Township',background:0x183b42,road:0x6f7771,roadAccent:0xc6c7b2,fixture:'street-lamps',density:'blocks',architecture:'brick civic blocks',capability:1.02},
    3:{id:'algorithms',name:'Algorithmic City',background:0x1b3046,road:0x606b76,roadAccent:0xe6d789,fixture:'algorithm-wayfinders',density:'campus',architecture:'stone institutes',capability:1.04},
    4:{id:'systems',name:'Systems Metropolis',background:0x252e39,road:0x48515b,roadAccent:0xf2a85f,fixture:'utility-poles',density:'industrial',architecture:'industrial infrastructure',capability:1.07},
    5:{id:'advanced_engineering',name:'Advanced Engineering Capital',background:0x20263e,road:0x3c465c,roadAccent:0x86daf1,fixture:'smart-nodes',density:'high-rise',architecture:'glass technical cores',capability:1.1},
    6:{id:'frontier_engineer',name:'Frontier Engineering Arcology',background:0x171e35,road:0x3e385b,roadAccent:0xd7a5ff,fixture:'energy-beacons',density:'arcology',architecture:'frontier arcologies',capability:1.14}
  });
  const TECH_PROPS=Object.freeze({
    foundational_engineering:{ids:['camp','foundry'],kind:'crane',color:0xe4b85f},
    indexed_data:{ids:['market','academy'],kind:'data-board',color:0x75d7c8},
    tree_structures:{ids:['observatory','academy'],kind:'branch-array',color:0x72c890},
    graph_traversal:{ids:['transit','observatory'],kind:'network-node',color:0x72cfe8},
    algorithmic_optimization:{ids:['lab','tower'],kind:'compute-core',color:0xc88bd7},
    dynamic_systems:{ids:['lab','tower'],kind:'compute-ring',color:0xe1a2e2},
    systems_architecture:{ids:['solar','transit','foundry'],kind:'utility-pylon',color:0xf0ad61},
    distributed_systems:{ids:['transit','lab','tower'],kind:'relay',color:0x83b9e7},
    reliability_engineering:{ids:['solar','transit','park'],kind:'status-beacon',color:0xe2a08d},
    resilience_engineering:{ids:['solar','transit','park','academy'],kind:'shield-node',color:0x9ee0b5},
    frontier_computation:{ids:['lab','tower','academy'],kind:'frontier-core',color:0xd4a7ff},
    frontier_engineering:{ids:['tower','academy','lab'],kind:'arcology-beacon',color:0xb4f3ed}
  });
  function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
  function state(){return C.game?.state||window.state||null}
  function level(s=state()){return clamp(Number(C.AgeProgression?.current?.(s)?.level)||Number(s?.ageProgression?.level)||Number(s?.eraLevel)||1,1,6)}
  function profile(s=state()){return PROFILES[level(s)]}
  function techSet(s=state()){return new Set(Array.isArray(s?.tech)?s.tech:[])}
  function relevantTechs(b,s=state()){const unlocked=techSet(s),out=[];for(const [id,p] of Object.entries(TECH_PROPS))if(unlocked.has(id)&&p.ids.includes(b.id))out.push({id,...p});return out}
  function buildingCapability(stateValue,world,x,y){const a=world?.anchorFor?.(x,y)||{x,y},tile=world?.tile?.(a.x,a.y);if(!tile?.buildingId)return{multiplier:1,age:level(stateValue),techs:[]};const b={id:tile.buildingId},techs=relevantTechs(b,stateValue),age=level(stateValue),base=PROFILES[age].capability,bonus=Math.min(.08,techs.length*.015),multiplier=clamp(base+bonus,1,1.22);return{multiplier:Number(multiplier.toFixed(3)),age,techs:techs.map(t=>t.id)}}
  function installCapabilities(stateValue,world){if(!world)return false;const p=world.constructor?.prototype||Object.getPrototypeOf(world);if(!p||p.__r10AgeCapabilities)return true;p.__r10AgeCapabilities=true;const effects=p.buildingEffects,service=p.serviceProfile;p.buildingAgeCapability=function(x,y){return buildingCapability(this.previewEffectState||C.game?.state||this.state||stateValue,this,x,y)};if(typeof effects==='function')p.buildingEffects=function(x,y){const fx=effects.call(this,x,y);if(!fx)return fx;const cap=this.buildingAgeCapability(x,y),m=cap.multiplier;return{...fx,ageCapability:cap,ageCapabilityMultiplier:m,population:Math.round((Number(fx.population)||0)*m),energy:Math.round((Number(fx.energy)||0)*m),happiness:Math.round((Number(fx.happiness)||0)*Math.min(1.12,m)),moneyRate:Number(((Number(fx.moneyRate)||0)*m).toFixed(1)),researchRate:Number(((Number(fx.researchRate)||0)*m).toFixed(1))}};if(typeof service==='function')p.serviceProfile=function(x,y){const s=service.call(this,x,y);if(!s)return s;const cap=this.buildingAgeCapability(x,y),m=cap.multiplier;return{...s,ageCapability:cap,ageCapabilityMultiplier:m,powerSupply:Math.round((Number(s.powerSupply)||0)*m),housingCapacity:Math.round((Number(s.housingCapacity)||0)*m)}};return true}
  function keep(scene,obj){if(!obj)return obj;(scene.__r10AgeObjects||(scene.__r10AgeObjects=[])).push(obj);return obj}
  function clear(scene){for(const o of scene?.__r10AgeObjects||[])try{o?.destroy?.()}catch{}if(scene)scene.__r10AgeObjects=[]}
  // The committed road mask is in grid order, not screen compass order.
  // Match the cobble atlas/fallback ribbon at the midpoint of each shared
  // diamond edge. The preceding overlay aimed at the diamond vertices,
  // drawing apparent branches into grass even on an isolated road.
  const ROAD_DIRECTIONS=[[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]];
  function drawRoadOverlay(scene,r,p,lvl){
    const age=PROFILES[lvl],mask=r.mask||0,
      arms=ROAD_DIRECTIONS.filter(([bit])=>mask&bit).map(([,x,y])=>{
        const q=scene.toWorld(r.x+x,r.y+y);
        return [(q.x-p.x)/2,(q.y-p.y)/2];
      });
    const count=arms.length,kind=count===0?'isolated':count===1?'endpoint':
      count===2?(mask===5||mask===10?'straight':'corner'):'junction';
    // Reuse the existing static per-road graphics object; no frame loop,
    // new sprite, hit area, or inferred connection. Real stroke/Undo refresh
    // the snapshot and replace this art through the existing renderer path.
    const g=keep(scene,scene.add.graphics().setDepth(scene.iso.depth(r.x,r.y,6.5)).setName('age-road-surface'));
    g.roadTopology={x:r.x,y:r.y,mask,kind};
    const line=(x1,y1,x2,y2)=>{g.beginPath();g.moveTo(p.x+x1,p.y+y1);g.lineTo(p.x+x2,p.y+y2);g.strokePath()};
    if(lvl===2){
      g.fillStyle(age.roadAccent,.76);
      for(const [dx,dy] of arms)for(const t of [.4,.8])g.fillCircle(p.x+dx*t,p.y+dy*t,1.4);
    }else{
      const width=[0,2,0,1,2,2,3][lvl],reach=[0,.88,0,.78,.72,.82,.88][lvl];
      g.lineStyle(width,age.roadAccent,lvl===1?.64:lvl===3?.65:.82);
      for(const [dx,dy] of arms)line(0,0,dx*reach,dy*reach);
    }
    // A short transverse finish indicates a street ending, not a new
    // branch. On a through street or corner let the actual joined accents
    // read continuously; a junction gets a compact cobbled center.
    if(kind==='endpoint'){
      const [dx,dy]=arms[0],a=-dy/4,b=dx/4;
      g.lineStyle(2,age.roadAccent,.88);line(-a,-b,a,b);
    }else if(kind==='isolated'){
      // Two tiny cobbles on the turning pad, well inside the tile; no
      // centerline or arm is painted for a disconnected street.
      g.fillStyle(age.roadAccent,.72);g.fillRect(p.x-5,p.y+1,3,2);g.fillRect(p.x+2,p.y-1,3,2);
    }else if(kind==='junction'){
      g.fillStyle(age.roadAccent,.88);g.fillRect(p.x-2,p.y-1,4,3);
    }
    if((r.x+r.y)%3===0&&lvl>=2)drawRoadFixture(scene,r,p,lvl);
  }
  // One pixel recipe for the static road prop and its Town Center preview.
  // x,y is the existing curb anchor, never a new tile or hit area.
  const ALGORITHM_WAYFINDER=[
    [-8,0,15,3,0x172c32,.46],[-6,-2,12,3,0x343e4c],[-4,-3,9,2,0x86948f],
    [-2,-14,4,12,0x505c6c],[-1,-13,1,10,0x9aaba3],
    [-7,-20,13,9,0x203c43],[-6,-21,11,10,0x536c71],[-5,-20,10,8,0x205654],
    [-5,-20,10,1,0x5ca695],[-4,-19,8,6,0x33766f],
    [-3,-17,6,2,0x81d2bb],[0,-18,3,1,0x81d2bb],[2,-17,2,2,0x81d2bb],
    [0,-15,3,1,0x81d2bb],[-7,-12,13,1,0x243840],[-7,-21,2,1,0xcaa96d]
  ];
  // A compact Systems-era utility cabinet and insulated crossbar. The same
  // art is previewed in the Town Center, with no new tile or input target.
  const SYSTEMS_UTILITY=[
    [-8,0,16,3,0x17262a,.46],[-7,-2,8,3,0x38434a],[-6,-9,8,8,0x52636a],
    [-5,-8,6,6,0x748086],[-5,-9,6,1,0x9ca7a2],[-6,-2,8,1,0x293a40],
    [-4,-6,3,2,0xf2a85f],[-4,-3,3,1,0x3e4d52],
    [3,-19,3,20,0x404d54],[4,-18,1,18,0x829095],
    [-2,-21,10,3,0x4a555b],[-1,-21,8,1,0x9ba9a7],
    [-4,-24,6,5,0xa96b3e],[3,-24,6,5,0xa96b3e],
    [-3,-23,4,3,0xffb95c],[4,-23,4,3,0xffb95c],
    [2,-18,3,2,0xf2a85f],[1,-17,3,1,0x56646c],[0,-16,2,5,0x56646c]
  ];
  // Twin glass displays and a low steel service base for Advanced Engineering.
  // Match the earlier pixel kits' curb envelope; preview and map share this art.
  const SMART_NODE=[
    [-9,0,17,3,0x152c3e,.46],[-7,-2,14,3,0x354957],[-5,-3,10,2,0x778b98],
    [-3,-14,6,12,0x435b6c],[-2,-13,2,10,0x92a4ae],
    [-8,-20,16,10,0x243b50],[-7,-21,14,10,0x526b7d],
    [-7,-20,14,1,0xadc6cf],[-6,-19,12,7,0x245d70],
    [-5,-18,5,4,0x92f5e4],[1,-18,5,4,0x92f5e4],
    [-5,-14,5,1,0x428f9e],[1,-14,5,1,0x428f9e],
    [0,-20,1,8,0x2a4d5f],[-6,-12,12,2,0x243d52],
    [-2,-24,4,3,0x617d8d],[-1,-24,2,1,0xa9d8e4],
    [3,-8,4,7,0x344c61],[4,-7,2,4,0x6d8b9d],[4,-3,2,1,0xc6b0e5]
  ];
  // The Frontier's static crystal beacon has a stepped arcology base and
  // split cyan ribs. One recipe renders the actual curb prop and its preview.
  const FRONTIER_BEACON=[
    [-9,0,18,3,0x191b38,.48],[-8,-2,16,3,0x3d3a58],
    [-6,-4,12,3,0x686283],[-5,-5,10,2,0x84c9c9],
    [-5,-9,10,5,0x38425e],[-3,-10,6,3,0x94d9df],
    [-7,-17,3,9,0x53637e],[4,-17,3,9,0x53637e],
    [-6,-17,1,7,0x9be7e5],[5,-17,1,7,0x9be7e5],
    [-2,-22,4,2,0x69618b],[-4,-20,8,11,0x74609c],
    [-5,-18,10,6,0x9a77c9],[-3,-19,6,8,0xe7b7ff],
    [-1,-21,2,3,0xd7c0f3],[-2,-18,2,5,0xffe2ff],
    [-3,-11,6,2,0x56547e],[-1,-24,2,2,0xb6a5e8],
    [-8,-8,3,2,0x89dada],[5,-8,3,2,0x89dada]
  ];
  function pixelPreview(recipe){
    const pixels=recipe.map(([x,y,w,h,color,alpha=1])=>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#${color.toString(16).padStart(6,'0')}" opacity="${alpha}"/>`).join('');
    return `<svg viewBox="-14 -25 28 32" width="50" height="56" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${pixels}</svg>`;
  }
  function algorithmWayfinderPreview(){return pixelPreview(ALGORITHM_WAYFINDER)}
  function systemsUtilityPreview(){return pixelPreview(SYSTEMS_UTILITY)}
  function smartNodePreview(){return pixelPreview(SMART_NODE)}
  function frontierBeaconPreview(){return pixelPreview(FRONTIER_BEACON)}
  function drawPixelFixture(g,x,y,recipe){
    for(const [dx,dy,w,h,color,alpha=1] of recipe){
      g.fillStyle(color,alpha);
      g.fillRect(x+dx,y+dy,w,h);
    }
  }
  function drawRoadFixture(scene,r,p,lvl){
    const d=scene.iso.depth(r.x,r.y,14),x=p.x+21,y=p.y-5;
    if(lvl===2)drawTownFixture(keep(scene,scene.add.graphics().setDepth(d)),x,y,(r.x+r.y)%6===0);
    else if(lvl===3)drawPixelFixture(keep(scene,scene.add.graphics().setDepth(d).setName('age-three-wayfinder')),x,y,ALGORITHM_WAYFINDER);
    else if(lvl===4)drawPixelFixture(keep(scene,scene.add.graphics().setDepth(d).setName('age-four-utility')),x,y,SYSTEMS_UTILITY);
    else if(lvl===5)drawPixelFixture(keep(scene,scene.add.graphics().setDepth(d).setName('age-five-smart-node')),x,y,SMART_NODE);
    else if(lvl===6)drawPixelFixture(keep(scene,scene.add.graphics().setDepth(d).setName('age-six-energy-beacon')),x,y,FRONTIER_BEACON);
  }
  // Crisp pixel clusters at the existing curb anchor; rendering only, no hit target.
  function drawTownFixture(g,x,y,planter){
    const px=(color,dx,dy,w,h,alpha=1)=>{g.fillStyle(color,alpha);g.fillRect(x+dx,y+dy,w,h)};
    px(0x182e2e,-3,-1,9,4,.48);
    px(0x253b3e,-2,-1,6,3);
    px(0x364348,0,-12,2,13);
    px(0x69837c,1,-11,1,10);
    px(0x744a37,-4,-19,10,8);
    px(0xc1834f,-3,-18,8,6);
    px(0xeeb15f,-2,-17,6,4);
    px(0xffdc80,-1,-17,3,3);
    px(0x714835,-5,-20,12,2);
    px(0xb57949,-3,-22,8,2);
    px(0xe2a16a,0,-23,2,1);
    px(0x342d35,-4,-12,10,1);
    if(!planter)return;
    px(0x243c36,-13,1,11,4,.52);
    px(0x463c3a,-13,-2,11,5);
    px(0x9e654b,-12,-1,9,3);
    px(0xc18a5e,-12,-2,9,1);
    px(0x426b56,-12,-4,9,2);
    px(0x679665,-11,-6,5,2);
    px(0x7aab70,-9,-7,3,3);
    px(0x527f60,-6,-5,3,2);
  }
  function center(scene,b){return scene.iso.footprintCenter({footprint:b.footprint||{w:1,h:1}},b.x,b.y,scene.layout)}
  function drawTechProp(scene,b,t,index){const p=center(scene,b),x=p.x+18+index*5,y=p.y-18-index*3,d=scene.iso.depth(b.x+(b.footprint?.w||1)-1,b.y+(b.footprint?.h||1)-1,38+index),g=keep(scene,scene.add.graphics().setDepth(d)),c=t.color;if(t.kind==='crane'){g.lineStyle(2,c,.9);g.beginPath();g.moveTo(x,y+18);g.lineTo(x,y-9);g.lineTo(x+14,y-9);g.strokePath();g.lineStyle(1,0x6e5a44,.8);g.beginPath();g.moveTo(x+8,y-9);g.lineTo(x+8,y+2);g.strokePath()}else if(t.kind==='data-board'){g.fillStyle(0x243a3d,.95);g.fillRect(x-6,y-4,12,8);g.fillStyle(c,.95);g.fillRect(x-4,y-2,8,2);g.fillRect(x-4,y+2,5,1)}else if(t.kind==='branch-array'){g.lineStyle(1,c,.9);g.beginPath();g.moveTo(x,y+6);g.lineTo(x,y-5);g.lineTo(x-6,y-10);g.moveTo(x,y-5);g.lineTo(x+6,y-10);g.strokePath();g.fillStyle(c,.95);g.fillCircle(x-6,y-10,2);g.fillCircle(x+6,y-10,2);g.fillCircle(x,y-5,2)}else if(t.kind==='network-node'){g.lineStyle(1,c,.9);g.strokeCircle(x,y-4,7);g.fillStyle(c,.95);g.fillCircle(x,y-4,2);g.fillCircle(x+7,y-4,2);g.fillCircle(x-4,y-10,2)}else if(t.kind==='compute-core'||t.kind==='compute-ring'){g.lineStyle(2,c,.9);g.strokeCircle(x,y-7,t.kind==='compute-ring'?8:5);g.fillStyle(c,.95);g.fillRect(x-2,y-9,4,4)}else if(t.kind==='utility-pylon'){g.lineStyle(2,c,.9);g.beginPath();g.moveTo(x-5,y+8);g.lineTo(x,y-13);g.lineTo(x+5,y+8);g.moveTo(x-4,y-2);g.lineTo(x+4,y-2);g.strokePath()}else if(t.kind==='relay'){g.fillStyle(0x65717d,1);g.fillRect(x-1,y-1,2,10);g.lineStyle(2,c,.9);g.strokeEllipse(x,y-5,12,6)}else if(t.kind==='status-beacon'){g.fillStyle(0x5b6467,1);g.fillRect(x-1,y-3,2,11);g.fillStyle(c,.98);g.fillCircle(x,y-6,3)}else if(t.kind==='shield-node'){g.lineStyle(2,c,.9);g.strokeCircle(x,y-6,7);g.fillStyle(c,.5);g.fillCircle(x,y-6,4)}else if(t.kind==='frontier-core'){g.lineStyle(2,c,.95);g.strokeEllipse(x,y-7,16,7);g.strokeEllipse(x,y-7,7,16);g.fillStyle(c,.95);g.fillCircle(x,y-7,2)}else if(t.kind==='arcology-beacon'){g.lineStyle(2,c,.95);g.strokeCircle(x,y-10,8);g.fillStyle(c,.95);g.fillCircle(x,y-10,3);const beam=keep(scene,scene.add.rectangle(x,y-22,2,18,c,.4).setDepth(d));scene.tweens?.add?.({targets:beam,alpha:{from:.18,to:.65},duration:850,yoyo:true,repeat:-1})}}
  function drawBuildingAge(scene,b){const p=center(scene,b),age=profile(),lvl=level(),d=scene.iso.depth(b.x+(b.footprint?.w||1)-1,b.y+(b.footprint?.h||1)-1,35);if(lvl>=3&&b.progress>=1){const g=keep(scene,scene.add.graphics().setDepth(d));if(lvl===3){g.fillStyle(age.roadAccent,.7);g.fillRect(p.x-20,p.y-7,5,2);g.fillRect(p.x+15,p.y-5,5,2)}else if(lvl===4){g.fillStyle(0x69737a,.8);g.fillRect(p.x-22,p.y-10,5,7);g.fillStyle(age.roadAccent,.75);g.fillRect(p.x-21,p.y-12,3,2)}else if(lvl>=5){g.fillStyle(age.roadAccent,.88);g.fillRect(p.x-22,p.y-9,3,3);g.fillRect(p.x+19,p.y-7,3,3);if(lvl===6){g.lineStyle(1,age.roadAccent,.6);g.strokeEllipse(p.x,p.y-13,40,12)}}}relevantTechs(b).slice(0,2).forEach((t,i)=>drawTechProp(scene,b,t,i))}
  function apply(scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity'),stateValue=state()){if(!scene?.add||!scene.iso)return{ok:false,reason:'City scene unavailable'};clear(scene);const lvl=level(stateValue),p=PROFILES[lvl],snap=scene.snapshot||scene.adapter?.snapshot?.();scene.cameras?.main?.setBackgroundColor?.(p.background);for(const r of snap?.roads||[])drawRoadOverlay(scene,r,scene.toWorld(r.x,r.y),lvl);for(const b of snap?.buildings||[])drawBuildingAge(scene,b);const physical=(scene.__r10AgeObjects||[]).length,result={ok:true,version:VERSION,level:lvl,profile:p,technologies:[...techSet(stateValue)],physicalObjects:physical,architecture:p.architecture,roadSystem:p.fixture,density:p.density};C.events?.emit?.('age-city:transformed',result);return result}
  function install(stateValue,world){if(!stateValue||!world)return false;installCapabilities(stateValue,world);const Scene=C.PhaserCityScene;if(Scene?.prototype&&!Scene.prototype.__r10AgeCityTransformation){Scene.prototype.__r10AgeCityTransformation=true;const original=Scene.prototype.renderWorld;Scene.prototype.renderWorld=function(){const out=original.apply(this,arguments);apply(this,C.game?.state||stateValue);return out}}if(!install._events){install._events=true;for(const evt of['age:advanced','town-center:advanced','technology:unlocked','world:building-upgraded','world:building-placed','world:road-changed','zoning:changed'])C.events?.on?.(evt,()=>C.CityVisualRefresh?C.CityVisualRefresh.request({map:true}):setTimeout(()=>C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.(),0))}const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity');if(scene)apply(scene,stateValue);C.events?.emit?.('r10:age-city-ready',{version:VERSION,level:level(stateValue),profile:profile(stateValue)});return true}
  function audit(stateValue,world){return{version:VERSION,ready:!!world,level:level(stateValue),profile:profile(stateValue),technologyProps:Object.keys(TECH_PROPS).length,physicalArchitecture:true,ageSpecificRoads:true,technologyHardware:true,capabilityMultiplier:world?.placedBuildings?.()?.[0]?buildingCapability(stateValue,world,world.placedBuildings()[0].x,world.placedBuildings()[0].y).multiplier:PROFILES[level(stateValue)].capability,learningProgressDestructive:false}}
  C.AgeCityTransformation={VERSION,PROFILES,TECH_PROPS,algorithmWayfinderPreview,systemsUtilityPreview,smartNodePreview,frontierBeaconPreview,level,profile,techSet,relevantTechs,buildingCapability,installCapabilities,apply,install,audit};
})(window.Codeopolis);
