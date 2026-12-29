(function(C){
  'use strict';
  class CityEditingUI{
    constructor(host,world){this.host=host;this.world=world;this.install();this.bind();this.render()}
    install(){if(document.getElementById('p1UndoFab'))return;const style=document.createElement('style');style.textContent=`.p1-undo-fab{position:absolute;left:10px;bottom:112px;z-index:72;box-sizing:border-box;width:142px;height:44px;min-height:44px;border:0;border-radius:12px;padding:3px 7px;display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.1;touch-action:manipulation;background:#263845;color:#eef5f3;font-weight:900;box-shadow:0 5px 18px #0007}.p1-undo-fab .p1-undo-title{font:800 12px system-ui;line-height:1.1}.p1-undo-fab .p1-undo-action{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 11px system-ui;line-height:1.15;color:#bddeeb}.p1-undo-fab:disabled{opacity:.55;filter:saturate(.3)}@media(max-width:899px){.p1-undo-fab{width:108px}}@media(max-width:600px){.p1-undo-fab{left:8px;bottom:108px}}@media(max-width:420px){.hud-dock:not(.hud-dock-open):not(:has(>.r11-crisis-fab.show))>.p1-undo-fab{width:100%;min-width:0}}`;document.head.appendChild(style);const b=document.createElement('button');b.id='p1UndoFab';b.className='p1-undo-fab';const title=document.createElement('span');title.className='p1-undo-title';title.textContent='↩ Undo';const action=document.createElement('span');action.className='p1-undo-action';b.append(title,action);this.action=action;b.onclick=()=>this.undo();this.host.appendChild(b);this.button=b}
    bind(){for(const e of ['world:undo-state','world:building-placed','world:building-demolished','world:road-changed','world:relocation-started','world:relocation-finished','world:relocation-cancelled','world:city-restored','coding:rewarded','city-growth:applied','world:building-upgraded','world:building-specialized','world:construction-complete','world:construction-boost-earned','world:construction-boost-applied','economy:spent','world:tool'])C.events.on(e,()=>this.render())}
    haptic(){try{navigator.vibrate?.(12)}catch{}}
    undo(){const roads=C.phaserCity?.roads,before=roads?.world===this.world?roads.roadUndoBefore?.():null;const r=this.world.undoCityEdit?.();if(!r?.ok){C.phaserCity?.catalog?.notify?.(`↩️ ${r?.reason||'Nothing to undo'}`);this.render();return}this.haptic();try{typeof persist==='function'&&persist(false)}catch{}try{typeof render==='function'&&render()}catch{}C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity')?.refresh?.();C.phaserCity?.services?.render?.();C.phaserCity?.planning?.render?.();C.phaserCity?.catalog?.notify?.(`↩️ Undid ${r.label}`);this.render();roads?.showRoadUndoLoss?.(before,r)}
    // A fixed second line makes the next action visible on touch without
    // reflowing the dock when history changes. Keep the exact full model
    // action in the accessible name and desktop tooltip.
    compactAction(label){
      return label.replace(/^Paint road stroke$/,'Paint roads')
        .replace(/^Erase road stroke$/,'Erase roads')
        .replace(/^(Place|Move|Demolish) Recovery Park$/,'$1 Park')
        .replace(/^(Place|Move|Demolish) Housing Block$/,'$1 House');
    }
    render(){
      if(!this.button||!this.action)return;
      const e=this.world.ensureEditState?.(),last=this.world.nextUndoEdit?this.world.nextUndoEdit():e?.undo?.at?.(-1),move=e?.relocation;
      const moveName=move&&(this.world.buildingDef?.(move.id)?.name||move.id);
      const full=move?'Undo: Cancel move of '+moveName:last?'Undo '+last.label:'Undo unavailable: '+(e?.notice||'Nothing to undo');
      const visible=move?'Cancel move':last?this.compactAction(last.label):e?.notice?'Progress kept':'No edits';
      this.button.disabled=!move&&!last;
      if(this.action.textContent!==visible)this.action.textContent=visible;
      this.button.title=move?'Cancel move of '+moveName:last?full:e?.notice||'Nothing to undo';
      this.button.setAttribute('aria-label',full);
    }

  }
  C.CityEditingUI=CityEditingUI;
})(window.Codeopolis);
