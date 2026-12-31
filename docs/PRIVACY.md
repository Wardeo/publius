# Information handling and review priorities

| Information | Where it travels | Lifetime and controls |
|---|---|---|
| Pointer position and guide motion | Local content script | Volatile, disabled by default for guide |
| Enabled sites, provider names and feature settings | chrome.storage.local, readable only by the extension's own pages and worker | Persists until changed or extension data cleared. Site approvals clear when native messaging permission is withdrawn |
| Automatic attempt timestamps | chrome.storage.session | Rolling window within browser session |
| Draft text or three screenshots | Worker memory to extension review page | One-use ID, worker expiry about 15 seconds. Close review tab to dismiss |
| Comparison text | Worker to matching new tab | 30-second eligibility, tab close or worker suspension can clear state |
| Automatic excerpts and answers | In-memory worker cache and page elements, selected provider | Cache eligibility ten minutes. Cleared on any consent change. Provider retention varies |
| Manual investigation | Wikipedia, Google Fact Check Explorer, clicked destinations, clipboard or selected AI | Depends on explicit action. Browser history and clipboard may persist |
| Cookies | Chrome provides complete matching cookie objects to the popup | UI uses metadata only. Access permissions can persist. Revoke in popup or Chrome |
| Other hosts | Page resource buffer to popup | Snapshot of counts by hostname, including possible cached resources |

## Before wider deployment

1. Treat website text, resource names, citations and model answers as untrusted. Use text rendering, validate links and test adversarial prompts. A page can imitate an overlay.
2. Restrict automatic use to public origins. An approved domain may contain private pages. Sensitive-pattern filtering is incomplete. Pausing cannot recall submitted excerpts.
3. Test Chrome permission withdrawal, host coverage, partitioned cookies and overlapping mandatory host grants. Verify no cookies or query strings enter logs or AI payloads.
4. Review native helper permissions and dependency integrity on the target Mac. A trusted local process still has user-level access. Audit provider logging, billing and applicable terms before wider release.
5. Check sensitive visible content before capture. Never infer intent from a cookie name, external host count or phrase match. No direct tracking, deception or media-authenticity verdict follows from those signals.

This document describes current behavior and outstanding review work. It is not an independent security audit or a published privacy policy.
