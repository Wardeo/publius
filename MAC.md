# PUBLIUS 0.5 · Chrome on macOS

This is an unpacked development build. Keep the extracted folder in a stable, trusted location. No Wardeo login or API key is needed.

1. In Chrome open chrome://extensions, enable Developer mode, choose Load unpacked, and select **extension** inside this folder. Pin PUBLIUS and reload existing pages.
2. For hosted AI, install [Node.js 24](https://nodejs.org/) and one or both provider applications. Use [Codex](https://developers.openai.com/codex/auth) with ChatGPT sign-in via `codex login`, or [GitHub Copilot CLI](https://github.com/github/copilot-cli) via `copilot login`. Sign in directly with the provider. PUBLIUS has no login form. The CLI must be available beside Node, in a standard Homebrew location, or in ~/.local/bin.
3. Open PUBLIUS → AI connections & review. Pick ChatGPT or Copilot. Expand **Set up local connections**. In Terminal type `cd `, drag the extracted folder into Terminal, and press Return. Run the setup command shown in the extension. It installs the locked Copilot SDK and registers the helper for this extension ID. For Codex alone you can skip npm ci and run just the node command.
4. Click **Check local connection**, grant Chrome’s native messaging permission and verify sign-in. This checks authentication, not plan entitlement. Try one non-sensitive passage first. Provider charges, quotas and terms apply. No automatic fallback to a second account.
5. On a public HTTPS page choose the provider under Automatic review. This persists for the exact site, including future pages with private content on the same origin. Optional Wikipedia context also persists per site. Leave it off for provider-only review. Select Off to remove an automatic route. The top checkbox pauses all sites.

## How to try video

Turn captions on in the player, play a public video and leave the tab visible. Hover over the video for the latest timestamped excerpt. For animation or visual context, open the popup and capture three frames while the video plays. Keep the popup open until the review tab appears. Frame analysis requires a compatible [Chrome Prompt API](https://developer.chrome.com/docs/ai/prompt-api) installation and may require a multi-GB model download.

## Local helper

Chrome launches the helper through [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging). No listening port or background daemon. The helper passes prompts over stdin to ephemeral Codex CLI sessions with every optional capability switched off, or to the [Copilot SDK](https://github.com/microsoft/copilot-sdk) using logged-in GitHub authentication and an empty tool list. CLI and SDK processes may use their own settings, auth stores and logging. Only use trusted installations. PUBLIUS does not copy authentication files. One Codex review has been completed on a Mac with a ChatGPT plan. The Copilot route has only had its sign-in checked. If a Codex update changes its settings, reviews stop with an error until the helper is updated. Sign-in checks may succeed even if the installed CLI lacks a required feature. No Claude subscription tokens are supported. Copy the prompt manually for other apps.

To remove the helper run `node native/install.mjs EXTENSION_ID --remove` from this folder, replacing EXTENSION_ID with the value from chrome://extensions. Then remove the extension. Reinstall if you move the folder or change Node versions, including Homebrew upgrades. The installer refuses to register files that other accounts on the Mac can change. Registration is user-level in ~/Library/Application Support/Google/Chrome/NativeMessagingHosts/.

For the new controls, open the pinned extension and select **Cookies & other hosts**. Cookie inspection requires a separate permission. Enable **Explain persuasive wording** to add reading prompts to hover cards. To try it, hover over “Act now before it’s too late.” For upgrades, keep the same folder path and reload the extension and browser tabs to preserve the extension ID.
