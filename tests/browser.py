from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("path", type=Path, nargs="?", default=Path("dist/TwinTreat.html"))
parser.add_argument("--channel")
parser.add_argument("--screens", type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=args.channel)
    page = browser.new_page(offline=True, viewport={"width": 1400, "height": 950})
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.goto(args.path.resolve().as_uri())
    loc = page.locator
    for width in (1400, 1024, 820, 320, 390):
        page.set_viewport_size({"width":width, "height":844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        if args.screens and width in (1400,390):
            args.screens.mkdir(exist_ok=True, parents=True)
            img = "preview.png" if width == 1400 else "mobile.png"
            page.screenshot(path=args.screens / img, full_page=True)
    import struct
    assert loc("#moved").inner_text()=="2"
    loc("[data-mode=classic]").click()
    assert loc("#moved").inner_text()=="9"
    loc("[data-mode=fixed]").click()
    assert loc("#moved").inner_text()=="6"
    loc("[data-mode=best]").click()
    loc(".pair").first.click()
    assert loc(".pair").first.get_attribute("aria-pressed")=="true"
    with page.expect_download() as d:
        loc("#png").click()
    img=d.value.path().read_bytes()
    assert img[:4]==b"\x89PNG" and struct.unpack(">II",img[16:24])==(1960,1440)
    with page.expect_download() as d:
        loc("#report").click()
    data=json.loads(d.value.path().read_bytes())
    assert data["selected"]["moved"]==2
    assert len(data["selected"]["pairs"])==5
    loc("#more").click()
    assert loc(".pair").count()==6
    loc("#undo").click()
    assert loc(".pair").count()==5
    loc("#tolerance").press("ArrowRight")
    assert loc("#deg").inner_text()=="1.25°"
    loc("#clear").click()
    loc("[data-tool=red]").click()
    loc("#cake").click()
    assert loc("#reds").inner_text()=="1" and loc("#moved").inner_text()=="1"
    loc("#cake").scroll_into_view_if_needed()
    box=loc("#cake").bounding_box()
    x,y=box["x"]+box["width"]/2,box["y"]+box["height"]/2
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+50,y+10,steps=6)
    page.mouse.up()
    assert page.evaluate("raw.berries[0].x>0.12")
    loc("#restore").click()
    loc("#upload").set_input_files({"name":"tart.png","mimeType":"image/png","buffer":img})
    loc("#align").wait_for()
    assert loc("#png").is_disabled()
    loc("#align").click()
    loc("#cake").click()
    assert loc("#reds").inner_text()=="1"
    loc("[data-tool=blue]").click()
    loc("#cake").click(position={"x":130,"y":160})
    assert loc("#blues").inner_text()=="1"
    with page.expect_download() as d:
        loc("#report").click()
    assert b"data:image" not in d.value.path().read_bytes()
    loc("#restore").click()
    assert loc("#reds").inner_text()=="9"
    assert not errors, errors
    browser.close()
    print("PASS offline desktop, mobile, interactions and exports")
