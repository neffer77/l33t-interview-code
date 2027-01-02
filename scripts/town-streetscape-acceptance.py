#!/usr/bin/env python3
"""Verify the reachable Town Center, real Age II transition and map interactions."""
from map_confirmation import tap_build, tap_road, confirm_build, confirm_road
import argparse
import base64
import importlib.util
from pathlib import Path

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError
from playwright.sync_api import expect, sync_playwright


def load_helper(filename):
    spec = importlib.util.spec_from_file_location(filename, Path(__file__).with_name(filename))
    helper = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helper)
    return helper


CITY = load_helper("r14-browser-acceptance.py")
FRAME = load_helper("landmark-art-acceptance.py")

SNAPSHOT = """() => {
    const C=Codeopolis,w=C.game.world,s=C.phaserCity.game.scene.getScene('CodeopolisCity');
    const roads=s.adapter.snapshot().roads.sort((a,b)=>a.y-b.y||a.x-b.x);
    const depths=new Set(roads.map(r=>s.iso.depth(r.x,r.y,14)));
    return {
      age:C.AgeProgression.current(C.game.state).level, roads, money:C.game.state.money,
      fixtures:s.__r10AgeObjects.filter(g=>depths.has(g.depth)).map(g=>g.depth).sort((a,b)=>a-b),
      expected:roads.filter(r=>(r.x+r.y)%3===0).map(r=>s.iso.depth(r.x,r.y,14)).sort((a,b)=>a-b),
      buildings:w.placedBuildings().map(b=>[b.id,b.x,b.y]).sort(),
      history:C.TownCenterAdvancement.ensure(C.game.state).history.map(e=>e.level),
      route:C.R14PlayerAcceptance.currentView()
    };
}"""

PROJECT = """([x,y,curb]) => {
    const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main;
    const box=s.game.canvas.getBoundingClientRect(),v=cam.worldView,p=s.toWorld(x,y);
    if(curb){p.x+=21;p.y-=5}
    const px=box.left+(p.x-v.x)/v.width*box.width,py=box.top+(p.y-v.y)/v.height*box.height;
    return {x:px,y:py,visible:document.elementFromPoint(px,py)===s.game.canvas};
}"""

CROP = {"left":28, "above":36, "width":58, "height":47}
CROP_OWNERS = """({x,y,width,height}) => {
   const canvas=Codeopolis.phaserCity.game.canvas;
   const points=[.02,.5,.98].flatMap(a=>[.02,.5,.98].map(b=>[x+width*a,y+height*b]));
   return points.map(([a,b])=>document.elementFromPoint(a,b)).filter(node=>node!==canvas)
     .map(node=>node ? [node.tagName,node.id,String(node.className)] : ['offscreen']);
}"""


def fixture_clip(page):
    pos = page.evaluate(PROJECT, [8, 4, True])
    return {"x":round(pos["x"])-CROP["left"], "y":round(pos["y"])-CROP["above"],
            "width":CROP["width"], "height":CROP["height"]}


def focus_road(page):
    # On reload the shell can finish a deferred camera fit as the scene
    # wakes. Re-centre after that fit, never sample an off-screen fixture.
    for _ in range(3):
        page.evaluate("""() => {
          const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          const p=s.toWorld(8,4),cam=s.cameras.main;
          cam.setZoom(1.35).centerOn(p.x+8,p.y+(innerHeight<=420 ? -13 : 8));
          s.frameCamera();
        }""")
        FRAME.wait_for_map_frame(page)
        clip=fixture_clip(page)
        if 0<=clip["x"] and clip["x"]+clip["width"]<=page.viewport_size["width"]:
            break
    if page.viewport_size["height"] > 420:
        return
    old_clip = fixture_clip(page)
    old_owners = page.evaluate(CROP_OWNERS,old_clip)
    # Font widths can wrap the collapsed dock onto another row. Fit the same
    # world tile into the measured gap; do not hide, move or disable any HUD.
    gap = page.evaluate("""crop => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity'),cam=s.cameras.main;
      const canvas=s.game.canvas.getBoundingClientRect(),host=Codeopolis.phaserCity.host,view=cam.worldView;
      const dock=host.querySelector('.hud-dock'),strip=host.querySelector('.p2-resource-hud');
      const top=Math.max(canvas.top,strip?.offsetParent ? strip.getBoundingClientRect().bottom : canvas.top);
      const bottom=Math.min(canvas.bottom,dock?.offsetParent ? dock.getBoundingClientRect().top : canvas.bottom);
      const minY=top+crop.above+4,maxY=bottom-(crop.height-crop.above)-4;
      const p=s.toWorld(8,4),current=canvas.top+(p.y-5-view.y)*canvas.height/view.height;
      if(minY>maxY)return {top,bottom,tooShort:true};
      const aimed=Math.max(minY,Math.min(maxY,current));
      if(aimed!==current)cam.centerOn(view.centerX,view.centerY+(current-aimed)*view.height/canvas.height);
      return {top,bottom,adjusted:aimed!==current};
    }""", CROP)
    assert not gap.get("tooShort"),("No 47px City photo aperture",gap,old_owners)
    if gap["adjusted"]:
        FRAME.wait_for_map_frame(page)
        print(f"Short City crop fitted to measured chrome {gap}: {old_clip} -> {fixture_clip(page)}; "
              f"original covered samples: {old_owners}",flush=True)

    # A floating control (notably Customize) can intrude from the side even
    # when the full crop is between the resource strip and the dock. Find a
    # nearby canvas-owned rectangle and pan the same world point into it.
    # Never hide the UI, sample a different tile, or relax the pixel check.
    clip = fixture_clip(page)
    if not page.evaluate(CROP_OWNERS, clip):
        return
    owners = page.evaluate(CROP_OWNERS, clip)
    target = page.evaluate("""({clip,top,bottom}) => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const cam=s.cameras.main,view=cam.worldView,box=s.game.canvas.getBoundingClientRect();
      const x0=Math.max(0,Math.ceil(box.left))+4,x1=Math.min(innerWidth,Math.floor(box.right))-clip.width-4;
      const y0=Math.max(0,Math.ceil(top))+4,y1=Math.min(innerHeight,Math.floor(bottom))-clip.height-4;
      const owns=x=>s.game.canvas===x;
      const open=(x,y)=>[.02,.5,.98].every(a=>[.02,.5,.98].every(b=>
        owns(document.elementFromPoint(x+clip.width*a,y+clip.height*b))));
      const candidates=[];
      for(let y=y0;y<=y1;y+=4)for(let x=x0;x<=x1;x+=4)
        candidates.push({x,y,d:(x-clip.x)**2+(y-clip.y)**2});
      candidates.sort((a,b)=>a.d-b.d);
      const next=candidates.find(({x,y})=>open(x,y));
      if(!next)return null;
      cam.centerOn(view.centerX+(clip.x-next.x)*view.width/box.width,
                   view.centerY+(clip.y-next.y)*view.height/box.height);
      return {x:next.x,y:next.y};
    }""", {"clip":clip,"top":gap["top"],"bottom":gap["bottom"]})
    assert target, ("No canvas-only photograph near fixture",clip,owners,gap)
    FRAME.wait_for_map_frame(page)
    print(f"Short City crop avoided floating controls: {clip} -> {fixture_clip(page)}; "
          f"original covered samples: {owners}",flush=True)


