import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const handlers={};const C={events:{on:(e,fn)=>handlers[e]=fn,emit(){}}};const ctx={window:{Codeopolis:C,addEventListener(){}},document:undefined,setTimeout:fn=>{fn();return 0}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/integration/existing-system-world-venues.js','utf8'),ctx);assert.equal(C.ExistingSystemWorldVenues.VERSION,1);assert.equal(C.ExistingSystemWorldVenues.VENUES.length,5);assert.equal(C.ExistingSystemWorldVenues.venueFor('career').id,'interview-academy');assert.equal(C.ExistingSystemWorldVenues.venueFor('company').id,'company-campus');assert.equal(C.ExistingSystemWorldVenues.venueFor('social').id,'team-commons');assert.equal(C.ExistingSystemWorldVenues.venueFor('world').id,'great-works');assert.equal(C.ExistingSystemWorldVenues.venueFor('other','codeopolis:repo-review-complete').id,'repository-guild');assert.equal(C.ExistingSystemWorldVenues.install(),true);assert.ok(handlers['existing-system:activity']);assert.ok(handlers['civilization:crisis']);console.log('P6-L existing systems world venues: ok');
const opened=[];
C.events.emit=(name,payload)=>{if(name==='system-venue:opened')opened.push(payload.id)};
const drawn=[];
function object(kind,x=0,y=0,label=''){
  const o={kind,x,y,label,depth:0,visible:true,active:true,
    setDepth(n){this.depth=n;return this},setStrokeStyle(){return this},setOrigin(){return this},setPosition(x,y){this.x=x;this.y=y;return this},setScale(n){this.scale=n;return this},setName(v){this.name=v;return this},setAlpha(v){this.alpha=v;return this},getBounds(){const w=(this.scale||1)*90,h=(this.scale||1)*30;return{x:this.x-w/2,y:this.y-h/2,width:w,height:h}},
    setInteractive(){this.interactive=true;return this},on(name,fn){this[name]=fn;return this},
    setVisible(v){this.visible=v;return this},destroy(){this.active=false}};
  drawn.push(o);return o;
}
vm.runInContext(fs.readFileSync('src/civilization/phaser/pixel-world-projection.js','utf8'),ctx);
const iso=C.PixelWorldProjection,layout=iso.layout(36,26);
const blocked=new Set(['6,5','29,5','6,21','29,21','18,3']);
const scene={world:{world:{tool:{mode:'inspect'}},tile:(x,y)=>blocked.has(x+','+y)?{buildingId:'house'}:null},
  iso,layout,toWorld:(x,y)=>iso.toWorld(x,y,layout),snapshot:{width:36,height:26,roads:[]},tile:64,cameras:{main:{zoom:.62}},
  add:{rectangle:(x,y)=>object('base',x,y),triangle:(x,y)=>object('roof',x,y),
    text:(x,y,t)=>object('label',x,y,t),container:(x,y,children)=>Object.assign(object('container'),{children})}};
const V=C.ExistingSystemWorldVenues;
V.render(scene);
const layer=scene.systemVenueLayer;
const maximumTerrainDepth=(36-1+26-1)*100+35+99;
assert(layer.depth>maximumTerrainDepth,'venue container must render above terrain even on maximum expanded map');
assert.equal(layer.children.filter(o=>o.kind==='label').length,5,'retain all real accessible venues');
assert.equal(scene.systemVenueAnchors?.size,5,'actual isometric venue anchors must be recorded');
const positions=[...scene.systemVenueAnchors.values()];
for(const a of positions){const point=scene.toWorld(a.x,a.y);assert.equal(a.label.x,point.x);assert.equal(a.label.y,point.y);
  assert.ok(!blocked.has(a.x+','+a.y),'must not put a virtual wayfinding sign on an occupied tile');assert.equal(a.label.alpha,1)}
for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++){
  const a=positions[i].label.getBounds(),b=positions[j].label.getBounds();
  assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'venue labels must not overlap');
}

const label=layer.children.find(o=>o.kind==='label');
assert(!label.interactive&&!label.pointerdown,'foreground venue text must not hijack normal map taps');
assert.equal(opened.length,0);
scene.world.world.tool.mode='road';
V.syncTool(scene);
assert.equal(layer.visible,false,'venue labels must leave road and building tools unobstructed');
assert(!label.interactive&&!label.pointerdown,'editing cannot be intercepted by a venue navigation hit');
assert.equal(opened.length,0);
scene.world.world.tool.mode='inspect';
V.syncTool(scene);
assert.equal(layer.visible,true,'returning to inspect restores venue labels');
console.log('Venue foreground layer and tool-safe visibility: OK');

