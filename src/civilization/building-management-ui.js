(function(C){
  'use strict';
  class BuildingManagementUI{
    constructor(host,world,state){this.host=host;this.world=world;this.state=state;this.removeArmed=false;this.install();this.bind()}
    install(){if(document.getElementById('p1BuildingManager'))return;const style=document.createElement('style');style.textContent=`.p1-manager{position:absolute;left:8px;right:8px;bottom:8px;z-index:86;background:#101b25f7;border:1px solid #496474;border-radius:15px;box-shadow:0 10px 35px #000a;color:#eef5f3;padding:12px}.p1-manager.hidden{display:none}.p1-manager-next-job{display:grid;gap:5px;margin:8px 0;padding:8px;border:1px solid #5f8570;border-radius:9px;background:#10241f;font-size:12px;color:#edf9ef}.p1-manager-next-job button{min-height:44px;padding:6px 8px;border:0;border-radius:7px;background:#b7f5d6;color:#10202b;font:600 12px system-ui;touch-action:manipulation}.p1-manager-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.p1-manager-title{font-size:16px;font-weight:900}.p1-manager-close{min-width:44px;min-height:44px;border:0;border-radius:10px;background:#263845;color:white;font-size:20px}.p1-level-row{display:flex;gap:7px;align-items:center;margin:8px 0}.p1-level-pip{width:24px;height:7px;border-radius:99px;background:#314550}.p1-level-pip.on{background:#f0c95a}.p1-manager-effects{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}.p1-effect{background:#172733;border:1px solid #314a57;border-radius:9px;padding:7px;font-size:11px}.p1-adjacency-row{display:flex;gap:6px;flex-wrap:wrap;margin:7px 0}.p1-adj-chip{font-size:11px;padding:4px 7px;border-radius:999px;background:#263b47;color:#bad0d2}.p1-adj-chip.on{background:#244d3a;color:#c8f7d5}.p1-adj-chip.warn{background:#5a3c2d;color:#ffd2a8}.p1-manager-actions{display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px}.p1-manager-actions button{min-height:44px;border:0;border-radius:9px;font-weight:900}.p1-upgrade{background:#65c887;color:#10231a}.p1-move{background:#e4bd58;color:#231f13}.p1-remove{background:#8d4650;color:#fff}.p1-remove.armed{background:#d94f5c;box-shadow:0 0 0 2px #ffb6bd inset}.p1-manager-note,.p1-plot-operation{font-size:11px;color:#b7cbd0;margin-top:7px}.p1-manager-upgrade{font-size:12px;color:#d8e7df;margin-top:7px}.p2-upgrade-cost{font-size:11px;color:#e7d7a0;margin-top:5px}@media(max-width:600px){.p1-manager{bottom:6px}.p1-manager-actions{grid-template-columns:1fr 1fr}.p1-remove{grid-column:1/-1}}
      .p1-manager-job-history{margin:4px 0 0;color:#c7f6dc;font-size:12px;line-height:1.3;flex:none}
      .p1-manager-job-history ul{margin:2px 0 0;padding-left:17px}
      .p1-manager-job-history b{color:#f3d492}
      .p1-starter-outcome{display:flex;justify-content:space-between;align-items:center;gap:4px 8px;
        margin-top:4px;padding:3px 6px;border-inline-start:2px solid #edc571;background:#243027}
      .p1-starter-outcome[data-kind="park"]{border-color:#91da9b;background:#1a342c}
      .p1-starter-outcome button{flex:none;min-height:44px;border:1px solid #688c7e;border-radius:7px;
        padding:3px 7px;background:#263d38;color:#effbf1;font:700 12px system-ui;touch-action:manipulation}
      .p1-starter-outcome button:focus-visible{outline:2px solid #fff0bf;outline-offset:2px}

      .p1-manager-job-history .p1-job-with-lesson{display:flex;align-items:center;
        justify-content:space-between;gap:4px 8px;flex-wrap:wrap;list-style:none;margin-left:-17px}
      .p1-stack-lesson-link,.p1-stack-lesson-close{min-height:44px;padding:4px 9px;border:1px solid #5a786e;
        border-radius:8px;background:#243c39;color:#f1f6ed;font:700 12px system-ui;touch-action:manipulation}
      .p1-stack-lesson-link:focus-visible,.p1-stack-lesson-close:focus-visible{outline:2px solid #f4d392;outline-offset:2px}
      .p1-stack-lesson-dialog{box-sizing:border-box;width:min(370px,calc(100vw - 32px));max-height:calc(100dvh - 32px);
        padding:14px;overflow:auto;border:1px solid #5a786e;border-radius:14px;background:#152832;color:#edf5f2;
        font:14px/1.5 system-ui}
      .p1-stack-lesson-dialog::backdrop{background:#0b1724c9}
      .p1-stack-lesson-dialog header{display:flex;gap:8px;align-items:center;justify-content:space-between}
      .p1-stack-lesson-dialog h2{font-size:16px;line-height:1.3;margin:0}
      .p1-stack-lesson-dialog p{margin:7px 0 0}
      .p1-stack-lesson-close{flex:none}
      .p1-park-quote{box-sizing:border-box;width:min(365px,calc(100vw - 24px));
        max-height:calc(100dvh - 24px);overflow:auto;padding:14px;border:1px solid #6f9680;
        border-radius:14px;background:#162924;color:#edf5f2;font:14px/1.35 system-ui}
      .p1-park-quote::backdrop{background:#0d1a25b8}
      .p1-park-quote header{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .p1-park-quote h2{font-size:16px;margin:0}
      .p1-park-quote p{margin:7px 0 0}
      .p1-park-quote-cost{padding:7px 8px;border-radius:7px;background:#263e35;color:#ffe0a8;font-weight:700}
      .p1-park-quote .p1-stack-lesson-close{min-width:44px;white-space:normal}
      .p1-park-quote-details{width:100%;margin-top:10px;min-height:44px;border:0;border-radius:8px;
        padding:5px 9px;background:#b7f5d6;color:#10202b;font:750 13px system-ui;touch-action:manipulation}
      .p1-park-quote-details:focus-visible,.p1-plot-details .p2-upgrade-cost:focus-visible{
        outline:2px solid #f4d392;outline-offset:2px}
      .p1-park-upgrade-details-open .p1-upgrade{min-height:44px}
      @media(max-height:440px) and (max-width:899px){
        /* Give the scrollable controls room. Less returns to the receipt. */
        .p1-plot-peek.p1-park-upgrade-details-open>.p1-manager-job-history,
        .p1-plot-peek.p1-park-upgrade-details-open>.p1-manager-next-job{display:none}
      }
      @media(max-height:550px) and (max-width:899px){
        /* Housing Details is a deliberate expanded read/plan surface, not
           a narrow sliver below nonshrinking earned receipts. Less returns
           to the same intact neighborhood receipt and next job. */
        .p1-plot-peek.p1-plot-expanded:has([data-street-activity]){
          max-height:min(80dvh,calc(100% - var(--p1-plot-bottom,8px) - 16px))}
        .p1-plot-peek.p1-plot-expanded:has([data-street-activity])>.p1-manager-job-history,
        .p1-plot-peek.p1-plot-expanded:has([data-street-activity])>.p1-manager-next-job{display:none}
      }

      .p1-production-receipt{display:grid;gap:3px;margin:8px 0;padding:9px;border:1px solid #6c9b7b;
        border-radius:9px;background:#1b3529;color:#d8f6e5;font:13px/1.35 system-ui}
      .p1-production-receipt[hidden]{display:none}
      .p1-production-receipt strong{color:#f0f8df;font-weight:800}
      .p1-production-receipt p{margin:0;overflow-wrap:anywhere}
      .p1-production-receipt [data-production-output]{font-weight:800;font-size:14px}
      .p1-manager-supply{display:grid;gap:5px;margin:8px 0;padding:9px;border:1px solid #80694b;
        border-radius:9px;background:#2b2920;color:#f7e9cd;font:13px/1.35 system-ui}
      .p1-manager-supply p{margin:0}
      .p1-plot-service{margin:6px 0;color:#dce8df;font:13px/1.3 system-ui}
      .p1-plot-service .p1-adj-chip{font-size:12px}
      .p1-plot-service p{margin:4px 0}
      .p1-plot-service [data-street-activity]{border-inline-start:2px solid #789e88;padding-inline-start:7px;color:#e3efdf;font:12px/1.4 system-ui}
      .p1-plot-service button{min-height:44px;width:100%;border:1px solid #80694b;border-radius:8px;
        padding:5px 9px;background:#f3d08a;color:#271d12;font:750 13px system-ui;touch-action:manipulation}
      .p1-plot-repair button{min-height:44px;width:100%;border:1px solid #80694b;border-radius:8px;padding:5px 9px;background:#f3d08a;color:#271d12;font:750 13px system-ui;touch-action:manipulation}
      .p1-plot-repair button:focus-visible{outline:2px solid #fff0bf;outline-offset:-2px}
      .p1-plot-service button:focus-visible{outline:2px solid #fff0bf;outline-offset:-2px}
      /* Commissioned ordinary plots retain the primary recipe action even
         when the fixed upgrade quote leaves only a shallow details viewport.
         Use the existing header row; never add a new fixed-height panel. */
      .p1-manager-head:has([data-plot-production-toggle]){gap:6px;align-items:flex-start}
      .p1-manager-head:has([data-plot-production-toggle])>div:first-child{min-width:0;flex:1}
      .p1-manager-head:has([data-plot-production-toggle]) .p1-manager-title{overflow-wrap:anywhere}
      .p1-manager-head:has([data-plot-production-toggle]) .p1-level-row{flex-wrap:wrap;gap:4px}
      .p1-manager-head:has([data-plot-production-toggle]) .p1-level-pip{width:16px}
      .p1-manager:not(.p1-plot-peek) .p1-plot-actions:has([data-plot-production-toggle]){
        display:flex;align-items:flex-start;gap:6px;flex:none}
      .p1-manager-head [data-plot-production-toggle]{box-sizing:border-box;width:96px;min-width:44px;min-height:44px;
        flex:none;padding:4px 6px;border:1px solid #927346;border-radius:8px;background:#f3d08a;color:#271d12;
        font:750 12px/1.15 system-ui;white-space:normal;overflow-wrap:anywhere;touch-action:manipulation}
      .p1-manager-head [data-plot-production-toggle]:focus-visible{outline:2px solid #fff0bf;outline-offset:-2px}
      .p1-manager-head:has([data-plot-production-toggle]) .p1-manager-close{flex:none;min-width:44px;min-height:44px}

      .p1-manager-supply button{min-height:44px;padding:8px;border:0;border-radius:8px;
        background:#f3d08a;color:#271d12;font:750 13px system-ui;touch-action:manipulation}
      .p1-manager-supply button:focus-visible{outline:2px solid #fff0bf;outline-offset:-2px}
      .p1-manager-next-job{background:#1c2d25;border-color:#687d53}
      .p1-manager-next-job button{background:#f3d08a;color:#271d12;font-weight:750}
      .p1-manager-next-job button:focus-visible,.p1-manager-title:focus-visible{outline:2px solid #fff0bf;outline-offset:2px}
      .p1-earned-head,.p1-earned-purchase{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .p1-earned-compare,.p1-earned-buy{flex:none;min-height:44px;padding:4px 9px;border:0;border-radius:8px;
        background:#b7f5d6;color:#10202b;font:700 12px system-ui;touch-action:manipulation}
      .p1-earned-buy:disabled{background:#263845;color:#c0ccd2}
      .p1-earned-upgrade{display:grid;gap:4px;padding-top:4px;font-size:12px;line-height:1.25}
      .p1-earned-upgrade .p1-upgrade-preview{margin:0}
      .p1-earned-upgrade .p1-upgrade-tile>canvas{height:36px!important}
      .p1-earned-upgrade p{margin:0}
      .p1-earned-missing{color:#ffe1a6}
      .p1-manager.p1-earned-preview .p1-plot-details,.p1-manager.p1-earned-preview .p1-level-row{display:none}
      .p1-manager.p1-earned-preview .p1-plot-actions{display:flex;gap:5px;align-items:center}
      .p1-manager.p1-earned-preview .p1-plot-details-toggle{display:block;min-height:44px;padding:0 9px;
        border:1px solid #496474;border-radius:9px;background:#263845;color:#eef5f3;touch-action:manipulation}
      .p1-upgrade-preview{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
        gap:6px;align-items:center;margin:6px 0;color:#e7f0ee;font-size:12px}
      .p1-upgrade-tile{display:flex;gap:6px;align-items:center;min-width:0;padding:2px 5px;
        background:#172733;border:1px solid #35505a;border-radius:8px}
      .p1-upgrade-tile:last-child{border-color:#6e8d75;background:#172d28}
      .p1-upgrade-tile span{min-width:0;overflow-wrap:break-word}
      .p1-upgrade-tile>canvas{display:block;width:47px!important;height:42px!important;flex:none;
        object-fit:contain;object-position:center bottom;image-rendering:pixelated;pointer-events:none}
      .p1-manager-has-preview .p1-upgrade,.p1-manager-has-preview .p1-manager-close{min-height:44px;min-width:44px}
      .p1-manager-has-preview:not(.p1-plot-peek):not(.hidden){display:flex;flex-direction:column}
      .p1-manager-has-preview:not(.p1-plot-peek)>.p1-manager-head,
      .p1-manager-has-preview:not(.p1-plot-peek)>.p1-upgrade-preview,
      .p1-manager-has-preview:not(.p1-plot-peek)>.p1-manager-actions{flex:none}
      .p1-manager-has-preview:not(.p1-plot-peek)>.p1-plot-details{display:block;min-height:0;overflow:auto;
        overscroll-behavior:contain}
      .p1-manager:not(.p1-plot-peek) .p1-upgrade-quote{flex:none;min-width:0;display:grid;gap:3px;
        margin:2px 0 6px;color:#e7f0ee;font:12px/1.25 system-ui;overflow-wrap:anywhere}
      .p1-upgrade-quote .p1-upgrade-preview{margin:0}
      .p1-upgrade-quote .p1-upgrade-tile{display:grid;justify-items:center;gap:0;padding:3px;text-align:center}
      .p1-upgrade-quote .p1-upgrade-tile>canvas{width:min(100%,94px)!important;height:56px!important}
      .p1-upgrade-quote p{margin:0}
      .p1-upgrade-quote .p2-upgrade-cost{margin:0}
      .p1-upgrade-quote [data-upgrade-funding]{
        min-height:44px;width:100%;border:0;border-radius:8px;padding:6px 9px;
        background:#f3d08a;color:#271d12;font:750 13px system-ui;touch-action:manipulation}
      .p1-upgrade-quote [data-upgrade-funding]:focus-visible{outline:2px solid #fff0bf;outline-offset:-2px}
      .p1-upgrade-quote [data-upgrade-effects]{color:#cdeed7}
      .p1-manager-has-preview:not(.p1-plot-peek)>.p1-manager-actions{grid-template-columns:repeat(3,minmax(0,1fr))}
      .p1-manager-has-preview:not(.p1-plot-peek) .p1-manager-actions button{grid-column:auto;min-width:0;min-height:44px}
      .p1-plot-actions,.p1-plot-details{display:contents}.p1-plot-details-toggle{display:none}
      @media(max-width:899px){
        /* Like the Build sheet, own the foreground above the City HUD and its floating buttons. */
        .p1-manager:not(.p1-plot-peek){box-sizing:border-box;z-index:125;bottom:var(--p1-plot-bottom,8px);
          max-height:min(var(--p1-preview-height,calc(100% - 16px)),calc(100% - var(--p1-plot-bottom,8px) - 8px))}
        /* Construction and missing artwork also need a bounded sheet. Keep
           the header/Close reachable and scroll the details, not the map. */
        .p1-manager:not(.p1-plot-peek):not(.hidden){display:flex;flex-direction:column}
        .p1-manager:not(.p1-plot-peek)>.p1-manager-head{flex:none}
        .p1-manager:not(.p1-plot-peek) .p1-manager-close{min-width:44px;min-height:44px;touch-action:manipulation}
        .p1-manager:not(.p1-plot-peek)>.p1-plot-details{display:block;min-height:0;overflow:auto;overscroll-behavior:contain}
        /* A floating City action can be above the dock while Code hands back
           the map. The open receipt owns touches above those actions (120),
           but remains below the ordinary Build sheet (125). */
        .p1-manager.p1-plot-peek{box-sizing:border-box;bottom:var(--p1-plot-bottom,8px);
          z-index:124;max-height:min(60dvh,calc(100% - var(--p1-plot-bottom,8px) - 58px));
          display:flex;flex-direction:column;padding:8px 10px}
        .p1-manager.p1-plot-peek.hidden{display:none}
        .p1-plot-peek .p1-manager-head{align-items:center;flex:none}
        .p1-plot-peek .p1-manager-title{font-size:15px;overflow-wrap:anywhere}
        .p1-plot-peek .p1-level-row{display:none}
        .p1-plot-peek .p1-plot-actions{display:flex;gap:5px;align-items:center;flex:none}
        .p1-plot-peek .p1-plot-details-toggle{display:block;min-height:44px;padding:0 9px;
          border:1px solid #496474;border-radius:9px;background:#263845;color:#eef5f3;touch-action:manipulation}
        .p1-plot-peek .p1-manager-close{min-width:44px;min-height:44px;touch-action:manipulation}
        .p1-plot-peek .p1-manager-next-job{margin:5px 0 0;padding:5px;border:0;flex:none}
        .p1-plot-peek .p1-plot-details{display:none}
        .p1-plot-peek.p1-plot-expanded .p1-plot-details{display:block;min-height:0;overflow:auto;
          overscroll-behavior:contain}
      }
      @media(max-height:550px) and (max-width:899px){
        /* An ordinary Housing quote is a separate, fixed sibling of the
           details and action row. On short phones those rows can leave
           just 27px for service controls. Use the existing Details/Less
           switch only for this fixed-quote case; keep the original paid
           quote and purchase actions intact on the collapsed surface.
           Funding quotes already live in their own scrollable details. */
        .p1-manager-has-preview:not(.p1-plot-peek):has(>.p1-upgrade-quote):has([data-street-activity]) .p1-manager-head>div:first-child{min-width:0;flex:1}
        .p1-manager-has-preview:not(.p1-plot-peek):has(>.p1-upgrade-quote):has([data-street-activity]) .p1-plot-actions{display:flex;gap:5px;align-items:flex-start;flex:none}
        .p1-manager-has-preview:not(.p1-plot-peek):has(>.p1-upgrade-quote):has([data-street-activity]) .p1-plot-details-toggle{
          display:block;min-width:44px;min-height:44px;padding:0 9px;border:1px solid #496474;border-radius:9px;background:#263845;color:#eef5f3;touch-action:manipulation}
        .p1-manager-has-preview:not(.p1-plot-peek):not(.p1-plot-expanded):has(>.p1-upgrade-quote):has([data-street-activity])>.p1-plot-details{display:none}
        .p1-manager-has-preview:not(.p1-plot-peek).p1-plot-expanded:has(>.p1-upgrade-quote):has([data-street-activity])>.p1-upgrade-quote,
        .p1-manager-has-preview:not(.p1-plot-peek).p1-plot-expanded:has(>.p1-upgrade-quote):has([data-street-activity])>.p1-manager-actions{display:none}
        .p1-manager-has-preview:not(.p1-plot-peek).p1-plot-expanded:has(>.p1-upgrade-quote):has([data-street-activity])>.p1-plot-details{flex:1 1 auto;min-height:44px;overflow:auto;overscroll-behavior:contain}
        /* A real capacity review also needs the existing scrollable Details
           lane on a short phone. Keep an expanded lane when the live gap
           resolves; no new permanent action row over the fixed quote. */
        .p1-manager-has-preview:not(.p1-plot-peek):has(>.p1-upgrade-quote):has([data-plot-capacity-review]:not([hidden])) .p1-manager-head>div:first-child{min-width:0;flex:1}
        .p1-manager-has-preview:not(.p1-plot-peek):has(>.p1-upgrade-quote):has([data-plot-capacity-review]:not([hidden])) .p1-plot-actions,
        .p1-manager-has-preview:not(.p1-plot-peek).p1-plot-expanded:has(>.p1-upgrade-quote):has([data-plot-capacity-review]) .p1-plot-actions{display:flex;gap:5px;align-items:flex-start;flex:none}
        .p1-manager-has-preview:not(.p1-plot-peek):has(>.p1-upgrade-quote):has([data-plot-capacity-review]:not([hidden])) .p1-plot-details-toggle,
        .p1-manager-has-preview:not(.p1-plot-peek).p1-plot-expanded:has(>.p1-upgrade-quote):has([data-plot-capacity-review]) .p1-plot-details-toggle{
          display:block;min-width:44px;min-height:44px;padding:0 9px;border:1px solid #496474;border-radius:9px;background:#263845;color:#eef5f3;touch-action:manipulation}
        .p1-manager-has-preview:not(.p1-plot-peek).p1-plot-expanded:has(>.p1-upgrade-quote):has([data-plot-capacity-review])>.p1-upgrade-quote,
        .p1-manager-has-preview:not(.p1-plot-peek).p1-plot-expanded:has(>.p1-upgrade-quote):has([data-plot-capacity-review])>.p1-manager-actions{display:none}
        .p1-manager-has-preview:not(.p1-plot-peek).p1-plot-expanded:has(>.p1-upgrade-quote):has([data-plot-capacity-review])>.p1-plot-details{flex:1 1 auto;min-height:44px;overflow:auto;overscroll-behavior:contain}
        /* Keep the optional briefing and action side by side while the
           starter progress row is present. This also leaves room for a plot
           near the map edge, where the camera cannot pan any farther. */
        .p1-plot-peek:has(.p1-starter-outcome) .p1-manager-next-job:not([data-job="binary-search"]){
          grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center
        }
        .p1-plot-peek:has(.p1-starter-outcome) .p1-manager-next-job button{
          white-space:normal;overflow-wrap:anywhere
        }
        /* A second receipt plus this offer must not cover the crate or tile. */
        .p1-plot-peek .p1-manager-next-job[data-job="binary-search"]{gap:0}
        .p1-plot-peek .p1-manager-next-job[data-job="binary-search"]>div{
          position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap
        }
      }`;document.head.appendChild(style);const el=document.createElement('section');el.id='p1BuildingManager';el.className='p1-manager hidden';this.host.appendChild(el);this.el=el}
    bind(){C.events.on('world:selected',()=>this.onSelection());C.events.on('world:building-upgraded',e=>{this.render();this.notify(`⬆️ ${this.nameAt(e.x,e.y)} reached level ${e.level}`)});C.events.on('world:road-changed',()=>this.render());C.events.on('world:construction-complete',e=>{
      const b=this.selected();
      if(this.isOpen()&&b?.x===e.x&&b?.y===e.y)this.render();
    });C.events.on('learning:resource-earned',()=>this.render());C.events.on('learning:resources-spent',()=>this.render());C.events.on('challenge:solved',()=>this.render());C.events.on('world:building-unplaced',()=>this.close());C.events.on('world:building-demolished',()=>this.close());C.events.on('world:tool',()=>{if(this.world.world.tool?.mode!=='inspect')this.close()});
      // Resource and construction events can redraw the sheet between a
      // touch's down and click. Preserve ordinary same-plot actions through
      // the native press; a new selection explicitly invalidates ownership.
      this.el?.addEventListener('pointerdown',e=>{
        const action=e.target?.closest?.('.p1-upgrade,.p1-move,.p1-remove,.p1-earned-buy');
        if(action){this.beginPlotPress(action,e.pointerId);this.beginClosePress(e.pointerId)}
        else if(e.target?.closest?.('.p1-manager-close,[data-upgrade-funding],[data-plot-service-action],[data-plot-capacity-review],[data-plot-repair-action],[data-plot-production-toggle]'))this.beginClosePress(e.pointerId);
      },true);
      window.addEventListener('pointerup',e=>this.endClosePress(e.pointerId),true);
      window.addEventListener('pointercancel',e=>{this.invalidatePlotPress(e.pointerId);this.endClosePress(e.pointerId)},true);
      window.addEventListener('blur',()=>{this.invalidatePlotPress();if(this._closePress)this.endClosePress(this._closePress.id)});
      const refreshSupply=()=>{
        const b=this.selected();
        if(this.isOpen()&&b&&(this.el.querySelector('.p1-manager-supply')
          ||this.world.buildingSupplyStatus?.(b.x,b.y)?.state==='shortage'))this.render();
        else if(this.isOpen()&&b)this.updatePlotServiceText();
      };
      C.events.on('economy:resources-produced',refreshSupply);C.events.on('economy:enabled',refreshSupply);
      C.events.on('economy:plot-paused',e=>{const b=this.selected();if(this.isOpen()&&b?.x===e.x&&b?.y===e.y&&b.tile.placedAt===e.placedAt)this.render()});
      for(const event of ['population:updated','economy:cycle','economy:enabled'])C.events.on(event,()=>this.updatePlotServiceText());
      C.events.on('living-city:citizens-rendered',()=>this.updateStreetActivity());
      C.events.on('quality:preference',e=>{if(e.key==='reducedMotion')this.updateStreetActivity()});
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change',()=>this.updateStreetActivity());
      for(const event of ['building:operations-updated','building:repaired','world:construction-started','building:operations-ready'])C.events.on(event,()=>this.updatePlotOperation());
      C.events.on('economy:building-produced',e=>{
        const b=this.selected();
        if(this.isOpen()&&b?.x===e.x&&b?.y===e.y&&b.tile.placedAt===e.placedAt)this.updateProductionReceipt();
      });
      const fit=()=>this.fitPeek();window.addEventListener('resize',fit,{passive:true});
      window.visualViewport?.addEventListener('resize',fit,{passive:true});
      if(window.ResizeObserver)new ResizeObserver(fit).observe(this.host);
    }
    beginClosePress(id){
      if(!this.isOpen())return;
      this.clearClosePress();this._closePress={id,pending:false};
    }
    deferCloseRedraw(){
      if(!this._closePress)return false;
      this._closePress.pending=true;return true;
    }
    endClosePress(id){
      const press=this._closePress;
      if(!press||press.id!==id)return;
      clearTimeout(this._closePressTimer);
      // Allow a normal touch click to dispatch before resuming the redraw.
      this._closePressTimer=setTimeout(()=>{
        if(this._closePress!==press)return;
        this.invalidatePlotPress(press.id);this.clearClosePress();
        if(press.pending&&this.isOpen())this.render();
      },250);
    }
    clearClosePress(){clearTimeout(this._closePressTimer);this._closePress=null;this._closePressTimer=null}
    currentActionPlot(expected){
      if(!this.isOpen()||this.world.world?.tool?.mode!=='inspect'||!Number.isFinite(expected?.placedAt))return null;
      const b=this.selected();
      return b&&b.x===expected.x&&b.y===expected.y&&b.tile.buildingId===expected.id&&b.tile.placedAt===expected.placedAt
        &&this.world.buildingLevel(b.x,b.y)===expected.level?b:null;
    }
    beginPlotPress(button,id){
      const expected=button?.plotActionOwner;
      this._plotPress={id,button,expected,invalid:!button?.isConnected||button.disabled||!this.currentActionPlot(expected)};
    }
    invalidatePlotPress(id=null){if(this._plotPress&&(id==null||this._plotPress.id===id))this._plotPress.invalid=true}
    rejectedPlotAction(){
      this.removeArmed=false;
      if(this.isOpen()){
        if(this.world.world?.tool?.mode==='inspect'&&this.selected())this.render();
        else this.close();
      }
      this.notify('⚠️ Building or tier changed. Review the current plot and tap again. No action taken.');
      return false;
    }
    bindPlotAction(button,expected,act){
      if(!button)return;
      const owner=Object.freeze({...expected});button.plotActionOwner=owner;
      if(button.dataset)button.dataset.plotActionOwner=[owner.id,owner.x,owner.y,owner.placedAt,owner.level].join(':');
      button.onclick=e=>{
        // Native pointer clicks must finish on the same connected control
        // and quote that was pressed. A selection change can replace that
        // DOM with a new building under the same screen coordinate.
        const physical=!!e?.pointerType||Number(e?.detail)>0,press=this._plotPress;
        if(physical)this._plotPress=null;
        this.clearClosePress();
        if(!button.isConnected||button.disabled||!this.el?.contains(button)||!this.currentActionPlot(owner)
          ||physical&&(!press||press.invalid||press.button!==button||press.expected!==owner
            ||Number.isFinite(e?.pointerId)&&e.pointerId>=0&&e.pointerId!==press.id))return this.rejectedPlotAction();
        this._plotPress=null;return act(owner);
      };
    }
    nameAt(x,y){const t=this.world.tile(x,y);return this.world.buildingDef(t?.buildingId)?.name||t?.buildingId||'Building'}
    selected(){const s=this.world.world.selected;if(!s)return null;const a=this.world.anchorFor?.(s.x,s.y)||s,t=this.world.tile(a.x,a.y);return t?.buildingId?{x:a.x,y:a.y,tile:t}:null}
    onSelection(){this.invalidatePlotPress();this.clearClosePress();this.removeArmed=false;const b=this.selected();if(!b||this.world.world.tool?.mode!=='inspect'){this.close();return}C.phaserCity?.catalog?.close?.();C.phaserCity?.services?.close?.();this.open()}
    open(){if(this.parkQuoteDialog?.open)this.parkQuoteDialog.close();this.earnedCompare=null;this.el?.classList.remove('p1-plot-expanded','p1-park-upgrade-details-open');this.render();this.el?.classList.remove('hidden');this.fitPeek()}
    close(){this.invalidatePlotPress();this.clearClosePress();if(this.stackLessonDialog?.open)this.stackLessonDialog.close();if(this.parkQuoteDialog?.open)this.parkQuoteDialog.close();this.removeArmed=false;this.earnedCompare=null;this.el?.classList.add('hidden');this.el?.classList.remove('p1-plot-expanded','p1-park-upgrade-details-open')}
    isOpen(){return !!this.el&&!this.el.classList.contains('hidden')}
    // Keep the earned plot and its markers visible at either phone height.
    hasOpenPeek(){
      return !!(this.el?.classList.contains('p1-plot-peek')&&!this.el.classList.contains('hidden')
        &&window.matchMedia('(max-width:899px)').matches);
    }
    fitPeek(){
      const fittedSheet=this.isOpen()&&!this.el.classList.contains('p1-plot-peek')
        &&window.matchMedia('(max-width:899px)').matches;
      if(!this.hasOpenPeek()&&!fittedSheet)return;
      const viewport=window.visualViewport,viewBottom=viewport?viewport.offsetTop+viewport.height:innerHeight;
      const tabs=document.querySelector('#codeopolisIonicShell ion-tab-bar')?.getBoundingClientRect();
      const bottom=Math.min(viewBottom,tabs?.height&&tabs.top>0?tabs.top:viewBottom);
      const host=this.host.getBoundingClientRect();
      const offset=Math.max(8,Math.ceil(host.bottom-bottom+8));
      const top=Math.max(viewport?.offsetTop??0,host.top)+8;
      const available=host.bottom-offset-top;
      // Bonus construction can select a plot while Code hides the renderer.
      // Never cache a zero-size measurement into the next visible City frame:
      // the relative CSS fallback fits the host even before ResizeObserver.
      if(host.width<=0||host.height<=0||available<=0){
        this.el.style.removeProperty('--p1-plot-bottom');
        this.el.style.removeProperty('--p1-preview-height');
        return;
      }
      this.el.style.setProperty('--p1-plot-bottom',offset+'px');
      if(fittedSheet)this.el.style.setProperty('--p1-preview-height',available+'px');
    }
    togglePlotDetails(expanded=!this.el.classList.contains('p1-plot-expanded')){
      this.el.classList.toggle('p1-plot-expanded',expanded);
      if(!expanded)this.el.classList.remove('p1-park-upgrade-details-open');
      const button=this.el.querySelector('.p1-plot-details-toggle');
      button.setAttribute('aria-expanded',String(expanded));
      button.textContent=expanded?'Less':'Details';
    }
    notify(text){C.phaserCity?.catalog?.notify?.(text)}
    haptic(ms=12){try{navigator.vibrate?.(ms)}catch{}}
    upgrade(expected){const b=this.currentActionPlot(expected);if(!b)return this.rejectedPlotAction();const r=this.world.upgradeBuilding(b.x,b.y,this.state);if(!r.ok){this.notify(`⚠️ ${r.reason}`);return}this.haptic();try{typeof persist==='function'&&persist(false)}catch{}try{typeof render==='function'&&render()}catch{}this.render();C.phaserCity?.services?.render?.();C.phaserCity?.resources?.render?.()}
    move(expected){const b=this.currentActionPlot(expected);if(!b)return this.rejectedPlotAction();const r=this.world.beginRelocation?.(b.x,b.y)||{ok:false,reason:'Move system unavailable'};if(!r.ok){this.notify(`⚠️ ${r.reason}`);return}this.haptic();try{typeof persist==='function'&&persist(false)}catch{}this.close();this.notify('↔️ Move mode · tap a green footprint or Cancel to restore')}
    remove(expected){const b=this.currentActionPlot(expected);if(!b)return this.rejectedPlotAction();const def=C.BuildingRegistry.definition(this.world,b.tile.buildingId);if(!this.removeArmed){this.removeArmed=true;this.notify(`⚠️ Tap Demolish again to remove ${def.name}. A resource refund makes this irreversible.`);this.render();return}const r=this.world.demolishBuilding(b.x,b.y);this.removeArmed=false;if(!r.ok){this.notify(`⚠️ ${r.reason}`);return}this.state.money=(this.state.money||0)+r.refund;this.haptic(20);try{typeof persist==='function'&&persist(false)}catch{}try{typeof render==='function'&&render()}catch{}this.close();this.notify(`🚧 Demolished · refunded 💰 ${r.refund} · ${r.undoAvailable===false?'Refund kept; cannot undo':'Undo available'}`)}
    compareSamePlot(offer,expected){
      return offer&&expected&&['id','x','y','placedAt','level','toLevel'].every(key=>offer[key]===expected[key]);
    }
    earnedOffer(plot){
      return C.get?.('BuildingManagement')?.earnedUpgradeOffer?.(this.state,this.world,plot);
    }
    buyEarnedUpgrade(expected){
      const selected=this.selected();
      const fresh=selected&&this.earnedOffer({id:selected.tile.buildingId,x:selected.x,y:selected.y});
      if(!fresh?.cost||!this.compareSamePlot(fresh,expected)||!this.compareSamePlot(fresh,this.earnedCompare))return;
      if(!C.MultiResourceEconomy.canAfford(this.state,fresh.cost)){this.render();return}
      this.earnedCompare=null;
      this.upgrade(expected);
    }
    showStackLesson(plot){
      const lesson=C.get?.('GameUI')?.stackGuardLesson;
      if(!lesson||!C.ManualConstructionLoop?.completedStackLesson?.(this.state,this.world,plot))return;
      if(!this.stackLessonDialog){
        const dialog=document.createElement('dialog');
        dialog.className='p1-stack-lesson-dialog';
        dialog.setAttribute('aria-labelledby','p1StackLessonTitle');
        dialog.innerHTML=`<header><h2 id="p1StackLessonTitle">${lesson.title}</h2><button type="button"
          class="p1-stack-lesson-close" autofocus>Close</button></header>${lesson.body}`;
        dialog.querySelector('button').onclick=()=>dialog.close();
        this.host.append(dialog);
        this.stackLessonDialog=dialog;
      }
      if(!this.stackLessonDialog.open)this.stackLessonDialog.showModal();
    }
    isCurrentParkQuote(plot){
      const selected=this.selected(),flow=C.ManualConstructionLoop;
      return this.isOpen()&&this.world.world.tool?.mode==='inspect'&&flow?.currentView?.()==='city'
        &&plot?.id==='park'&&selected?.x===plot.x&&selected?.y===plot.y
        &&selected.tile.buildingId===plot.id&&selected.tile.placedAt===plot.placedAt
        &&flow.starterNeighborhoodOutcome?.(this.state,this.world,plot)?.action==='park-upgrade';
    }
    showParkQuote(plot){
      if(!this.isCurrentParkQuote(plot))return;
      const {x,y}=plot;
      const offer=C.MultiResourceEconomy?.previewUpgrade?.(this.world,x,y);
      if(!offer)return;
      const {cost,current,next}=offer,from=current.level,to=next.level;
      if(!this.parkQuoteDialog){
        const dialog=document.createElement('dialog');
        dialog.className='p1-park-quote';
        dialog.setAttribute('aria-labelledby','p1ParkQuoteTitle');
        dialog.innerHTML='<header><h2 id="p1ParkQuoteTitle">Recovery Park upgrade</h2>'+
          '<button type="button" class="p1-stack-lesson-close" autofocus>Back to your park</button></header>'+
          '<div class="p1-park-quote-body"></div>'+
          '<button type="button" class="p1-park-quote-details">Open upgrade details</button>';
        dialog.querySelector('.p1-stack-lesson-close').onclick=()=>dialog.close();
        dialog.querySelector('.p1-park-quote-details').onclick=()=>dialog.close('details');
        dialog.onclose=()=>{
          // A native close event can arrive after this dialog has reopened.
          // Don't consume the active quote's plot on that older notification.
          if(dialog.open)return;
          const previous=this.parkQuotePlot;
          this.parkQuotePlot=null;
          // The receipt can change while a quote is up. Never open a different tile.
          if(!this.isCurrentParkQuote(previous))return;
          if(dialog.returnValue==='details'){
            this.el.classList.add('p1-park-upgrade-details-open');
            this.togglePlotDetails(true);
            const upgrade=this.el.querySelector('.p1-upgrade');
            const focus=upgrade?.disabled?this.el.querySelector('.p2-upgrade-cost'):upgrade;
            if(focus){
              if(focus!==upgrade)focus.tabIndex=-1;
              focus.focus({preventScroll:true});
              const details=this.el.querySelector('.p1-plot-details');
              if(details.clientHeight&&details.scrollHeight>details.clientHeight){
                const pane=details.getBoundingClientRect(),target=focus.getBoundingClientRect();
                details.scrollTop+=(target.top+target.bottom-pane.top-pane.bottom)/2;
              }
            }
          }else this.el.querySelector('.p1-park-quote-open')?.focus({preventScroll:true});
        };
        this.host.append(dialog);
        this.parkQuoteDialog=dialog;
      }
      const dialog=this.parkQuoteDialog;
      if(dialog.open)return;
      const body=dialog.querySelector('.p1-park-quote-body');
      body.replaceChildren();
      const price=document.createElement('p');
      price.className='p1-park-quote-cost';
      price.textContent='Cost: '+[cost.money+' Coins',...Object.entries(cost.resources||{})
        .map(([id,count])=>count+' '+(C.ConceptResources?.RESOURCE_DEFS?.[id]?.name||id))].join(' · ');
      body.append(price);
      const art=this.upgradeArt(plot,[from,to]);
      if(art)body.append(art);
      else{
        const tiers=document.createElement('p');
        tiers.textContent='Now · Level '+from+' → Next · Level '+to;
        body.append(tiers);
      }
      const fmt=n=>n>0?'+'+n:String(n);
      const happiness=document.createElement('p');
      happiness.className='p1-park-quote-happiness';
      const delta=document.createElement('strong');
      delta.textContent='Plot Happiness: '+fmt(current.happiness)+' → '+fmt(next.happiness);
      happiness.append(delta,current.happiness===next.happiness?' · No change.':'.');
      const svc=current.service;
      if(Number.isFinite(svc?.efficiency)&&Number.isFinite(next.service?.efficiency)){
        const before=Math.round(svc.efficiency*100),after=Math.round(next.service.efficiency*100);
        happiness.append(' '+(before===after?before:before+'% → '+after)+'% service.'
          +(svc.roadConnected===false?' No road connection.':''));
      }
      body.append(happiness);
      const readOnly=document.createElement('p');
      readOnly.textContent=offer.affordable?'No purchase yet.':'Upgrade not yet affordable.';
      body.append(readOnly);
      this.parkQuotePlot=plot;
      dialog.returnValue='';
      dialog.showModal();
      dialog.querySelector('button').focus({preventScroll:true});
    }
    describeStarterOutcome(receipt,plot){
      const flow=C.ManualConstructionLoop;
      const model=flow?.starterNeighborhoodOutcome?.(this.state,this.world,plot);
      if(!model)return;
      const row=document.createElement('div');
      row.className='p1-starter-outcome';row.dataset.kind=model.kind;
      const text=document.createElement('span');
      text.id='p1StarterContribution';
      text.textContent=`This plot · ${model.label}: ${model.before} → ${model.after}`;
      row.append(text);
      const roads=C.phaserCity?.roads;
      if(model.action==='park-upgrade'||(model.action==='road'&&typeof roads?.start==='function')){
        const button=document.createElement('button');
        button.type='button';button.setAttribute('aria-describedby',text.id);
        button.textContent=model.action==='road'?'Plan a road':'See park upgrade';
        if(model.action==='park-upgrade'){
          button.className='p1-park-quote-open';button.setAttribute('aria-haspopup','dialog');
        }
        const placedAt=this.world.tile(plot.x,plot.y)?.placedAt;
        button.onclick=(event)=>{
          const b=this.selected();
          if(!this.isOpen()||this.world.world.tool?.mode!=='inspect'
            ||b?.x!==plot.x||b?.y!==plot.y||b.tile.buildingId!==plot.id
            ||flow.starterNeighborhoodOutcome(this.state,this.world,plot)?.action!==model.action)return;
          if(model.action==='road'){
            roads.start();
            if(event.detail===0)roads.hud?.querySelector('button')?.focus({preventScroll:true});
          }else this.showParkQuote({...plot,placedAt});
        };
        row.append(button);
      }
      receipt.append(row);
    }
    describeCompletedJobs(jobs,offer,plot){
      if(!jobs.length)return;
      const receipt=document.createElement('section');
      receipt.className='p1-manager-job-history';
      receipt.setAttribute('aria-label','Neighborhood jobs');
      const title=document.createElement('b');
      title.textContent='Completed neighborhood jobs';
      const items=document.createElement('ul');
      const hasLesson=!!C.get?.('GameUI')?.stackGuardLesson&&C.ManualConstructionLoop?.completedStackLesson?.(this.state,this.world,plot);
      for(const [index,text] of jobs.entries()){
        const item=document.createElement('li');
        item.textContent=text;
        if(index===0&&hasLesson){
          item.className='p1-job-with-lesson';
          const link=document.createElement('button');
          link.type='button';link.className='p1-stack-lesson-link';link.textContent='Why it worked';
          link.setAttribute('aria-haspopup','dialog');
          link.onclick=()=>this.showStackLesson(plot);
          item.append(link);
        }
        items.append(item);
      }
      if(offer){
        const heading=document.createElement('div');
        heading.className='p1-earned-head';
        const compare=document.createElement('button');
        compare.type='button';compare.className='p1-earned-compare';
        compare.textContent=offer.finished?'See upgrades':`Compare Level ${offer.toLevel}`;
        compare.onclick=()=>{
          this.earnedCompare=offer;this.render();
          this.el.querySelector('.p1-earned-upgrade')?.focus({preventScroll:true});
          if(window.matchMedia('(max-width:899px)').matches){
            requestAnimationFrame(()=>requestAnimationFrame(()=>{
              if(!this.isOpen()||!this.compareSamePlot(this.earnedCompare,offer)
                ||document.querySelector('#codeopolisIonicShell')?.dataset.view!=='city')return;
              C.get('Phase44MobileCamera')?.frameUpgradeComparison?.(offer,this.el.getBoundingClientRect());
            }));
          }
        };
        heading.append(title,compare);receipt.append(heading);
      }else receipt.append(title);
      receipt.append(items);
      this.describeStarterOutcome(receipt,plot);
      const anchor=(hasLesson&&this.el.querySelector('.p1-manager-next-job'))||this.el.querySelector('.p1-manager-head');
      anchor.after(receipt);
    }
    describeNextJob(b){
      const flow=C.ManualConstructionLoop,plot={id:b.tile.buildingId,x:b.x,y:b.y,placedAt:b.tile.placedAt};
      const job=flow?.nextNeighborhoodJob?.(this.state,this.world,plot);
      if(!job)return;
      const card=document.createElement('section');
      card.setAttribute('aria-label','Next neighborhood job');
      card.className='p1-manager-next-job';
      card.dataset.job=job.id;
      const brief=document.createElement('div');
      brief.id='p1NextJobBrief';
      brief.textContent=job.brief;
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-describedby',brief.id);
      button.textContent=(job.hasDraft?'Continue: ':'Start: ')+job.title;
      button.onclick=()=>{
        if(flow.launchNextNeighborhoodJob(this.state,this.world,plot,job.id))this.close();
        else this.render();
      };
      card.append(brief,button);
      this.el.querySelector('.p1-manager-head').after(card);
    }
    upgradeArt(plot,levels,labels=['Now','Next']){
      const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity'),art=C.BuildingTierVisuals;
      if(!scene||!art)return null;
      const canvases=levels.map(level=>{
        const key=art.ownFrame(scene,{id:plot.id,level},'complete');
        // Never label an atlas fallback (including a renderer-clamped tier) as new art.
        return key===`bld-${plot.id}-${level}`?art.atlasPreview(scene,key):null;
      });
      if(canvases.some(canvas=>!canvas))return null;
      const preview=document.createElement('div');
      preview.className='p1-upgrade-preview';
      preview.setAttribute('role','group');
      preview.setAttribute('aria-label','Upgrade appearance');
      for(const [i,canvas] of canvases.entries()){
        if(i){
          const arrow=document.createElement('span');
          arrow.textContent='→';arrow.setAttribute('aria-hidden','true');preview.append(arrow);
        }
        const tile=document.createElement('div'),label=document.createElement('span');
        tile.className='p1-upgrade-tile';
        canvas.setAttribute('aria-hidden','true');
        label.textContent=`${labels[i]} · Level ${levels[i]}`;
        tile.append(canvas,label);preview.append(tile);
      }
      return preview;
    }
    describeUpgradeArt(plot,fx,complete){
      this.el.classList.remove('p1-manager-has-preview');
      if(!complete)return;
      const details=this.el.querySelector('.p1-plot-details');
      const max=fx.level>=fx.maxLevel;
      const preview=max?null:this.upgradeArt(plot,[fx.level,fx.level+1]);
      if(this.el.classList.contains('p1-plot-peek')){
        if(preview){
          details.querySelector('.p2-upgrade-cost')?.before(preview);
          this.el.classList.add('p1-manager-has-preview');
        }
        return;
      }
      const actions=details.querySelector('.p1-manager-actions');
      const cost=details.querySelector('.p2-upgrade-cost');
      const status=details.querySelector('[data-upgrade-status]');
      const quote=document.createElement('section');
      quote.className='p1-upgrade-quote';quote.setAttribute('aria-label','Building upgrade');
      if(preview)quote.append(preview);
      const model=max?null:C.MultiResourceEconomy?.previewUpgrade?.(this.world,plot.x,plot.y);
      if(model){
        const effects=document.createElement('p');effects.dataset.upgradeEffects='';
        const labels={population:plot.id==='house'?'Housing contribution':'Population',energy:'Energy',
          happiness:'Happiness',moneyRate:'Credits/min',researchRate:'Research/min'};
        const changes=Object.entries(labels).filter(([key])=>model.current[key]!==model.next[key])
          .map(([key,label])=>label+' '+model.current[key]+' → '+model.next[key]);
        effects.textContent=changes.length?changes.join(' · '):'No tracked output changes under current conditions.';
        const city=C.MultiResourceEconomy.formatUpgradeCityImpact?.(model);
        if(city){
          const impact=document.createElement('span');impact.dataset.upgradeCityImpact='';
          impact.textContent=city.text;impact.title=city.detail;
          impact.setAttribute('role','group');impact.setAttribute('aria-label',city.detail);
          effects.append(document.createTextNode(' · '),impact);
        }
        quote.append(effects);
      }
      let funding=false;
      if(cost){
        quote.append(cost);status.remove();
        const campaign=C.InterviewCityCampaign,offer=campaign?.plotUpgradeOffer?.(this.state,this.world,plot);
        if(offer?.challenge){
          const info=document.createElement('p');info.id='p1UpgradeFundingProblem';
          const coins=offer.need.resource==='money',payout=offer.coinPayout;
          info.textContent=(offer.challenge.title||offer.challenge.id)+' · '+(coins
            ?'Eligible Coin payout: '+payout.total+' (mission '+payout.base+' · Daily Quest '+payout.daily+')'
            :'earns '+(C.ConceptResources.RESOURCE_DEFS[offer.need.resource]?.name||offer.need.resource));
          const button=document.createElement('button');button.type='button';button.dataset.upgradeFunding=offer.challenge.id;
          button.textContent=coins?'Earn missing Coins':'Earn missing supplies';button.setAttribute('aria-describedby',info.id);
          button.onclick=()=>{
            if(!this.isOpen())return;
            const result=campaign.startPlotUpgrade(this.state,this.world,plot,offer.level,offer.challenge.id);
            if(result?.ok)this.close();else{this.notify('⚠️ '+(result?.reason||'Upgrade job unavailable'));this.render();}
          };
          quote.append(info,button);funding=true;
        }else if(offer?.missing?.money&&offer.reason){
          const note=document.createElement('p');note.dataset.upgradeFundingUnavailable='';
          note.textContent=offer.reason;quote.append(note);funding=true;
        }
      }
      else if(max)quote.append(status);
      // A normal quote fits beside the fixed purchase row. A funding quote
      // has an extra 44px action and briefing; keep that complete quote in the
      // bounded scrolling region, not a second fixed-height obstruction.
      // Both the quote and actual production remain reachable on short phones.
      if(funding){details.prepend(quote);details.after(actions)}
      else details.after(quote,actions);
      if(cost)actions.querySelector('.p1-upgrade').textContent='⬆️ Upgrade';
      this.el.classList.add('p1-manager-has-preview');
    }
    describeEarnedUpgrade(plot,offer){
      const pane=document.createElement('section');
      pane.className='p1-earned-upgrade';pane.setAttribute('aria-label','Neighborhood upgrade comparison');pane.tabIndex=-1;
      const art=this.upgradeArt(plot,[offer.fromLevel,offer.toLevel],offer.finished?['Original','Today']:undefined);
      if(art)pane.append(art);
      const {label,before,after}=offer.effect;
      const totals=document.createElement('div');
      totals.className='p1-earned-purchase';
      const info=document.createElement('div'),effect=document.createElement('p'),price=document.createElement('p');
      effect.textContent=`${label}: ${before} → ${after}`;
      if(offer.finished){
        price.textContent=offer.earnedGrowth
          ?`Level ${offer.level} is the maximum. Coding rewards helped upgrade this plot.`
          :`Level ${offer.level} is the maximum for this plot.`;
        info.append(effect,price);pane.append(info);
        this.el.querySelector('.p1-manager-head').after(pane);
        return;
      }
      const econ=C.MultiResourceEconomy,missing=econ.missing(this.state,offer.cost);
      const affordable=!missing.money&&!Object.keys(missing.resources||{}).length;
      const resources=offer.cost.resources||{};
      price.textContent='Cost: '+[`${offer.cost.money} credits`,...Object.entries(resources)
        .map(([id,count])=>`${count} ${C.ConceptResources.RESOURCE_DEFS[id]?.name||id}`)].join(' · ');
      info.append(effect,price);
      const buy=document.createElement('button');
      buy.type='button';buy.className='p1-earned-buy';buy.textContent=`Buy Level ${offer.toLevel}`;buy.disabled=!affordable;
      this.bindPlotAction(buy,offer,expected=>this.buyEarnedUpgrade(expected));
      totals.append(info,buy);pane.append(totals);
      if(!affordable){
        const hint=document.createElement('p');
        hint.className='p1-earned-missing';
        const sources=[];
        if(missing.money)sources.push('an unsolved Code mission for credits');
        if(missing.resources?.materials)sources.push('an Arrays problem for Materials');
        if(missing.resources?.trade)sources.push('a Hash Map or Stack problem for Trade');
        hint.textContent=`Missing: ${econ.formatMissing(this.state,offer.cost)}.${sources.length?` Try ${sources.join('; ')}.`:''}`;
        pane.append(hint);
      }
      this.el.querySelector('.p1-manager-head').after(pane);
    }
    updateProductionReceipt(){
      if(this.deferCloseRedraw())return;
      const b=this.selected(),pane=this.el.querySelector('.p1-production-receipt');
      if(!pane)return;
      const receipt=b&&C.CitySupplyRuntime?.latestProduction?.(this.state,this.world,b.x,b.y);
      pane.hidden=!receipt;
      if(!receipt)return;
      const defs=C.ConceptResources?.RESOURCE_DEFS||{};
      const names=(items,prefix='')=>Object.entries(items||{}).filter(([,n])=>n>0)
        .map(([id,n])=>prefix+n+' '+(defs[id]?.name||id)).join(' · ');
      pane.dataset.cycle=String(receipt.cycle);
      pane.querySelector('[data-production-cycle]').textContent='Last production · Cycle '+receipt.cycle;
      pane.querySelector('[data-production-output]').textContent=names(receipt.outputs,'+')||'No supplies stored (storage full)';
      pane.querySelector('[data-production-input]').textContent=names(receipt.inputs)?'Used '+names(receipt.inputs):'No resource inputs';
      // Update this static receipt in place. No pulse, toast, fresh credit or
      // replacement of the player's pressed controls.
    }
    describeSupplyShortage(plot){
      const campaign=C.InterviewCityCampaign,offer=campaign?.plotSupplyOffer?.(this.state,this.world,plot);
      if(!offer)return;
      const defs=C.ConceptResources?.RESOURCE_DEFS||{};
      const pane=document.createElement('section');pane.className='p1-manager-supply';
      pane.setAttribute('aria-label','Operating supplies');
      const heading=document.createElement('strong');heading.textContent='📦 Operating supplies';
      const missing=document.createElement('p');missing.textContent='Needs: '+Object.entries(offer.missing)
        .filter(([,count])=>count>0).map(([id,count])=>count+' '+(defs[id]?.name||id)).join(' · ');
      pane.append(heading,missing);
      if(offer.challenge){
        const info=document.createElement('p'),resource=defs[offer.resource]?.name||offer.resource;
        info.textContent='Suggested problem: '+(offer.challenge.title||offer.challenge.id)
          +(offer.challenge.diff||offer.challenge.difficulty?' · '+(offer.challenge.diff||offer.challenge.difficulty):'');
        const button=document.createElement('button');button.type='button';
        button.dataset.supplyJob=offer.challenge.id;button.textContent='Earn '+resource;
        button.onclick=()=>{
          if(!this.isOpen())return;
          const result=campaign.startPlotSupply(this.state,this.world,plot,offer.challenge.id);
          if(result?.ok)this.close();else{this.notify('⚠️ '+(result?.reason||'Supply job unavailable'));this.render();}
        };
        pane.append(info,button);
      }else{
        const info=document.createElement('p');
        info.textContent=offer.blockedByActive?'Finish your active city job before starting another.'
          :'No fresh matching coding job is available here right now. Review production in Economy.';
        pane.append(info);
      }
      this.el.querySelector('.p1-plot-details')?.prepend(pane);
    }
    supplyStateLabel(supply){const warning=C.CitySupplyModel?.outputStorageWarning?.(supply);if(warning)return warning;if(supply?.state==='construction')return supply.constructionStatus==='queued'?'Waiting for builder · No production until complete':'Under construction · No production until complete';if(supply?.state==='plot-paused')return 'Paused at this plot';if(supply?.state==='paused'&&supply.plotPaused)return 'Economy paused · This plot also paused';return {running:'Ready for recipe cycle',waiting:'Waiting for recipe cycle',paused:'Economy paused',
      disconnected:'No logistics road',budget:'Operating budget short',shortage:'Needs operating supplies'}[supply?.state]}
    updatePlotOperation(){
      if(this._plotPress&&!this._plotPress.invalid&&this.deferCloseRedraw())return;
      const row=this.el?.querySelector('[data-plot-operation]'),b=this.selected();
      if(!row||!b)return;
      const op=this.world.buildingOperationStatus?.(b.x,b.y);
      row.hidden=!op;if(!op)return;
      const label=op.operating===false
        ? `${op.constructionStatus==='queued'?'Waiting for a builder':'Under construction'} · No upkeep or operating wear until complete.${C.CitySupplyModel?.recipeFor?.(b.tile.buildingId)?' No supply production until complete.':''}`
        : `Condition ${Math.round(op.health)}% · ${op.upkeep.money} ${op.upkeep.money===1?'Coin':'Coins'} upkeep/min${op.status==='outage'?' · Outage':op.needsAttention?' · Maintenance available':''}.`;
      if(row.textContent!==label)row.textContent=label;
      row.dataset.operationState=op.operating===false?op.constructionStatus:'operating';
      const pane=this.el.querySelector('[data-plot-repair]');if(!pane||!C.BuildingOperations?.repairOffer)return;
      pane.hidden=!op.needsAttention;if(pane.hidden)return;
      const offer=C.BuildingOperations.repairOffer(this.state,this.world,b.x,b.y),button=pane.querySelector('button'),copy=pane.querySelector('small');
      button.hidden=!offer.challenge;button.disabled=this.world.world?.tool?.mode!=='inspect';
      const title=offer.challenge?(offer.pending?'Continue repair: ':'Repair with Python: ')+(offer.challenge.title||offer.challenge.id):'';
      if(button.textContent!==title)button.textContent=title;
      if(copy.textContent!==(offer.challenge?'Passing the real Python tests restores condition; other city needs may remain.':offer.reason||''))copy.textContent=offer.challenge?'Passing the real Python tests restores condition; other city needs may remain.':offer.reason||'';
      const expected={id:b.tile.buildingId,placedAt:b.tile.placedAt,challengeId:offer.challenge?.id};
      button.onclick=()=>{const latest=this.selected();if(!this.isOpen()||latest?.x!==b.x||latest?.y!==b.y||latest.tile.buildingId!==expected.id||latest.tile.placedAt!==expected.placedAt||this.world.world?.tool?.mode!=='inspect')return;
        const result=C.BuildingOperations.startRepairMission(this.state,this.world,b.x,b.y,expected);if(result.ok)this.close();else if(result.reason)this.notify(result.reason);};
    }
    streetActivityFor(b,service,completed){
      const L=C.LivingCityCitizens;
      if(!L?.streetActivity||b.tile.buildingId==='camp'||!(service?.housingCapacity>0))return null;
      const scene=C.phaserCity?.game?.scene?.getScene?.('CodeopolisCity'),projection=scene?.world===this.world?scene.streetActivityProjection:null;
      const lot={id:b.tile.buildingId,x:b.x,y:b.y,placedAt:b.tile.placedAt};
      const population=Math.max(0,Math.round(Number(this.state.population)||0));
      const current={completed,roadConnected:service.roadConnected===true,population,reduced:L.reducedMotion(),
        projectionCurrent:!!projection&&projection.roadSignature===L.streetRoadSignature(this.world.roadTiles?.())
          &&L.populationFor(projection.snapshot)===L.populationFor({...projection.snapshot,populationSummary:{population}})};
      return L.streetActivity(projection?.snapshot,lot,current,projection?.plans||[]);
    }
    updateStreetActivity(){
      if(!this.isOpen()||!this.el?.querySelector('[data-street-activity]'))return;
      if(this._closePress&&this.deferCloseRedraw())return;
      const b=this.selected(),pane=this.el.querySelector('[data-street-activity]');
      if(!b||!pane)return;
      const complete=b.tile.constructionStatus==='complete'||!b.tile.constructionMs;
      const model=this.streetActivityFor(b,this.world.buildingServiceStatus?.(b.x,b.y),complete&&!this.world.constructionJobAt?.(b.x,b.y));
      if(!model)return;
      this.paintStreetActivity(pane,model);
    }
    paintStreetActivity(node,model){
      node.dataset.streetActivity=model.kind;
      const text='Street activity: '+model.text;
      if(node.textContent!==text)node.textContent=text;
    }
    updatePlotServiceText(){
      if(this._closePress&&this.deferCloseRedraw())return;
      const pane=this.el?.querySelector('[data-plot-service]'),b=this.selected();
      if(!this.isOpen()||!pane||pane.hidden||!b)return;
      const service=this.world.buildingServiceStatus?.(b.x,b.y),completed=this.world.constructionProgress(b.tile)>=1&&!this.world.constructionJobAt?.(b.x,b.y);
      const st=C.PlotServiceStatus?.describe(service,completed);
      if(!st)return;
      for(const [key,text,warn] of [['road',st.road.label,st.road.warn],['power',st.power.label,st.power.warn],
        ['workers',st.workers+'% workforce',st.workers<100],['service',st.service+'% service',st.warn]]){
        const chip=pane.querySelector('[data-plot-service-chip="'+key+'"]');
        if(chip){if(chip.textContent!==text)chip.textContent=text;chip.classList.toggle('warn',warn);chip.classList.toggle('on',!warn)}
      }
      this.paintPlotServiceBreakdown(pane,st);
      const issues=pane.querySelector('[data-plot-service-issues]'),text=st.issues.join(' · ');
      if(issues){issues.hidden=!text;if(issues.textContent!==text)issues.textContent=text}
      const supply=pane.querySelector('[data-plot-service-supply]'),label=this.supplyStateLabel(this.world.buildingSupplyStatus?.(b.x,b.y));
      if(supply&&label&&supply.textContent!=='Production: '+label)supply.textContent='Production: '+label;
      const activity=pane.querySelector('[data-street-activity]'),model=activity&&this.streetActivityFor(b,service,completed);
      if(activity&&model)this.paintStreetActivity(activity,model);
    }
    paintPlotServiceBreakdown(pane,st,nodes){
      const {detail,capacity,button}=nodes||{detail:pane.querySelector('[data-plot-service-breakdown]'),capacity:pane.querySelector('[data-plot-capacity-copy]'),button:pane.querySelector('[data-plot-capacity-review]')};
      if(detail){detail.hidden=!st.breakdown;const text=st.breakdown?.text||'';if(detail.textContent!==text)detail.textContent=text}
      if(capacity){capacity.hidden=!st.capacityReview;const text=st.capacityReview?.text||'';if(capacity.textContent!==text)capacity.textContent=text}
      if(button){const kind=st.capacityReview?.kind||'';button.hidden=!kind;button.dataset.capacityKind=kind;
        const label={power:'Review grid capacity',workforce:'Review workforce',housing:'Review housing pressure'}[kind]||'';
        if(button.textContent!==label)button.textContent=label;
      }
    }
    describePlotService(plot){
      const pane=this.el.querySelector('[data-plot-service]'),b=this.selected();
      if(!pane||!b)return;
      const same=()=>{const selected=this.selected();return this.isOpen()&&selected?.x===plot.x&&selected?.y===plot.y
        &&selected.tile.buildingId===plot.id&&selected.tile.placedAt===plot.placedAt};
      const service=this.world.buildingServiceStatus?.(b.x,b.y),completed=this.world.constructionProgress(b.tile)>=1&&!this.world.constructionJobAt?.(b.x,b.y);
      const st=C.PlotServiceStatus?.describe(service,completed);
      if(!st){pane.hidden=true;return}
      pane.hidden=false;
      const chip=(key,text,warn)=>{const el=document.createElement('span');el.dataset.plotServiceChip=key;el.className='p1-adj-chip '+(warn?'warn':'on');el.textContent=text;return el};
      const row=document.createElement('div');row.className='p1-adjacency-row';
      row.append(chip('road',st.road.label,st.road.warn),chip('power',st.power.label,st.power.warn),chip('workers',st.workers+'% workforce',st.workers<100),chip('service',st.service+'% service',st.warn));
      const title=document.createElement('strong');title.textContent='Plot services · Tile '+plot.x+', '+plot.y;
      pane.append(title,row);
      const issues=document.createElement('p');issues.dataset.plotServiceIssues='';issues.hidden=!st.issues.length;issues.textContent=st.issues.join(' · ');pane.append(issues);
      const breakdown=document.createElement('p');breakdown.dataset.plotServiceBreakdown='';
      const capacity=document.createElement('p');capacity.id='p1PlotCapacityCopy';capacity.dataset.plotCapacityCopy='';
      const review=document.createElement('button');review.type='button';review.dataset.plotCapacityReview='';review.setAttribute('aria-describedby',capacity.id);
      let pressedKind=null;
      review.addEventListener('pointerdown',()=>{pressedKind=review.dataset.capacityKind});
      review.addEventListener('pointercancel',()=>{pressedKind=null});
      review.onclick=e=>{
        const expected=e.pointerType||e.detail>0?pressedKind:review.dataset.capacityKind;pressedKind=null;
        if(!expected||!review.isConnected||!same()||this.world.world.tool?.mode!=='inspect')return;
        const current=C.PlotServiceStatus.describe(this.world.buildingServiceStatus(b.x,b.y),this.world.constructionProgress(this.world.tile(b.x,b.y))>=1&&!this.world.constructionJobAt?.(b.x,b.y));
        if(current?.capacityReview?.kind!==expected){this.render();return}
        const panel=C.phaserCity?.services;if(!panel?.openCapacity)return;
        this.close();panel.openCapacity(expected);
      };
      const appendBreakdown=()=>{pane.append(breakdown,capacity,review);this.paintPlotServiceBreakdown(pane,st,{detail:breakdown,capacity,button:review})};
      const activity=this.streetActivityFor(b,service,completed);
      if(activity){const line=document.createElement('p');this.paintStreetActivity(line,activity);pane.append(line)}
      const supply=this.world.buildingSupplyStatus?.(b.x,b.y);
      if(supply?.hasRecipe){const p=document.createElement('p');
        const label=this.supplyStateLabel(supply);
        if(label){p.dataset.plotServiceSupply='';p.textContent='Production: '+label;pane.append(p)}
        if(supply.canPause){
          const toggle=document.createElement('button');toggle.type='button';toggle.dataset.plotProductionToggle='';toggle.setAttribute('aria-pressed',String(supply.plotPaused));
          toggle.textContent=supply.plotPaused?'Resume this recipe':'Pause this recipe';
          toggle.onclick=()=>{if(!same()||this.world.world.tool?.mode!=='inspect')return;
            const current=this.world.buildingSupplyStatus?.(b.x,b.y);if(current?.canPause&&current.plotPaused===supply.plotPaused){
              this.pauseScroll={plot:this.headingPlot,top:this.el.querySelector('.p1-plot-details')?.scrollTop||0};
              C.CitySupplyModel.setPlotPaused(this.state,this.world,plot,!supply.plotPaused);
            }};
          const note=document.createElement('p');note.id='p1RecipePauseNote';note.textContent='Only this recipe cycle stops. Upkeep and building services continue.';
          toggle.setAttribute('aria-describedby',note.id);
          const actions=this.el.querySelector('.p1-plot-actions'),close=this.el.querySelector('.p1-manager-close');
          if(!this.el.classList.contains('p1-plot-peek')&&actions&&close)actions.insertBefore(toggle,close);
          else pane.append(toggle);
          pane.append(note);
        }
      }
      const roads=C.phaserCity?.roads,plan=st.action==='power'?C.CityPowerGuide?.plan(this.world,plot):null;
      const kind=st.action==='road'&&roads?.canStartServiceLot?.(plot)?'road'
        :plan?.kind==='connect'?'power':plan?.kind==='review-generator'?'generator':null;
      if(!kind){appendBreakdown();return}
      const button=document.createElement('button');button.type='button';button.dataset.plotServiceAction=kind;
      button.textContent=kind==='road'?'Plan road for this plot':kind==='power'?'Plan powered roads':'Review Wind Farm';
      button.onclick=()=>{
        if(!same()||this.world.world.tool?.mode!=='inspect')return;
        const current=C.PlotServiceStatus.describe(this.world.buildingServiceStatus(b.x,b.y),this.world.constructionProgress(this.world.tile(b.x,b.y))>=1&&!this.world.constructionJobAt?.(b.x,b.y));
        const keyboard=document.activeElement===button;
        if(kind==='road'&&current?.action==='road')roads.startServiceLot(plot,{keyboard,locate:false});
        else if(kind==='power'&&current?.action==='power')roads.startPowerConnection(plot,{keyboard,locate:false});
        else if(kind==='generator'&&current?.action==='power'&&C.CityPowerGuide.plan(this.world,plot).kind==='review-generator'){
          this.close();C.phaserCity?.catalog?.open?.(null,{reviewId:'solar'});
        }
      };pane.append(button);appendBreakdown();
    }
    render(){if(this.deferCloseRedraw())return;const b=this.selected();if(!b||!this.el)return;
      const flow=C.ManualConstructionLoop,plot={id:b.tile.buildingId,x:b.x,y:b.y,placedAt:b.tile.placedAt};
      // Construction/resource events can redraw the inspector after a keyboard
      // return. Keep heading focus only for the same placed instance.
      const headingPlot=Number.isFinite(b.tile.placedAt)?[plot.id,plot.x,plot.y,b.tile.placedAt].join(':'):null;
      const keepHeadingFocus=headingPlot&&headingPlot===this.headingPlot&&this.isOpen()
        &&document.activeElement===this.el.querySelector('.p1-manager-title');
      const oldPause=this.el.querySelector('[data-plot-production-toggle]'),focusedPause=headingPlot&&headingPlot===this.headingPlot&&document.activeElement===oldPause;
      const oldSupplyButton=this.el.querySelector('.p1-manager-supply button');
      const focusedSupply=headingPlot&&headingPlot===this.headingPlot&&this.isOpen()
        &&document.activeElement===oldSupplyButton?oldSupplyButton?.dataset.supplyJob:null;
      this.headingPlot=headingPlot;
      const starter=flow?.neighborhoodContract?.(this.state,this.world);
      const jobs=flow?.completedNeighborhoodJobs?.(this.state,this.world,plot)||[];
      const offer=jobs.length?this.earnedOffer(plot):null;
      const comparing=this.compareSamePlot(offer,this.earnedCompare);
      if(!comparing)this.earnedCompare=null;
      this.el.classList.toggle('p1-earned-preview',!!comparing);
      const peek=!!(starter?.buildingId===plot.id&&starter.x===plot.x&&starter.y===plot.y
        ||jobs.length);
      this.el.classList.toggle('p1-plot-peek',peek);
      const expanded=this.el.classList.contains('p1-plot-expanded');
      const def=C.BuildingRegistry.definition(this.world,b.tile.buildingId),fx=this.world.buildingEffects(b.x,b.y),adj=this.world.adjacencyStatus?.(b.x,b.y),svc=this.world.buildingServiceStatus?.(b.x,b.y),legacyCost=this.world.upgradeCost(b.x,b.y),economyCost=this.world.multiResourceUpgradeCost?.(b.x,b.y),costText=economyCost?C.MultiResourceEconomy.format(economyCost):`💰 ${legacyCost}`,missing=economyCost?C.MultiResourceEconomy.formatMissing(this.state,economyCost):'',affordable=economyCost?C.MultiResourceEconomy.canAfford(this.state,economyCost):(this.state.money||0)>=legacyCost,complete=this.world.constructionProgress(b.tile)>=1,max=fx.level>=fx.maxLevel;const effects=[[def.id==='house'?'🏠 Housing capacity':'👥 Population',def.id==='house'?(svc?.housingCapacity??fx.population):fx.population],['⚡ Energy',fx.energy],['😊 Happiness',fx.happiness],['💰 /min',fx.moneyRate],['🔬 /min',fx.researchRate]].filter(x=>x[1]);
      this.el.innerHTML=`<div class="p1-manager-head"><div><div class="p1-manager-title">${def.icon} ${def.name}</div><div class="p1-level-row">${Array.from({length:fx.maxLevel},(_,i)=>`<span class="p1-level-pip ${i<fx.level?'on':''}"></span>`).join('')}<b>Level ${fx.level}</b></div></div><div class="p1-plot-actions"><button type="button" class="p1-plot-details-toggle" aria-expanded="${expanded}" aria-controls="p1PlotDetails">${expanded?'Less':'Details'}</button><button class="p1-manager-close" aria-label="Close">×</button></div></div><div class="p1-plot-details" id="p1PlotDetails"><section class="p1-production-receipt" aria-label="Last production" hidden><strong data-production-cycle></strong><p data-production-output></p><p data-production-input></p></section><div class="p1-manager-effects">${effects.length?effects.map(e=>`<div class="p1-effect"><b>${e[0]}</b><div>${e[1]>0?'+':''}${e[1]}</div></div>`).join(''):'<div class="p1-effect">Civic utility structure</div>'}</div><div class="p1-adjacency-row"><span class="p1-adj-chip ${adj?.sameDistrict?'on':''}">🏙️ ${adj?.sameDistrict?`+${Math.round(adj.districtBonus*100)}% district`:'No district cluster'}</span>${adj?`<span class="p1-adj-chip on">×${adj.multiplier.toFixed(2)} planning</span>`:''}</div><section class="p1-plot-service" data-plot-service hidden aria-label="Plot services"></section><div class="p1-manager-upgrade" data-upgrade-status>${!complete?'🏗️ Construction in progress':max?'⭐ Maximum tier reached':'Next tier'}</div>${(!max&&complete)?`<div class="p2-upgrade-cost">Cost: ${costText}${!affordable&&missing?`<br>Missing: ${missing}`:''}</div>`:''}<p class="p1-plot-operation" data-plot-operation hidden aria-label="Operating condition and upkeep"></p><div class="p1-plot-repair" data-plot-repair hidden><small></small><button type="button" data-plot-repair-action hidden></button></div><div class="p1-manager-actions"><button class="p1-upgrade" ${(!complete||max||!affordable)?'disabled':''}>⬆️ ${max?'Max level':`Upgrade · ${costText}`}</button><button class="p1-move" ${!complete?'disabled':''}>↔️ Move</button><button class="p1-remove ${this.removeArmed?'armed':''}" ${b.tile.buildingId==='camp'?'disabled':''}>${this.removeArmed?'⚠️ Confirm demolition':'🚧 Demolish'}</button></div><div class="p1-manager-note">${def.footprint.w}×${def.footprint.h} footprint · ${def.district} district · moving is reversible until placed, and recent edits can be undone.</div></div>`;
      const toggle=this.el.querySelector('.p1-plot-details-toggle');
      if(comparing){
        this.el.classList.remove('p1-manager-has-preview');
        this.describeEarnedUpgrade(plot,offer);
        toggle.textContent='Back to jobs';toggle.removeAttribute('aria-expanded');toggle.removeAttribute('aria-controls');
        toggle.onclick=()=>{this.earnedCompare=null;this.render();this.el.querySelector('.p1-earned-compare')?.focus({preventScroll:true})};
      }else{
        this.describeUpgradeArt(plot,fx,complete);this.describeNextJob(b);this.describeCompletedJobs(jobs,offer,plot);
        this.describeSupplyShortage(plot);this.updateProductionReceipt();this.describePlotService(plot);this.updatePlotOperation();
        toggle.onclick=()=>this.togglePlotDetails();
      }
      if(keepHeadingFocus&&document.activeElement===document.body){
        const title=this.el.querySelector('.p1-manager-title');
        title.tabIndex=-1;title.focus({preventScroll:true});
      }
      if(focusedPause&&document.activeElement===document.body)this.el.querySelector('[data-plot-production-toggle]')?.focus({preventScroll:true});
      if(focusedSupply&&document.activeElement===document.body){
        const button=this.el.querySelector('.p1-manager-supply button');
        if(button?.dataset.supplyJob===focusedSupply)button.focus({preventScroll:true});
      }
      this.fitPeek();if(this.pauseScroll){if(this.pauseScroll.plot===headingPlot)this.el.querySelector('.p1-plot-details').scrollTop=this.pauseScroll.top;this.pauseScroll=null}this.el.querySelector('.p1-manager-close').onclick=()=>this.close();const owner={...plot,level:fx.level};
      this.bindPlotAction(this.el.querySelector('.p1-upgrade'),owner,expected=>this.upgrade(expected));
      this.bindPlotAction(this.el.querySelector('.p1-move'),owner,expected=>this.move(expected));
      this.bindPlotAction(this.el.querySelector('.p1-remove'),owner,expected=>this.remove(expected))}
  }
  C.BuildingManagementUI=BuildingManagementUI;
})(window.Codeopolis);