def snapshot(page):
    return page.evaluate(SNAPSHOT)


def assert_later_progress(page,panel,target,ready):
    actual=panel.locator('[data-age-requirement]').evaluate_all("""els=>els.map(el=>{
      const bar=el.querySelector('progress'),text=el.querySelector('[data-age-count]').textContent.split('/').map(Number);
      return {id:el.dataset.ageRequirement,have:text[0],need:text[1],complete:el.dataset.complete==='true',
        max:bar.max,value:bar.value,label:bar.getAttribute('aria-label'),aria:bar.getAttribute('aria-valuetext')};
    })""")
    expected=page.evaluate("""()=>{
      const C=Codeopolis,s=C.game.state,w=C.game.world,r=C.TownCenterAdvancement.status(s,w).readiness;
      const req=r.requirements,m=r.mastery,d=r.districts,rows=[];
      const add=(id,have,need)=>rows.push({id,have,need,complete:have>=need,max:need,value:Math.min(have,need),aria:have+' of '+need+' required'});
      for(const k of ['introduced','practicing','competent','proficient','mastered'])if(req[k])add(k,m[k],req[k]);
      if(req.districtCount)add('districts',d.count,req.districtCount);
      for(const [id,need] of Object.entries(req.requiredDistricts||{}))add('district:'+id,d.summary[id]?.maturity.level||0,need);
      return {rows,ready:r.ready};
    }""")
    assert expected['ready']==ready and bool(actual),(actual,expected)
    assert [{k:v for k,v in x.items() if k!='label'} for x in actual]==expected['rows'],(actual,expected)
    assert all(x['label'] for x in actual)
    if target==4:
        assert {'Systems Grid level','Reliability Ward level'}.issubset({x['label'] for x in actual}),actual
    assert panel.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    expect(panel.locator('[data-advance-age]')).to_be_enabled() if ready else expect(panel.locator('[data-advance-age]')).to_be_disabled()
    if ready: expect(panel.get_by_text('Town Center requirements complete.',exact=False)).to_be_visible()
    print(f'Age {target} progress {page.viewport_size}: every actual requirement, completed/surplus counts and gate={ready}: OK',flush=True)


def crop_fixture(page, path=None):
    clip = fixture_clip(page)
    try:
        page.wait_for_function("clip => !("+CROP_OWNERS+")(clip).length",arg=clip,timeout=4000)
    except PlaywrightTimeoutError as exc:
        if path:
            page.screenshot(path=str(path.with_name(path.stem+"-blocked.png")))
        raise AssertionError(("City fixture crop remains covered",clip,page.evaluate(CROP_OWNERS,clip))) from exc
    shot = page.screenshot(clip=clip, path=str(path) if path else None)
    counts = page.evaluate("""async image => {
      const bitmap=new Image();bitmap.src='data:image/png;base64,'+image;await bitmap.decode();
      const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;
      const g=c.getContext('2d');g.drawImage(bitmap,0,0);
      const d=g.getImageData(0,0,c.width,c.height).data;
      let amber=0,leaf=0,teal=0,utility=0,smart=0,frontier=0;
      for(let i=0;i<d.length;i+=4){
        const [r,v,b]=[d[i],d[i+1],d[i+2]];
        if(r>=246&&v>=205&&v<=228&&b>=115&&b<=145)amber++;
        if(r>=116&&r<=129&&v>=161&&v<=175&&b>=103&&b<=119)leaf++;
        if(r===129&&v===210&&b===187)teal++;
        if(r===255&&v===185&&b===92)utility++;
        if(r===146&&v===245&&b===228)smart++;
        if(r===231&&v===183&&b===255)frontier++;
      }
      return {amber,leaf,teal,utility,smart,frontier};
    }""", base64.b64encode(shot).decode("ascii"))
    return counts


def tap_map(page,x,y):
    FRAME.wait_for_map_frame(page)
    hit=page.evaluate(PROJECT,[x,y,False])
    assert hit["visible"],hit
    tap_road(page,hit["x"],hit["y"])


def more(page,show,touch=True):
    if not touch:  # Desktop shows the full City toolbar without a More drawer.
        return
    button=page.locator(".hud-dock-more")
    expect(button).to_be_visible()
    if (button.get_attribute("aria-expanded")=="true") != show:
        button.tap()
    expect(button).to_have_attribute("aria-expanded",str(show).lower())


def open_town(page,touch=True):
    more(page,True,touch)
    action=page.get_by_role("button",name="Town Center",exact=True)
    expect(action).to_be_visible()
    (action.tap if touch else action.click)()
    panel=page.get_by_role("dialog",name="Town Center",exact=True)
    expect(panel).to_be_visible()
    return panel


def check_counters(panel, expected):
    card = panel.get_by_role("region", name="Your path to Age II", exact=True)
    expect(card).to_be_visible()
    assert card.evaluate("""el => {
      const modal=el.closest('dialog');
      return el.scrollWidth<=el.clientWidth+1 && modal.scrollWidth<=modal.clientWidth+1
        && document.documentElement.scrollWidth<=innerWidth;
    }"""), "The Town Center card must fit the phone width"
    keys = ("introduced", "practicing", "districts")
    goals = (3, 2, 2)
    labels = ("Introduced concepts", "Practicing concepts", "Districts at Level 2+")
    for key, label, have, need in zip(keys, labels, expected, goals, strict=True):
        row = card.locator(f'[data-township-row="{key}"]')
        expect(row).to_contain_text(f"{have}/{need}")
        expect(row).to_have_attribute("data-complete", str(have>=need).lower())
        bar = row.get_by_role("progressbar", name=label, exact=True)
        expect(bar).to_have_attribute("aria-valuetext", f"{have} of {need} required")
        assert bar.evaluate("p => [p.value,p.max]") == [min(have,need),need]
    expect(card).to_contain_text("problem in a new concept")
    expect(card).to_contain_text("2 credited solves and 25 mastery XP per concept")
    expect(card).to_contain_text("Earn district resources or build and upgrade there.")
    caption=card.locator("figcaption")
    expect(caption).to_be_visible()
    expect(caption).to_contain_text("Amber streetlamps and curb planters.")
    assert card.locator("img").evaluate("""async img => {
      await img.decode();
      const r=img.getBoundingClientRect(),modal=img.closest('dialog').getBoundingClientRect();
      return img.naturalWidth===58 && img.naturalHeight===47 &&
        img.src.endsWith('/assets/app/town-center-age-two.png') &&
        r.height>0 && r.top>=modal.top && r.bottom<=Math.min(innerHeight,modal.bottom);
    }"""), "The exact existing map preview should be visible when the dialog opens"
    return card


