import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const C={ExistingSystemsBridge:{},CivilizationStatusDashboard:{},CareerCityConsequences:{},CompanyCityConsequences:{},SocialTeamCityConsequences:{},WorldStoryCityConsequences:{},events:{on(){},emit(){}}};const ctx={window:{Codeopolis:C},setTimeout};vm.createContext(ctx);vm.runInContext(fs.readFileSync('src/integration/city-visual-state-projection.js','utf8'),ctx);const P=C.CityVisualStateProjection;const state={careerCity:{recruitingVisibility:80},companyCity:{alignment:60},socialTeamCity:{synergy:70},worldStoryCity:{continuity:50,stability:65,legacy:20}};const p=P.profile(state);assert.equal(p.overall,65);assert.equal(p.dominant,'career');assert.equal(p.mode,'developing');assert.equal(P.tintForDistrict('research',p),P.COLORS.career);assert.equal(P.tintForDistrict('stability',p),P.COLORS.world);const crisis=P.profile({worldStoryCity:{stability:20,continuity:25}});assert.equal(crisis.mode,'crisis');const legacy=P.profile({worldStoryCity:{stability:80,legacy:75,continuity:75},careerCity:{recruitingVisibility:75},companyCity:{alignment:75},socialTeamCity:{synergy:75}});assert.equal(legacy.mode,'legacy');let audit=P.audit(state);assert.equal(audit.ready,true);delete C.CivilizationStatusDashboard;audit=P.audit(state);assert.equal(audit.ready,false);assert.equal(audit.checks.systems,false);assert.equal(P.profile({careerCity:{recruitingVisibility:999}}).career,100);console.log('P6-G city visual state projection and integration: ok');
let rectangles=0,removed=0;
const legacyAura={active:true,destroy(){removed++;this.active=false},setStrokeStyle(){return this}};
const marker={active:true,depth:0,setOrigin(){return this},setDepth(d){this.depth=d;return this},setText(t){this.text=t;return this}};
const scene={snapshot:{width:36,height:26,buildings:[]},tile:32,p6CityAura:legacyAura,
 add:{rectangle(){rectangles++;return legacyAura},text(){return marker}},cameras:{main:{setBackgroundColor(){}}}};
P.apply(state,scene);
assert.equal(removed,1,'remove obsolete decorative aura, not physical construction boundary');
assert.equal(scene.p6CityAura,null);
assert.equal(rectangles,0,'projection no longer renders a rectangular boundary');
assert.match(marker.text,/DEVELOPING CITY · 65\/100/);
assert(marker.depth>6100,'system state marker remains legible above scenery');
P.apply(state,scene);
assert.equal(rectangles,0);
assert.equal(removed,1);
console.log('City state score retained, misleading aura removed: OK');
// Legacy quiet-city NPCs remain muted; street residents have a readable floor. An
// energetic city naturally projects brighter/larger figures. This is real
// style, not an invisible actor. Both creation and the deferred projector
// must agree so a map redraw never flashes the new figures at another size.
const quietStyle=P.citizenPresentation(P.profile({}));
assert.equal(quietStyle.alpha,.72);assert.equal(quietStyle.scale,.9);
const energeticStyle=P.citizenPresentation(P.profile({companyCity:{alignment:100},socialTeamCity:{synergy:100}}));
assert.equal(energeticStyle.alpha,1);assert.equal(energeticStyle.scale,1.3);
const street=P.citizenPresentation(P.profile({}),true);assert.equal(street.alpha,.95);assert.equal(street.scale,1.2);
const actor={setAlpha(a){this.alpha=a;return this},setScale(z){this.scale=z;return this}};
const parkActor={...actor};scene.livingCitizens=[{sprite:actor,neighborhood:true},{sprite:parkActor,parkVisitor:true}];
for(const st of [{},state,{companyCity:{alignment:100},socialTeamCity:{synergy:100}}]){
  P.apply(st,scene);const expected=P.citizenPresentation(P.profile(st),true);
  assert.equal(actor.alpha,expected.alpha);assert.equal(actor.scale,expected.scale);
  const parkExpected=P.citizenPresentation(P.profile(st));assert.equal(parkActor.alpha,parkExpected.alpha);assert.equal(parkActor.scale,parkExpected.scale);
}
console.log('Citizen presentation: real quiet through energetic profile values shared with creation: OK');
