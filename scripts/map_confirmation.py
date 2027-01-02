"""Real user-facing map selection and explicit confirmation, never model edits."""
from playwright.sync_api import expect


def durable(page):
    return page.evaluate("""()=>{const C=Codeopolis,w=C.game.world,s=C.game.state;
      return {owned:s.buildings,inventory:w.inventory().map(({id,count})=>({id,count})),placed:w.placedBuildings().map(p=>[p.id,p.x,p.y,p.tile.placedAt,p.tile.level||1]),
        roads:w.roadTiles().map(({x,y})=>({x,y})),resources:C.ConceptResources?.balances?.(s),solved:s.solved,xp:s.xp,
        rewards:s.codingRewards?.history,tool:w.world.tool,money:s.money,selected:w.world.selected,
        undo:w.ensureEditState().undo.map(e=>e.label),tx:!!w.ensureEditState().tx,current:s.current,drafts:s.attempts};}""")


def unchanged_selection(before, after):
    # Natural idle coins can accrue. Selecting is never a debit or world/edit.
    assert after['money'] >= before['money']-.01,(before,after)
    assert {k:v for k,v in before.items() if k!='money'}=={k:v for k,v in after.items() if k!='money'},(before,after)


def owned_confirm(page, selector, mouse=False):
    control=page.locator(selector)
    expect(control).to_be_visible(timeout=8000);expect(control).to_be_enabled()
    if selector=='.p1-road-confirm' and mouse and page.viewport_size['width']>=900:
        # Exact old desktop stacking failure: the legacy toolbar is outside
        # the isolated Phaser host. Prove the historical bottom:10 geometry
        # without sending a click or changing the model. Restore immediately,
        # then demand the full native confirmation hit and toolbar clearance.
        layout=control.evaluate("""b=>{
          const h=b.closest('.p1-road-hud'),toolbar=h.parentElement.parentElement.querySelector(':scope > #cityToolbar');
          if(!toolbar||!toolbar.getClientRects().length)return null;
          const points=()=>{const r=b.getBoundingClientRect();return [.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)))};
          const actual=points(),rect=h.getBoundingClientRect(),tr=toolbar.getBoundingClientRect(),
            oldBottom=h.style.getPropertyValue('bottom'),oldPriority=h.style.getPropertyPriority('bottom');
          let old;
          try{h.style.setProperty('bottom','10px','important');old=points();}
          finally{if(oldBottom)h.style.setProperty('bottom',oldBottom,oldPriority);else h.style.removeProperty('bottom')}
          return {oldToolbar:old.filter(t=>toolbar.contains(t)).length,actual:actual.every(t=>b.contains(t)),
            restored:points().every(t=>b.contains(t)),clear:rect.bottom<=tr.top,toolbarTop:tr.top,roadBottom:rect.bottom};
        }""")
        if layout:
            assert layout['oldToolbar']>0 and layout['actual'] and layout['restored'] and layout['clear'],layout
            print('Desktop Road confirmation: historical toolbar occlusion and restored actual ownership',layout,flush=True)
    hit=control.evaluate("""b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,
      owners:[.1,.5,.9].flatMap(x=>[.1,.5,.9].map(y=>{const t=document.elementFromPoint(r.x+r.width*x,r.y+r.height*y);return {own:b.contains(t),tag:t?.tagName,cls:String(t?.className)}}))}}""")
    assert min(hit['w'],hit['h'])>=44 and all(p['own'] for p in hit['owners']),hit
    control.evaluate("""b=>{window.__mapConfirmPress=null;b.addEventListener('pointerdown',e=>window.__mapConfirmPress={trusted:e.isTrusted,type:e.pointerType},{once:true,capture:true})}""")
    desktop_build=mouse and selector=='[data-placement-confirm]'
    if desktop_build:
        control.evaluate("""b=>{
          const p=Codeopolis.phaserCity.placement,s=p.scene,chosen=p.stagedPlacement;
          const trace=window.__desktopBuildBoundary={outside:[]};
          const keep=()=>p.stagedPlacement===chosen&&!p.down;
          const outside=q=>trace.outside.push({same:keep(),target:q.upElement===b,mouse:q.id===0});
          s.input.on('pointerupoutside',outside);
          b.addEventListener('pointerdown',e=>trace.down={trusted:e.isTrusted,same:keep()},{once:true,capture:true});
          b.addEventListener('click',e=>trace.click={trusted:e.isTrusted,same:keep()},{once:true,capture:true});
          window.__desktopBuildBoundaryCleanup=()=>s.input.off('pointerupoutside',outside);
        }""")
    try:
        if mouse:page.mouse.click(hit['x'],hit['y'])
        else:page.touchscreen.tap(hit['x'],hit['y'])
        assert page.evaluate('()=>window.__mapConfirmPress')=={'trusted':True,'type':'mouse' if mouse else 'touch'},hit
        if desktop_build:
            trace=page.evaluate('()=>window.__desktopBuildBoundary')
            assert trace.get('down')==trace.get('click')=={'trusted':True,'same':True},trace
            assert all(e['same'] for e in trace['outside']),trace
            print('Desktop native Build preserves exact stage through mouseup boundary',trace,flush=True)
    finally:
        if desktop_build:page.evaluate('()=>window.__desktopBuildBoundaryCleanup()')
    return hit


