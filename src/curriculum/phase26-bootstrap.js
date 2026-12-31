(function(C){'use strict';
function boot(){
  const g=C.game;if(!g||g.phase26)return;
  const G=C.get('SkillGraph'),U=C.get('Phase26UI');if(!G||!U)return;
  const graph=new G(g.state),ui=new U(g,graph);g.phase26={graph,ui};
  // Recover only explicitly classified rows if the app closed before a prior
  // evidence save was completed. The main city save is the single owner.
  if(graph.recovered&&typeof persist==='function')persist(false);
  ui.refresh();
  if(typeof renderStats==='function'){
    const previous=renderStats;
    renderStats=function(){
      const open=document.getElementById('skillEvidenceProgress')?.open;
      const result=previous.apply(this,arguments);ui.refreshProgress(open);return result;
    };
  }
  C.events.on('skill-graph:updated',()=>ui.refresh());
  C.events.on('held-out:changed',()=>ui.refreshTransfer());
  C.events.on('missed-operation:changed',()=>ui.refreshMissed());
  document.addEventListener('visibilitychange',()=>ui.refreshMissed());
  window.addEventListener('pageshow',()=>ui.refreshMissed());
}
C.events.on('phase6:ready',boot);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(boot,1000));else setTimeout(boot,1000);
})(window.Codeopolis);
