from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium')
    tab=b.new_page(viewport={'width':800,'height':600})
    tab.set_content('<body style="background:#fffaf0"></body>')
    tab.evaluate("""() => {
      const attach=Element.prototype.attachShadow;
      Element.prototype.attachShadow=function(opts){return attach.call(this,{mode:'open'})};
      chrome.storage={local:{get:async v=>v},onChanged:{addListener:f=>window.change=f}};
    }""")
    tab.add_script_tag(path='extension/guide.js')
    face=tab.locator('canvas')
    assert face.count()==0
    tab.evaluate("change({guide:{newValue:true}},'local')")
    initial=face.screenshot(path='/tmp/guide.png')
    tab.mouse.move(30,30)
    tab.wait_for_timeout(350)
    assert face.screenshot()!=initial
    face.click()
    assert face.bounding_box()['x']<100
    tab.emulate_media(reduced_motion='reduce')
    still=face.screenshot()
    tab.mouse.move(760,30)
    tab.wait_for_timeout(300)
    assert still==face.screenshot()
    tab.evaluate("change({enabled:{newValue:false}},'local')")
    assert face.count()==0
    b.close()
