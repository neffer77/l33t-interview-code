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

// Actual selected name layout must use the final atlas roof, not the
// generic pre-tier placeholder, and must remain readable at far zoom.
{
  const C={};const canvas={getBoundingClientRect:()=>({left:0,top:0,right:320,bottom:300,width:320,height:300})};
  let hit=canvas,reads=0;const doc={elementFromPoint(){reads++;return hit}};
  vm.runInNewContext(fs.readFileSync('src/civilization/phaser/city-scene.js','utf8'),{window:{Codeopolis:C},Phaser:{Scene:class{}},document:doc,innerWidth:320,innerHeight:300});
  const s=new C.PhaserCityScene(),items=[],plot={x:2,y:3,id:'house',name:'Housing Block'},tile={buildingId:'house',placedAt:13};
  const art={active:true,x:160,y:210,displayWidth:70,displayHeight:95,frame:{name:'house3'},getBounds(){return {x:125,y:115,width:70,height:95}}};
  const badge={type:'Text',depth:10020,active:true,visible:true,getBounds:()=>({x:129,y:94,width:62,height:14})};
  const cam={zoom:.62,scrollX:0,scrollY:0,width:320,height:300};
  const label=()=>({active:true,visible:true,scaleX:1,scaleY:1,x:0,y:0,type:'Text',setOrigin(){return this},setDepth(d){this.depth=d;return this},setName(n){this.name=n;return this},
    setScale(z){this.scaleX=this.scaleY=z;return this},setPosition(x,y){this.x=x;this.y=y;return this},setVisible(v){this.visible=v;return this},
    getBounds(){return {x:this.x-44*this.scaleX,y:this.y-18*this.scaleY,width:88*this.scaleX,height:18*this.scaleY}},destroy(){this.active=false;this.visible=false}});
  Object.assign(s,{world:{world:{selected:{x:2,y:3},tool:{mode:'inspect'}},tile:()=>tile},snapshot:{buildings:[plot],roads:[]},
    buildingRefs:new Map([['2,3',{image:art}]]),cameras:{main:cam},game:{canvas},children:{list:[badge],exists:o=>o.active},
    add:{text(x,y,name,style){const v=label();v.style=style;v.text=name;items.push(v);s.children.list.push(v);return v}}});
  s.layoutSelectedPlotName();
  const name=s.selectedPlotLabel;assert.ok(name?.visible,'a real selected atlas building gets a readable label');
  assert.equal(name.name,'selected-plot-name');assert.equal(name.text,'Housing Block');
  assert.ok(Math.abs(parseFloat(name.style.fontSize)*cam.zoom*name.scaleX-13)<.6,'far projected text is 13px not 5px');
  const overlaps=(a,b)=>a.x+a.width>b.x&&b.x+b.width>a.x&&a.y+a.height>b.y&&b.y+b.height>a.y;
  assert.ok(!overlaps(name.getBounds(),art.getBounds())&&!overlaps(name.getBounds(),badge.getBounds()),'exact roof and existing warning are protected');
  const before=reads;s.layoutSelectedPlotName();assert.equal(reads,before,'idle layout must not repeat DOM ownership scans');
  cam.zoom=1.6;s.layoutSelectedPlotName();
  assert.equal(s.selectedPlotLabel,name,'zoom reuses the one noninteractive name');
  assert.ok(Math.abs(parseFloat(name.style.fontSize)*cam.zoom*name.scaleX-13)<.6,'near name remains readable without growing over art');
  hit={tagName:'BUTTON'};cam.scrollX=1;s.layoutSelectedPlotName();
  assert.equal(name.visible,false,'if nearby label is over a HUD or other control use the existing inspector instead');
  hit=canvas;cam.scrollX=0;s.layoutSelectedPlotName();assert.equal(name.visible,true);
  // Crowded far map, analogous to real narrow 390px roof with existing
  // service and venue labels above and other roofs at both sides. The
  // immediate below-roof lane is free; no need to obscure prior art.
  cam.zoom=1;cam.scrollX=0;cam.scrollY=0;
  const barriers=[
    {x:0,y:0,width:320,height:115},
    {x:0,y:115,width:120,height:95},
    {x:200,y:115,width:120,height:95}
  ].map(rect=>({type:'Text',depth:10020,active:true,visible:true,getBounds:()=>rect}));
  s.children.list.push(...barriers);s.layoutSelectedPlotName();
  assert.equal(name.visible,true,'crowded roof and side labels must not suppress a genuinely free immediately below-roof lane');
  assert.ok(name.getBounds().y>=art.getBounds().y+art.getBounds().height+5,'below-roof gap is preserved');
  assert.ok(!barriers.some(o=>overlaps(name.getBounds(),o.getBounds())),'all existing obstacles remain visible');
  s.children.list=s.children.list.filter(o=>!barriers.includes(o));s.layoutSelectedPlotName();
  s.world.world.tool.mode='road';s.layoutSelectedPlotName();assert.equal(name.visible,false,'no selection name interferes during road editing');
  s.world.world.tool.mode='inspect';s.layoutSelectedPlotName();assert.equal(name.visible,true);
  s.world.world.selected=null;s.layoutSelectedPlotName();assert.equal(name.active,false,'no stale retired name on deselection');
  assert.equal(items.length,1);
}
console.log('Selected name: actual final roof and badge exclusion, 13px near/far, one static object, no idle DOM scan, occlusion/tool and cleanup gates.');

// Phaser scroll is centered at viewport/2. A native pinch must preserve
// the selected world point under the moving finger midpoint, not jump
// toward the upper left as zoom changes.
{
  const s=new C.PhaserCityScene(),cam={zoom:.55,scrollX:104,scrollY:74,width:320,height:287,setZoom(z){this.zoom=z;}};
  s.cameras={main:cam};s.world={world:{camera:{}}};
  const world=(x,y)=>[cam.scrollX+cam.width/2+(x-cam.width/2)/cam.zoom,cam.scrollY+cam.height/2+(y-cam.height/2)/cam.zoom];
  const a={x:88,y:95},b={x:132,y:95},anchor=world(110,95);
  s.beginPinch(a,b);s.updatePinch({x:72,y:112},{x:168,y:112});
  const landed=world(120,112);
  assert.ok(landed.every((v,i)=>Math.abs(v-anchor[i])<1e-8),JSON.stringify({anchor,landed,zoom:cam.zoom}));
  assert.equal(s.world.world.camera.panX,-cam.scrollX);
}
console.log('Native pinch: translated midpoint preserves the exact centered world anchor during zoom.');
