# Implementation status

Updated December 31, 2026 for version 0.5. This is a development build and is not ready for general release.

| Capability | State |
|---|---|
| Hover inspection, page claims, nearby links, wording comparison | Working |
| Automatic review through Codex | Working. One genuine review completed on a Mac through the helper |
| Automatic review through Copilot | Sign-in check works and the tool list is empty. No genuine review has been run |
| Caption review | Working against fixtures. Not tested on live video |
| Three-frame capture | Working in Chromium. On-device image analysis not tested on real hardware |
| Gemini Nano text review | Written, tested only against a stand-in |
| Cookies and other hosts | Working against fixtures. Chrome's permission prompts not tested |
| Persuasive wording prompts | Working. English phrase rules only |
| Reading companion | Working |
| Primary-source discovery | Three built-in dates and Wikipedia search only |
| Citation and quotation validation | Wording comparison only |
| Content Credentials (C2PA) | Link to an external inspector only |
| Audio transcription, OCR, context reuse detection | Not started |
| Fingerprinting and consent-interface indicators | Not started |
| Claude, Grok, Gemini hosted and local engines | Manual copy only |
| Signed distribution, Chrome Web Store release | Not started |

## Next, in order

1. Capture what Copilot sends besides the prompt, then run one genuine review.
2. Test Chrome's permission prompts, withdrawal and cookie access by hand in an installed copy.
3. Read Content Credentials locally and report a missing credential as unknown, never as evidence of fabrication.
4. Retrieve and quote primary sources, with links to the exact passage.
