# Flow

Expose typed actions and flows with explicit payloads, errors, captures and nested calls.

[Upstream responsibility](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/flow)

Export create(dependencies) returning methods declare, call. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Exercise fan-out, conditional paths, dynamic fan-in, a recursive cycle and a payload schema error. Compare the inspected graph with actual order. Import the public API from ../src/flow.mjs. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use JavaScript ESM on Node 24. Own src/flow.mjs. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
