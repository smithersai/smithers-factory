# Sync

Synchronize versioned local records through a host with per-replica cursors and private records.

[Upstream responsibility](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/sync)

Export create(dependencies) returning methods push, pull. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Disconnect two clients, make concurrent edits and reconnect in both orders. Verify convergence and no sync of private data. Import the public API from ../src/sync.mjs. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use JavaScript ESM on Node 24. Own src/sync.mjs. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