def payout_snapshot(page):
    return page.evaluate("""() => {
      const s=Codeopolis.game.state;
      const res=Codeopolis.ConceptResources.ensure(s);
      return {money:s.money, balances:res.balances, earned:res.earned,
        claims:s.ageTransitionReveal?.claimed ?? []};
    }""")


def run(browser,url,out,width,height):
    ctx=browser.new_context(viewport={"width":width,"height":height},device_scale_factor=1,
                            has_touch=True,is_mobile=True,reduced_motion="reduce",service_workers="block")
    page=ctx.new_page()
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script("""if(!localStorage.getItem('codeopolis-save'))
      localStorage.setItem('codeopolis-save',JSON.stringify({xp:100,quality:{onboardingDone:true}}));""")
    page.goto(url,wait_until="domcontentloaded",timeout=60000)
    CITY.wait_city(page)
    page.wait_for_function("""() => !!Codeopolis.TownCenterAdvancement && !!Codeopolis.AgeCityTransformation &&
      !!Codeopolis.ConceptMastery && !!Codeopolis.CurriculumDistricts && !!Codeopolis.phaserCity.ages &&
      !!Codeopolis.phaserCity.roads""",timeout=20000)
    prefix=out / f"{width}x{height}"
    unpaid=payout_snapshot(page)
    panel=open_town(page)
    expect(panel.get_by_text("Age I · Foundations",exact=True)).to_be_visible()
    expect(panel.get_by_role("button",name="Keep learning to advance")).to_be_disabled()
    # The normal seeded camp and two homes already make one Level 2 district.
    # There is still zero credited mastery and the advance remains locked.
    check_counters(panel,(0,0,1))
    assert payout_snapshot(page)==unpaid,"Opening the Town Center must not pay a reward"
    # Supply partial real mastery and district records, not UI text or an age.
    # A regular model event must repaint the open dialog in place.
    page.evaluate("""() => {
      const C=Codeopolis,s=C.game.state;
      const mastery=C.ConceptMastery.ensure(s).concepts;
      mastery.arrays={id:'arrays',name:'Arrays',district:'materials',xp:28,solves:2};
      mastery.sets={id:'sets',name:'Sets',district:'trade',xp:10,solves:1};
      C.ConceptResources.ensure(s).earned.trade=40;
      C.events.emit('mastery:updated', {});
    }""")
    check_counters(panel,(2,1,2))
    expect(panel.get_by_role("button",name="Keep learning to advance")).to_be_disabled()
    panel.screenshot(path=str(prefix.with_name(prefix.name+"-town-progress.png")))
    panel.get_by_role("button",name="Close",exact=True).tap()
    expect(panel).not_to_be_visible()
    more(page,False)
    before=snapshot(page)
    assert before["age"]==1 and not before["fixtures"] and not before["history"],before
    assert len(before["expected"])>=3,before
    focus_road(page)
    first=crop_fixture(page,prefix.with_name(prefix.name+"-age-one.png"))
    assert first["amber"]==0 and first["leaf"]==0,first

    # Supply only preparation records; Age II is unlocked through the same UI
    # and readiness rules used by a player, not by assigning an age.
    ready=page.evaluate("""() => {
      const C=Codeopolis,w=C.game.world,s=C.game.state;
      const mastery=C.ConceptMastery.ensure(s).concepts;
      for(const [id,name,district,xp,solves] of [
         ['arrays','Arrays','materials',28,2],['hash_maps','Hash Maps','trade',33,2],['sets','Sets','trade',10,1]
      ]) mastery[id]={id,name,district,xp,solves};
      const resource=C.ConceptResources.ensure(s);
      resource.earned.materials=40;resource.earned.trade=40;
      const status=C.TownCenterAdvancement.status(s,w);
      return {ready:status.ready,age:status.current.level,missing:status.readiness.missing};
    }""")
    assert ready=={"ready":True,"age":1,"missing":[]},ready
    gate_payout=payout_snapshot(page)
    panel=open_town(page)
    check_counters(panel,(3,2,2))
    assert payout_snapshot(page)==gate_payout,"Reading a ready card must not trigger the Age II payout"
    advance=panel.get_by_role("button",name="Advance Town Center to Age 2",exact=True)
    expect(advance).to_be_enabled()
    advance.scroll_into_view_if_needed()
    hit=advance.evaluate("""b => {
      const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return {x,y,h:r.height,owned:b.contains(document.elementFromPoint(x,y))};
    }""")
    assert hit["h"]>=44 and hit["owned"],hit
    page.touchscreen.tap(hit["x"],hit["y"])
    expect(panel).not_to_be_visible()
    page.get_by_role("button",name="Enter the new age").tap()
    more(page,False)
    page.wait_for_function("() => Codeopolis.AgeProgression.current(Codeopolis.game.state).level===2")
    focus_road(page)
    after=snapshot(page)
    assert after["age"]==2 and after["history"]==[2] and after["route"]=="city",after
    assert after["roads"]==before["roads"] and after["buildings"]==before["buildings"],after
    assert after["fixtures"]==before["expected"],after
    second=crop_fixture(page,prefix.with_name(prefix.name+"-age-two.png"))
    assert second["amber"]>=3 and second["leaf"]>=2,second
    if width==390:
        page.screenshot(path=str(out/"390x500-town-map.png"))

    # The Roads toolbar can reframe the map on short screens. Tap an actual
    # decorated road still under the finger, preferring the photographed plot.
    page.locator("#p1RoadFab").tap()
    page.wait_for_function("() => Codeopolis.game.world.world.tool.mode==='road'")
    FRAME.wait_for_map_frame(page)
    candidate=next((r for r in sorted(before["roads"],key=lambda r:(r["x"]-8)**2+(r["y"]-4)**2)
                    if (r["x"]+r["y"])%3==0 and page.evaluate(PROJECT,[r["x"],r["y"],False])["visible"]),None)
    assert candidate,"Road mode must leave a decorated tile reachable on the map"
    assert snapshot(page)["roads"]==before["roads"],"Entering Road mode must not edit roads"
    done=page.locator(".p1-road-hud .p1-road-done")
    expect(done).to_be_visible()
    assert done.evaluate('''b=>{const r=b.getBoundingClientRect();return r.height>=44&&[.1,.5,.9].every(x=>[.15,.5,.85].every(y=>b.contains(document.elementFromPoint(r.left+x*r.width,r.top+y*r.height))))}'''),"Road Done must own its full touch target"
    if width<=320:
        expect(page.locator(".hud-dock-more")).to_be_visible()
    tile=[candidate["x"],candidate["y"]]
    tap_map(page,*tile)
    page.wait_for_function("([x,y]) => !Codeopolis.game.world.tile(x,y).road",arg=tile)
    removed=snapshot(page)
    assert len(removed["roads"])==len(before["roads"])-1 and len(removed["fixtures"])==len(after["fixtures"])-1,removed
    tap_map(page,*tile)
    page.wait_for_function("([x,y]) => Codeopolis.game.world.tile(x,y).road",arg=tile)
    page.locator("#p1RoadFab").tap()
    restored=snapshot(page)
    assert restored["roads"]==before["roads"] and restored["fixtures"]==after["fixtures"],restored

    page.reload(wait_until="domcontentloaded")
    CITY.wait_city(page)
    page.wait_for_function("""() => !!Codeopolis.AgeCityTransformation && !!Codeopolis.TownCenterAdvancement &&
      Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects?.length > 0""",timeout=20000)
    focus_road(page)
    loaded=snapshot(page)
    assert all(loaded[k]==after[k] for k in ("age","roads","buildings","history","fixtures","route")),loaded
    assert crop_fixture(page)["amber"]>=3
    age_two_payout=payout_snapshot(page)
    panel=open_town(page)
    expect(panel.get_by_text("Age II · Data Structures",exact=True)).to_be_visible()
    expect(panel.get_by_role("region",name="Your path to Age II",exact=True)).to_have_count(0)
    expect(panel.get_by_text("Advance to Algorithms",exact=False)).to_be_visible()
    expect(panel.get_by_role("button",name="Keep learning to advance")).to_be_disabled()
    panel.get_by_role("button",name="Close",exact=True).tap()
    expect(panel).not_to_be_visible()
    more(page,False)
    assert payout_snapshot(page)==age_two_payout,"Reopening after reload must not award another milestone"
    buy=None
    if width==390:
        buy=page.evaluate("""() => {
          const C=Codeopolis,w=C.game.world,s=C.game.state;
          s.money=5000;C.ConceptResources.ensure(s).balances.materials=100;
          const offer=C.BuildingRegistry.status(w,s,'house');
          return {money:s.money,price:offer.economyCost.money,owned:offer.owned,affordable:offer.affordable};
        }""")
        assert buy["money"]>buy["price"]>0 and not buy["owned"] and buy["affordable"],buy
    expect(page.locator(".p1-build-fab")).to_be_visible()
    page.locator(".p1-build-fab").tap()
    expect(page.locator(".p1-catalog:not(.hidden)")).to_be_visible()
    if buy:
        offer=page.locator('.p1-catalog:not(.hidden) button[data-build-id="house"]')
        expect(offer).to_be_enabled()
        offer.tap()
        page.wait_for_function("() => Codeopolis.game.world.world.tool.buildingId==='house'")
        assert snapshot(page)["money"]==buy["money"]-buy["price"]
        FRAME.wait_for_map_frame(page)
        spots=CITY.aimed_map_points(page)
        assert spots,"paid house has no reachable lots"
        spot=spots[0]
        tap_build(page,spot)
        page.wait_for_function("n => Codeopolis.game.world.placedBuildings().length===n",arg=len(before["buildings"])+1)
        placed=snapshot(page)
        assert placed["roads"]==before["roads"] and placed["fixtures"]==after["fixtures"] and placed["route"]=="city",placed
        print("Age II streetscape 390×500 touch: paid Housing Block placement leaves the roads and fixtures intact: OK",flush=True)
    assert not errors,errors
    print(f"Town Center progress {width}×{height} touch: exact initial/partial/ready counters, loaded streetscape preview, "
          "44px advance, Age II reload and no payout from opening the card: OK",flush=True)
    print(f"Age II streetscape {width}×{height} touch: Town Center gate and advance, painted amber/planter pixels, "
          "same roads/masks and no duplicate fixtures after road taps and reload; Build opens: OK",flush=True)
    ctx.close()