// The actual narrow-map fixture tests protected sprites, roads and existing
// foreground labels with the same projection as real Phaser. No model write.
const tinyLayout=iso.layout(6,6),tinyPos=(x,y)=>iso.toWorld(x,y,tinyLayout);
const occupied=tinyPos(2,2),road=tinyPos(3,3),warning=tinyPos(4,0);
const tiny={...scene,layout:tinyLayout,toWorld:tinyPos,snapshot:{width:6,height:6,roads:[{x:3,y:3}],terrain:Array.from({length:6},()=>Array(6).fill('grass'))},
  world:{world:{tool:{mode:'inspect'}},tile:(x,y)=>x===2&&y===2?{buildingId:'house'}:x===3&&y===3?{road:true}:null},
  buildingRefs:new Map([['2,2',{image:{active:true,getBounds:()=>({x:occupied.x-32,y:occupied.y-55,width:64,height:65})}}]]),
  children:{list:[{type:'Text',depth:10020,active:true,visible:true,getBounds:()=>({x:warning.x-35,y:warning.y-22,width:70,height:22})}]},
  cameras:{main:{zoom:.62}},systemVenueLayer:null,systemVenueAnchors:null};
V.render(tiny);assert.equal(tiny.systemVenueAnchors.size,5);
const boxes=V.protectedArt(tiny),tinyAnchors=[...tiny.systemVenueAnchors.values()];
const overlap=(a,b)=>a.x+a.width>b.x&&b.x+b.width>a.x&&a.y+a.height>b.y&&b.y+b.height>a.y;
for(const a of tinyAnchors)assert.ok(boxes.every(b=>!overlap(a.label.getBounds(),b)),'narrow-map sign cannot cover protected real art or higher-priority status');
for(let i=0;i<tinyAnchors.length;i++)for(let j=i+1;j<tinyAnchors.length;j++)assert.ok(!overlap(tinyAnchors[i].label.getBounds(),tinyAnchors[j].label.getBounds()));
const firstLayer=tiny.systemVenueLayer;V.refreshScale(tiny);assert.equal(tiny.systemVenueLayer,firstLayer,'no idle or camera-pan recreation');
tiny.cameras.main.zoom=1.2;V.refreshScale(tiny);assert.notEqual(tiny.systemVenueLayer,firstLayer);assert.equal(firstLayer.active,false);
assert.equal(tiny.systemVenueAnchors.size,5);assert.ok([...tiny.systemVenueAnchors.values()].every(a=>Math.abs(a.label.scale*1.2-1)<.05));
console.log('6x6 map: actual canonical projection, protected occupied/road/status geometry, collision-free labels and no idle redraw; zoom readability: OK');

const timers=[],tweens=[];
tiny.add.ellipse=(x,y)=>object('ring',x,y);
tiny.sys={isActive:()=>true};tiny.time={delayedCall:(ms,fn)=>timers.push({ms,fn})};
tiny.tweens={add:info=>tweens.push(info),killTweensOf(){}};
C.phaserCity={game:{scene:{getScene:()=>tiny}}};C.CityPayoff={reducedMotion:()=>true};
assert.equal(V.pulse({domain:'career',title:'Interview readiness improved'}),true);
assert.equal(tweens.length,0,'Comfort never animates venue sign effects');
assert.ok(tiny.systemVenueEffects.size>=1&&timers.every(t=>t.ms<=1500));
for(const t of timers)t.fn();
assert.equal(tiny.systemVenueEffects.size,0,'bounded static effect retires');
C.CityPayoff.reducedMotion=()=>false;
assert.equal(V.pulse({domain:'career'}),true);
assert.equal(tweens.length,1);assert.equal(tweens[0].duration,900);assert.equal(tweens[0].repeat,undefined);
assert.equal(tweens[0].targets.x,tiny.systemVenueAnchors.get('interview-academy').label.x);
V.clearEffects(tiny);assert.equal(tiny.systemVenueEffects.size,0);
console.log('Venue event uses exact projected sign; Comfort has bounded static effect, normal one gentle fade, no repeated flashing or stale effects.');
