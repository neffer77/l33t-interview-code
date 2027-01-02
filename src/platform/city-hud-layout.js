// City HUD layout — stop the corner-anchored overlays from colliding.
//
// The Phaser city mounts ~20 independently absolute-positioned HUD panels and
// action buttons into the city host. Each feature (phase1/2, r8..r13, phase44)
// drops its own control at a hand-picked pixel offset with no shared layout, so
// several land on the same corner and pile on top of each other — and because
// the panels use translucent-glass backgrounds, the overlaps read as an
// unreadable muddy band. This manager gives them an actual layout:
//   - informational panels  -> two vertical flex stacks (top-left / top-right)
//   - functional action FABs -> one horizontal "dock" (mobile) so they flow in
//     a row and cannot overlap, inside a single opaque bar.
// Runs on every width. Mobile additionally gets the bottom dock, which is where
// the collisions were worst. Desktop keeps its FABs as direct children of the
// host (they must stay there to keep the z-index the R14 flow depends on) but
// gets them laid out into declared columns/rows instead of hand-picked offsets:
// measured on a seeded city, four desktop pairs were landing on top of each
// other (services/zoning at bottom 162 vs 164, construction/spec at top 54 vs
// 58, campaign/undo at 110 vs 112, crisis/customize at 64 vs 62), which left
// "Services" entirely buried behind "Zones".
// At every width the info rails are collapsed by default and a "📊 Info"
// toggle reveals them, so the map is the hero instead of being flanked by ~10
// telemetry panels. The choice is remembered in localStorage. R14 acceptance
// taps buildable tiles (not buttons), so relocating the buttons keeps them
// tappable.
(() => {
  'use strict';

  // Informational panels -> top-corner stacks. Order defines top-to-bottom.
  const ROUTES = new Map([
    ['r6-population-hud', 'tl'],
    ['p1-road-summary', 'tl'],
    ['r12-custom-summary', 'tl'],
    ['phase44-adaptive', 'tl'],
    ['p1-overlay-ui', 'tl'],
    ['phase44-learning-intelligence', 'tr'],
    ['phase44-specialization-panel', 'tr'],
    ['phase44-mastery', 'tr'],
    ['phase44-knowledge-retention', 'tr'],
    ['phase44-landmarks', 'tr'],
    ['r8-zone-summary', 'tr'],
  ]);

  // Functional action buttons -> the mobile dock, in this left-to-right order
  // (primary actions first so they stay visible before the dock scrolls).
  const DOCK_ORDER = [
    'p1-build-fab', 'p1-road-fab', 'r4-last-job-fab', 'phase44-town-fab', 'phase44-tech-fab', 'p2-district-fab', 'r8-zoning-fab',
    'r13-campaign-fab', 'p2-supplies-fab', 'r9ef', 'p1-services-fab', 'city-buildings-fab', 'p1-construction-fab',
    'p1f-spec-fab', 'p1-undo-fab', 'r11-crisis-fab',
    'phase44-diagnostics-button',
  ];
  // Desktop layout: the same controls, but stacked along the host edges in a
  // declared order rather than at whatever offset each feature picked. Bottom
  // groups grow upwards as columns; top groups grow inwards as a single row so
  // they stay clear of the info rails underneath them. Only visible controls
  // take a slot, so a hidden FAB (crisis, specialization) leaves no gap.
  const COLUMNS = [
    { side: 'right', edge: 'bottom', base: 62, step: 52,
      order: ['p1-build-fab', 'p1-road-fab', 'r8-zoning-fab', 'p1-services-fab', 'r9ef', 'city-buildings-fab'] },
    { side: 'left', edge: 'bottom', base: 62, step: 52,
      order: ['p2-district-fab', 'p1-undo-fab', 'r13-campaign-fab', 'r4-last-job-fab'] },
    { side: 'right', edge: 'top', base: 56, row: true,
      order: ['p1-construction-fab', 'p1f-spec-fab', 'p2-supplies-fab'] },
    { side: 'left', edge: 'top', base: 56, row: true,
      order: ['r12-custom-fab', 'r11-crisis-fab', 'phase44-town-fab', 'phase44-tech-fab'] },
  ];

  // Of those, the ones that stay on screen when the dock is collapsed. Thirteen
  // controls wrap to four rows on a 390px phone — 23.5% of the play surface,
  // measured on a seeded city — because the labels are wide ("Campaign 0%" alone
  // is 167px). Keep the frequent actions and the contextual last-job shortcut
  // in the collapsed bar; the remaining controls live behind More.
  // r13-campaign-fab is also required to be visible without interaction: R14
  // acceptance waits for it with state='visible' and then clicks it.
  const DOCK_PRIMARY = new Set([
    'p1-build-fab', 'p1-road-fab', 'p1-undo-fab', 'r13-campaign-fab', 'r4-last-job-fab',
  ]);

  // Customize (r12-custom-fab) is deliberately left at its native position and
  // z-index (77). The player flow opens the Campaign panel and then clicks
  // Customize while that panel is open; Customize only stays clickable because
  // its native z-index sits above the panel. Docking it (or routing it into a
  // rail, which drops it to the rail's lower z-index) puts it behind the panel
  // and the panel intercepts the click. So it is never reparented — the desktop
  // column above only moves it, leaving it a direct child of the host and so
  // still covered by the z-index rule.

  function host() {
    return window.Codeopolis?.phaserCity?.host || document.getElementById('phaserCityHost');
  }
  const isMobile = () => !matchMedia('(min-width: 900px)').matches;

  // Remember whether the player wants the telemetry rails up. Default closed.
  const RAILS_KEY = 'codeopolis.hudRailsOpen';
  function railsOpen() { try { return localStorage.getItem(RAILS_KEY) === '1'; } catch { return false; } }
  function saveRails(open) { try { localStorage.setItem(RAILS_KEY, open ? '1' : '0'); } catch { /* private mode */ } }

  function ensureStyles() {
    if (document.getElementById('cityHudLayoutStyle')) return;
    const s = document.createElement('style');
    s.id = 'cityHudLayoutStyle';
    s.textContent = `
      .hud-stack{position:absolute;z-index:60;display:flex;flex-direction:column;gap:6px;
        pointer-events:none;max-height:calc(100% - 132px);overflow-y:auto;overflow-x:visible;scrollbar-width:none}
      .hud-stack::-webkit-scrollbar{display:none}
      .hud-stack-tl{top:106px;left:8px;align-items:flex-start;max-width:min(346px,42%)}
      .hud-stack-tr{top:106px;right:8px;align-items:flex-end;max-width:min(360px,42%)}
      .hud-stack>*{position:static!important;inset:auto!important;top:auto!important;left:auto!important;
        right:auto!important;bottom:auto!important;margin:0!important;transform:none!important;
        max-width:100%!important;pointer-events:auto}
      /* Mobile action dock: one opaque scrollable row; buttons flow, never overlap. */
      /* Wrap (never horizontal-scroll): every docked control must stay inside the
         city host — the R14 audit fails a control whose rect leaves the host. */
      .hud-dock{position:absolute;left:6px;right:6px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);
        z-index:88;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px;padding:6px;
        max-height:calc(100% - 96px);overflow-y:auto;
        background:#0b141dee;border:1px solid #26414d;border-radius:14px;box-shadow:0 6px 22px #0008;
        scrollbar-width:none;-webkit-overflow-scrolling:touch}
      /* Placement and Move are modal map actions: keep their Cancel
         accessible, remove competing tools temporarily, and let the map
         receive taps through the descriptive caption. Starter placement
         keeps its existing separately guarded layout. */
      .phaser-city-host.p1-moving-building>.p1-placement-hud--move,
      .phaser-city-host.p1-placing-paid-building>.p1-placement-hud--paid{
        z-index:130!important;bottom:calc(env(safe-area-inset-bottom,0px) + 10px)!important;
        pointer-events:none!important
      }
      .phaser-city-host.p1-moving-building>.p1-placement-hud--move,
      .phaser-city-host.p1-placing-paid-building>.p1-placement-hud--paid{bottom:calc(env(safe-area-inset-bottom,0px) + 10px + var(--city-move-clipped-bottom,0px))!important}
      .p1-placement-hud--move [data-placement-cancel],
      .p1-placement-hud--paid [data-placement-cancel],
      .p1-placement-hud--paid [data-placement-confirm]{
        min-height:44px!important;flex:none;pointer-events:auto;touch-action:manipulation
      }
      /* Move owns the canvas and its own Cancel strip, including after a
         cold reload. Late-mounted city panels must not compete with that
         strip or make the caption a pointer shield. Visibility preserves
         layout measurements and restores the regular HUD on Cancel. */
      .phaser-city-host.p1-moving-building> :not(canvas):not(.p1-placement-hud--move),
      .phaser-city-host.p1-moving-building> :not(canvas):not(.p1-placement-hud--move) * {
        visibility:hidden!important;pointer-events:none!important
      }
      .phaser-city-host.p1-moving-building>.hud-dock,
      .phaser-city-host.p1-moving-building>.r12-custom-fab,
      .phaser-city-host.p1-placing-paid-building>.hud-dock,
      .phaser-city-host.p1-placing-paid-building>.r12-custom-fab,
      .phaser-city-host.p1-placing-paid-building>.hud-stack{visibility:hidden}
      @media(min-width:900px){
        .phaser-city-host.p1-moving-building>.p1-placement-hud--move,
        .phaser-city-host.p1-placing-paid-building>.p1-placement-hud--paid{bottom:70px!important}
        .phaser-city-host.p1-moving-building>[class*="-fab"],
        .phaser-city-host.p1-placing-paid-building>[class*="-fab"]{visibility:hidden}
      }
      /* The desktop legacy toolbar is a sibling outside the isolated Phaser
         host. As for paid placement, reserve its 52px row, 10px inset and
         8px gap; z-index inside the host cannot unblock the final action. */
      @media(min-width:900px){
        .city-stage:has(> #cityToolbar)>.phaser-city-host>.p1-road-hud{bottom:70px!important}
      }
      /* Roads is a contextual strip, not another action in the scrolling dock.
         Use the actual wrapped height, including changes when More opens. */
      @media (max-width:899px){
        .phaser-city-host>.p1-road-hud{
          bottom:calc(var(--city-action-dock-height,0px) + env(safe-area-inset-bottom,0px) + 16px)
        }
        .phaser-city-host:has(>.p1-road-hud.show)>.hud-dock-open{
          max-height:calc(100% - 148px)
        }
      }
      /* All road editing needs a clear touchable canvas, not just the first
         house connection. More remains an explicit escape hatch; Done restores
         normal city actions. Keep full size controls for placement and Undo. */
      @media (max-width:899px) and (max-height:550px){
        .phaser-city-host:has(>.p1-road-hud.show)>.hud-dock:not(.hud-dock-open)>*:not(.p1-road-fab):not(.p1-undo-fab):not(.hud-dock-more){
          display:none!important
        }
        .phaser-city-host:has(>.p1-road-hud.show)>.r12-custom-fab{display:none}
      }
      @media (max-width:400px) and (max-height:420px){
        .phaser-city-host:has(>.p1-road-hud.show)>.p1-road-hud{padding:4px 8px;gap:6px}
        .phaser-city-host:has(>.p1-road-hud.show) .p1-road-help{display:none}
        .phaser-city-host:has(>.p1-road-hud.show) .p1-road-compact-copy{display:block}
      }
      .phaser-city-host.hud-map-clear>.hud-dock,
      .phaser-city-host.hud-map-clear>.hud-dock>*{visibility:hidden!important;pointer-events:none!important}
      .hud-map-clear-control,.hud-map-restore{min-height:44px;border:1px solid #577087;border-radius:10px;
        padding:8px 12px;background:#183042;color:#eef4ed;font:750 12px system-ui;cursor:pointer}
      .hud-dock>.hud-map-clear-control[hidden],.hud-map-restore[hidden]{display:none!important}
      .hud-map-restore{position:absolute;right:6px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:89}
      .hud-map-clear-control:focus-visible,.hud-map-restore:focus-visible{outline:2px solid #ffe9a3;outline-offset:2px}
      .hud-dock::-webkit-scrollbar{display:none}
      .hud-dock>*{position:static!important;inset:auto!important;top:auto!important;left:auto!important;
        right:auto!important;bottom:auto!important;margin:0!important;transform:none!important;
        flex:0 0 auto;white-space:nowrap;display:inline-flex!important;align-items:center;
        box-shadow:none!important;animation:none!important}
      .r4-last-job-fab{position:absolute;left:8px;bottom:218px;z-index:74;min-height:44px;
        padding:8px 12px;border:1px solid #577087;border-radius:999px;background:#183042;
        color:#ecf5fb;font:750 12px system-ui;cursor:pointer;touch-action:manipulation}
      .r4-last-job-fab:focus-visible{outline:2px solid #fff0bf;outline-offset:2px}
      .r4-last-job-fab[hidden],.hud-dock>.r4-last-job-fab[hidden],
      .phaser-city-host:has(>#p1BuildingManager:not(.hidden)) .r4-last-job-fab,
      .phaser-city-host:has(>#p1BuildingCatalog:not(.hidden)) .r4-last-job-fab{display:none!important}
      /* On short phones the earned Housing receipt covers the action dock.
         Keep its measured height for camera/road layout, but hide the dock
         from sight, pointer hit-testing, and keyboard focus until Close. */
      @media (max-width:899px) and (max-height:550px){
        .phaser-city-host:has(>#p1BuildingManager.p1-plot-peek:not(.hidden) .p1-starter-outcome[data-kind="house"])>.hud-dock{
          visibility:hidden
        }
      }
      .hud-dock:empty{display:none}
      /* When the player explicitly opens More, its extra actions must be
         tappable above the ordinary inspector. Don't lower the compact
         earned-job receipt or change priority when More is collapsed. */
      .phaser-city-host:has(> .hud-dock-open) > #p1BuildingManager:not(.p1-plot-peek){z-index:87}
      /* Collapsed, the dock shows only the primary row; "More" reveals the rest. */
      .hud-dock:not(.hud-dock-open)>*:not(.hud-dock-primary):not(.hud-dock-more){display:none!important}
      /* An active crisis promotes itself out of the overflow: it is the one
         control the player must not have to go looking for. Economy and Services
         warn routinely — on a seeded city both were lit, and promoting them put
         270px back into the collapsed bar, undoing the point. Their signal rides
         on the More button's badge instead. */
      .hud-dock:not(.hud-dock-open)>.r11-crisis-fab.show{display:inline-flex!important}
      /* These two hide themselves with display:none and reveal with .show. The
         dock's own display rule is !important and was overriding both, so each
         rendered as an empty 26-28px stub taking a slot in the bar. */
      .hud-dock>.p1f-spec-fab:not(.show),
      .hud-dock>.r11-crisis-fab:not(.show){display:none!important}
      /* Keep Less in its own full-width footer while expanded. Dynamic
         resource labels and the Clear map action may wrap above it, but
         must never reclaim this physical collapse target. */
      /* Docked actions are flex items. Their standalone FAB z-indices
         still apply even when position:static, and can cover the sticky
         Less footer while the tray scrolls. Reset elevation only inside
         this expanded tray; the controls remain scrollable and reachable. */
      .hud-dock.hud-dock-open>*:not(.hud-dock-more){z-index:auto!important}
      .hud-dock.hud-dock-open{scroll-padding-bottom:49px}
      /* Keep the independently native Customize control above a short
         expanded dock, regardless of localized Buildings/currency widths.
         The 8px bottom inset + 116px reserved lane leaves its top at
         host y>=108px (Customize y54/62 + 44px). Collapsed/Campaign
         behavior and the sticky Less action retain their existing lane. */
      @media (max-width:899px) and (max-height:550px){
        .phaser-city-host:has(>.r12-custom-fab):not(:has(>.p1-road-hud.show))>.hud-dock-open{box-sizing:border-box;max-height:calc(100% - 116px)}
      }
      .hud-dock.hud-dock-open>.hud-dock-more{flex:0 0 100%;box-sizing:border-box;min-height:44px;
        position:sticky!important;bottom:0!important;z-index:3;margin:0!important;justify-content:center;background:#1d2c38}
      .hud-dock-more{min-width:44px;min-height:44px;padding:8px 12px;border:1px solid #35566a;
        border-radius:999px;background:#1d2c38;color:#cfe7d8;font:800 12px system-ui;cursor:pointer}
      .hud-dock-more.attention{background:#5a3a22;border-color:#8a6231;color:#ffdca8}
      .hud-dock-more.completion-ready{box-shadow:inset 0 -3px #83d49a!important}
      .hud-dock-more.completion-ready:not(.attention){border-color:#83d49a;color:#dbf8df}
      /* Narrow phones: the primary row is the same five controls, but at 360px
         and below their horizontal padding is what pushes it to a third row —
         "Campaign 0%" alone is 167px. Trim the sides only. min-height is left
         alone, so every control keeps its full 42-44px touch height. */
      @media (max-width:380px){
        .hud-dock{gap:4px;padding:5px}
        .hud-dock>*{padding-left:9px!important;padding-right:9px!important}
      }
      @media (max-width:420px){
        /* Five starter controls and later Find must fit in two rows, even
           when browser/OS glyph widths differ. This reserves room for the
           paid receipt above. Preserve full touch targets, expanded tray,
           and exceptional crisis layout. */
        .hud-dock:not(.hud-dock-open):not(:has(>.r11-crisis-fab.show)){
          display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch
        }
        .hud-dock:not(.hud-dock-open):not(:has(>.r11-crisis-fab.show))>button{
          min-width:0;min-height:44px;padding:4px!important;white-space:normal;
          justify-content:center;text-align:center;font-size:12px;line-height:1.15
        }
      }
      /* Collapse toggle: a dock item on mobile, a floating pill on desktop where
         there is no dock. Desktop parks it in the top chrome band, to the left of
         the camera controls, so it occupies no new part of the map. */
      .hud-rail-toggle{min-width:40px;min-height:40px;padding:8px 12px;border:1px solid #35566a;
        border-radius:999px;background:#16303fee;color:#cfe7d8;font:800 12px system-ui;cursor:pointer}
      .hud-rail-toggle-float{position:absolute;top:8px;right:108px;z-index:95;
        box-shadow:0 5px 18px #0007}
      /* The empty-land onboarding screen owns the whole map: no chrome at all. */
      .phaser-city-host.r14-first-run .hud-rail-toggle{display:none!important}
      /* The info rails are telemetry, not controls: collapsed by default at every
         width so the map is the hero, revealed on demand by the toggle. */
      .phaser-city-host:not(.hud-rails-open) .hud-stack-tl,
      .phaser-city-host:not(.hud-rails-open) .hud-stack-tr{display:none}
      @media (max-width:899px){
        .hud-stack-tl,.hud-stack-tr{top:44px;max-width:44%;
          max-height:min(46%,360px);gap:5px}
        .hud-stack-tl{left:6px}
        .hud-stack-tr{right:6px}
      }
    `;
    document.head.appendChild(s);
  }

  let stacks = null;
  let watchedDock = null;
  const dockObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => {
    for (const {target} of entries) {
      if (target === watchedDock) syncDockHeight(target);
    }
  }) : null;

  function syncDockHeight(dock) {
    if (!dock?.parentElement) return;
    const css = dock.parentElement.style;
    const height = dock.offsetHeight + 'px';
    if (css.getPropertyValue('--city-action-dock-height') !== height) {
      css.setProperty('--city-action-dock-height', height);
    }
  }

  function ensureStacks() {
    const h = host();
    if (!h) return null;
    if (stacks && stacks.tl.parentNode === h && stacks.tr.parentNode === h &&
        (!stacks.dock || stacks.dock.parentNode === h)) return stacks;
    ensureStyles();
    const mk = (cls, corner) => {
      let el = h.querySelector(':scope > .' + cls + (corner ? '-' + corner : ''));
      if (!el) { el = document.createElement('div'); el.className = cls + (corner ? ' ' + cls + '-' + corner : ''); }
      if (el.parentNode !== h) h.appendChild(el);
      return el;
    };
    stacks = {
      tl: mk('hud-stack', 'tl'),
      tr: mk('hud-stack', 'tr'),
      dock: isMobile() ? mk('hud-dock', '') : null,
    };
    if (stacks.dock !== watchedDock) {
      if (watchedDock) dockObserver?.unobserve(watchedDock);
      watchedDock = stacks.dock;
      if (watchedDock) dockObserver?.observe(watchedDock);
    }
    return stacks;
  }

  let queued = false;
  function route() {
    queued = false;
    const h = host();
    if (!h) return;
    const s = ensureStacks();
    if (!s) return;
    // Informational panels -> corner stacks.
    ROUTES.forEach((corner, cls) => {
      const target = corner === 'tl' ? s.tl : s.tr;
      h.querySelectorAll(':scope > .' + cls).forEach(el => {
        if (el.parentNode !== target) target.appendChild(el);
      });
    });
    // Functional action buttons -> the mobile dock, in priority order.
    if (s.dock) {
      DOCK_ORDER.forEach(cls => {
        h.querySelectorAll(':scope > .' + cls).forEach(el => {
          if (el.parentNode !== s.dock) s.dock.appendChild(el);
        });
      });
      // Keep dock children in the declared order even if some arrive late.
      // Re-append only when the order is actually wrong: re-appending a node
      // that is already in place still counts as a childList mutation, so an
      // unconditional pass feeds the observer below and respins route() every
      // frame (measured at ~1500 mutations/second on a phone viewport).
      const rank = el => {
        if (el.classList.contains('hud-dock-more')) return DOCK_ORDER.length + 2;
        if (el.classList.contains('hud-rail-toggle')) return DOCK_ORDER.length + 1;
        for (let i = 0; i < DOCK_ORDER.length; i++) if (el.classList.contains(DOCK_ORDER[i])) return i;
        return DOCK_ORDER.length;
      };
      const ordered = [...s.dock.children].sort((a, b) => rank(a) - rank(b));
      if (ordered.some((el, i) => s.dock.children[i] !== el)) ordered.forEach(el => s.dock.appendChild(el));
      // Mark the row that survives collapsing. classList.toggle with a force
      // argument is a no-op when the class is already right, so this adds no
      // mutation on a settled dock.
      let overflow = false, attention = false, completed = 0;
      for (const el of s.dock.children) {
        if (el.classList.contains('hud-dock-more')||el.classList.contains('hud-map-clear-control')) continue;
        const primary = [...DOCK_PRIMARY].some(c => el.classList.contains(c));
        el.classList.toggle('hud-dock-primary', primary);
        if (primary) continue;
        overflow = true;
        // Each feature already marks its own urgency; reuse those classes rather
        // than inventing a second source of truth for "needs attention".
        if (el.classList.contains('alert') || el.classList.contains('warn')) attention = true;
        if(el.classList.contains('p1-construction-fab'))completed=Math.max(0,Number(el.dataset.completedUnseen)||0);
      }
      ensureMore(s, overflow, attention, completed);
    }
    ensureMapClear(h, s);
    ensureToggle(h, s);
    if (!dockObserver && s.dock) syncDockHeight(s.dock);
    layoutFloating(h);
  }

  // Overflow control for the dock. Transient by design: unlike the info rails it
  // is not remembered, because an overflow tray that stays open is just the old
  // four-row bar again.
  let more = null;
  function ensureMore(s, overflow, attention, completed) {
    if (!overflow) { more?.remove(); return; }
    if (!more) {
      more = document.createElement('button');
      more.type = 'button';
      more.className = 'hud-dock-more';
      more.textContent = '⋯ More';
      more.addEventListener('click', () => {
        const isOpen = s.dock.classList.toggle('hud-dock-open');
        more.setAttribute('aria-expanded', String(isOpen));
        schedule(); // let the pass below repaint the label and badge
      });
      more.setAttribute('aria-expanded', 'false');
    }
    // Carry the overflow's urgency on the button, so collapsing never silences a
    // warning. Guarded: an unconditional textContent write would feed the
    // observer that schedules this pass.
    const open = s.dock.classList.contains('hud-dock-open');
    const label = open ? '✕ Less' : attention ? '⚠ More' : completed ? '✓ More' : '⋯ More';
    if (more.textContent !== label) more.textContent = label;
    more.classList.toggle('attention', !!attention && !open);
    more.classList.toggle('completion-ready', !!completed && !open);
    const count=String(completed);if(more.dataset.completedUnseen!==count)more.dataset.completedUnseen=count;
    const description=!open&&completed?'More City tools · '+(attention?'Attention · ':'')+completed+' new construction completion'+(completed===1?'':'s'):null;
    if(description&&more.getAttribute('aria-label')!==description)more.setAttribute('aria-label',description);
    else if(!description&&more.hasAttribute('aria-label'))more.removeAttribute('aria-label');
    if (more.parentNode !== s.dock || more !== s.dock.lastElementChild) s.dock.appendChild(more);
  }

  // A temporary escape hatch for real tiles beneath the dock. Keep the
  // resource strip and navigation visible, and never hide active tool controls.
  let mapClearControl=null,mapRestore=null;
  function canClearMap(h,s){
    const world=window.Codeopolis?.game?.world;
    return isMobile()&&!!s.dock&&world?.world?.tool?.mode==='inspect'
      &&!!world.placedBuildings?.().length
      &&!h.querySelector('#p1BuildingManager:not(.hidden),#p1BuildingCatalog:not(.hidden),.p1-road-hud.show');
  }
  function setClearMap(h,s,clear,focusReturn=false){
    if(clear&&!canClearMap(h,s))return false;
    h.classList.toggle('hud-map-clear',clear);
    if(mapRestore)mapRestore.hidden=!clear;
    if(clear){
      // Keep the dock's collapsed measured height; visibility hides its real
      // hit targets without moving the map or changing world data.
      s.dock.classList.remove('hud-dock-open');
      more?.setAttribute('aria-expanded','false');
      mapRestore?.focus({preventScroll:true});
    }else if(focusReturn)more?.focus({preventScroll:true});
    schedule();
    return true;
  }
  function bindClearActivation(button,activate){
    let press=null;
    const bounds=()=>{const r=button.getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height}};
    const owned=e=>button.contains(e.target);
    const inside=(r,e)=>e.clientX>=r.left&&e.clientX<=r.left+r.width&&e.clientY>=r.top&&e.clientY<=r.top+r.height;
    button.addEventListener('pointerdown',e=>{
      const r=bounds();press=owned(e)&&inside(r,e)?r:null;
    });
    for(const type of ['pointercancel','blur'])button.addEventListener(type,()=>{press=null});
    button.addEventListener('click',e=>{
      const before=press;press=null;
      // Enter/Space and assistive keyboard activation remain available.
      if(e.detail===0&&!e.pointerType){activate();return}
      const after=bounds();
      // A reflowing dock must not turn a touch from a different control
      // (or a relocated Clear target) into a full-screen hide action.
      if(!before||!owned(e)||!inside(before,e)||!inside(after,e)||
          Object.keys(before).some(k=>Math.abs(before[k]-after[k])>2))return;
      activate();
    });
  }
  function ensureMapClear(h,s){
    if(!s.dock){mapClearControl?.remove();mapRestore?.remove();h.classList.remove('hud-map-clear');return;}
    if(!mapClearControl){
      mapClearControl=document.createElement('button');mapClearControl.type='button';
      mapClearControl.className='hud-map-clear-control';mapClearControl.textContent='Clear map controls';
      bindClearActivation(mapClearControl,()=>{const current=host();if(current&&stacks)setClearMap(current,stacks,true)});
      mapRestore=document.createElement('button');mapRestore.type='button';
      mapRestore.className='hud-map-restore';mapRestore.textContent='Show controls';mapRestore.hidden=true;
      mapRestore.addEventListener('click',()=>{const current=host();if(current&&stacks)setClearMap(current,stacks,false,true)});
    }
    if(mapClearControl.parentNode!==s.dock)s.dock.insertBefore(mapClearControl,more?.parentNode===s.dock?more:null);
    if(mapRestore.parentNode!==h)h.appendChild(mapRestore);
    const allowed=canClearMap(h,s);
    if(mapClearControl.hidden===allowed)mapClearControl.hidden=!allowed;
    // Opening a real building inspector or entering a tool restores controls
    // without stealing keyboard focus from that new surface.
    if(!allowed&&h.classList.contains('hud-map-clear'))setClearMap(h,s,false);
    else if(mapRestore.hidden===h.classList.contains('hud-map-clear'))mapRestore.hidden=!h.classList.contains('hud-map-clear');
  }

  // Rail collapse toggle: only meaningful once the info rails have content. On
  // mobile it is the last dock item so the primary actions stay leftmost; on
  // desktop it floats in the top chrome band.
  let toggle = null;
  // Write only on an actual change. route() runs on every DOM mutation under the
  // host, and assigning textContent replaces a child node — which is itself a
  // childList mutation the observer sees, so an unconditional write reschedules
  // route() forever at requestAnimationFrame rate.
  function paintToggle(open) {
    const label = open ? '✕ Hide' : '📊 Info';
    if (toggle.textContent === label) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = label;
  }
  function ensureToggle(h, s) {
    // Offer the toggle only when a rail actually holds something. Test each
    // panel's own display: while the rails are collapsed they are display:none,
    // so offsetParent/getClientRects would report every child as hidden and the
    // toggle could never be used to open them again.
    const hasInfo = [...s.tl.children, ...s.tr.children]
      .some(el => getComputedStyle(el).display !== 'none');
    if (!hasInfo) { toggle?.remove(); return; }
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'hud-rail-toggle';
      toggle.addEventListener('click', () => {
        const open = h.classList.toggle('hud-rails-open');
        saveRails(open);
        paintToggle(open);
      });
    }
    const open = railsOpen();
    h.classList.toggle('hud-rails-open', open);
    paintToggle(open);
    toggle.classList.toggle('hud-rail-toggle-float', !s.dock);
    const home = s.dock || h;
    // Append only when it is in the wrong parent. Do NOT also force it last:
    // the dock's "More" button wants the last slot too, and two rules each
    // re-appending to claim it ping-pong on every frame. Order inside the dock
    // is the sort's job — rank() places the toggle after the actions and before
    // More. Floating on desktop, position comes from CSS.
    if (toggle.parentNode !== home) home.appendChild(toggle);
  }

  // Save whatever inline offset a control already had before overwriting it, and
  // put that back rather than merely removing ours. Several controls set their
  // own inline top/left — the camera cluster does — so dropping the declaration
  // leaves an absolutely positioned element at its static position, which parks
  // the camera cluster on the host's bottom edge. That is what a live resize
  // from a phone width back to desktop produced: we write its top under the
  // mobile branch, then clear it on the way back, and its own value is gone.
  // An empty string is a real saved state (no inline value), so restoring it
  // removes the declaration exactly as before.
  function setOffset(el, prop, value) {
    const saved = el.__hudSaved || (el.__hudSaved = {});
    if (!(prop in saved)) saved[prop] = el.style[prop];
    if (el.style[prop] !== value) el.style[prop] = value;
  }
  function clearOffsets(el) {
    const saved = el.__hudSaved;
    if (!saved) return;
    for (const prop of Object.keys(saved)) if (el.style[prop] !== saved[prop]) el.style[prop] = saved[prop];
    el.__hudSaved = null;
  }

  // Desktop: give the host's own floating controls a deterministic layout so two
  // features can never claim the same offset. Mobile clears the inline offsets —
  // the dock owns those controls there.
  function layoutFloating(h) {
    const mobile = isMobile();
    for (const col of COLUMNS) {
      let offset = col.row ? 8 : col.base;
      for (const cls of col.order) {
        const el = h.querySelector(':scope > .' + cls);
        if (!el) continue;
        if (mobile) { clearOffsets(el); continue; }
        if (!el.offsetParent) continue; // hidden control takes no slot
        if (col.row) {
          setOffset(el, 'top', col.base + 'px');
          setOffset(el, col.side, offset + 'px');
          offset += el.offsetWidth + 6;
        } else {
          setOffset(el, col.edge, offset + 'px');
          offset += col.step;
        }
      }
    }
    // Mobile: the resource strip is forced to span the full host width, so the
    // camera cluster pinned to the same top offset lands on top of it. Drop the
    // cluster below the strip (measured, since the strip wraps to two lines on
    // narrow phones) and start the info rails below that.
    const cam = h.querySelector(':scope > .phase44-camera-controls');
    if (cam) {
      const strip = h.querySelector(':scope > .p2-resource-hud');
      if (!mobile || !strip?.offsetParent || !cam.offsetParent) {
        clearOffsets(cam);
        if (stacks) { clearOffsets(stacks.tl); clearOffsets(stacks.tr); }
      } else if (strip.offsetLeft + strip.offsetWidth > cam.offsetLeft) {
        const top = strip.offsetTop + strip.offsetHeight + 6;
        setOffset(cam, 'top', top + 'px');
        const railTop = top + cam.offsetHeight + 6 + 'px';
        if (stacks) { setOffset(stacks.tl, 'top', railTop); setOffset(stacks.tr, 'top', railTop); }
      }
    }
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(route);
  }

  function boot() {
    schedule();
    // Panels/buttons are created (and some re-appended) as the city boots and
    // refreshes; re-assert their home when the host's children change.
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', schedule, { passive: true });
    let passes = 0;
    const timer = setInterval(() => { schedule(); if (++passes >= 60) clearInterval(timer); }, 250);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
