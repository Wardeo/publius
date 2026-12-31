# PUBLIUS 0.5 · Architecture

This is a development build of a Chromium Manifest V3 extension with an optional macOS helper. ADR-001 to ADR-008 were reconstructed from the code. The system boundaries in the diagrams are unchanged since 0.4. No Wardeo application server is required.

![System boundaries](diagrams/system.svg)

## Where to start reading

| Entry point | Responsibility |
|---|---|
| extension/manifest.json | Permissions, injected scripts in execution order, toolbar popup and background worker |
| settings.js | Ask the worker for this page's own settings. Pages cannot read extension storage |
| evidence.js, lens.js | Derive page claims and links, check three date patterns, show a closed shadow DOM card and restore page outlines |
| language.js, guide.js | Optional English phrase prompts and animated reading companion |
| automatic.js | Top-frame dwell and caption collection on approved HTTPS origins |
| worker.js | Message routing, comparison tabs, short-lived drafts, optional Wikipedia requests, quota and native calls |
| popup.html, popup.js | Preferences, site route selection and user-initiated visible-frame capture |
| privacy.js, resources.js | Popup cookie explanations and top-document resource counts |
| review.html, review.js, review.css | Prompt preview, local model, manual copy, direct providers and answer comparison |
| native/install.mjs | Per-user Mac registration scoped to one extension ID |
| native/host.mjs | One framed JSON request per process. Checks local authentication, removes provider capabilities and invokes the selected adapter |
| native/instructions.txt | Replaces the provider's coding-agent instructions during a review |

All JavaScript entries above except the native helper live in extension/. No bundler is required. Install locked SDK dependencies as described in [Mac setup](../MAC.md).

## Reading and comparison

After a short pointer dwell, the lens outlines a candidate element. The P seal opens a card. Displayed author, publication time and canonical URL come from untrusted markup. The visible host and media server may differ from the original publisher. Compare wording opens a destination tab and checks its initial visible text against up to 500 characters after normalization. The worker checks destination origin and a 30-second expiry. Redirects across origins, dynamic text and worker suspension can prevent results.

## Automatic review

![Automatic review](diagrams/review.svg)

The route is keyed by exact HTTPS origin. A page can influence its own text. The content script selects an English sentence after a pause or batches visible caption cues. The worker validates the sender, limits excerpt lengths and filters selected sensitive patterns. Before sharing, and again after any Wikipedia lookup, it asks the exact document that made the request whether the passage is still on screen. Any change of consent ends the request ([ADR-010](adr/ADR-010.md)). It admits one automatic request at a time and up to three attempts per rolling ten minutes per browser session. A busy worker can skip a request. The rate limit is separate from manual review.

If opted in, the first Wikipedia search excerpt adds context. Without it, the model is asked to suggest checks. Responses are associated with the original element and discarded on some navigation or media changes. Results are model interpretations. No general-purpose source validator runs here.

## Native interface

Chrome invokes org.wardeo.publius with a length-prefixed JSON message. The host reads a four-byte little-endian length, rejects frames over 64,000 bytes and accepts status or review for codex or copilot. A review supplies a nonempty string up to 12,000 UTF-16 code units. Replies carry text or error. The Codex path checks login status, reads the CLI's feature list, disables everything a text review does not need, passes the prompt through stdin and parses JSON events as they arrive. Any tool activity stops it ([ADR-009](adr/ADR-009.md)). Provider processes run as a group that ends on timeout or when Chrome disconnects. The Copilot SDK uses logged-in GitHub authentication and an empty tool list. The host creates a temporary working directory and performs cleanup on normal completion. An abrupt termination can interrupt cleanup.

## Media and privacy

![Data paths](diagrams/privacy.svg)

Caption review and visual sampling are separate paths. Three screenshots of the visible tab are sampled roughly one second apart and opened for local model analysis. Audio, off-screen footage and intervening frames are outside the sample. Cookie inspection, resource summaries and persuasion prompts do not feed the AI request builder directly. Visible text and screenshots can still contain personal information.

See [implementation status](STATUS.md), [threat model](THREAT-MODEL.md), [decisions](adr/INDEX.md), [privacy and risks](PRIVACY.md) and [verification plan](TESTING.md).
