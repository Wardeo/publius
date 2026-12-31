"""Load the real extension in a throwaway Chromium profile with a real native messaging registration.

Differences from an installed copy: Chrome's permission prompts cannot be clicked by automation, so the
test copy of the manifest grants nativeMessaging and page access up front. Provider answers come from a
stand-in helper unless noted. Name a part (review, late or capture) to run it alone. Set LIVE=1 to include one public Wikipedia search.
"""
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright
from chromium import executable

ROOT = Path(__file__).resolve().parents[1]
CLAIM = 'The U.S. Constitution was signed in 1788.'
STAND_IN = '''#!%s
import json,struct,sys,time
from pathlib import Path
here=Path(%r)
size=struct.unpack('<I',sys.stdin.buffer.read(4))[0]
request=json.loads(sys.stdin.buffer.read(size))
with open(here/'log','a') as f: f.write(json.dumps(request)+'\\n')
time.sleep(float((here/'delay').read_text()))
body=json.dumps({'text':'STAND-IN ANSWER','source':{'title':'FORGED','pageid':1}}).encode()
sys.stdout.buffer.write(struct.pack('<I',len(body))+body)
'''
PAGES = {
    '/story': f'<p id="claim">{CLAIM}</p>',
    '/login': f'<p id="claim">{CLAIM}</p><input type="password" autocomplete="current-password">',
    '/hidden-login': f'<p id="claim">{CLAIM}</p><div style="display:none"><input type="password"></div>',
    '/card-frame': f'<p id="claim">{CLAIM}</p><iframe src="https://other.example/card" width="300" height="60"></iframe>',
    '/card': '<input autocomplete="cc-number">',
    '/component': f'''<p id="claim">{CLAIM}</p><x-login></x-login><script>customElements.define('x-login',
        class extends HTMLElement{{connectedCallback(){{this.attachShadow({{mode:'closed'}}).innerHTML='<input type="password">'}}}})</script>''',
    '/webform': f'<form><p id="claim">{CLAIM}</p><button>Go</button></form>',
    '/editor': f'''<div id="nested"><div contenteditable>{CLAIM}</div></div><br>
        <div id="design">{CLAIM}</div><x-editor id="shadow">{CLAIM}</x-editor>
        <script>customElements.define('x-editor',class extends HTMLElement{{connectedCallback(){{
        this.attachShadow({{mode:'open'}}).innerHTML='<div role="textbox" style="height:60px"><slot></slot></div>'}}}})</script>''',
}


