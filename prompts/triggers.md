# Triggers

Map durable event identities to workflow launches without duplicate side effects.

[Upstream responsibility](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/agent/triggers)

Export create(dependencies) returning methods register, dispatch. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Deliver an event twice, restart at acknowledgment and confirm one run. Reject invalid or expired events using fake local clocks. Import the public API from ../src/triggers.mjs. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use JavaScript ESM on Node 24. Own src/triggers.mjs. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