def expect_desktop_webgl_frame(page,stage,console):
    # Collect diagnostics, not a resize, fallback, retry, or changed assertion.
    snapshot="""() => {
      const C=window.Codeopolis,p=C?.phaserCity,g=p?.game,h=p?.host,c=g?.canvas,r=g?.renderer;
      return {renderer:r?.type,webgl:window.Phaser?.WEBGL,configured:g?.config?.renderType,
        contextLost:r?.gl?.isContextLost?.(),host:[h?.clientWidth,h?.clientHeight],
        canvas:[c?.width,c?.height],cssCanvas:[c?.clientWidth,c?.clientHeight],
        scale:[g?.scale?.width,g?.scale?.height],
        parentSize:[g?.scale?.parentSize?.width,g?.scale?.parentSize?.height],
        baseSize:[g?.scale?.baseSize?.width,g?.scale?.baseSize?.height],
        gameSize:[g?.scale?.gameSize?.width,g?.scale?.gameSize?.height],
        displaySize:[g?.scale?.displaySize?.width,g?.scale?.displaySize?.height],
        drawingBuffer:[r?.gl?.drawingBufferWidth,r?.gl?.drawingBufferHeight],
        inputBounds:g?.scale?.canvasBounds?{x:g.scale.canvasBounds.x,y:g.scale.canvasBounds.y,width:g.scale.canvasBounds.width,height:g.scale.canvasBounds.height}:null,
        viewport:[innerWidth,innerHeight,devicePixelRatio],
        city:C?.R14PlayerAcceptance?.currentView?.(),visibility:document.visibilityState,
        hostDisplay:h?getComputedStyle(h).display:null,
        hostRect:h?.getBoundingClientRect()?.toJSON(),contextEvents:window.__townWebGLContextEvents||[]};
    }"""
    before=page.evaluate(snapshot)
    try:
        page.wait_for_function("""() => {
          const {game, host}=Codeopolis.phaserCity;
          return game.renderer.type===Phaser.WEBGL && host.clientWidth>1 && host.clientHeight>1 &&
            Math.abs(game.canvas.width-host.clientWidth)<=1 && Math.abs(game.canvas.height-host.clientHeight)<=1;
        }""", timeout=12000)
    except PlaywrightTimeoutError:
        print("Age III desktop WebGL gate failure",stage,{"entry":before,"last":page.evaluate(snapshot),"console":console[-15:]},flush=True)
        raise
    else:
        print("Age III desktop WebGL gate passed",stage,{"entry":before,"last":page.evaluate(snapshot)},flush=True)

