# Threat model

Covers version 0.5. This is the project's own analysis, not an independent audit.

## Who is trusted

| Party | Assumption |
|---|---|
| Web page | Hostile. Controls its text, captions, links, metadata and layout |
| Page process | May be compromised. Can send any message our content script could send |
| Model output | Hostile. May repeat instructions planted in the page |
| Wikipedia results | Untrusted text |
| Codex CLI, Copilot SDK, Node.js | Trusted code with too many abilities. Restricted to text |
| Other programs running as the same Mac user | Trusted. They can already act as the user |

## Threats and controls

| Threat | Control | Evidence |
|---|---|---|
| Injected text makes the model read files, use tools or start agents | Every reported CLI feature disabled, unknown settings rejected, tool activity ends the request | codex-surface.mjs runs the real CLI |
| Provider receives personal context | Skills, environment, project files and personal instructions excluded | codex-surface.mjs |
| Copilot offers a tool despite its options | Tool list must be empty before sending. Tool or permission events end the request | Listed live from SDK 2.0.16 without a prompt. Not in the automated suites |
| Work continues after a timeout or cancellation | Process group stopped | host.mjs |
| Page learns or changes approved sites | Storage restricted to trusted contexts | extension.py in Chromium |
| Text shared after navigation or withdrawal | Document-bound check before sharing, consent counter | automatic.cjs, extension.py |
| Late answer shown on the wrong page | Request identity, address, media and passage checked again | extension.py |
| Editable or sign-in content sent | Editor, shadow editor and visible private field exclusions across frames and components, pattern filter in the worker | extension.py, automatic.cjs |
| Capture straddles a navigation | Same document confirmed before and after each frame | extension.py in the toolbar popup |
| One message type used by the wrong sender | Each message accepted from one kind of page | worker.cjs |
| Chrome cannot isolate storage | Automatic review stays off | worker.cjs |
| Tab or lookup flooding | Per-minute limits in the worker | worker.cjs |
| Data sent from an extension page | Content security policy permits Wikipedia only | extension.py |
| Helper replaced by another account | Ownership and mode checks, atomic registration files | host.mjs |

## Accepted or open risks

- A page can show one thing and place another in the passage under the pointer. The review page previews manual text. Automatic review does not.
- Pattern filters cannot recognize all private text. Approve public sites only.
- A page can notice the outline and card, and can imitate them. The card is not a secure surface.
- A compromised page process can use the three automatic reviews allowed every ten minutes for text of its choice on an approved site.
- Anyone who can change the extracted folder as this user controls the helper. Signed distribution is not built.
- Copilot's own instructions and context have not been captured as they have for Codex. Its tool list is confirmed empty before each request.
- Provider retention, logging and billing follow the provider's terms.
