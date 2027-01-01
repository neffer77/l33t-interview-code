(function(C){
  'use strict';
  /* The solve -> city payoff.
     Solving a problem changes the city: concept resources land, a building in that
     district is placed or upgraded, the construction crew banks a boost. All of it
     happens while the player is on the challenge tab, so none of it was ever seen.
     This module collects what one solve did, hands a summary to the reward card, and
     plays the change in the city the next time the city is actually on screen. */
  const VERSION=1,FRESH_MS=30*60*1000,MAX_QUEUE=4,GAP_MS=3600;
  const COLORS=Object.freeze({materials:0xc8925a,trade:0xffd166,research:0x8ecae6,compute:0xb39ddb,infrastructure:0xf9c74f,stability:0x8ee3c1});
  const DEPTH=1e6;
  let current=null,queue=[],timer=null,playing=false,arrival=null,firstPlacement=null,activeCompletion=null;
  const COMPLETION_MS=2200,COMPLETION_SEEN_LIMIT=64,completionSeen=new Map(),upgradeSeen=new Map(),placementSeen=new Map();
  const RETURN_FOCUS_MS=220, RETURN_CUE_MS=320, RETURN_QUIET_MS=1300;

  function now(){return Date.now()}
  function raf(f){return typeof requestAnimationFrame==='function'?requestAnimationFrame(f):setTimeout(f,16)}
  function resourceDef(id){return C.ConceptResources?.RESOURCE_DEFS?.[id]||C.ConceptResources?.definitions?.[id]||{id,name:id?String(id).replace(/^./,c=>c.toUpperCase()):'Resources',icon:'✦'}}
  function buildingName(row){return row?.name||C.game?.world?.buildingDef?.(row?.id)?.name||row?.id||'Building'}
  function fresh(m){return!!m&&now()-m.at<FRESH_MS}

  /* Event intake. A solve emits, in order and synchronously: learning:mastered,
     challenge:solved -> coding:rewarded -> city-growth:applied, then reward:celebration.
     So by the time the reward card renders, the moment holds everything it needs. */
  function begin(e={}){
    current={type:'solve',at:now(),challenge:{id:e.challenge?.id,title:e.challenge?.title||'Challenge',pattern:e.challenge?.pattern||'',district:e.challenge?.district||''},first:!!e.first,focus:Number.isFinite(e.x)?{x:e.x,y:e.y}:null,resource:null,growth:null,boostMs:0,unlock:null};
    enqueue(current);return current}
  function onRewarded(r={}){if(!current||!(r.granted>0))return;const d=resourceDef(r.resourceId);current.resource={id:r.resourceId,amount:r.granted,name:d.name,icon:d.icon}}
  function onGrowth(row={}){if(!current||!row.ok)return;current.growth={kind:row.kind,id:row.id,name:buildingName(row),x:row.x,y:row.y,level:row.level||1,placedAt:C.game?.world?.tile?.(row.x,row.y)?.placedAt};current.focus={x:row.x,y:row.y}}
  function onBoost(e={}){if(current&&now()-current.at<5000)current.boostMs+=Math.max(0,Number(e.ms)||0)}
  function onUnlock(e={}){if(current)current.unlock={id:e.buildingId,name:e.building?.name||e.buildingId}}
  function onGoalMet(e={}){if(current)current.goalMet={text:e.title,detail:e.detail,icon:e.icon}}
  /* The mentor's reaction to this solve. It used to open its own full-screen popup right
     behind the reward card, so a solve was card, then popup, then building panel. Fold it
     into the card instead; the beat stays in the story feed. */
  function onBeat(b={}){if(!current||b.kind!=='reaction'||b.meta?.challengeId!==current.challenge.id||now()-current.at>3000)return;
    if(typeof document==='undefined'||!document.getElementById('rewardOverlay'))return;
    const c=C.game?.phase8?.characters?.def?.(b.characterId)||null;current.mentor={text:b.text,name:c?.name||String(b.title||'').replace(/ reacts$/,''),role:c?.role||'',icon:c?.icon||'🎙️'};b.inRewardCard=true}
  /* Only a solve that changed the city is worth walking the player over to see. */
  function worthShowing(m=current){return m?.type==='solve'&&!!(m.resource||m.growth||m.unlock||m.goalMet)}
  function mentor(m=current){return m?.type==='solve'&&m.mentor?m.mentor:null}
  function onPlacement(e){
    const game=C.game;
    const receipt=C.ManualConstructionLoop?.firstPaidPlacement?.(game?.state,game?.world,e);
    if(receipt){if(!firstPlacement)firstPlacement={...receipt,complete:false};return}
    // New manual placement consumes an existing inventory entitlement, not
    // another payment. The controller reports the real before/after count;
    // verify the exact current construction instance before any presentation.
    if(e?.moved!==false||e.fromInventory!==true||!Number.isInteger(e.x)||!Number.isInteger(e.y)
      ||!Number.isFinite(e.placedAt)||!placementTile(e))return;
    const identity=[e.id,e.x,e.y,e.placedAt].join(':');
    if(placementSeen.has(identity))return;
    placementSeen.set(identity,now());
    if(placementSeen.size>COMPLETION_SEEN_LIMIT)placementSeen.delete(placementSeen.keys().next().value);
    if(!completionCityVisible())return;
    const m={...e,type:'placement',name:buildingName(e),at:now()};
    raf(()=>{
      if(!placementTile(m)||!completionCityVisible())return;
      if(activeCompletion)clearCompletion();
      C.phaserCity?.catalog?.dismissPlacementToast?.(m);
      playComplete(scene(),m);
    });
  }
  function isFirstPaidCompletion(e){
    const f=firstPlacement;
    if(!f||e?.id!==f.id||e.x!==f.x||e.y!==f.y)return false;
    const tile=C.game?.world?.tile?.(e.x,e.y);
    return tile?.buildingId===f.id&&tile.placedAt===f.placedAt&&tile.constructionStatus==='complete';
  }
  function completeTile(e){
    const tile=C.game?.world?.tile?.(e?.x,e?.y);
    return tile?.buildingId===e?.id&&Number.isFinite(tile?.placedAt)&&tile.constructionStatus==='complete'
      &&(e.placedAt===undefined||tile.placedAt===e.placedAt)?tile:null;
  }
  function completionHandled(e){return !!completeTile(e)}
  function onComplete(e={}){
    const tile=completeTile(e);
    if(!Number.isInteger(e.x)||!Number.isInteger(e.y)||!tile)return;
    if(isFirstPaidCompletion(e)){
      if(firstPlacement.complete)return;
      firstPlacement.complete=true;
      const receipt=firstPlacement;
      raf(()=>playFirstPlacement(receipt));
      return;
    }
    const identity=[e.id,e.x,e.y,tile.placedAt].join(':');
    if(completionSeen.has(identity))return;
    completionSeen.set(identity,now());
    if(completionSeen.size>COMPLETION_SEEN_LIMIT)completionSeen.delete(completionSeen.keys().next().value);
    enqueue({type:'complete',at:now(),id:e.id,name:buildingName(e),x:e.x,y:e.y,placedAt:tile.placedAt})
  }
  function upgradeTile(m){
    const tile=C.game?.world?.tile?.(m?.x,m?.y);
    return !!tile&&tile.buildingId===m?.id&&tile.placedAt===m.placedAt&&tile.upgradedAt===m.upgradedAt
      &&tile.level===m.level?tile:null;
  }
  function placementTile(m){
    const w=C.game?.world,tile=w?.tile?.(m?.x,m?.y),job=w?.constructionJobAt?.(m?.x,m?.y);
    return m?.fromInventory===true&&m.moved===false&&tile?.buildingId===m.id&&tile.placedAt===m.placedAt
      &&['active','queued'].includes(tile.constructionStatus)&&job?.id===m.id&&job.enqueuedAt===m.placedAt&&job.status===tile.constructionStatus?tile:null;
  }
  const cueTile=m=>m.type==='placement'?placementTile(m):m.type==='upgrade'?upgradeTile(m):completeTile(m);
  function placementCopy(node,m,tile){
    const status=tile.constructionStatus;
    if(node.dataset.constructionStatus===status)return;
    node.dataset.constructionStatus=status;
    node.textContent='✓ '+m.name+(status==='queued'?' queued':' placed');
    node.setAttribute('aria-label',m.name+' placed. '+(status==='queued'?'Queued for a builder.':'Construction started.')+' Select the building anytime for details.');
  }
  function onPaidUpgrade(e={}){
    if(!e.economyCost||!(Number(e.economyCost.money)>0)||!Number.isInteger(e.x)||!Number.isInteger(e.y)
      ||!Number.isFinite(e.placedAt)||!Number.isFinite(e.upgradedAt)||![2,3].includes(e.level)
      ||e.fromLevel!==e.level-1||!upgradeTile(e))return;
    const identity=[e.id,e.x,e.y,e.placedAt,e.upgradedAt,e.level].join(':');
    if(upgradeSeen.has(identity))return;
    upgradeSeen.set(identity,now());
    if(upgradeSeen.size>COMPLETION_SEEN_LIMIT)upgradeSeen.delete(upgradeSeen.keys().next().value);
    if(!completionCityVisible())return;
    const m={...e,type:'upgrade',name:buildingName(e),at:now()};
    raf(()=>{
      if(!upgradeTile(m)||!completionCityVisible())return;
      // A direct purchase takes precedence over an ambient completion notice.
      if(activeCompletion)clearCompletion();
      playComplete(scene(),m);
    });
  }
  function enqueue(m){queue=queue.filter(fresh).filter(q=>!(m.type==='complete'&&q.type==='complete'&&q.x===m.x&&q.y===m.y));queue.push(m);if(queue.length>MAX_QUEUE)queue.splice(0,queue.length-MAX_QUEUE);watch()}

  /* The reward card's "Your city" rows, in the order they matter to the player. */
  function summary(m=current,{returnPlot}={}){
    if(!m||m.type!=='solve')return[];const rows=[];
    if(m.resource)rows.push({key:'resource',icon:m.resource.icon,ico:m.resource.id,text:`+${m.resource.amount} ${m.resource.name}`,detail:'for your city'});
    if(m.growth?.kind==='upgrade'){
      rows.push({key:'growth',icon:'⬆️',text:`${m.growth.name} → Level ${m.growth.level}`,detail:'Free bonus · upgraded automatically'});
    }else if(m.growth){
      // Only successful applied growth makes it here; distinguish a separate
      // construction job from the exact paid plot used by Back to your block.
      const g=m.growth;
      const separateBonus=g.kind==='build'&&returnPlot&&Number.isInteger(g.x)&&Number.isInteger(g.y)
        &&Number.isInteger(returnPlot.x)&&Number.isInteger(returnPlot.y)&&(g.x!==returnPlot.x||g.y!==returnPlot.y);
      rows.push(separateBonus
        ?{key:'growth',icon:'🏗️',text:`Bonus ${g.name}`,detail:'Construction started automatically on another lot · free',separateBonus:true}
        :{key:'growth',icon:'🏗️',text:`Bonus ${g.name}`,detail:'Free bonus · construction started'});
    }
    if(m.boostMs>0)rows.push({key:'boost',icon:'⚡',ico:'build-boost',text:`+${Math.round(m.boostMs/1000)}s build boost`,detail:'banked for your crew'});
    if(m.unlock)rows.push({key:'unlock',icon:'🏛️',text:`${m.unlock.name} unlocked`,detail:'ready to place'});
    if(m.goalMet)rows.push({key:'goal-met',...m.goalMet});
    const next=nextGoal();if(next)rows.push({key:'goal',icon:'🎯',ico:'goal',text:next,detail:'next city goal'});
    return rows}
  function nextGoal(){try{const s=C.game?.state||window.state,w=C.game?.world;return C.LearningCityLoop?.contract?.(s,w)?.next?.text||null}catch{return null}}
  function pending(){return queue.filter(fresh)}

  /* Is the city actually on screen? The scene keeps running behind other tabs, and
     a tween played there is a tween nobody sees. */
  function reducedMotion(){return C.game?.state?.quality?.reducedMotion===true||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
  function playFirstPlacement(receipt){
    // If they already started the next job, don't later interrupt their
    // return with the previous build. Keep the exact plot identity on redraw.
    if(!isFirstPaidCompletion(receipt)||!cityVisible())return;
    const s=scene(),p=s?.toWorld?.(receipt.x,receipt.y),effect=receipt.effect;
    if(!p||!s.add?.graphics)return;
    guardRefresh(s);
    const cue=fx(s,s.add.graphics().setPosition(p.x,p.y+12).setDepth(9998));
    s.firstPaidPlacementCue=cue;
    cue.effectShape=effect.shape;
    const points=(effect.shape==='roof'
      ?[[-13,8],[-13,0],[0,-9],[13,0],[13,8]]
      :[[-15,5],[-8,-4],[2,-8],[15,-7],[11,2],[2,8],[-7,10]]).map(([x,y])=>({x,y}));
    cue.fillStyle(0x10241f,.96).fillPoints(points,true);
    cue.lineStyle(5,0x10241f,.92).strokePoints(points,true);
    cue.lineStyle(2,effect.color,1).strokePoints(points,true);
    if(effect.shape==='roof')cue.strokePoints([{x:-3,y:8},{x:-3,y:2},{x:3,y:2},{x:3,y:8}]);
    else cue.strokePoints([{x:-9,y:6},{x:7,y:-4}]);
    const still=reducedMotion();
    const clear=()=>{if(s.firstPaidPlacementCue===cue)s.firstPaidPlacementCue=null;cue.destroy()};
    if(still)setTimeout(clear,900);
    else s.tweens.add({targets:cue,alpha:{from:1,to:0},delay:150,duration:720,ease:'Sine.easeIn',onComplete:clear});
    C.events?.emit?.('city-payoff:played',{type:'complete',id:receipt.id,x:receipt.x,y:receipt.y,
      placedAt:receipt.placedAt,presentation:'first-paid-placement',effect:effect.key,shape:effect.shape,
      amount:effect.amount,reducedMotion:still});
  }

  /* An explicit return is already the solve's presentation. Don't replay its
     unrelated district camera move when the player's neighborhood is in view. */
  function beginNeighborhoodReturn(plot){
    const moment=current?.challenge?.id===plot.challengeId&&!current.returnedToNeighborhood?current:null;
    if(moment){
      moment.returnedToNeighborhood=true;
      queue=queue.filter(queued=>queued!==moment);
    }
    arrival={x:plot.x,y:plot.y,challengeId:plot.challengeId,moment,until:now()+RETURN_QUIET_MS};
    const cam=scene()?.cameras?.main;
    cam?.panEffect?.reset?.();
    cam?.zoomEffect?.reset?.();
  }
  function atNeighborhoodArrival(){
    const selected=C.game?.world?.world?.selected;
    return arrival&&arrival.until>now()&&selected?.x===arrival.x&&selected?.y===arrival.y;
  }
  function clearNeighborhoodCue(s=scene()){
    s?.neighborhoodReturnCue?.destroy?.();
    if(s)s.neighborhoodReturnCue=null;
  }
  function neighborhoodReturnCue(plot){
    const s=scene(),p=s?.toWorld?.(plot.x,plot.y);
    if(!p||!s.add?.graphics)return false;
    clearNeighborhoodCue(s);guardRefresh(s);
    const cue=fx(s,s.add.graphics().setPosition(p.x,p.y).setDepth(9998));
    s.neighborhoodReturnCue=cue;
    // The existing selection remains. This single noninteractive accent
    // traces its footprint rather than moving the whole map or sprites.
    const outline=[{x:0,y:-19},{x:38,y:0},{x:0,y:19},{x:-38,y:0}];
    cue.lineStyle(5,0x332411,.9);
    cue.strokePoints(outline,true);
    cue.lineStyle(2,0xffe8a8,1);
    cue.strokePoints(outline,true);
    const clear=()=>{if(s.neighborhoodReturnCue===cue)clearNeighborhoodCue(s)};
    if(reducedMotion())setTimeout(clear,900);
    else s.tweens?.add?.({targets:cue,alpha:.12,duration:RETURN_CUE_MS,ease:'Sine.easeIn',onComplete:clear});
    if(arrival?.moment&&arrival.challengeId===plot.challengeId&&arrival.x===plot.x&&arrival.y===plot.y){
      // The real local cue is the visible solve payoff, not a second reward
      // or a replay of the generic animation at an unrelated building.
      const moment=arrival.moment;
      arrival.moment=null;
      announceMoment(moment,plot,'neighborhood-return');
    }
    return true;
  }
  function frameNeighborhoodReturn(plot){
    const s=scene(),p=s?.toWorld?.(plot.x,plot.y),cam=s?.cameras?.main;
    if(!p||!cam)return false;
    const manager=C.phaserCity?.manager;
    let focalY=p.y;
    if(manager?.hasOpenPeek?.()&&manager.el.querySelector('.p1-starter-outcome')){
      // The starter progress strip can push the sheet over the map center.
      // Aim this same return above its measured edge, without a second trip
      // or a zoom. Convert the CSS gap to unzoomed world units.
      const canvas=s.game?.canvas?.getBoundingClientRect?.();
      const scaleHeight=s.scale?.height,zoom=cam.zoomY??cam.zoom;
      if(canvas?.height>0&&scaleHeight>0&&zoom>0){
        const cssPerGameUnit=canvas.height/scaleHeight;
        const middle=canvas.top+(cam.y+cam.height/2)*cssPerGameUnit;
        const edge=manager.el.getBoundingClientRect().top-24;
        if(edge>=canvas.top+24&&edge<middle)focalY+=(middle-edge)/(cssPerGameUnit*zoom);
      }
    }
    if(reducedMotion())cam.centerOn?.(p.x,focalY);
    else cam.pan?.(p.x,focalY,RETURN_FOCUS_MS,'Sine.easeOut',true);
    return true;
  }
  function scene(){return C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')||null}
  function cityVisible(){
    if(typeof document==='undefined'||document.visibilityState==='hidden')return false;
    const s=scene(),host=C.phaserCity?.host;if(!s?.sys?.isActive?.()||!host)return false;
    const r=host.getBoundingClientRect();if(r.width<120||r.height<120||r.bottom<=0||r.top>=innerHeight)return false;
    const x=Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),y=Math.min(innerHeight-1,Math.max(0,r.top+r.height/2));
    const hit=document.elementFromPoint(x,y);
    if(hit&&host.contains(hit))return true;
    // The placed-building job card is body-mounted, but it is City chrome,
    // not a modal. On a short phone its wrapped copy can cross the sampled
    // midpoint even while the map is visible. Do not look through other UI.
    const offer=hit?.closest('.r4-start-panel[data-starter-building]');
    if(!offer)return false;
    const below=document.elementsFromPoint(x,y).find(el=>!offer.contains(el));
    return!!below&&host.contains(below)}
  function watch(){if(timer||typeof setInterval==='undefined')return;timer=setInterval(tick,450)}
  function tick(){
    queue=queue.filter(m=>fresh(m)&&(m.type!=='complete'||completeTile(m)));
    if(!queue.length){clearInterval(timer);timer=null;return}
    // Completion is a local status, not a cinematic. It must not wait behind
    // a solve animation or require closing an inspector over the map center.
    if(!activeCompletion&&completionCityVisible()){
      const i=queue.findIndex(m=>m.type==='complete');
      if(i>=0){const m=queue.splice(i,1)[0];playComplete(scene(),m);return}
    }
    if(playing||!cityVisible())return;
    const i=queue.findIndex(m=>m.type==='solve');if(i<0)return;
    const m=queue.splice(i,1)[0];if(!worthShowing(m))return;playing=true;
    /* Let the city finish relaying out after a tab switch before the camera moves. */
    setTimeout(()=>{
      let shown=false;
      try{shown=play(m)}catch(err){console.warn?.('City payoff skipped',err)}
      if(shown)setTimeout(()=>{playing=false},GAP_MS);
      else playing=false;
    },280)}

  /* Take the player there: switch to the city and let the watcher play the queue. */
  function show(){const ion=C.ionicShell;if(ion?.go&&typeof document!=='undefined'&&document.querySelector('#codeopolisIonicShell'))ion.go('city');else if(typeof window.switchTab==='function')window.switchTab('city');else document.querySelector('.tabs button[data-tab="city"]')?.click?.();
    raf(()=>C.phaserCity?.resize?.());watch();return true}

  function exactBonusPlot(world,bonus){
    if(!Number.isFinite(bonus?.placedAt))return false;
    const tile=world?.tile?.(bonus.x,bonus.y);
    return tile?.buildingId===bonus.id&&tile.placedAt===bonus.placedAt;
  }
  function campaignBonusPlot(world,receipt,m=current){
    const g=m?.growth,o=receipt?.origin;
    if(g?.kind!=='build'||m.challenge?.id!==receipt?.challengeId||!o
      ||(o.x===g.x&&o.y===g.y)||!exactBonusPlot(world,g))return null;
    return {...g,challengeId:receipt.challengeId};
  }
  function showCampaignBonus(world,bonus){
    if(!world?.select||!exactBonusPlot(world,bonus))return false;
    beginNeighborhoodReturn(bonus);
    show();
    world.select(bonus.x,bonus.y);
    C.get?.('Phase44MobileCamera')?.focusSelection?.();
    return true;
  }

  // ---- rendering -------------------------------------------------------------
  /* The scene rebuilds itself from scratch on resizes and on world events (a finished
     building fires several), and a rebuild destroys every object on it. Effects are
     lifted off the display list for the rebuild and put back after, so a moment in
     flight survives it. */
  function guardRefresh(s){const P=Object.getPrototypeOf(s);if(!P||P.__payoffRefreshGuard||typeof P.refresh!=='function')return;const original=P.refresh;P.__payoffRefreshGuard=true;
    P.refresh=function(){const keep=[...(this.payoffFx||[])].filter(o=>o.active&&o.scene);for(const o of keep)o.removeFromDisplayList?o.removeFromDisplayList():this.children.remove(o,true);try{return original.apply(this,arguments)}finally{for(const o of keep)if(o.active)o.addToDisplayList?o.addToDisplayList():this.children.add(o)}}}
  function fx(s,o){if(!o)return o;(s.payoffFx||(s.payoffFx=new Set())).add(o);o.once?.('destroy',()=>s.payoffFx?.delete(o));return o}
  function world(s,x,y){const p=s.toWorld?s.toWorld(x,y):{x:x*(s.tile||32),y:y*(s.tile||32)};return{x:p.x,y:p.y}}
  /* Draw labels at four times their size and scale them down, so they stay sharp at the
     zoom the moment ends on. (Raising Text resolution instead enlarged the text itself
     under the canvas renderer phones use.) */
  const LABEL_SCALE=4;
  function label(s,x,y,text,color='#fff4c4',delay=0){
    const k=LABEL_SCALE,t=fx(s,s.add.text(x,y,text,{fontFamily:'system-ui,-apple-system,sans-serif',fontSize:`${10*k}px`,fontStyle:'bold',color,backgroundColor:'#0b151fe6',padding:{x:5*k,y:3*k}}).setScale(1/k).setOrigin(.5,1).setDepth(DEPTH+3).setAlpha(0));
    s.tweens.add({targets:t,alpha:1,y:y-6,duration:260,delay,ease:'Back.easeOut'});
    s.tweens.add({targets:t,alpha:0,y:y-20,duration:600,delay:delay+1900,ease:'Sine.easeIn',onComplete:()=>t.destroy()});return t}
  function ring(s,x,y,color,delay=0,repeat=0){
    /* A tile-shaped ripple: an isometric diamond growing out from the footprint. */
    const g=fx(s,s.add.graphics().setDepth(DEPTH).setPosition(x,y).setAlpha(0));g.lineStyle(2,color,1);g.strokePoints([{x:0,y:-16},{x:32,y:0},{x:0,y:16},{x:-32,y:0}],true);
    s.tweens.add({targets:g,alpha:{from:.95,to:0},scaleX:{from:.7,to:1.7},scaleY:{from:.7,to:1.7},duration:820,delay,repeat,ease:'Sine.easeOut',onComplete:()=>g.destroy()});return g}
  function sparks(s,x,y,color,n=10,delay=0){
    for(let i=0;i<n;i++){const a=Math.PI*2*i/n+(i%2)*.3,r=16+(i%3)*7,d=fx(s,s.add.rectangle(x,y,3,3,color,1).setDepth(DEPTH+1).setAngle(45).setAlpha(0));
      s.tweens.add({targets:d,alpha:{from:1,to:0},x:x+Math.cos(a)*r,y:y+Math.sin(a)*r*.6-6,duration:620+(i%3)*90,delay:delay+(i%4)*25,ease:'Quad.easeOut',onComplete:()=>d.destroy()})}}
  function tokens(s,to,color,count,delay=0,onLand){
    /* Resources drop in from above and land in the building, so the player sees the
       reward go somewhere instead of a number appearing. */
    const from={x:to.x,y:to.y-96},n=Math.max(3,Math.min(8,count));
    for(let i=0;i<n;i++){const o=fx(s,s.add.circle(from.x+(i-n/2)*8,from.y,4,color,1).setDepth(DEPTH+2).setAlpha(0));o.setStrokeStyle?.(1,0x22180f,1);
      s.tweens.add({targets:o,alpha:1,duration:120,delay:delay+i*80});
      s.tweens.add({targets:o,x:to.x+(i%3-1)*4,y:to.y,duration:560,delay:delay+i*80,ease:'Quad.easeIn',onComplete:()=>{o.destroy();if(i===n-1)onLand?.()}})}}
  function bounce(s,img,delay=0,big=false){
    if(!img)return;const sx=img.scaleX||1,sy=img.scaleY||1;
    s.tweens.add({targets:img,scaleX:sx*(big?.9:.95),scaleY:sy*(big?1.16:1.08),duration:150,delay,yoyo:true,ease:'Quad.easeOut',onComplete:()=>img.setScale?.(sx,sy)})}
  function ref(s,x,y){return s.buildingRefs?.get?.(`${x},${y}`)||null}
  function pan(s,p,d=650){const cam=s.cameras?.main;if(!cam)return;cam.stopFollow?.();cam.pan?.(p.x,p.y-12,d,'Sine.easeInOut')}
  /* Close in on the building for the moment, then hand the player their own zoom back.
     A whole-city view puts a tile at 25px on a phone, where the effects are specks.
     Aim for a tile about 30% of the view wide, and never zoom out from where they are. */
  function closeIn(s,hold){const cam=s.cameras?.main;if(!cam?.zoomTo)return;const prev=cam.zoom,w=C.phaserCity?.host?.clientWidth||cam.width||390,want=Math.max(prev,Math.min(2.4,w*.3/64));
    if(want-prev<.05)return;cam.zoomTo(want,700,'Sine.easeInOut');setTimeout(()=>{if(Math.abs(cam.zoom-want)<.02)cam.zoomTo(prev,900,'Sine.easeInOut')},hold)}
  /* Clear the default panel, not a live job action or an open phone peek.
     A queued reward may play just after the player returns to an exact plot. */
  function clearStage(){
    const manager=C.phaserCity?.manager,el=manager?.el;
    if(manager?.hasOpenPeek?.()||el&&!el.classList.contains('hidden')&&el.querySelector('.p1-manager-next-job'))return;
    manager?.close?.();
  }

  function banner(text,tone='solve'){
    const host=C.phaserCity?.host;if(!host||typeof document==='undefined')return null;
    host.querySelector('.city-payoff-banner')?.remove();
    const b=document.createElement('div');b.className=`city-payoff-banner city-payoff-${tone}`;b.setAttribute('role','status');b.setAttribute('aria-live','polite');b.textContent=text;host.appendChild(b);
    raf(()=>b.classList.add('show'));setTimeout(()=>{b.classList.remove('show');setTimeout(()=>b.remove(),400)},3200);return b}

  function momentHeadline(m){
    const parts=[`✨ ${m.challenge.title} solved`];
    if(m.resource)parts.push(`+${m.resource.amount} ${m.resource.icon} ${m.resource.name}`);
    if(m.growth)parts.push(m.growth.kind==='upgrade'?`⬆️ ${m.growth.name} Lv ${m.growth.level}`:`🏗️ ${m.growth.name} rising`);
    return parts.join('  ·  ');
  }
  function announceMoment(m,at,presentation){
    const detail=m.type==='complete'
      ?{type:m.type,id:m.id,x:at.x,y:at.y}
      :{type:m.type,challenge:m.challenge.id,growth:m.growth?.kind||null,resource:m.resource?.id||null,x:at.x,y:at.y};
    if(presentation)detail.presentation=presentation;
    C.events?.emit?.('city-payoff:played',detail);
  }
  function play(m){
    if(m.returnedToNeighborhood)return false;
    if(m.type==='complete')return playComplete(scene(),m);
    const s=scene();if(!s?.add||!s.tweens)return false;guardRefresh(s);
    const at=m.growth||m.focus;if(!at)return false;
    if(atNeighborhoodArrival()){
      // The chosen lot and its next button own this brief arrival; no
      // secondary banner, zoom, or particle system competes with them.
      announceMoment(m,at);return true;
    }
    if(reducedMotion()){
      banner(momentHeadline(m),m.type);
      announceMoment(m,at);return true;
    }
    const p=world(s,at.x,at.y),r=ref(s,at.x,at.y),top=r?.image?{x:r.image.x,y:r.image.getTopCenter?.().y??p.y-30}:{x:p.x,y:p.y-30},color=COLORS[m.resource?.id]||0xffd166;
    clearStage();pan(s,p);closeIn(s,3300);
    banner(momentHeadline(m));
    tokens(s,{x:p.x,y:p.y+2},color,m.resource?.amount||5,700,()=>{ring(s,p.x,p.y+2,color);bounce(s,r?.image);sparks(s,p.x,top.y+8,color,8)});
    if(m.resource)label(s,top.x,top.y-2,`+${m.resource.amount} ${m.resource.icon} ${m.resource.name}`,'#fff4c4',1350);
    if(m.growth){
      if(m.growth.kind==='upgrade'){bounce(s,r?.image,1700,true);sparks(s,p.x,top.y+6,0xfff1a8,12,1700);label(s,top.x,top.y-20,`⬆️ ${m.growth.name} · Level ${m.growth.level}`,'#d9ffef',1900)}
      else{ring(s,p.x,p.y+2,0xffd166,1600,2);label(s,top.x,top.y-20,`🏗️ ${m.growth.name} rising`,'#ffe8b0',1900)}}
    cheer(s,p,1500);
    announceMoment(m,at);
    return true}
  function completionCityVisible(){
    if(typeof document==='undefined'||document.visibilityState==='hidden')return false;
    const shell=document.querySelector?.('body.codeopolis-ionic-mobile #codeopolisIonicShell');
    if(shell?.dataset?.view&&shell.dataset.view!=='city')return false;
    const s=scene(),r=C.phaserCity?.host?.getBoundingClientRect?.();
    return !!s?.sys?.isActive?.()&&r?.width>0&&r?.height>0&&r.bottom>0&&r.top<innerHeight;
  }
  function releaseCompletionHeader(p){
    p.header?.classList.remove('city-completion-header-active');p.header=null;
  }
  function clearCompletion(p=activeCompletion){
    if(!p||activeCompletion!==p)return;
    clearInterval(p.follow);clearTimeout(p.timer);
    releaseCompletionHeader(p);p.node.remove();p.halo?.remove();activeCompletion=null;
  }
  function completionMapNode(p){
    releaseCompletionHeader(p);
    const node=p.node,host=C.phaserCity?.host;
    if(node.parentElement!==host)host?.appendChild(node);
    node.classList.remove('city-completion-cue--header');node.style.maxWidth='';
  }
  function completionHeaderStatus(p){
    // On a compact phone the HUD and open inspector can leave no contiguous
    // map rectangle. The existing City title lane is noninteractive and
    // can yield its visual label briefly without resizing the map or changing
    // the actual title, navigation, inspector or their accessibility semantics.
    const shell=document.querySelector?.('#codeopolisIonicShell[data-view="city"]'),
      header=shell?.querySelector?.(':scope > ion-header'),title=header?.querySelector?.('#codeopolisIonicTitle'),
      home=header?.querySelector?.('[data-codeopolis-home]'),more=header?.querySelector?.('#codeopolisMoreButton'),
      toolbar=header?.querySelector?.('ion-toolbar');
    const hr=header?.getBoundingClientRect?.(),bar=toolbar?.getBoundingClientRect?.(),
      a=home?.getBoundingClientRect?.(),b=more?.getBoundingClientRect?.();
    if(!title||!hr?.width||!bar?.height||!a?.width||!b?.width)return false;
    const left=Math.max(hr.left,bar.left,a.right)+6,right=Math.min(hr.right,bar.right,b.left)-6,
      top=Math.max(hr.top,bar.top)+3,bottom=Math.min(hr.bottom,bar.bottom)-3,gap=right-left;
    if(gap<80||bottom-top<24)return false;
    const node=p.node;
    if(p.header!==header){releaseCompletionHeader(p);p.header=header}
    if(node.parentElement!==header)header.appendChild(node);
    node.classList.add('city-completion-cue--header');node.style.maxWidth=gap+'px';
    node.style.visibility='hidden';node.style.clipPath='none';
    const box=node.getBoundingClientRect?.(),w=box?.width,h=box?.height;
    const fullyReadable=!!w&&!!h&&w<=gap&&h<=bottom-top
      &&!(node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1);
    if(fullyReadable){
      const x=(left+right-w)/2,y=(top+bottom-h)/2;
      const interactive='button,ion-button,ion-buttons,a,input,select,textarea,[role="button"],[data-codeopolis-home]';
      const owns=[.08,.5,.92].every(i=>[.08,.5,.92].every(j=>{
        const hit=document.elementFromPoint(x+w*i,y+h*j);
        return !!hit&&header.contains(hit)&&!hit.closest?.(interactive);
      }));
      if(owns){
        header.classList.add('city-completion-header-active');
        node.style.left=(x-hr.left)+'px';node.style.top=(y-hr.top)+'px';
        node.style.visibility='visible';node.dataset.placement='status-header';return true;
      }
    }
    completionMapNode(p);return false;
  }
  function updateCompletion(p){
    if(activeCompletion!==p)return false;
    const tile=cueTile(p.m);
    if(!tile||scene()!==p.scene||!completionCityVisible()){clearCompletion(p);return false}
    const node=p.node;
    if(p.m.type==='placement')placementCopy(node,p.m,tile);
    node.dataset.motion=reducedMotion()?'static':'subtle';
    if(p.halo)p.halo.style.visibility='hidden';
    // Once the title fallback is visible, keep it in that stable lane until
    // the cue expires, unless an actual layout change makes it unsafe.
    if(p.header&&completionHeaderStatus(p))return true;
    completionMapNode(p);
    const s=p.scene,canvas=s.game?.canvas,cam=s.cameras?.main,
      bounds=canvas?.getBoundingClientRect?.(),host=C.phaserCity?.host?.getBoundingClientRect?.(),
      size=node.getBoundingClientRect?.(),point=s.toWorld?.(p.m.x,p.m.y);
    if(!cam?.width||!cam.height||!bounds?.width||!bounds.height||!host||!size?.width||!size.height||!point){
      if(completionHeaderStatus(p))return true;
      node.style.visibility='visible';node.style.clipPath='inset(50%)';node.dataset.placement='status-hidden';return true
    }
    const z=cam.zoom||1,cx=cam.scrollX+cam.width/2,cy=cam.scrollY+cam.height/2;
    const project=(x,y)=>({x:bounds.left+((x-cx)*z+cam.width/2)*bounds.width/cam.width,
      y:bounds.top+((y-cy)*z+cam.height/2)*bounds.height/cam.height});
    const q=project(point.x,point.y),w=size.width,h=size.height,gap=7;
    const area={left:Math.max(bounds.left,host.left,0)+4,top:Math.max(bounds.top,host.top,0)+4,
      right:Math.min(bounds.right,host.right??host.left+host.width,innerWidth)-4,
      bottom:Math.min(bounds.bottom,host.bottom,innerHeight)-4};
    const clearRect=(x,y,width,height)=>width>0&&height>0&&x>=area.left&&y>=area.top&&x+width<=area.right&&y+height<=area.bottom
      &&[.08,.5,.92].every(a=>[.08,.5,.92].every(b=>document.elementFromPoint(x+width*a,y+height*b)===canvas));
    const clear=(x,y)=>clearRect(x,y,w,h);
    const show=(x,y,placement)=>{
      node.style.left=(x-host.left)+'px';node.style.top=(y-host.top)+'px';
      node.style.visibility='visible';node.style.clipPath='none';node.dataset.placement=placement;return true
    };
    // A real on-screen plot gets an adjacent capsule. Never project a
    // detached label from an offscreen lot or put it over an inspector/HUD.
    if(q.x>=area.left&&q.x<=area.right&&q.y>=area.top&&q.y<=area.bottom){
      const sprite=s.buildingRefs?.get?.(p.m.x+','+p.m.y)?.image?.getBounds?.();
      const a=sprite?project(sprite.x,sprite.y):q,b=sprite?project(sprite.x+sprite.width,sprite.y+sprite.height):q;
      const ref=s.buildingRefs?.get?.(p.m.x+','+p.m.y);
      // Only emphasize the exact newly rendered tier. A covered sprite gets
      // the status alone, not a ring projected across controls.
      const exactArt=p.m.type==='placement'||(p.m.type==='upgrade'&&ref?.level===p.m.level);
      if(exactArt&&sprite&&clearRect(a.x,a.y,b.x-a.x,b.y-a.y)){
        if(!p.halo){
          p.halo=document.createElement('div');p.halo.className=p.m.type==='placement'?'city-placement-highlight':'city-upgrade-highlight';
          p.halo.setAttribute('aria-hidden','true');C.phaserCity.host.appendChild(p.halo);
        }
        Object.assign(p.halo.style,{left:(a.x-host.left)+'px',top:(a.y-host.top)+'px',width:(b.x-a.x)+'px',height:(b.y-a.y)+'px',visibility:'visible'});
        p.halo.dataset.motion=node.dataset.motion;
      }
      for(const [x,y] of [[q.x-w/2,a.y-h-gap],[q.x-w/2,b.y+gap],[b.x+gap,q.y-h/2],[a.x-w-gap,q.y-h/2]])
        if(clear(x,y))return show(x,y,'plot');
    }
    // Offscreen/obscured: one quiet status in free City canvas space. No
    // overlay on buttons, navigation, an inspector, or the map's controls.
    for(let y=area.top+8;y+h<=area.bottom;y+=h+8)
      for(const x of [(area.left+area.right-w)/2,area.left+8,area.right-w-8])
        if(clear(x,y))return show(x,y,'status');
    // The real City header, if present, already has a noninteractive title
    // lane and can show a readable status even on a fully occupied short map.
    if(completionHeaderStatus(p))return true;
    // Only if both surfaces are unavailable, retain an accessible status
    // rather than visually covering active controls.
    node.style.visibility='visible';node.style.clipPath='inset(50%)';node.dataset.placement='status-hidden';return true;
  }
  function playComplete(s,m){
    if(!s||activeCompletion||m.presented||!Number.isFinite(m.placedAt)||!cueTile(m)||!completionCityVisible())return false;
    const host=C.phaserCity.host,node=document.createElement('div');
    node.className='city-completion-cue city-payoff-complete';
    node.setAttribute('role','status');node.setAttribute('aria-live','polite');
    node.dataset.placedAt=String(m.placedAt);node.dataset.buildingId=m.id;
    node.dataset.x=String(m.x);node.dataset.y=String(m.y);
    if(m.type==='upgrade'){
      node.classList.add('city-paid-upgrade-cue');
      node.dataset.fromLevel=String(m.fromLevel);node.dataset.level=String(m.level);
      node.dataset.upgradedAt=String(m.upgradedAt);
      node.textContent='✓ Level '+m.fromLevel+' → '+m.level;
      node.setAttribute('aria-label',m.name+' upgraded from Level '+m.fromLevel+' to Level '+m.level);
    }else if(m.type==='placement'){
      node.classList.add('city-placement-cue');
      placementCopy(node,m,placementTile(m));
    }else node.textContent='✓ '+m.name+' complete';
    host.appendChild(node);
    m.presented=true;
    const p=activeCompletion={scene:s,m,node,follow:null,timer:null};
    if(!updateCompletion(p))return false;
    p.follow=setInterval(()=>updateCompletion(p),120);
    p.timer=setTimeout(()=>clearCompletion(p),COMPLETION_MS);
    C.events?.emit?.('city-payoff:played',{type:m.type,id:m.id,x:m.x,y:m.y,placedAt:m.placedAt,
      ...(m.type==='upgrade'?{fromLevel:m.fromLevel,level:m.level,upgradedAt:m.upgradedAt}:{}),
      ...(m.type==='placement'?{constructionStatus:node.dataset.constructionStatus,fromInventory:true}:{}),
      presentation:m.type==='placement'?'inventory-placement':m.type==='upgrade'?'paid-upgrade':'ordinary-completion',placement:node.dataset.placement,reducedMotion:reducedMotion()});
    return true
  }
  function cheer(s,p,delay){
    /* The two nearest people outdoors hop where they stand. */
    const near=(s.livingCitizens||[]).filter(c=>!c.neighborhood&&!c.parkVisitor&&c.sprite?.active&&c.sprite.alpha>.5).map(c=>({c,d:Math.hypot(c.sprite.x-p.x,c.sprite.y-p.y)})).filter(o=>o.d<260).sort((a,b)=>a.d-b.d).slice(0,2);
    for(const{c}of near)s.tweens.add({targets:c.sprite,y:c.sprite.y-4,duration:140,delay,yoyo:true,repeat:1,ease:'Quad.easeOut'})}

  function install(){
    if(install._done)return true;install._done=true;const on=(n,f)=>C.events?.on?.(n,f);
    for(const event of ['world:building-unplaced','world:building-demolished','world:building-placed','world:relocation-finished','world:city-restored'])
      on(event,()=>{
        queue=queue.filter(m=>m.type!=='complete'||completeTile(m));
        if(activeCompletion&&!cueTile(activeCompletion.m))clearCompletion();
      });
    on('world:selected',selected=>{
      if(arrival&&(selected?.x!==arrival.x||selected?.y!==arrival.y)){
        arrival=null;clearNeighborhoodCue();
      }
    });
    on('learning:mastered',begin);on('coding:rewarded',onRewarded);on('city-growth:applied',onGrowth);on('world:construction-boost-earned',onBoost);on('learning-city:build-ready',onUnlock);on('learning-city:goal-met',onGoalMet);on('story:beat',onBeat);on('placement:confirmed',onPlacement);on('world:construction-complete',onComplete);on('world:building-upgraded',onPaidUpgrade);
    return true}
  C.CityPayoff={VERSION,FRESH_MS,summary,mentor,worthShowing,pending,cityVisible,reducedMotion,show,campaignBonusPlot,showCampaignBonus,play,install,isFirstPaidCompletion,completionHandled,beginNeighborhoodReturn,neighborhoodReturnCue,frameNeighborhoodReturn,_state:()=>({current,queue:[...queue],playing})};
  install();
})(window.Codeopolis);