def confirm_build(page, target=None, mouse=False):
    stage=page.wait_for_function("""()=>{const p=Codeopolis.phaserCity.placement,t=p.stagedPlacement;
      return t&&!p.down&&p.previewTarget?.ok&&{id:t.id,x:t.x,y:t.y,count:t.count}}""",timeout=8000).json_value()
    if target is not None and 'x' in target:assert (stage['x'],stage['y'])==(target['x'],target['y']),(stage,target)
    before=durable(page);assert before['tool']['buildingId']==stage['id'] and stage['count']>0,stage
    hit=owned_confirm(page,'[data-placement-confirm]',mouse)
    expect(page.locator('.p1-placement-hud')).to_be_hidden()
    after=durable(page)
    assert len(after['placed'])==len(before['placed'])+1 and any(p[:3]==[stage['id'],stage['x'],stage['y']] for p in after['placed']),(stage,before,after)
    assert after['owned']==before['owned'] and after['resources']==before['resources'] and after['money']>=before['money']-.01,(before,after)
    print('Explicit Build confirmation, exact paid plot and no second debit',stage,hit,flush=True)
    return stage


def tap_build(page, point, mouse=False, allow_rejection=False):
    before=durable(page)
    if mouse:page.mouse.click(point['px'],point['py'])
    else:page.touchscreen.tap(point['px'],point['py'])
    stage=page.wait_for_function("""()=>{const p=Codeopolis.phaserCity.placement,v=p.previewTarget;if(p.down||!v)return false;
      return {id:v.id,x:v.x,y:v.y,ok:v.ok,staged:!!p.stagedPlacement,reason:v.reason};}""",timeout=8000).json_value()
    unchanged_selection(before,durable(page))
    if 'x' in point and 'y' in point:assert (stage['x'],stage['y'])==(point['x'],point['y']),(point,stage)
    if not stage['ok']:
        assert allow_rejection and not stage['staged'],stage
        expect(page.locator('[data-placement-confirm]')).to_be_disabled()
        return None
    assert stage['staged'],stage
    return confirm_build(page,stage,mouse)


def confirm_road(page, value=None, mouse=False):
    stage=page.wait_for_function("""()=>{const r=Codeopolis.phaserCity.roads,s=r.stroke;
      return s?.staged&&!r.down&&{value:s.value,cells:[...s.cells.values()]};}""",timeout=8000).json_value()
    if value is not None:assert stage['value']==value,stage
    ready=[c for c in stage['cells'] if c['kind'] in ('add','erase')]
    assert ready,stage
    before=durable(page)
    hit=owned_confirm(page,'.p1-road-confirm',mouse)
    expect(page.locator('.p1-road-confirm')).to_be_hidden()
    after=durable(page)
    roads={(c['x'],c['y']) for c in before['roads']}
    for c in ready:
        cell=(c['x'],c['y'])
        if stage['value']:roads.add(cell)
        else:roads.discard(cell)
    assert {(c['x'],c['y']) for c in after['roads']}==roads,(stage,before,after)
    assert after['owned']==before['owned'] and after['placed']==before['placed'] and after['money']>=before['money']-.01,(before,after)
    print('Explicit road confirmation, exact staged cells',stage,hit,flush=True)
    return stage


def tap_road(page,x,y,value=None,mouse=False):
    before=durable(page)
    if mouse:page.mouse.click(x,y)
    else:page.touchscreen.tap(x,y)
    stage=page.wait_for_function("""()=>{const s=Codeopolis.phaserCity.roads.stroke;
      return s?.staged&&{value:s.value,cells:[...s.cells.values()]};}""",timeout=8000).json_value()
    unchanged_selection(before,durable(page))
    assert len(stage['cells'])==1,stage
    return confirm_road(page,value,mouse)
