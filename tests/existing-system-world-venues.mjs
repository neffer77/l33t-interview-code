import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const handlers={};const C={events:{on:(e,fn)=>handlers[e]=fn,emit(){}}};const ctx={window:{Codeopolis:C,addEventListener(){}},document:undefined,setTimeout:fn=>{fn();return 0}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/integration/existing-system-world-venues.js','utf8'),ctx);assert.equal(C.ExistingSystemWorldVenues.VERSION,1);assert.equal(C.ExistingSystemWorldVenues.VENUES.length,5);assert.equal(C.ExistingSystemWorldVenues.venueFor('career').id,'interview-academy');assert.equal(C.ExistingSystemWorldVenues.venueFor('company').id,'company-campus');assert.equal(C.ExistingSystemWorldVenues.venueFor('social').id,'team-commons');assert.equal(C.ExistingSystemWorldVenues.venueFor('world').id,'great-works');assert.equal(C.ExistingSystemWorldVenues.venueFor('other','codeopolis:repo-review-complete').id,'repository-guild');assert.equal(C.ExistingSystemWorldVenues.install(),true);assert.ok(handlers['existing-system:activity']);assert.ok(handlers['civilization:crisis']);console.log('P6-L existing systems world venues: ok');
const opened=[];
C.events.emit=(name,payload)=>{if(name==='system-venue:opened')opened.push(payload.id)};
const drawn=[];
function object(kind,x=0,y=0,label=''){
  const o={kind,x,y,label,depth:0,visible:true,active:true,
    setDepth(n){this.depth=n;return this},setStrokeStyle(){return this},setOrigin(){return this},
    setInteractive(){this.interactive=true;return this},on(name,fn){this[name]=fn;return this},
    setVisible(v){this.visible=v;return this},destroy(){this.active=false}};
  drawn.push(o);return o;
}
const scene={world:{world:{tool:{mode:'inspect'}}},snapshot:{width:36,height:26},tile:32,
  add:{rectangle:(x,y)=>object('base',x,y),triangle:(x,y)=>object('roof',x,y),
    text:(x,y,t)=>object('label',x,y,t),container:(x,y,children)=>Object.assign(object('container'),{children})}};
const V=C.ExistingSystemWorldVenues;
V.render(scene);
const layer=scene.systemVenueLayer;
const maximumTerrainDepth=(36-1+26-1)*100+35+99;
assert(layer.depth>maximumTerrainDepth,'venue container must render above terrain even on maximum expanded map');
assert.equal(layer.children.filter(o=>o.kind==='label').length,5,'retain all real accessible venues');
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
