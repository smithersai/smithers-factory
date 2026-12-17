# Ui

Project workflow traces and safe interactive messages from core state. Preserve one view between chat and full screen.

[Upstream responsibility](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/ui)

Export create(dependencies) returning methods render, restore. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Verify keyboard navigation, maximize, reload, restored focus, failure drilldown and untrusted text rendering in an isolated browser. Import the public API from ../src/ui.mjs. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use JavaScript ESM on Node 24. Own src/ui.mjs. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