def run_age_three(browser,url,out,width,height,touch=True):
    ctx=browser.new_context(viewport={"width":width,"height":height},device_scale_factor=1,
                            has_touch=touch,is_mobile=touch,reduced_motion="reduce",service_workers="block")
    with ctx:
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        # Passive diagnostics before either renderer startup; do not request a context.
        console=[]
        if not touch:
            page.on("console",lambda msg:console.append((msg.type,msg.text[:350])) if msg.type in ("warning","error") else None)
            page.add_init_script("""() => {
              window.__townWebGLContextEvents=[];
              for(const name of ['webglcontextcreationerror','webglcontextlost','webglcontextrestored']){
                document.addEventListener(name,e=>window.__townWebGLContextEvents.push({
                  name,time:performance.now(),status:e.statusMessage||'',target:e.target?.tagName
                }),true);
              }
            }""")
        # Use the standard Town Center setup and both real age gates.
        page.add_init_script("""if(!localStorage.getItem('codeopolis-save'))
          localStorage.setItem('codeopolis-save',JSON.stringify({
            xp:100, quality:{onboardingDone:true}
          }));""")
        page.goto(url,wait_until="domcontentloaded",timeout=60000)
        CITY.wait_city(page)
        if not touch:
            expect_desktop_webgl_frame(page,"initial",console)
        page.wait_for_function("""() => !!Codeopolis.AgeCityTransformation && !!Codeopolis.TownCenterAdvancement &&
          !!Codeopolis.ConceptMastery && !!Codeopolis.CurriculumDistricts && !!Codeopolis.phaserCity.ages &&
          !!Codeopolis.phaserCity.roads""",timeout=20000)
        initial=open_town(page,touch)
        expect(initial.get_by_text("Age I · Foundations",exact=True)).to_be_visible()
        page.evaluate("""() => {
          const C=Codeopolis,s=C.game.state;
          for(const [i,id] of ['arrays','hash_maps','sets'].entries())
            C.ConceptMastery.ensure(s).concepts[id]={id,name:id,district:'materials',xp:i<2?30:10,solves:i<2?2:1};
          Object.assign(C.ConceptResources.ensure(s).earned,{materials:40,trade:40});
          C.events.emit('mastery:updated',{});
        }""")
        initial.get_by_role("button",name="Advance Town Center to Age 2",exact=True).click()
        page.get_by_role("button",name="Enter the new age").click()
        more(page,False,touch)
        page.wait_for_function("() => Codeopolis.AgeProgression.current(Codeopolis.game.state).level===2")
        page.wait_for_function("() => Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects?.length > 0")
        before=snapshot(page)
        assert before["age"]==2 and before["fixtures"]==before["expected"],before
        prefix=out / f"{width}x{height}-algorithm"
        focus_road(page)
        amber=crop_fixture(page,prefix.with_name(prefix.name+"-before.png"))
        assert amber["amber"]>=3 and amber["leaf"]>=2 and amber["teal"]==0,amber
        panel=open_town(page,touch)
        expect(panel.get_by_text("Age II · Data Structures",exact=True)).to_be_visible()
        expect(panel.get_by_role("button",name="Keep learning to advance")).to_be_disabled()
        assert_later_progress(page,panel,3,False)
        preview=panel.locator("[data-algorithms-preview]")
        expect(preview.locator("figcaption")).to_contain_text("Teal wayfinders")
        expect(preview).to_be_in_viewport(ratio=1)
        rects=preview.locator("svg rect").evaluate_all("""els => els.map(el =>
          ['x','y','width','height','fill','opacity'].map(k=>el.getAttribute(k)))""")
        assert len(rects)>=12 and any(r[4]=='#81d2bb' for r in rects),rects
        assert preview.evaluate("""el => {
          const d=el.closest('dialog');
          return el.scrollWidth<=el.clientWidth+1 && d.scrollWidth<=d.clientWidth+1 &&
            el.getAnimations({subtree:true}).length===0 && document.documentElement.scrollWidth<=innerWidth;
        }""")
        panel.screenshot(path=str(prefix.with_name(prefix.name+"-preview.png")))
        before_payout=payout_snapshot(page)
        panel.get_by_role("button",name="Close",exact=True).click()
        assert payout_snapshot(page)==before_payout
        # Prepared records are not a claim about the player learning or earning them.
        gate=page.evaluate("""() => {
          const C=Codeopolis,s=C.game.state,w=C.game.world;
          const mastery=C.ConceptMastery.ensure(s).concepts;
          for(const [i,id] of ['arrays','hash_maps','sets','stack','binary_search'].entries())
            mastery[id]={id,name:id,district:'materials',xp:i<2?75:28,solves:i<2?5:2};
          Object.assign(C.ConceptResources.ensure(s).earned,{materials:40,trade:40,research:40,compute:40});
          return C.TownCenterAdvancement.status(s,w).readiness.missing;
        }""")
        assert gate==[],gate
        panel=open_town(page,touch)
        assert_later_progress(page,panel,3,True)
        advance=panel.get_by_role("button",name="Advance Town Center to Age 3",exact=True)
        expect(advance).to_be_enabled()
        if touch:
            advance.tap()
        else:
            advance.click()
        expect(panel).not_to_be_visible()
        page.get_by_role("button",name="Enter the new age").click()
        more(page,False,touch)
        page.wait_for_function("() => Codeopolis.AgeProgression.current(Codeopolis.game.state).level===3")
        focus_road(page)
        age=snapshot(page)
        assert age["age"]==3 and age["history"][-1:]==[3] and age["route"]=="city",age
        assert all(age[k]==before[k] for k in ("roads","buildings","fixtures")),age
        teal=crop_fixture(page,prefix.with_name(prefix.name+"-age-three.png"))
        assert teal["teal"]>=8 and teal["amber"]==0 and teal["leaf"]==0,teal
        # The wayfinder never creates a Phaser input target even at
        # short-phone sizes where HUD overlays can cover the road center.
        assert page.evaluate("""n => {
          const scene=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
          const art=scene.__r10AgeObjects.filter(o=>o.name==='age-three-wayfinder');
          return art.length===n && art.every(o=>!o.input);
        }""",len(age["fixtures"]))
        if width>320:
            # Road tools still act through the fixture, and the removed road no
            # longer paints a marker. Restore exactly the same layout.
            page.locator("#p1RoadFab").click()
            page.wait_for_function("() => Codeopolis.game.world.world.tool.mode==='road'")
            focus_road(page)
            candidate=next((r for r in sorted(age["roads"],key=lambda r:(r["x"]-8)**2+(r["y"]-4)**2)
                            if (r["x"]+r["y"])%3==0 and page.evaluate(PROJECT,[r["x"],r["y"],False])["visible"]),None)
            assert candidate,age
            tile=[candidate["x"],candidate["y"]]
            if touch:
                tap_map(page,*tile)
            else:
                hit=page.evaluate(PROJECT,[*tile,False])
                tap_road(page,hit["x"],hit["y"],mouse=True)
            page.wait_for_function("([x,y]) => !Codeopolis.game.world.tile(x,y).road",arg=tile)
            page.wait_for_function("n => Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.filter(o=>o.name==='age-three-wayfinder').length===n",arg=len(age["fixtures"])-1)
            if touch:
                tap_map(page,*tile)
            else:
                hit=page.evaluate(PROJECT,[*tile,False])
                tap_road(page,hit["x"],hit["y"],mouse=True)
            page.wait_for_function("([x,y]) => Codeopolis.game.world.tile(x,y).road",arg=tile)
            page.locator("#p1RoadFab").click()
        expect(page.locator(".p1-build-fab")).to_be_visible()
        page.locator(".p1-build-fab").click()
        expect(page.locator(".p1-catalog:not(.hidden)")).to_be_visible()
        page.reload(wait_until="domcontentloaded",timeout=60000)
        CITY.wait_city(page)
        if not touch:
            expect_desktop_webgl_frame(page,"cold reload",console)
        page.wait_for_function("() => Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects?.some(o=>o.name==='age-three-wayfinder')",timeout=20000)
        focus_road(page)
        loaded=snapshot(page)
        assert all(loaded[k]==age[k] for k in ("age","roads","buildings","history","fixtures")),loaded
        assert crop_fixture(page)["teal"]>=8
        panel=open_town(page,touch)
        expect(panel.get_by_text("Age III · Algorithms",exact=True)).to_be_visible()
        expect(panel.locator("[data-algorithms-preview]")).to_have_count(0)
        assert not errors,errors
        print(f"Age III streetscape {width}×{height} {'touch' if touch else 'desktop'}: same-art Town Center preview, real gated advance, "
              "teal rendered pixels, intact plots/road masks, " + ('road edit and ' if width>320 else '') +
              "reload and reduced motion: OK",flush=True)

        if touch:
            run_age_four_from_three(page,out,width,height,panel,loaded,errors)