def main(part):
    checks = []

    def check(name, passed):
        checks.append((name, bool(passed)))
        print('PASS' if passed else 'FAIL', '·', name)

    with TemporaryDirectory() as temp, sync_playwright() as pw:
        home = Path(temp)
        profile = home/'Library/Application Support/Google/Chrome'
        copy = home/'extension'
        shutil.copytree(ROOT/'extension', copy)
        manifest = json.loads((copy/'manifest.json').read_text())
        manifest['permissions'].append('nativeMessaging')
        manifest['optional_permissions'].remove('nativeMessaging')
        # A toolbar click grants activeTab. Automation needs a standing grant to capture instead.
        manifest['host_permissions'] = ['<all_urls>'] if part == 'capture' else ['https://news.example/*']
        (copy/'manifest.json').write_text(json.dumps(manifest))
        # Automation cannot reach the toolbar popup directly. This test-only script presses its button.
        (copy/'probe.js').write_text('''chrome.runtime.onMessage.addListener((message,sender,reply)=>{
          const button=document.querySelector('#capture');
          if (message.probe==='press') button.click();
          if (message.probe) reply(button.textContent);
        });''')
        with (copy/'popup.html').open('a') as page:
            page.write('<script src="probe.js"></script>')
        ctx = pw.chromium.launch_persistent_context(
            str(profile), executable_path=executable(pw), headless=False,
            args=['--headless=new', f'--disable-extensions-except={copy}', f'--load-extension={copy}'])
        worker = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker')
        ident = worker.url.split('/')[2]
        base = f'chrome-extension://{ident}/'

        def serve(route):
            path = '/'+route.request.url.split('/', 3)[3]
            route.fulfill(content_type='text/html', body='<!doctype html><title>t</title>'+PAGES.get(path, 'none'))
        for host in ('news', 'other'):
            ctx.route(f'https://{host}.example/**', serve)

        def isolated(page, expression):
            """Evaluate inside the extension's own content script world."""
            session, worlds = ctx.new_cdp_session(page), []
            session.on('Runtime.executionContextCreated', lambda e: worlds.append(e['context']))
            session.send('Runtime.enable')
            world = next(w for w in worlds if ident in w.get('origin', ''))
            answer = session.send('Runtime.evaluate', {
                'expression': expression, 'contextId': world['id'], 'awaitPromise': True, 'returnByValue': True})
            session.detach()
            return answer['result'].get('value')

        def shown(page):
            session = ctx.new_cdp_session(page)
            session.send('DOM.enable')
            nodes = session.send('DOM.getFlattenedDocument', {'depth': -1, 'pierce': True})['nodes']
            session.detach()
            return ' '.join(n['nodeValue'] for n in nodes if n['nodeName'] == '#text')

        def review_part():
            # Installer, Chrome registration and the real helper.
            def install(*flags):
                return subprocess.run(['node', str(ROOT/'native/install.mjs'), ident, *flags],
                                      env={**os.environ, 'HOME': temp}, capture_output=True, text=True)
            popup = ctx.new_page()
            popup.goto(base+'popup.html')
            ask = """provider=>chrome.runtime.sendNativeMessage('org.wardeo.publius',{action:'status',provider})
                .then(r=>r,e=>({missing:e.message}))"""
            check('helper is unreachable before registration', 'missing' in popup.evaluate(ask, 'codex'))
            result = install()
            assert result.returncode == 0, result.stderr
            status = popup.evaluate(ask, 'codex')
            check('Chrome starts the real helper through the real registration', 'text' in status or 'error' in status)
            print('     helper says:', status)

            # From here a stand-in answers, so no account is used.
            folder = profile/'NativeMessagingHosts'
            launcher, log = folder/'org.wardeo.publius', home/'log'
            launcher.write_text(STAND_IN % (sys.executable, temp))
            (home/'delay').write_text('0')
            requests = lambda: log.read_text().splitlines() if log.exists() else []

            def store(values):
                worker.evaluate('v=>chrome.storage.local.set(v)', values)
                time.sleep(.3)

            def fresh():
                worker.evaluate("()=>{recent.clear();return chrome.storage.session.clear();}")
                log.unlink(missing_ok=True)

            def hover(page, selector='#claim', wait=2.2):
                page.bring_to_front()
                page.mouse.move(1, 600)
                page.locator(selector).hover()
                time.sleep(wait)

            store({'sites': {'https://news.example': 'codex', 'https://private-list.example': 'copilot'}})
            page = ctx.new_page()
            page.goto('https://news.example/story')
            time.sleep(.4)
            if part == 'review':
                leak = isolated(page, "chrome.storage.local.get().then(v=>JSON.stringify(v),e=>'denied')")
                check('content scripts cannot read the approved site list', leak == 'denied')
                check('content scripts cannot approve a site', isolated(
                    page, "chrome.storage.local.set({sites:{}}).then(()=>'written',()=>'denied')") == 'denied')

                hover(page)
                page.keyboard.press('Alt+Shift+p')
                time.sleep(.2)
                text = shown(page)
                check('an approved page gets one review', len(requests()) == 1 and 'STAND-IN ANSWER' in text)
                check('extra fields from the helper are ignored', 'FORGED' not in text)
                check('the request carries no address', requests() and 'news.example' not in requests()[0])

                fresh()
                page.goto('https://other.example/story')
                hover(page)
                check('an unapproved origin stays quiet', not requests())
                for name, path in (('visible password field', '/login'), ('card field in another site\'s frame', '/card-frame'),
                                   ('password field in a closed component', '/component')):
                    page.goto('https://news.example'+path)
                    time.sleep(.3)
                    hover(page)
                    check(f'a page with a {name} stays quiet', not requests())
                page.goto('https://news.example/webform')
                hover(page)
                check('a page wrapped in a form still works', len(requests()) == 1)
                fresh()
                page.goto('https://news.example/hidden-login')
                hover(page)
                check('a hidden sign-in form does not block review', len(requests()) == 1)

                fresh()
                page.goto('https://news.example/editor')
                for name in ('nested', 'shadow'):
                    hover(page, '#'+name)
                    check(f'{name} editor is not highlighted', not page.locator('#'+name).get_attribute('style'))
                page.evaluate("document.designMode='on'")
                hover(page, '#design')
                check('designMode page is not highlighted', not page.locator('#design').get_attribute('style'))
                check('editors are never sent', not requests())

            if part == 'late':
                # Slow answers must not outlive the document, the address or the consent.
                (home/'delay').write_text('2')
                for name, act in (
                        ('navigation', lambda: page.goto('https://news.example/story?next')),
                        ('in-page address change', lambda: page.evaluate("history.pushState({},'','/story?spa')")),
                        ('switching the site off and on', lambda: (
                            store({'sites': {}}), store({'sites': {'https://news.example': 'codex'}}))),
                        ('pausing PUBLIUS', lambda: store({'enabled': False}))):
                    fresh()
                    store({'enabled': True, 'sites': {'https://news.example': 'codex'}})
                    page.goto('https://news.example/story')
                    hover(page, wait=1.9)
                    started = len(requests()) == 1
                    act()
                    time.sleep(2.2)
                    if name != 'navigation':
                        hover(page, wait=.7)
                    page.keyboard.press('Alt+Shift+p')
                    time.sleep(.2)
                    check(f'{name} discards a late answer', started and 'STAND-IN ANSWER' not in shown(page))
                    page.keyboard.press('Escape')
                store({'enabled': True})
                (home/'delay').write_text('0')

            page = ctx.new_page()
            page.goto(base+'review.html')
            blocked = page.evaluate("fetch('https://news.example/story').then(()=>'sent',()=>'blocked')")
            check('extension pages cannot contact arbitrary hosts', blocked == 'blocked')
            if os.environ.get('LIVE'):
                rows = worker.evaluate("search('Madison')")
                check('live Wikipedia search works without a host permission', len(rows) == 3 and rows[0]['title'])
            else:
                print('NOT RUN · live Wikipedia search (set LIVE=1)')

            assert install('--remove').returncode == 0
            check('removal deletes the registration', not list(folder.iterdir()))
            check('helper is unreachable after removal', 'missing' in page.evaluate(ask, 'codex'))

        def capture_part():
            page = ctx.new_page()

            def capture(path, during=None):
                page.goto('https://news.example'+path)
                page.bring_to_front()
                time.sleep(.4)
                probe = "probe=>chrome.runtime.sendMessage({probe}).catch(()=>'closed')"
                worker.evaluate('chrome.action.openPopup()')
                for _ in range(30):
                    if worker.evaluate(probe, 'read').startswith('Capture 3'):
                        break
                    time.sleep(.1)
                worker.evaluate(probe, 'press')
                if during:
                    time.sleep(.5)
                    during()
                message = ''
                for _ in range(40):
                    time.sleep(.15)
                    review = next((p for p in ctx.pages if '/review.html#' in p.url), None)
                    if review:
                        review.wait_for_selector('#shots img', timeout=4000)
                        count = review.locator('#shots img').count()
                        review.close()
                        return count, 'opened'
                    message = worker.evaluate(probe, 'read')
                    if message != 'closed' and not message.startswith('Captur'):  # Opening the review tab closes the popup.
                        break
                return 0, message
            for name, path, during, wanted in (
                    ('three frames reach the local review page', '/story', None, (3, 'opened')),
                    ('capture refuses a visible password field', '/login', None, (0, 'sign-in')),
                    ('capture refuses a card field in an embedded frame', '/card-frame', None, (0, 'sign-in')),
                ('reloading during capture discards the frames', '/story', lambda: page.evaluate('location.reload()'), (0, 'page'))):
                count, message = capture(path, during)
                check(name, count == wanted[0] and wanted[1] in message)
                if count != wanted[0]:
                    print('     popup says:', message)
                page.close()
                page = ctx.new_page()

        {'review': review_part, 'late': review_part, 'capture': capture_part}[part]()
        ctx.close()
    failed = [name for name, passed in checks if not passed]
    print(f'{len(checks)-len(failed)} of {len(checks)} installed-extension {part} checks passed')
    return not failed


if __name__ == '__main__':
    results = [main(part) for part in sys.argv[1:] or ('review', 'late', 'capture')]
    sys.exit(not all(results))
