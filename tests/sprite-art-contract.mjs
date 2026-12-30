import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
/* The art cut from the generated sheets (tools/import-sheets.py) carries a contract the
   renderer relies on: a drawing per building per level, 2x2 art two tiles wide, every
   walk frame of a person on one canvas, and an icon file for every icon the page asks
   for. A re-import that breaks any of it would show up as missing art or a jittering walk. */
const {frames,meta}=JSON.parse(fs.readFileSync('assets/city.json','utf8'));
const packed=fs.readFileSync('assets/city.png');
assert.deepEqual([packed.readUInt32BE(16),packed.readUInt32BE(20)], [meta.size.w,meta.size.h],
  'Phaser must get the image that matches the packed size in the metadata');
const size=k=>frames[k]?.sourceSize;
for(const id of ['house','market','foundry','observatory','park','solar','tower','academy'])
  for(const l of [1,2,3]){const s=size(`bld-${id}-${l}`);assert.ok(s,`bld-${id}-${l} is in the atlas`);assert.ok(s.w>=64,`bld-${id}-${l} spans its tile (${s.w}px)`)}
for(const id of ['transit','lab'])
  for(const l of [1,2,3]){const s=size(`bld-${id}-${l}`);assert.ok(s,`bld-${id}-${l} is in the atlas`);assert.ok(s.w>=128,`bld-${id}-${l} spans its 2x2 plot (${s.w}px)`)}
for(const [id,name] of [['knowledge-exchange','Knowledge Exchange'],['routing-nexus','Autonomous Routing Nexus'],['optimization-institute','Optimization Institute'],['resilience-center','Resilience Command Center']]){
  const frame=frames[`bld-${id}-1`];
  assert.ok(frame,`${name} Tier I must have its own atlas frame`);
  assert.ok(frame.sourceSize.w>=128 && frame.sourceSize.w<=132,`${name} art spans the existing 2×2 footprint`);
  assert.equal(frame.trimmed,false,`${name} must retain the full anchor canvas`);
  const source=fs.readFileSync(`assets/src/world/bld-${id}-1.png`);
  assert.deepEqual([source.readUInt32BE(16),source.readUInt32BE(20),source[25]],
    [frame.sourceSize.w,frame.sourceSize.h,6],`${name} packed tier must match its RGBA source`);
  const tier2 = frames[`bld-${id}-2`];
  assert.ok(tier2, `${name} upgrade needs a dedicated Tier II frame`);
  assert.equal(tier2.sourceSize.w, frame.sourceSize.w, 'keep the exact Tier I plot width');
  if (id === 'knowledge-exchange')
    assert.ok(tier2.sourceSize.h >= frame.sourceSize.h + 6, 'Tier II adds a legible upper archive silhouette');
  else
    assert.ok(Math.abs(tier2.sourceSize.h - frame.sourceSize.h) <= 8, `${name} keeps its recognizable silhouette height`);
  assert.equal(tier2.trimmed, false, 'Tier II must retain the full anchor canvas');
  const upgraded = fs.readFileSync(`assets/src/world/bld-${id}-2.png`);
  assert.deepEqual([upgraded.readUInt32BE(16), upgraded.readUInt32BE(20), upgraded[25]],
    [tier2.sourceSize.w, tier2.sourceSize.h, 6], 'Tier II packed size matches RGBA sprite');
  const tier3 = frames[`bld-${id}-3`];
  assert.ok(tier3, `${name} Tier III needs a dedicated final atlas frame`);
  assert.equal(tier3.sourceSize.w, tier2.sourceSize.w, 'Keep the exact Tier II plot width');
  assert.ok(tier3.sourceSize.h >= tier2.sourceSize.h + 8 && tier3.sourceSize.h <= tier2.sourceSize.h + 24,
    'Tier III changes the skyline without overwhelming adjacent tiles');
  assert.equal(tier3.trimmed, false, 'Tier III must retain its canvas and anchor');
  const final = fs.readFileSync(`assets/src/world/bld-${id}-3.png`);
  assert.deepEqual([final.readUInt32BE(16), final.readUInt32BE(20), final[25]],
    [tier3.sourceSize.w, tier3.sourceSize.h, 6], 'Tier III packed size matches RGBA sprite');
}

const sceneCtx = { window: { Codeopolis: {} }, Phaser: { Scene: class {} } };
vm.runInNewContext(fs.readFileSync('src/civilization/phaser/city-scene.js', 'utf8'), sceneCtx);
let requestedAtlas;
sceneCtx.window.Codeopolis.PhaserCityScene.prototype.preload.call({
  load: { atlas: (...args) => { requestedAtlas=args; }, image() {} },
});
const [atlasKey, imageUrl, metadataUrl] = requestedAtlas;
assert.equal(atlasKey,'city');
const hashOf = url => new URL(url,'https://codeopolis.test/').searchParams.get('v');
assert.ok(hashOf(imageUrl), 'new atlas pixels must not reuse the stale cache-first PNG URL');
assert.equal(hashOf(imageUrl),hashOf(metadataUrl),'both atlas requests must use the same asset revision');
for(const st of ['foundation','frame','scaffold','shell'])assert.ok(size(`build2-${st}`)?.w>=128,`build2-${st} is a 2x2 construction stage`);
for(const role of ['builder','scholar','merchant','gardener','keeper','messenger']){
  const sizes=new Set();for(const v of ['f','b'])for(let n=0;n<6;n++){const s=size(`cit-${role}-${v}${n}`);assert.ok(s,`cit-${role}-${v}${n} is in the atlas`);sizes.add(`${s.w}x${s.h}`)}
  assert.equal(sizes.size,1,`every ${role} frame shares one canvas, so the walk does not jitter`)}