def run_age_four_from_three(page,out,width,height,panel,before,errors):
    # Reuse the same visible city and real Town Center. Readiness is prepared,
    # not earned through a human learning session; the actual UI gate advances.
    assert_later_progress(page,panel,4,False)
    preview=panel.locator("[data-systems-preview]")
    expect(preview.locator("figcaption")).to_contain_text("Amber utility posts")
    expect(preview).to_be_in_viewport(ratio=1)
    expect(panel.get_by_role("button",name="Keep learning to advance")).to_be_disabled()
    assert preview.evaluate("""el => {
      const dialog=el.closest('dialog');
      return el.scrollWidth<=el.clientWidth+1 && dialog.scrollWidth<=dialog.clientWidth+1 &&
        el.getAnimations({subtree:true}).length===0 && document.documentElement.scrollWidth<=innerWidth;
    }""")
    rects=preview.locator("svg rect").evaluate_all("""els => els.map(el =>
      ['x','y','width','height','fill','opacity'].map(k=>el.getAttribute(k)))""")
    assert len(rects)>=12 and any(r[4]=='#ffb95c' for r in rects),rects
    prefix=out / f"{width}x{height}-systems"
    panel.screenshot(path=str(prefix.with_name(prefix.name+"-preview.png")))
    payout=payout_snapshot(page)
    panel.get_by_role("button",name="Close",exact=True).tap()
    assert payout_snapshot(page)==payout
    more(page,False)
    focus_road(page)
    teal=crop_fixture(page,prefix.with_name(prefix.name+"-before.png"))
    assert teal["teal"]>=8 and teal["utility"]==0,teal
    gate=page.evaluate("""() => {
      const C=Codeopolis,s=C.game.state,w=C.game.world, mastery=C.ConceptMastery.ensure(s).concepts;
      for(const [i,id] of ['arrays','hash_maps','sets','stack','binary_search'].entries())
        mastery[id]={id,name:id,district:'materials',xp:i===0?160:75,solves:i===0?10:5};
      Object.assign(C.ConceptResources.ensure(s).earned,{materials:125,trade:125,research:125,compute:125,infrastructure:125,stability:125});
      return C.TownCenterAdvancement.status(s,w).readiness.missing;
    }""")
    assert gate==[],gate
    panel=open_town(page)
    assert_later_progress(page,panel,4,True)
    advance=panel.get_by_role("button",name="Advance Town Center to Age 4",exact=True)
    expect(advance).to_be_enabled()
    advance.tap()
    expect(panel).not_to_be_visible()
    page.get_by_role("button",name="Enter the new age").tap()
    more(page,False)
    page.wait_for_function("() => Codeopolis.AgeProgression.current(Codeopolis.game.state).level===4")
    page.wait_for_function("() => Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.some(o=>o.name==='age-four-utility')")
    focus_road(page)
    after=snapshot(page)
    assert after["age"]==4 and after["history"][-1:]==[4] and after["route"]=="city",after
    assert all(after[k]==before[k] for k in ("roads","buildings","fixtures")),after
    industrial=crop_fixture(page,prefix.with_name(prefix.name+"-age-four.png"))
    assert industrial["utility"]>=4 and industrial["teal"]==0,industrial
    assert page.evaluate("""n=>{
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const art=s.__r10AgeObjects.filter(o=>o.name==='age-four-utility');
      return art.length===n && art.every(o=>!o.input);
    }""",len(after["fixtures"]))
    if width>320:
        page.locator("#p1RoadFab").click()
        page.wait_for_function("() => Codeopolis.game.world.world.tool.mode==='road'")
        focus_road(page)
        candidate=next((r for r in sorted(after["roads"],key=lambda r:(r["x"]-8)**2+(r["y"]-4)**2)
                        if (r["x"]+r["y"])%3==0 and page.evaluate(PROJECT,[r["x"],r["y"],False])["visible"]),None)
        assert candidate,after
        tile=[candidate["x"],candidate["y"]]
        tap_map(page,*tile)
        page.wait_for_function("([x,y]) => !Codeopolis.game.world.tile(x,y).road",arg=tile)
        page.wait_for_function("n=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.filter(o=>o.name==='age-four-utility').length===n",arg=len(after["fixtures"])-1)
        tap_map(page,*tile)
        page.wait_for_function("([x,y]) => Codeopolis.game.world.tile(x,y).road",arg=tile)
        page.locator("#p1RoadFab").click()
    page.reload(wait_until="domcontentloaded",timeout=60000)
    CITY.wait_city(page)
    page.wait_for_function("() => Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.some(o=>o.name==='age-four-utility')")
    focus_road(page)
    restored=snapshot(page)
    assert all(restored[k]==after[k] for k in ("age","roads","buildings","history","fixtures")),restored
    assert crop_fixture(page)["utility"]>=4
    panel=open_town(page)
    expect(panel.get_by_text("Age IV · Systems",exact=True)).to_be_visible()
    expect(panel.locator("[data-systems-preview]")).to_have_count(0)
    assert_later_progress(page,panel,5,False)
    assert not errors,errors
    print(f"Age IV streetscape {width}×{height}: exact preview, real gated transition, utility pixels, unchanged plots and roads, cold reload: OK",flush=True)
    run_age_five_from_four(page,out,width,height,panel,restored,errors)


