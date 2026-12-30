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
    chrome.runtime={sendMessage:async message=>message.lookup?[{title:'Reference',pageid:42,snippet:'Related article'}]:null};''')
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    for script in ['evidence.js','lens.js']:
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
    ctx.close()
