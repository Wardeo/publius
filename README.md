# PUBLIUS

Inspect a passage while you read. PUBLIUS keeps the page in view, names the available sources and gives you a way to check them. No trust score.

## Load in Chromium

1. Download and extract the repository. Open chrome://extensions and enable Developer mode.
2. Choose **Load unpacked** and select the **extension** directory containing manifest.json. Refresh any tabs already open.
3. Pause over text or media for about half a second. Move onto the P seal or press Alt + Shift + P. Press Escape or click outside to dismiss. The toolbar popup pauses inspection across tabs.

No build, API key, account or paid service is required.

## What the evidence means

- Page hostname and media delivery host show where content was served. Author, date and canonical link come from page markup. Any of those declarations can mislead. A CDN may have no connection to the original creator.
- Nearby links are leads. **Compare wording** opens one and looks for the first 500 characters of the selected passage in the visible page on load. It ignores whitespace, case and typographic quotes. A match might be copying, quotation or rebuttal. A miss could be a paraphrase, delayed rendering or paywall. Cross-origin redirects, restricted pages and navigations over 30 seconds can prevent a result.
- A small offline demonstration compares standalone US Constitution signing, Declaration adoption and Bill of Rights ratification date statements against linked US National Archives references. Try “The U.S. Constitution was signed in 1788.” Dates are bundled snapshots. Other claims require investigation.
- Edit the search terms before using **Search Wikipedia**. Three English Wikipedia excerpts appear in the card. Follow their references, look for primary documents, and check whether sources are independent. Google Fact Check Explorer opens a separate search.
- Disclosure wording is a clue, including when negated or quoted. PUBLIUS cannot classify human authorship, forgery or AI generation from appearance. For media, use the link to Content Credentials to inspect a file separately. Credentials can document edits and attribution without establishing factual accuracy.

## Method

The prohibition on false witness (Exodus 20:16) calls for precise attribution. The Sermon on the Mount (Matthew 7:1–5) calls for consistent scrutiny and humility. Madison’s discussion of faction in Federalist No. 10 prompts us to look for independent evidence. These commitments govern the method. No viewpoint, religion, publisher or political affiliation determines the result.

## Privacy and limits

The Manifest V3 content script runs on ordinary HTTP and HTTPS pages and frames, including private sites if allowed. Limit access in Chromium’s extension settings as needed. Browser pages, protected stores, PDF viewers, closed shadow trees and text inside images are outside normal inspection. No OCR or audio transcription. Form controls and editable targets are skipped, but surrounding pages can contain sensitive material.

Hover runs locally. Only the enabled preference persists in extension storage. No telemetry. A comparison opens the chosen URL normally and passes the excerpt in memory to the extension in the destination tab. The page itself can observe the highlight. The in-page panel is not a secure browser surface. Never enter secrets. Explicit searches send up to 160 characters and normal connection metadata to the chosen provider. Google queries appear in browser history. Media files are never automatically uploaded.

## Development

Run node tests/worker.cjs for local message handling checks. Set LIVE=1 for a Wikipedia request using the public term Madison. Run python tests/browser.py with Playwright and /usr/bin/chromium installed. It serves a loopback fixture and injects the content scripts with simulated Chrome APIs. For release testing, additionally load unpacked, try the toolbar toggle, verify a linked quotation across tabs and test offline lookup failures.
