# Verification and release checklist

Run from the project root with Node.js 24. Python browser fixtures use Playwright and a Linux Chromium executable at /usr/bin/chromium. For other platforms adjust the executable path in the fixtures.

```sh
node tests/reference.cjs
node tests/worker.cjs
node tests/automatic.cjs
node tests/host.mjs
python tests/browser.py
python tests/privacy.py
python tests/guide.py
```

The worker test defaults to a stub. LIVE=1 requests a public Wikipedia search. The host suite runs a local Codex status check and models the Mac registration path in a temporary home. It uses a simulated inference response. Browser fixtures inject scripts and emulate Chrome extension APIs. The guide fixture uses an open shadow root for inspection. The source and lockfile are included. Installed third-party modules are platform-specific and must be restored separately.

## Installed Mac acceptance checks

- Follow MAC.md. Confirm the extension ID matches the allowed native origin and that uninstall removes the registration.
- On a public article try “The U.S. Constitution was signed in 1788.” Confirm that the reference points to 1787. Check Escape, outlines and input exclusions.
- Compare a quotation across tabs. Try a redirect to a different origin. Only the expected origin may receive the draft.
- Check provider status, then use a non-sensitive example with explicit consent for plan usage. Verify the selected provider receives one request, with no automatic fallback.
- Enable one site and confirm other origins stay quiet. Exercise the three-attempt cap, pause and revocation. Inspect provider and Wikipedia network requests.
- Play captioned video and seek. Check timestamps, repeated captions, unavailable tracks and protected content. Test frame analysis separately on compatible hardware.
- Check cookie permission denial, grant and removal. Verify values never appear in the popup. Enable persuasive wording and test quotes and genuine warnings.
- Check the guide with reduced motion and fullscreen. Verify the popup, overlay and review page with keyboard navigation.

## Unresolved release gates

Live Mac end-to-end inference, real Chrome permission behavior, provider eligibility, model availability, production security review and distribution remain open. No Chrome Web Store release or GitHub publication is included. The intended remote is https://github.com/Wardeo/publius.git. Verify ownership and permissions before publishing. No project license has been selected.
