// Ionic shell migration: wrap existing vanilla Codeopolis surfaces in an Ionic mobile app shell.
(() => {
  const MOBILE = matchMedia('(max-width: 899px)');
  const root = window.Codeopolis = window.Codeopolis || {};
  const tabs = [
    {key:'city', label:'City', icon:'business-outline'},
    {key:'challenge', label:'Code', icon:'code-slash-outline'},
    {key:'learning', label:'Learn', icon:'school-outline'},
    {key:'mock', label:'Interview', icon:'mic-outline'},
    {key:'stats', label:'Progress', icon:'stats-chart-outline'}
  ];
  const homes=new Map();
  let legacyPrimary=null;
  let sharedBindings=false;
  let rendererObserver=null;
  let rendererEventBound=false;
  let previewCityUnavailable=false;

  // A failed entry request otherwise leaves the phone forever waiting for
  // hydrated chrome. Keep one bounded retry per resource per document;
  // persistent failures still use the existing visible reload action.
  const ionicResources=new Map();
  function loadIonicResource(name,tag,url,configure,retry=true){
    if(ionicResources.has(name))return;
    ionicResources.set(name,{attempt:0,stage:'pending'});
    const status=ionicResources.get(name);
    function emit(stage){
      status.stage=stage;
      root.events?.emit?.('codeopolis:ionic-resource',{name,stage,attempt:status.attempt,src:url});
    }
    function append(){
      status.attempt++;
      const el=document.createElement(tag);
      configure(el);
      // Module fetch failures are cached in the document module map. A
      // single retry query permits a new fetch from the very same endpoint.
      const src=status.attempt===2&&el.type==='module'?url+'?codeopolis_retry=1':url;
      if(tag==='link')el.href=src;else el.src=src;
      el.onload=()=>emit('loaded');
      el.onerror=()=>{
        el.remove();emit('error');
        if(retry&&status.attempt<2){emit('retry');setTimeout(append,300)}
      };
      emit('start');document.head.appendChild(el);
    }
    append();
  }
  function loadIonic(){
    const CDN='https://cdn.jsdelivr.net/npm/';
    if(!document.querySelector('link[data-codeopolis-ionic]')){
      loadIonicResource('css','link',CDN+'@ionic/core/css/ionic.bundle.css',el=>{el.rel='stylesheet';el.dataset.codeopolisIonic='1'});
    }
    if(!document.querySelector('script[data-codeopolis-ionic]')){
      loadIonicResource('module','script',CDN+'@ionic/core/dist/ionic/ionic.esm.js',el=>{el.type='module';el.dataset.codeopolisIonic='1'});
      loadIonicResource('legacy','script',CDN+'@ionic/core/dist/ionic/ionic.js',el=>{el.noModule=true;el.dataset.codeopolisIonic='1'});
    }
    if(!document.querySelector('script[data-codeopolis-ionicons]')){
      loadIonicResource('icons','script',CDN+'ionicons/dist/ionicons/ionicons.esm.js',el=>{el.type='module';el.dataset.codeopolisIonicons='1'},false);
    }
  }

  function activeTab(){ return document.querySelector('.tabs button.active[data-tab]')?.dataset.tab || 'challenge'; }
  function primaryPanel(){return legacyPrimary||document.querySelector('main.app .layout > section.panel')}
  function shellOwns(el){return !!el?.closest?.('#codeopolisIonicShell')}
  function rememberHome(el,parent=null,before=null){
    if(!el||homes.has(el))return;
    const marker=document.createElement('span');
    marker.hidden=true;
    marker.setAttribute('aria-hidden','true');
    marker.dataset.codeopolisIonicAnchor=el.id||el.className||el.tagName;
    const targetParent=parent||(!shellOwns(el)?el.parentNode:null)||primaryPanel();
    if(!targetParent)return;
    const targetBefore=before||(!shellOwns(el)?el:null);
    targetParent.insertBefore(marker,targetBefore||null);
    homes.set(el,marker);
  }
  function ensureRendererHome(el){
    if(!el||homes.has(el))return;
    const primary=primaryPanel();
    if(!primary)return;
    const tabRow=primary.querySelector('.tabs');
    rememberHome(el,primary,tabRow||null);
  }
  function restoreHomes(){
    for(const [el,marker] of homes){
      if(!marker?.isConnected)continue;
      marker.parentNode.insertBefore(el,marker);
    }
  }

  function go(tab){
    if (typeof window.switchTab==='function') window.switchTab(tab);
    else document.querySelector(`.tabs button[data-tab="${tab}"]`)?.click();
    sync();
  }

  function citySurface(){return document.querySelector('#codeopolisIonicShell .codeopolis-mobile-city-peek')}
  function syncCityPreviewLoading(){
    const card=citySurface()?.querySelector('[data-city-preview-loading]');
    if(!card)return;
    const preview=document.documentElement.dataset.cityPreviewEntry==='true';
    card.hidden=!preview||activeTab()!=='city'||!!root.phaserCity;
    if(card.hidden)return;
    const status=card.querySelector('[role="status"]');
    const message=previewCityUnavailable?'City couldn’t open.':'Loading your city map…';
    if(status.textContent!==message)status.textContent=message;
    card.querySelector('button').hidden=!previewCityUnavailable;
  }
  function hasGeometry(el){if(!el)return false;const s=getComputedStyle(el),r=el.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity||1)>.01&&r.width>1&&r.height>1}

  function mountLiveCityRenderer(){
    const city=citySurface();
    if(!city) return false;
    const canvas=document.querySelector('#cityCanvas');
    const host=document.querySelector('#phaserCityHost');
    if(canvas && canvas.parentElement!==city){rememberHome(canvas);city.appendChild(canvas)}
    if(host){ensureRendererHome(host);if(host.parentElement!==city)city.appendChild(host)}
    return !!(host||canvas);
  }

  function activateCityRenderer(){
    const shell=document.querySelector('#codeopolisIonicShell');
    const city=citySurface();
    const host=document.querySelector('#phaserCityHost');
    if(!shell||shell.dataset.view!=='city'||!hasGeometry(city)||!hasGeometry(host))return false;
    root.phaserCity?.setActive?.(true);
    root.phaserCity?.resize?.();
    return true;
  }

  function scheduleCityActivation(){
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      mountLiveCityRenderer();
      if(!activateCityRenderer())setTimeout(()=>{mountLiveCityRenderer();activateCityRenderer()},80);
    }));
  }

  function mountEngineeringSurface(){
    const work=document.querySelector('#codeopolisIonicShell .codeopolis-mobile-workspace'),el=document.getElementById('engineeringTab');
    if(!work||!el)return;
    // Engineering can boot after Ionic has moved the primary tabs. Preserve
    // its desktop home before exposing the existing evaluator on the phone.
    if(!homes.has(el))rememberHome(el,el.parentElement===work?legacyPrimary:el.parentElement,el.parentElement===work?null:el);
    if(el.parentElement!==work)work.appendChild(el);
  }

  function sync(){
    const tab=activeTab();
    if(tab==='engineering')mountEngineeringSurface();
    document.querySelectorAll('#codeopolisIonicTabs ion-tab-button[data-tab]').forEach(b=>b.selected=b.dataset.tab===tab);
    const title=document.querySelector('#codeopolisIonicTitle');
    const match=tabs.find(x=>x.key===tab); if(title) title.textContent=match?.label || (tab==='engineering'?'Technical round':'Codeopolis');
    const shell=document.querySelector('#codeopolisIonicShell');
    if(shell) shell.dataset.view=tab;
    if(shell){
      mountLiveCityRenderer();
      syncCityPreviewLoading();
      if(tab==='city')scheduleCityActivation();
      else root.phaserCity?.setActive?.(false);
    }
  }

  async function openMore(){
    const existing=document.querySelector('#codeopolisIonicMore'); if(existing){existing.present?.();return;}
    const modal=document.createElement('ion-modal'); modal.id='codeopolisIonicMore'; modal.initialBreakpoint=.58; modal.breakpoints=[0,.58,.9];
    const page=document.createElement('div'); page.className='ionic-more-page';
    page.innerHTML='<ion-header><ion-toolbar><ion-title>More</ion-title><ion-buttons slot="end"><ion-button data-close-more>Done</ion-button></ion-buttons></ion-toolbar></ion-header><ion-content class="ion-padding"><ion-list id="codeopolisMoreList"></ion-list></ion-content>';
    const list=page.querySelector('#codeopolisMoreList');
    const secondary=[['build','Build','construct-outline'],['research','Research','flask-outline'],['events','Events','dice-outline']];
    secondary.forEach(([key,label,icon])=>{ const item=document.createElement('ion-item'); item.button=true; item.innerHTML=`<ion-icon slot="start" name="${icon}"></ion-icon><ion-label>${label}</ion-label>`; item.onclick=()=>{go(key);modal.dismiss();}; list.appendChild(item); });
    if(root.game?.phase8?.ui?.showFeed){
      const item=document.createElement('ion-item');item.button=true;item.innerHTML='<ion-icon slot="start" name="chatbox-ellipses-outline"></ion-icon><ion-label>Team notes</ion-label>';
      item.onclick=async()=>{await modal.dismiss();root.game.phase8.ui.showFeed()};list.appendChild(item);
    }
    [['ai','AI Character Studio','people-outline'],['projects','Engineering Projects','hammer-outline'],['repo','Repository Lab','git-branch-outline']].forEach(([key,label,icon])=>{const item=document.createElement('ion-item');item.button=true;item.innerHTML=`<ion-icon slot="start" name="${icon}"></ion-icon><ion-label>${label}</ion-label>`;item.onclick=()=>{root.phase43SingleWindow?.openRoute?.(key);modal.dismiss();};list.appendChild(item);});
    modal.appendChild(page); document.body.appendChild(modal); page.querySelector('[data-close-more]').onclick=()=>modal.dismiss(); await modal.present?.();
  }

  function bindShared(){
    if(sharedBindings)return;
    sharedBindings=true;
    document.addEventListener('click',e=>{if(e.target.closest?.('.tabs button[data-tab]'))setTimeout(sync,0);});
    rendererObserver=new MutationObserver(()=>{if(document.querySelector('#codeopolisIonicShell'))mountLiveCityRenderer()});
    rendererObserver.observe(document.body,{childList:true,subtree:true});
    if(!rendererEventBound){
      rendererEventBound=true;
      root.events?.on?.('civilization:phaser-ready',()=>{
        previewCityUnavailable=false;
        syncCityPreviewLoading();
        if(!document.querySelector('#codeopolisIonicShell'))return;
        mountLiveCityRenderer();
        if(activeTab()==='city')scheduleCityActivation();
      });
      root.events?.on?.('civilization:phaser-fallback',()=>{
        previewCityUnavailable=true;
        syncCityPreviewLoading();
      });
    }
  }

  function build(){
    if (!MOBILE.matches || document.querySelector('#codeopolisIonicShell')) return false;
    const app=document.querySelector('main.app'); const layout=document.querySelector('.layout'); const primary=layout?.querySelector(':scope > section.panel');
    if(!app||!primary)return false;
    legacyPrimary=primary;
    loadIonic();
    document.body.classList.add('codeopolis-ionic-mobile');

    const shell=document.createElement('ion-app'); shell.id='codeopolisIonicShell';
    const header=document.createElement('ion-header'); header.translucent=true; header.innerHTML='<ion-toolbar><ion-title id="codeopolisIonicTitle">Code</ion-title><ion-buttons slot="end"><ion-button id="codeopolisMoreButton" aria-label="More"><ion-icon slot="icon-only" name="ellipsis-horizontal"></ion-icon></ion-button></ion-buttons></ion-toolbar>';
    const content=document.createElement('ion-content'); content.id='codeopolisIonicContent'; content.fullscreen=true;
    const stage=document.createElement('div'); stage.className='codeopolis-ionic-stage';
    const city=document.createElement('section'); city.className='codeopolis-mobile-city-peek';
    const previewLoading=document.createElement('div');
    previewLoading.dataset.cityPreviewLoading='';
    previewLoading.hidden=true;
    previewLoading.innerHTML='<p role="status">Loading your city map…</p><button class="btn" type="button" hidden>Reload City</button>';
    previewLoading.querySelector('button').onclick=()=>location.reload();
    city.appendChild(previewLoading);
    const title=primary.querySelector('.section-title'); const canvas=primary.querySelector('#cityCanvas'); const phaserHost=document.querySelector('#phaserCityHost'); const summary=primary.querySelector('.city-summary');
    for(const el of [title,canvas,phaserHost,summary])if(el)rememberHome(el);
    if(title) city.appendChild(title); if(canvas) city.appendChild(canvas); if(phaserHost){ensureRendererHome(phaserHost);city.appendChild(phaserHost)} if(summary) city.appendChild(summary);
    const work=document.createElement('section'); work.className='codeopolis-mobile-workspace';
    ['challengeTab','learningTab','mockTab','cityTab','buildTab','researchTab','eventsTab','statsTab','engineeringTab'].forEach(id=>{const el=document.getElementById(id);if(el){rememberHome(el);work.appendChild(el)}});
    stage.append(city,work); content.appendChild(stage);
    const footer=document.createElement('ion-footer');
    const bar=document.createElement('ion-tab-bar'); bar.id='codeopolisIonicTabs'; bar.slot='bottom';
    tabs.forEach(t=>{const b=document.createElement('ion-tab-button');b.dataset.tab=t.key;b.innerHTML=`<ion-icon name="${t.icon}"></ion-icon><ion-label>${t.label}</ion-label>`;b.onclick=()=>go(t.key);bar.appendChild(b);});
    const more=document.createElement('ion-tab-button');more.innerHTML='<ion-icon name="ellipsis-horizontal-circle-outline"></ion-icon><ion-label>More</ion-label>';more.onclick=openMore;bar.appendChild(more);footer.appendChild(bar);
    shell.append(header,content,footer); document.body.appendChild(shell);
    app.classList.add('codeopolis-legacy-mounted');
    document.querySelector('#codeopolisMoreButton').onclick=openMore;
    bindShared();
    mountLiveCityRenderer();
    sync();
    root.events?.emit?.('codeopolis:responsive-shell-mounted',{mode:'mobile',view:activeTab()});
    return true;
  }

  function teardown(){
    const shell=document.querySelector('#codeopolisIonicShell');
    const app=document.querySelector('main.app');
    if(!shell){document.body.classList.remove('codeopolis-ionic-mobile');app?.classList.remove('codeopolis-legacy-mounted');return false}
    const view=activeTab();
    root.phaserCity?.setActive?.(false);
    document.querySelector('#codeopolisIonicMore')?.remove();
    restoreHomes();
    shell.remove();
    document.body.classList.remove('codeopolis-ionic-mobile');
    app?.classList.remove('codeopolis-legacy-mounted');
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      root.Phase44Lifecycle?.syncLifecycle?.();
      root.R14PlayerAcceptance?.sync?.();
      if(view==='city'){
        root.phaserCity?.setActive?.(true);
        root.phaserCity?.resize?.();
        root.get?.('Phase44MobileCamera')?.resize?.();
      }
    }));
    root.events?.emit?.('codeopolis:responsive-shell-unmounted',{mode:'desktop',view});
    return true;
  }

  function boot(){
    bindShared();
    if(MOBILE.matches){loadIonic();build()}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
  root.ionicShell={resourceStatus:()=>Object.fromEntries([...ionicResources].map(([name,status])=>[name,{...status}])),build,teardown,go,sync,openMore,mountLiveCityRenderer,activateCityRenderer,scheduleCityActivation,hasGeometry,rememberHome,restoreHomes};
})();
