# PUBLIUS

Inspect a passage while you read. PUBLIUS keeps the page in view, names the available sources and gives you a way to check them. No trust score.

## Load in Chromium

1. Download and extract the repository. Open chrome://extensions and enable Developer mode.
2. Choose **Load unpacked** and select the **extension** directory containing manifest.json. Refresh any tabs already open.
3. Pause over text or media for about half a second. Move onto the P seal or press Alt + Shift + P. Press Escape or click outside to dismiss. The toolbar popup pauses inspection across tabs.

The basic extension requires no build, key or account. For automatic AI review, follow [Mac setup](MAC.md). Chrome on macOS uses Option + Shift + P.

## Automatic review on sites you select

Select one provider per HTTPS origin in the popup. That choice persists across pages and restarts. No request goes to another provider on failure. Use the separate review tab to compare models on the same text. Editing the evidence clears prior answers. Provider usage limits and retention policies apply.

After about 1.4 seconds of hovering over a passage, an English-language heuristic chooses the first likely checkable sentence (35–420 characters). Playing video can trigger review without hover via enabled HTML captions or YouTube’s visible caption container. Caption accumulation targets a sentence, 300 characters or 20 seconds. The card shows the most recent reviewed excerpt with playback time. Browser captions may be wrong. Video coverage is sampled. Requests may be skipped while busy. Embedded cross-origin players, hidden tabs, protected streams and custom players without exposed text may not work. No audio is recorded or transcribed.

Use **Capture 3 visible frames** on video, animated graphics or GIFs. This captures the entire visible tab three times about one second apart, including private details. Samples open in an extension tab. Their only analysis option is the local Chrome multimodal Prompt API on compatible devices. Close the review tab when done. These samples cannot establish whether footage is genuine, identify edits reliably or show everything between frames.

The toolbar shows … during an automatic review, AI on completion, or ! on a connection error. No external evidence is fetched for AI by default. The optional Wikipedia setting uses the first English search excerpt for comparison. A search result may be irrelevant. Without it the response identifies what to investigate. No automatic claim of verification is warranted.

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

By default hover runs locally. Settings persist locally including enabled origins and provider choices. The extension has no Wardeo telemetry or backend. On approved sites automatic mode sends excerpts and instructions through the Mac helper to the selected provider. Optional automatic research sends up to seven terms to Wikipedia and may add its first excerpt to the request. Filters skip some sensitive patterns but cannot ensure confidentiality. A malicious page can influence which content gets sent. Never enable on a site that mixes private and public data. The three-attempt limit spans all automatic reviews in a rolling ten-minute window within a browser session. This is not a billing cap. Manual actions are separate. Request timestamps use session storage. In-memory deduplication may reset when the browser suspends the worker. Disabling stops new submissions, but does not retract previous requests. A comparison opens the chosen URL normally and passes the excerpt in memory to the extension in the destination tab. The page itself can observe the highlight. The in-page panel is not a secure browser surface. Never enter secrets. Explicit searches send up to 160 characters and normal connection metadata to the chosen provider. Google queries appear in browser history. Media files are never automatically uploaded.

## Development

Run node tests/host.mjs for native framing and simulated Mac registration, node tests/automatic.cjs for routing, node tests/reference.cjs for date checks and node tests/worker.cjs for local message handling checks. Set LIVE=1 for a Wikipedia request using the public term Madison. Run python tests/browser.py with Playwright and /usr/bin/chromium installed. It serves a loopback fixture and injects the content scripts with simulated Chrome APIs. For release testing, additionally load unpacked, try the toolbar toggle, verify a linked quotation across tabs and test offline lookup failures.

## Optional reading guide

Enable Show animated reading guide in the popup. Click the guide to switch corners. He hides in fullscreen, respects reduced motion and never sends pointer positions off-device.

## Privacy and persuasion in 0.4

Open **Cookies & other hosts** in the toolbar popup. The top document’s Resource Timing buffer shows counts per other hostname on demand. The snapshot excludes paths, queries and payloads. Entries can be cached, belong to the same organization, or be missing because the buffer filled or was cleared. Counts do not establish ownership, data transfer volume, surveillance or benefit.

**Inspect cookies for this site** requests optional Chrome cookies permission and a site host grant. Chrome provides entire matching cookie objects, including values and HttpOnly cookies. PUBLIUS uses only names, domains, expiry and flags in the extension popup. It neither persists those results nor passes them to models. Permission persists until revoked. Subsequent panel openings can read matching cookies with existing permissions. Revoke cookie access removes the cookies permission globally. It does not clear cookies or all past host grants. Manage site permissions in Chrome. Cookie access is a separate user action from hover review.

This is a snapshot of cookies matching the current URL and browser store. Partitioned cookies, other paths and embedded services may be absent. A cookie may predate this visit. The explanation list uses common conventions, including Meta, Google Analytics and Cloudflare, with documentation links. Names may be reused. No cookie proves a particular use. Server-side processing, device fingerprinting and other storage require different evidence.

**Explain persuasive wording** is off by default. Hover over a passage and open the P seal to see matching English phrases and questions about fear, uncertainty, doubt, urgency, social proof, scarcity or forced choices. The rules run locally on the hover excerpt, independently of automatic AI settings. Quotation, satire, legitimate warnings and other context matter. There is no intent detector. These prompts do not cover sound, body language or editing.

Run python tests/privacy.py for the browser fixture with simulated extension permissions and cookie objects. Real Chrome permission prompts and site behavior still require installed testing.