def run_age_five_from_four(page,out,width,height,panel,before,errors):
    preview=panel.locator('[data-smart-node-preview]')
    expect(preview.locator('figcaption')).to_contain_text('Mint-lit glass smart nodes')
    expect(preview).to_be_in_viewport(ratio=1)
    expect(panel.get_by_role('button',name='Keep learning to advance')).to_be_disabled()
    assert preview.evaluate("""el=>{
      const d=el.closest('dialog');
      return el.scrollWidth<=el.clientWidth+1&&d.scrollWidth<=d.clientWidth+1&&
        el.getAnimations({subtree:true}).length===0&&document.documentElement.scrollWidth<=innerWidth;
    }""")
    rects=preview.locator('svg rect[fill="#92f5e4"]').evaluate_all(
        "els=>els.map(el=>[+el.getAttribute('width'),+el.getAttribute('height')])")
    assert len(rects)==2 and all(w>=4 and h>=3 for w,h in rects),rects
    prefix=out/f'{width}x{height}-smart-node'
    panel.screenshot(path=str(prefix.with_name(prefix.name+'-preview.png')))
    payout=payout_snapshot(page)
    panel.get_by_role('button',name='Close',exact=True).tap()
    assert payout_snapshot(page)==payout
    more(page,False)
    focus_road(page)
    old=crop_fixture(page,prefix.with_name(prefix.name+'-before.png'))
    assert old['utility']>=4 and old['smart']==0,old
    # Prepared mastery records exercise the actual unlock; they do not
    # constitute earned practice or evidence of human mastery.
    gate=page.evaluate("""()=>{
      const C=Codeopolis,s=C.game.state,w=C.game.world,m=C.ConceptMastery.ensure(s).concepts;
      for(const [i,id] of ['arrays','hash_maps','sets','stack','binary_search','trees'].entries())
        m[id]={id,name:id,district:'materials',xp:i===0?290:i<3?160:75,solves:i===0?15:i<3?10:5};
      return C.TownCenterAdvancement.status(s,w).readiness.missing;
    }""")
    assert gate==[],gate
    panel=open_town(page)
    assert_later_progress(page,panel,5,True)
    advance=panel.get_by_role('button',name='Advance Town Center to Age 5',exact=True)
    expect(advance).to_be_enabled()
    advance.tap()
    expect(panel).not_to_be_visible()
    page.get_by_role('button',name='Enter the new age').tap()
    more(page,False)
    page.wait_for_function("()=>Codeopolis.AgeProgression.current(Codeopolis.game.state).level===5")
    page.wait_for_function("()=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.some(o=>o.name==='age-five-smart-node')")
    focus_road(page)
    after=snapshot(page)
    assert after['age']==5 and after['history'][-1:]==[5] and after['route']=='city',after
    assert all(after[k]==before[k] for k in ('roads','buildings','fixtures')),after
    rendered=crop_fixture(page,prefix.with_name(prefix.name+'-age-five.png'))
    assert rendered['smart']>=8 and rendered['utility']==0 and rendered['teal']==0,rendered
    assert page.evaluate("""n=>{
      const art=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.filter(o=>o.name==='age-five-smart-node');
      return art.length===n&&art.every(o=>!o.input);
    }""",len(after['fixtures']))
    if width>320:
        page.locator('#p1RoadFab').click()
        page.wait_for_function("()=>Codeopolis.game.world.world.tool.mode==='road'")
        focus_road(page)
        candidate=next((r for r in sorted(after['roads'],key=lambda r:(r['x']-8)**2+(r['y']-4)**2)
                        if (r['x']+r['y'])%3==0 and page.evaluate(PROJECT,[r['x'],r['y'],False])['visible']),None)
        assert candidate,after
        tile=[candidate['x'],candidate['y']]
        tap_map(page,*tile)
        page.wait_for_function("([x,y])=>!Codeopolis.game.world.tile(x,y).road",arg=tile)
        page.wait_for_function("n=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.filter(o=>o.name==='age-five-smart-node').length===n",arg=len(after['fixtures'])-1)
        tap_map(page,*tile)
        page.wait_for_function("([x,y])=>Codeopolis.game.world.tile(x,y).road",arg=tile)
        page.locator('#p1RoadFab').click()
    page.reload(wait_until='domcontentloaded',timeout=60000)
    CITY.wait_city(page)
    page.wait_for_function("()=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.some(o=>o.name==='age-five-smart-node')")
    focus_road(page)
    cold=snapshot(page)
    assert all(cold[k]==after[k] for k in ('age','roads','buildings','history','fixtures')),cold
    assert crop_fixture(page)['smart']>=8
    cold_payout=payout_snapshot(page)
    panel=open_town(page)
    expect(panel.get_by_text('Age V · Advanced Engineering',exact=True)).to_be_visible()
    expect(panel.locator('[data-smart-node-preview]')).to_have_count(0)
    assert_later_progress(page,panel,6,False)
    panel.get_by_role('button',name='Close',exact=True).tap()
    assert payout_snapshot(page)==cold_payout
    assert not errors,errors
    print(f'Age V streetscape {width}×{height}: same-art preview, locked/ready gate, actual mint pixels, intact plots and road masks, cold reload/no duplicate reward: OK',flush=True)
    run_age_six_from_five(page,out,width,height,cold,errors)


