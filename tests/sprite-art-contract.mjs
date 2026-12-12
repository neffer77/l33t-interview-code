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
  if (!['knowledge-exchange','routing-nexus','optimization-institute'].includes(id)) {
    assert.ok(!tier3, `${name} Tier III keeps the normal fallback`);
    continue;
  }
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
