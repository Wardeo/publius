from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory

class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html")
        self.end_headers()
        self.wfile.write(b"""<meta name="author" content="Test desk">
        <p style="margin:100px">The U.S. Constitution was signed in 1788.</p>
        <p>Here is a passage linked to <a href="/source">another page</a>.</p>
        <textarea>private</textarea>""")

server = ThreadingHTTPServer(('127.0.0.1',0),Page)
Thread(target=server.serve_forever,daemon=True).start()
ext = Path(__file__).resolve().parents[1]/'extension'
with TemporaryDirectory() as profile, sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(profile, executable_path='/usr/bin/chromium')
    page = ctx.pages[0]
    page.add_init_script('''window.chrome = window.chrome || {};
    chrome.storage={local:{get:async defaults=>defaults},onChanged:{addListener(){}}};
    chrome.runtime=chrome.runtime||{sendMessage:async message=>message.lookup?[{title:'Reference',pageid:42,snippet:'Related article'}]:null};''')
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    for script in ['evidence.js','automatic.js','language.js','lens.js']:
        page.add_script_tag(path=str(ext/script))
    def read(tab):
        c = ctx.new_cdp_session(tab)
        c.send('DOM.enable')
        nodes = c.send('DOM.getFlattenedDocument',{'depth':-1,'pierce':True})['nodes']
        c.detach()
        return " ".join(n["nodeValue"] for n in nodes if n["nodeName"] == "#text")
    page.wait_for_timeout(450)
    page.locator('p').first.hover()
    page.wait_for_timeout(650)
    assert 'solid' in page.locator('p').first.get_attribute('style')
    box=page.locator('p').first.bounding_box()
    page.mouse.move(box['x']+box['width']/2+20,box['y']+box['height']/2)
    assert 'Date differs' in read(page)
    page.keyboard.press('Escape')
    page.locator('p').first.hover()
    page.keyboard.press('Alt+Shift+p')
    assert 'Date differs' in read(page)
    page.keyboard.press('Escape')
    assert 'solid' not in page.locator('p').first.get_attribute('style')
    page.locator('textarea').hover()
    page.wait_for_timeout(550)
    assert not page.locator('textarea').get_attribute('style')
    page.route('https://news.example/**',lambda route:route.fulfill(content_type='text/html',body="""
      <p>The Constitution of the United States was signed in 1788.</p>
      <video width="500" height="300"></video>"""))
    page.goto('https://news.example/article')
    page.evaluate("""() => {
      window.requests=[];
      chrome.storage.local.get=async defaults=>({...defaults,sites:{[location.origin]:'codex'}});
      chrome.runtime.sendMessage=async m=>{
        if (m.auto) {requests.push(m.excerpt);return {provider:'Codex',text:'unverified'};}
      };
    }""")
    for script in ['evidence.js','automatic.js','language.js','lens.js']:
        page.add_script_tag(path=str(ext/script))
    page.locator('p').hover()
    page.wait_for_function('requests.length===1',timeout=4000)
    page.evaluate("""() => {
      const v=document.querySelector('video');
      const cue=new VTTCue(0,4,'The annual rainfall was higher than in any previous year.');
      Object.defineProperties(v,{paused:{value:false},textTracks:{value:[
        {mode:'showing',kind:'captions',activeCues:[cue]}]}});
      v.dispatchEvent(new Event('timeupdate'));
      v.dispatchEvent(new Event('timeupdate'));
    }""")
    assert len(page.evaluate('requests'))==2
    page.locator('video').hover()
    page.wait_for_timeout(600)
    page.keyboard.press('Alt+Shift+p')
    assert 'captions' in read(page)
    page.route('https://www.youtube.com/**',lambda r:r.fulfill(content_type='text/html',body="""
        <div class="html5-video-player"><video width="500" height="300"></video>
        <div class="ytp-caption-window-container">The annual rainfall was higher than in any previous year.</div></div>"""))
    page.goto('https://www.youtube.com/watch?v=fixture')
    page.evaluate("""() => {
      window.requests=[];
      chrome.storage.local.get=async defaults=>({...defaults,sites:{[location.origin]:'codex'}});
      chrome.runtime.sendMessage=async m=>{requests.push(m.excerpt);return {text:'sample'}};
    }""")
    for script in ['evidence.js','automatic.js']:
        page.add_script_tag(path=str(ext/script))
    page.evaluate("""() => {
      const v=document.querySelector('video');
      Object.defineProperty(v,'paused',{value:false});
      v.dispatchEvent(new Event('timeupdate'));
    }""")
    assert len(page.evaluate('requests'))==1
    page.route('https://review.example/**',lambda route:route.fulfill(path=ext/route.request.url.split('?')[0].split('/')[-1]))
    page.goto('https://review.example/review.html')
    page.locator('#claim').fill('Is the claim supported?')
    page.evaluate("""() => {
      chrome.permissions={request:async()=>true};
      chrome.runtime.sendNativeMessage=async (_,m)=>({text:m.provider+' result'});
    }""")
    for provider in ['codex','copilot']:
        page.select_option('#provider',provider)
        page.click('#run')
        page.wait_for_selector('#output p')
    assert page.locator('#output p').count()==2
    page.locator('#evidence').fill('Updated evidence')
    assert page.locator('#output p').count()==0
    print('Hover, timed caption, duplicate cue, provider comparison and reset passed')
    page.add_init_script("""const pixel=document.createElement('canvas').toDataURL();
      window.chrome=window.chrome||{}; chrome.runtime=chrome.runtime||{}; chrome.runtime.sendMessage=async ()=>({image:[pixel,pixel,pixel]});
      window.confirm=()=>true;
      window.LanguageModel={availability:async()=>'available',create:async()=>({
        prompt:async input=>'Images '+input[0].content.filter(i=>i.type==='image').length,destroy(){} })};
    """)
    page.goto('https://review.example/review.html?test#frame')
    page.locator('#describe').click(timeout=2500)
    assert page.inner_text('#visual')=='Images 3'
    print('YouTube overlay fixture and three-frame model interface passed')
    ctx.close()