def run_age_six_from_five(page,out,width,height,before,errors):
    panel=open_town(page)
    assert_later_progress(page,panel,6,False)
    preview=panel.locator('[data-frontier-beacon-preview]')
    expect(preview.locator('figcaption')).to_contain_text('Violet crystal energy beacons')
    expect(preview).to_be_in_viewport(ratio=1)
    assert preview.evaluate("""el=>{
      const d=el.closest('dialog');
      return el.scrollWidth<=el.clientWidth+1&&d.scrollWidth<=d.clientWidth+1&&
        el.getAnimations({subtree:true}).length===0&&document.documentElement.scrollWidth<=innerWidth;
    }""")
    core=preview.locator('svg rect[fill="#e7b7ff"]').evaluate_all(
        "els=>els.map(el=>[+el.getAttribute('width'),+el.getAttribute('height')])")
    assert any(w>=4 and h>=5 for w,h in core),core
    prefix=out/f'{width}x{height}-frontier'
    panel.screenshot(path=str(prefix.with_name(prefix.name+'-preview.png')))
    payout=payout_snapshot(page)
    panel.get_by_role('button',name='Close',exact=True).tap()
    assert payout_snapshot(page)==payout
    more(page,False)
    focus_road(page)
    old=crop_fixture(page,prefix.with_name(prefix.name+'-before.png'))
    assert old['smart']>=8 and old['frontier']==0,old
    # Existing six Level 3 districts were prepared for the preceding tests.
    # Now prepare the mastery requirements and exercise the real final gate.
    gate=page.evaluate("""()=>{
      const C=Codeopolis,s=C.game.state,w=C.game.world,m=C.ConceptMastery.ensure(s).concepts;
      for(const [i,id] of ['arrays','hash_maps','sets','stack','binary_search','trees'].entries())
        m[id]={id,name:id,district:'materials',xp:i<3?290:160,solves:i<3?15:10};
      return C.TownCenterAdvancement.status(s,w).readiness.missing;
    }""")
    assert gate==[],gate
    panel=open_town(page)
    assert_later_progress(page,panel,6,True)
    advance=panel.get_by_role('button',name='Advance Town Center to Age 6',exact=True)
    expect(advance).to_be_enabled()
    advance.tap()
    expect(panel).not_to_be_visible()
    page.get_by_role('button',name='Enter the new age').tap()
    more(page,False)
    page.wait_for_function("()=>Codeopolis.AgeProgression.current(Codeopolis.game.state).level===6")
    page.wait_for_function("()=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.some(o=>o.name==='age-six-energy-beacon')")
    focus_road(page)
    after=snapshot(page)
    assert after['age']==6 and after['history'][-1:]==[6] and after['route']=='city',after
    assert all(after[k]==before[k] for k in ('roads','buildings','fixtures')),after
    rendered=crop_fixture(page,prefix.with_name(prefix.name+'-age-six.png'))
    assert rendered['frontier']>=8 and rendered['smart']==0 and rendered['teal']==0,rendered
    assert page.evaluate("""n=>{
      const art=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.filter(o=>o.name==='age-six-energy-beacon');
      return art.length===n&&art.every(o=>!o.input);
    }""",len(after['fixtures']))
    if width>320:
        page.locator('#p1RoadFab').click()
        page.wait_for_function("()=>Codeopolis.game.world.world.tool.mode==='road'")
        focus_road(page)
        candidate=next((r for r in sorted(after['roads'],key=lambda r:(r['x']-8)**2+(r['y']-4)**2)
                        if (r['x']+r['y'])%3==0 and page.evaluate(PROJECT,[r['x'],r['y'],False])['visible']),None)
        assert candidate,after
        tile=[candidate['x'],candidate['y']]
        tap_map(page,*tile)
        page.wait_for_function("([x,y])=>!Codeopolis.game.world.tile(x,y).road",arg=tile)
        page.wait_for_function("n=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.filter(o=>o.name==='age-six-energy-beacon').length===n",arg=len(after['fixtures'])-1)
        tap_map(page,*tile)
        page.wait_for_function("([x,y])=>Codeopolis.game.world.tile(x,y).road",arg=tile)
        page.locator('#p1RoadFab').click()
    page.reload(wait_until='domcontentloaded',timeout=60000)
    CITY.wait_city(page)
    page.wait_for_function("()=>Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity').__r10AgeObjects.some(o=>o.name==='age-six-energy-beacon')")
    focus_road(page)
    cold=snapshot(page)
    assert all(cold[k]==after[k] for k in ('age','roads','buildings','history','fixtures')),cold
    assert crop_fixture(page)['frontier']>=8
    payout=payout_snapshot(page)
    panel=open_town(page)
    expect(panel.get_by_text('Age VI · Frontier Engineer',exact=True)).to_be_visible()
    expect(panel.get_by_text('Frontier Engineer age reached.',exact=True)).to_be_visible()
    expect(panel.locator('[data-frontier-beacon-preview]')).to_have_count(0)
    expect(panel.locator('[data-advance-age]')).to_have_count(0)
    panel.get_by_role('button',name='Close',exact=True).tap()
    assert payout_snapshot(page)==payout
    assert not errors,errors
    print(f'Age VI streetscape {width}×{height}: exact final preview, actual advance, violet pixels, intact plots and roads, terminal reload/no duplicate payout: OK',flush=True)




if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--url",required=True)
    parser.add_argument("--out",type=Path,required=True)
    parser.add_argument("--chromium-path")
    parser.add_argument("--age-three-only",action="store_true")
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium_path,args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        if not args.age_three_only:
            for w,h in ((390,500),(320,390)):
                run(browser,args.url,args.out,w,h)
        for w,h,touch in ((320,390,True),(390,500,True),(1280,800,False)):
            run_age_three(browser,args.url,args.out,w,h,touch)
        browser.close()
