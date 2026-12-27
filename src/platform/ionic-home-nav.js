// Contextual City home / Code shortcut, plus existing Go to Code in routed workspaces.
(() => {
  const root = window.Codeopolis = window.Codeopolis || {};

  function goHome(){
    try { root.phase43SingleWindow?.showCore?.(); } catch(_) {}
    if (typeof window.switchTab === 'function') window.switchTab('challenge');
    else document.querySelector('.tabs button[data-tab="challenge"]')?.click();

    const shell=document.querySelector('#codeopolisIonicShell');
    if(shell) shell.dataset.view='challenge';
    const title=document.querySelector('#codeopolisIonicTitle');
    if(title) title.textContent='Code';
    document.querySelectorAll('#codeopolisIonicTabs ion-tab-button[data-tab]').forEach(b=>{ b.selected=b.dataset.tab==='challenge'; });

    const content=document.querySelector('#codeopolisIonicContent');
    content?.scrollToTop?.(180);
    document.querySelector('#challengeTab')?.scrollTo?.({top:0,behavior:'smooth'});
  }

  const shellView=()=>document.querySelector('#codeopolisIonicShell')?.dataset.view;
  const headerDestination=()=>shellView()==='city'?'challenge':'city';

  function syncHeaderButton(){
    const home=document.querySelector('#codeopolisIonicShell [data-codeopolis-home]');
    if(!home)return false;
    const destination=headerDestination();
    if(home.dataset.destination===destination)return true;
    home.dataset.destination=destination;
    const city=destination==='city';
    home.setAttribute('aria-label',city?'Return to city':'Return to coding challenge');
    home.querySelector('ion-icon')?.setAttribute('name',city?'home-outline':'code-slash-outline');
    const label=home.querySelector('.codeopolis-home-label');
    if(label)label.textContent=city?'City':'Code';
    return true;
  }

  function activateHeader(){
    if(headerDestination()==='challenge')goHome();
    else{
      try{root.phase43SingleWindow?.showCore?.()}catch(_){}
      if(root.ionicShell?.go)root.ionicShell.go('city');
      else if(typeof window.switchTab==='function')window.switchTab('city');
      else document.querySelector('.tabs button[data-tab="city"]')?.click();
    }
    syncHeaderButton();
  }

  function installHeaderButton(){
    const toolbar=document.querySelector('#codeopolisIonicShell ion-header ion-toolbar');
    if(!toolbar)return false;
    if(toolbar.querySelector('[data-codeopolis-home]'))return syncHeaderButton();
    const buttons=document.createElement('ion-buttons');
    buttons.slot='start';
    // The shortcut changes name after Ionic hydration. A native button owns
    // the accessible label instead of ion-button inheriting/clearing it.
    const home=document.createElement('button');
    home.type='button';
    home.dataset.codeopolisHome='1';
    home.innerHTML='<ion-icon aria-hidden="true"></ion-icon><span class="codeopolis-home-label"></span>';
    home.addEventListener('click',activateHeader);
    buttons.appendChild(home);
    toolbar.insertBefore(buttons,toolbar.firstChild);
    return syncHeaderButton();
  }

  function installWorkspaceButton(){
    document.querySelectorAll('.phase43-workspace-head').forEach(head=>{
      if(head.querySelector('[data-codeopolis-workspace-home]')) return;
      const home=document.createElement('button');
      home.type='button'; home.className='btn phase43-workspace-home';
      home.dataset.codeopolisWorkspaceHome='1'; home.textContent='⌂ Code';
      home.addEventListener('click',goHome);
      const back=head.querySelector('[data-workspace-back]');
      if(back) back.insertAdjacentElement('afterend',home); else head.prepend(home);
    });
  }

  function boot(){
    let tries=0;
    const timer=setInterval(()=>{
      installHeaderButton(); installWorkspaceButton();
      if(document.querySelector('#codeopolisIonicShell') || ++tries>50) clearInterval(timer);
    },100);
    new MutationObserver(()=>{installHeaderButton();installWorkspaceButton();}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-view']});
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot,{once:true}); else boot();
  root.goHomeToChallenge=goHome;
  root.ionicHomeNav={sync:syncHeaderButton,activate:activateHeader};
})();
