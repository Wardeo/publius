# PUBLIUS · Developer handoff

Version 0.5.0 • macOS and Chrome development build

1. [Install on a Mac](MAC.md) or [read the user guide](README.md).
2. [Explore the architecture](docs/ARCHITECTURE.md) and [decision records](docs/adr/INDEX.md).
3. [See what works today](docs/STATUS.md), [the threat model](docs/THREAT-MODEL.md), [data handling](docs/PRIVACY.md) and [run acceptance checks](docs/TESTING.md).
4. Open docs/guide-preview.html in a browser to try the companion offline.

The extension/ directory is the unpacked Chrome extension. The native/ directory contains the optional Mac installer, host and locked npm dependencies. The tests/ directory includes browser fixtures and Node tests. All diagrams in docs/diagrams/ have PNG, SVG and editable Graphviz DOT versions. Gold nodes represent provider services outside the local application.

Restore platform-specific packages with the commands in MAC.md. Keep this folder in a stable location after registering the helper. The Git history is in the hidden .git directory. Run git log --oneline to inspect it. There is no need to sign in to Wardeo to inspect the code.

The research backlog includes broader primary-source retrieval, systematic citation checking, C2PA credential verification, transcription and cross-provider reconciliation. These are proposals, not implemented capabilities.
