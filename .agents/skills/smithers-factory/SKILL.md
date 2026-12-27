---
name: smithers-factory
description: Build, customize and verify the Smithers Smithers factory. Use for a local file-backed workflow runner with dependency scheduling, crash recovery and verified reuse. Select runnable and repository-wide profiles and author missing features.
metadata:
  version: "1.0.0"
---

Read [the author guide](../../../docs/author.md) and [the architecture map](../../../docs/architecture.md). Use Node 26.15.1 and Bun 1.4.5. Run `bun install --frozen-lockfile --ignore-scripts` then `bun run compile`. Start with products/default.json. For deterministic serial scheduling use products/serial.json.

Copy a profile before changing it and pass `--product products/NAME.json` to every command. Run `node factory.mjs plan` before authoring. Review the exact reads and outputs. Run `bun run test` and `node factory.mjs start` for both variants. Verify user-visible behavior and report the output directory, hits, misses, checks and gaps.

For a wider build choose products/repository.json. Use `build --interfaces` for the tested shared API only. Request independent tests first, then implementations, then integration. Follow the packet loop and review before execution. Validate replay at every journal boundary. Check authorization before dispatch, failure and restart equivalence, overlapping independent tasks, conflict rejection, provenance tampering, resource lifecycle and isolation before using a host. Never infer full parity from the recorded example or count a missing result as a pass.
