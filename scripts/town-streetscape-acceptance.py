#!/usr/bin/env python3
"""Verify the reachable Town Center, real Age II transition and map interactions."""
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
    page.evaluate("""() => {
      const s=Codeopolis.phaserCity.game.scene.getScene('CodeopolisCity');
      const p=s.toWorld(8,4);
      s.cameras.main.setZoom(1.35).centerOn(p.x+8,p.y+(innerHeight<=420 ? -13 : 8));
    }""")
    FRAME.wait_for_map_frame(page)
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


def snapshot(page):
    return page.evaluate(SNAPSHOT)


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
      let amber=0,leaf=0;
      for(let i=0;i<d.length;i+=4){
        const [r,v,b]=[d[i],d[i+1],d[i+2]];
        if(r>=246&&v>=205&&v<=228&&b>=115&&b<=145)amber++;
        if(r>=116&&r<=129&&v>=161&&v<=175&&b>=103&&b<=119)leaf++;
      }
      return {amber,leaf};
    }""", base64.b64encode(shot).decode("ascii"))
    return counts


def tap_map(page,x,y):
    FRAME.wait_for_map_frame(page)
    hit=page.evaluate(PROJECT,[x,y,False])
    assert hit["visible"],hit
    page.touchscreen.tap(hit["x"],hit["y"])


def more(page,show):
    button=page.locator(".hud-dock-more")
    expect(button).to_be_visible()
    if (button.get_attribute("aria-expanded")=="true") != show:
        button.tap()
    expect(button).to_have_attribute("aria-expanded",str(show).lower())


def open_town(page):
    more(page,True)
    action=page.get_by_role("button",name="Town Center",exact=True)
    expect(action).to_be_visible()
    action.tap()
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
        page.touchscreen.tap(spot["px"],spot["py"])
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


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--url",required=True)
    parser.add_argument("--out",type=Path,required=True)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        for w,h in ((390,500),(320,390)):
            run(browser,args.url,args.out,w,h)
        browser.close()
