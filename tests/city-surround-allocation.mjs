import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

// Exercise the actual scene method, with only Phaser's texture / display
// boundary substituted. TileSprite creates a dedicated backing canvas.
const C={};
vm.runInNewContext(fs.readFileSync('src/civilization/phaser/city-scene.js','utf8'),{
  window:{Codeopolis:C},Phaser:{Scene:class{}}
});
const scene=new C.PhaserCityScene();
const textureMap=new Map(), allocations=[], draws=[];
const texture={getContext:()=>({drawImage:(...args)=>draws.push(args)}),refresh(){}};
const sourceImage={};
scene.layout={originX:713,originY:421};
scene.hasArt=()=>true;
scene.textures={
  getFrame:()=>({cutX:200,cutY:822,cutWidth:64,cutHeight:32,source:{image:sourceImage}}),
  exists:key=>textureMap.has(key),
  createCanvas:(key,w,h)=>{allocations.push([w,h]);textureMap.set(key,texture);return texture}
};
let images=[];
function image(x,y,key,w,h){const item={x,y,key,w,h,setOrigin(){return this},setDepth(){return this},setName(){return this}};images.push(item);return item}
scene.add={
  tileSprite:(x,y,w,h,key)=>{allocations.push([w,h]);return image(x,y,key,w,h)},
  image:(x,y,key)=>image(x,y,key,512,512)
};
for(let round=0;round<10;round++){
  images=[];
  scene.renderSurrounds();
  assert.equal(allocations.length,1,'full City redraws must reuse a single terrain texture');
  assert.deepEqual(allocations[0],[512,512],'no world-size canvas allocated');
  assert.equal(images.length,48,'cover the former 4096×3072 landscape');
  assert.equal(new Set(images.map(i=>i.key)).size,1,'every chunk uses the same backing texture');
  for(let y=0;y<6;y++)for(let x=0;x<8;x++){
    const i=images.find(i=>i.x===713-2048+x*512&&i.y===421-1536+y*512);
    assert.ok(i,'chunks fully cover the original aligned lattice');
  }
}
assert.equal(draws.length,128,'paint the 64×32 atlas frame only once into the shared 512×512 texture');
assert.ok(draws.every(([source,sx,sy,sw,sh,dx,dy,dw,dh])=>source===sourceImage&&sx===200&&sy===822&&sw===64&&sh===32&&dx%64===0&&dy%32===0&&dw===64&&dh===32));
console.log('City surround: one 1 MiB shared RGBA texture, aligned 48 landscape images, ten redraws without reallocating');

// Refresh, not just renderSurrounds(), owns retirement of scenery and water
// tweens. Phaser List.removeAll(true) only detaches, not destroys.
const refreshing=new C.PhaserCityScene();
const oldWater={active:true,destroy(){this.active=false}};
const oldChunk={active:true,destroy(){this.active=false}};
const oldTree={active:true,destroy(){this.active=false}};
const overlay={active:true,destroy(){this.active=false}};
refreshing.terrainSprites=[oldWater,oldChunk];
refreshing.ambient=[oldTree];
refreshing.connectionCues=new Map();
refreshing.adapter={snapshot:()=>({width:5,height:5})};
refreshing.iso={layout:()=>({})};
let killed=[];
refreshing.tweens={killTweensOf(objects){killed.push(...(Array.isArray(objects)?objects:[objects]))}};
refreshing.children={removeAll(){/* removeAll(true) intentionally doesn't destroy */}};
refreshing.renderWorld=()=>{};
refreshing.renderSurroundDecor=()=>{};
refreshing.refresh();
assert.ok(!oldChunk.active&&!oldWater.active&&!oldTree.active,'retire only terrain owned by the original scene');
assert.ok(killed.includes(oldWater),'stop the infinite water tween before detaching its target');
assert.ok(overlay.active,'do not destroy unrelated overlays retained across a redraw');
assert.equal(refreshing.terrainSprites.length,0);
