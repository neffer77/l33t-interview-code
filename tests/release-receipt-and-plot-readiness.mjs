import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const card = {innerHTML:'', contains:element=>element===oldAction, querySelector:()=>null};
let blurred = 0;
const oldAction = {blur:()=>blurred++};
const overlay = {
  inert:false, className:'reward-overlay show', attributes:new Map(),
  setAttribute(name,value){this.attributes.set(name,value)},
  removeAttribute(name){this.attributes.delete(name)},
  contains:element=>element===oldAction,
  classList:{add(){},toggle(){}}
};
const canvas = {getBoundingClientRect:()=>({left:0,right:390,top:48,bottom:445,width:390,height:397})};
const sheet = {top:295};
const camera = {
  width:390,height:397,zoom:1,scrollX:-293,scrollY:-5,
  panEffect:{isRunning:false},centers:[],
  centerOn(x,y){
    this.centers.push([x,y]);this.scrollX=x-this.width/2;this.scrollY=y-this.height/2;
  }
};
const scene = {cameras:{main:camera},game:{canvas},toWorld:()=>({x:195,y:199}),
  buildingRefs:new Map([['8,2',{image:{getBounds:()=>({centerX:195,centerY:198})}}]]),
  syncCameraBounds(){},persistCamera(){}
};
const game = {scene:{getScene:()=>scene}};
const doc = {
  activeElement:oldAction,
  getElementById:id=>({rewardOverlay:overlay,rewardCard:card})[id]||null,
  querySelector:selector=>selector==='#codeopolisIonicShell'?{dataset:{view:'city'}}:null,
  documentElement:{clientWidth:390,clientHeight:500}
};
const C = {phaserCity:{game}, register(name, value){this[name]=value}};
const ctx = vm.createContext({window:{Codeopolis:C},document:doc,
  innerWidth:390,innerHeight:500,requestAnimationFrame:()=>{},clearTimeout:()=>{}});
const load=f=>vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
load('src/game/game-ui.js');
load('src/civilization/phaser/mobile-camera-controller.js');

const ui = Object.create(C.GameUI.prototype);
ui.world = {};
const reward = {challenge:{title:'Stock Prices',pattern:'Array'},assisted:true,first:true,intensity:1};
if (process.argv[2] !== 'camera') {
  ui.hideReward();
  assert.equal(overlay.inert,true,'the old receipt is inaccessible throughout its fade');
  assert.equal(overlay.attributes.get('aria-hidden'),'true');
  assert.equal(blurred,1,'the old receipt cannot hold keyboard focus');
  assert.equal(overlay.className,'reward-overlay','the existing fade remains intact');
  ui.showReward(reward);
  assert.equal(overlay.inert,false,'the next real reward can be used');
  assert.equal(overlay.attributes.has('aria-hidden'),false);
  assert.match(card.innerHTML,/ASSISTED SOLVE.*Stock Prices/);
}

if (process.argv[2] !== 'reward') {
  const frame = C.Phase44MobileCamera.frameUpgradeComparison;
  assert.equal(typeof frame,'function','earned comparison has a dedicated visibility check');
  // Short-phone failed placement x=488; it must be moved into the paintable area.
  const plot={x:8,y:2};
  assert.equal(frame(plot,sheet),true);
  assert.equal(camera.centers.length,1);
  const toScreen=(x,y)=>({x:x-camera.scrollX,y:y-camera.scrollY+48});
  const at=toScreen(195,199);
  assert.ok(at.x>20&&at.x<370&&at.y>64&&at.y<sheet.top-18,JSON.stringify(at));
  assert.equal(frame(plot,sheet),false,'checking a visible plot does not move it again');
  assert.equal(camera.centers.length,1);
}
console.log('Earned reward dismissal and visible plot comparison: passed');
