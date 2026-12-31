from pathlib import Path
from playwright.sync_api import sync_playwright
from chromium import executable
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=executable(p))
    tab=b.new_page(viewport={'width':800,'height':600})
    tab.set_content('<body style="background:#fffaf0"></body>')
    tab.evaluate("""() => {
      const attach=Element.prototype.attachShadow;
      Element.prototype.attachShadow=function(opts){return attach.call(this,{mode:'open'})};
      window.prefs={enabled:true,guide:false};
      chrome.runtime={sendMessage:async()=>prefs,onMessage:{addListener:f=>window.change=next=>{Object.assign(prefs,next);f({settingsChanged:true},{});}}};
    }""")
    for script in ['settings.js','guide.js']:
        tab.add_script_tag(path='extension/'+script)
    face=tab.locator('canvas')
    assert face.count()==0
    tab.evaluate("change({guide:true})")
    initial=face.screenshot()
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
    tab.evaluate("change({enabled:false})")
    face.wait_for(state='detached')
    b.close()
