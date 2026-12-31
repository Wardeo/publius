# Verification and release checklist

Run everything at once from the project root. This needs Node.js 24 and Python with Playwright 1.66 or later.

```sh
tests/all.sh
```

Set PUBLIUS_CHROMIUM to a Chromium or Chrome for Testing executable if Playwright's own browser is not installed. Regular Chrome no longer loads unpacked extensions from the command line. Set PYTHON to choose an interpreter and LIVE=1 to include one public Wikipedia search.

| Suite | What is real | What is simulated |
|---|---|---|
| extension.py | Chromium, the extension, its worker, toolbar popup, installer, native registration and helper status | Permission prompts, provider answers, websites |
| codex-surface.mjs | The installed Codex CLI with the helper's exact restrictions | The model service. No account or plan usage |
| host.mjs | Process control, message framing, installer files | Codex CLI, Mac home folder |
| worker.cjs, automatic.cjs | Worker logic | Every Chrome API |
| browser.py, privacy.py, guide.py | Page scripts in Chromium | Every Chrome API |
| reference.cjs | Date checks and sentence splitting | |

codex-surface.mjs reports NOT RUN without the CLI. The suites never request a review from a real account.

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

One genuine Codex review has completed through the helper on a Mac. Copilot inference, real Chrome permission prompts, provider eligibility, model availability, independent security review and distribution remain open. No Chrome Web Store release is included. The intended remote is https://github.com/Wardeo/publius.git. Verify ownership and permissions before publishing. The project license is in LICENSE.md.
