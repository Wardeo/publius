from pathlib import Path
from playwright.sync_api import sync_playwright
from chromium import executable

ext=Path(__file__).resolve().parents[1]/'extension'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=executable(pw))
    page=b.new_page()
    page.set_content((ext/'popup.html').read_text().split('<script')[0])
    page.evaluate("""() => {
      window.calls=0; window.access=false;
      chrome.storage={local:{get:async v=>v,set:async v=>window.saved=v}};
      chrome.tabs={query:async()=>[{id:7,url:'https://www.facebook.com/post?private=abc'}],
        sendMessage:async()=>({rows:[['cdn.example',4]],seconds:8})};
      chrome.permissions={contains:async()=>access,request:async()=>window.access=true,
        remove:async()=>{window.access=false;return true}};
      chrome.cookies={getAllCookieStores:async()=>[{id:'0',tabIds:[7]}],getAll:async opts=>{
        if(opts.url.includes('?')) throw Error();
        calls++;
        return ['xs','fr','_ga','unknown'].map(name=>({name,domain:'.facebook.com',session:true,
          get value(){throw Error('must never read values')}}));
      }};
    }""")
    page.add_script_tag(path=str(ext/'privacy.js'))
    page.click('#privacy summary')
    page.wait_for_selector('#activity strong',timeout=3000)
    assert page.evaluate('calls')==0
    page.click('#inspect')
    assert page.locator('#cookies article').count()==4
    for text in ['sign-in','ad delivery','Google Analytics','Unknown']:
        assert text in page.inner_text('#cookies')
    page.click('#forget')
    assert not page.evaluate('access') and page.inner_text('#cookies')==''
    page.check('#psychology')
    assert page.evaluate('saved.psychology')
    page.set_content('<p>Act now before it’s too late. Nobody really knows.</p>')
    page.evaluate("""() => {
      window.psychology=false;
      chrome.runtime={onMessage:{addListener:f=>window.notify=f},
        sendMessage:async m=>m.settings?{enabled:true,psychology}:null};
      const orig=Element.prototype.attachShadow;
      Element.prototype.attachShadow=function(){return orig.call(this,{mode:'open'})};
    }""")
    for script in ['settings.js','evidence.js','automatic.js','language.js','lens.js']:
        page.add_script_tag(path=str(ext/script))
    for enabled in [False,True,False]:
        page.evaluate('(flag)=>{psychology=flag;notify({settingsChanged:true},{});}',enabled)
        page.locator('body > p').hover()
        page.keyboard.press('Alt+Shift+p')
        panel=page.locator('section').inner_text(timeout=3000)
        for label in ['Fear appeal','Time pressure','Uncertainty']:
            assert (label in panel)==enabled
        page.keyboard.press('Escape')
    print('Permission gate, cookie value isolation, explanations, revocation and opt-in language checks passed')
    b.close()
