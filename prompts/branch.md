# Branch

Represent independent workspace changes, declared file ownership, merge conflict and rebase lineage.

[Upstream responsibility](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/jj)

Export create(dependencies) returning methods fork, merge, rebase. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Merge disjoint edits and reject a shared-file conflict. On rebase invalidate changed descendants and preserve completed external receipts. Import the public API from ../src/branch.mjs. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use JavaScript ESM on Node 24. Own src/branch.mjs. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