const ctx={window:{Codeopolis:{}}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/platform/ui-icons.js','utf8'),ctx);
for(const name of ctx.window.Codeopolis.UIIcons.NAMES)assert.ok(fs.existsSync(`assets/ui/icons/${name}.png`),`icon ${name} exists`);
assert.match(fs.readFileSync('src/civilization/phaser/building-tier-visuals.js','utf8'),/BASE_PAD=4/,'renderer and importer agree on the base anchor');
assert.match(fs.readFileSync('tools/import-sheets.py','utf8'),/BASE_PAD = 4/,'importer and renderer agree on the base anchor');
console.log('Sprite art contract: ok');

// Same progress 0 has two materially different world states. Exercise
// the actual tier renderer with atlas frames and captured graphics commands.
{
  const c={};const env={window:{Codeopolis:c}};vm.createContext(env);
  for(const f of ['pixel-world-projection','building-asset-system','building-tier-visuals'])
    vm.runInContext(fs.readFileSync('src/civilization/phaser/'+f+'.js','utf8'),env);
  const make=()=>{const obj={visible:true,alpha:1,active:true,draws:0};
    for(const k of ['setTexture','setOrigin','setPosition','setDepth','setScale','setAlpha','setVisible','clearTint','lineStyle','fillStyle','fillRect','beginPath','moveTo','lineTo','strokePath','strokePoints','fillPoints'])obj[k]=function(...args){if(k==='setTexture')this.frame=args[1]||args[0];if(k==='setVisible')this.visible=args[0];if(k==='setAlpha')this.alpha=args[0];if(k==='fillRect'||k==='strokePath'||k==='strokePoints'||k==='fillPoints')this.draws++;return this};
    obj.clear=function(){this.clears=(this.clears||0)+1;this.draws=0;return this};obj.destroy=function(){this.active=false};return obj};
  const iso=c.PixelWorldProjection,layout=iso.layout(8,7),made=[];
  const scene={iso,layout,hasArt:k=>!!frames[k],textures:{getFrame:(_a,k)=>({height:frames[k]?.sourceSize.h})},
    toWorld:(x,y)=>iso.toWorld(x,y,layout),sprite:()=>make(),
    add:{graphics(){const g=make();made.push(g);return g}}};
  const tiers=c.BuildingTierVisuals;
  for(const [id,w,h] of [['solar',1,1],['lab',2,2]]){
    const b={id,x:2,y:2,known:true,district:'core',level:1,ageLevel:1,footprint:{w,h},progress:0,construction:{status:'queued'}},ref={image:make()};
    tiers.apply(scene,b,ref);
    assert.equal(ref.stage,'queued','reserved queued site must not render as active foundation');
    assert.equal(ref.image.frame,'prop-timber','reserved site uses existing material art rather than active scaffold');
    assert.equal(ref.image.alpha,1,'keep crisp atlas pixels');
    assert.ok(ref.constructionMarker?.active&&ref.constructionMarker.draws>0);
    const marker=ref.constructionMarker;
    assert.equal(ref.constructionMark.kind,'queued');
    assert.deepEqual(JSON.parse(JSON.stringify(ref.constructionMark.points)),[iso.corners(b.x,b.y,layout)[0],iso.corners(b.x+w-1,b.y,layout)[1],iso.corners(b.x+w-1,b.y+h-1,layout)[2],iso.corners(b.x,b.y+h-1,layout)[3]].map(p=>({x:p.x,y:p.y})));
    b.construction.status='active';tiers.apply(scene,b,ref);
    assert.equal(ref.stage,'foundation');assert.equal(ref.image.frame,w===2?'build2-foundation':'build-foundation');
    assert.equal(ref.constructionMarker,marker,'same site marker reused through queue promotion');
    assert.equal(ref.constructionMark.kind,'active');assert.equal(ref.constructionMark.bucket,0);
    b.progress=.5;tiers.apply(scene,b,ref);assert.equal(ref.stage,'frame');
    assert.equal(ref.constructionMarker,marker);assert.equal(ref.constructionMark.bucket,6);
    const count=marker.clears;b.progress=.51;tiers.syncConstructionMark(scene,b,ref);
    assert.equal(marker.clears,count,'unchanged visual bucket must not redraw');
    b.progress=.59;tiers.syncConstructionMark(scene,b,ref);
    assert.equal(marker.clears,count+1,'actual new bucket redraws same graphics only');
    b.progress=1;b.construction=null;tiers.apply(scene,b,ref);
    assert.equal(ref.stage,'complete');assert.equal(ref.image.frame,'bld-'+id+'-1');
    assert.equal(ref.constructionMarker,null);assert.equal(marker.active,false,'completion retires temporary map mark');
  }
  const fallback=make();const noAtlas={...scene,hasArt:()=>false},ref={image:fallback},b={id:'solar',x:1,y:1,level:1,ageLevel:1,progress:0,footprint:{w:1,h:1},construction:{status:'queued'}};
  tiers.apply(noAtlas,b,ref);assert.equal(ref.stage,'queued');assert.equal(fallback.visible,false,'no atlas must not show fake finished building');
  assert.ok(ref.constructionMarker.active);tiers.clearConstructionMark(ref);assert.equal(ref.constructionMarker,null);
}
console.log('Exact queued reserve vs active stages for 1×1/2×2: real atlas frames, footprint perimeter, stable marker and clean completion.');
