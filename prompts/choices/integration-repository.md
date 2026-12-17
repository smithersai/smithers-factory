## Wire the repository

Keep all smoke-profile behavior in place.  Compose the supplied modules into one usable product, explicitly connect their dependencies and run their real entry points. Use JavaScript ESM on Node 24. Include no second implementation, canned responses or external dispatches. Do not claim compatibility with untested portions of upstream.

Exercise a cross-module scenario through the public entry point for every subsystem. Verify independent clients, failed initialization, cancellation or interrupted work, resource release, and restart where applicable. The module list follows.

- canonical (src/canonical.mjs) — Canonicalize supported inputs into stable content identities across host runtimes.
- plan (src/plan.mjs) — Compile action declarations, conditions, capabilities and file boundaries into a deterministic plan.
- flow (src/flow.mjs) — Expose typed actions and flows with explicit payloads, errors, captures and nested calls.
- engine (src/engine.mjs) — Implement durable scheduling, bounded concurrency, pause, recovery and retry classification.
- store (src/store.mjs) — Provide memory and transactional local stores with explicit migrations and atomic batch writes.
- events (src/events.mjs) — Append ordered run events and derive status and trace views by replaying a cursor.
- artifacts (src/artifacts.mjs) — Bind immutable bytes to digests and action provenance with independently checked reads.
- cache (src/cache.mjs) — Index reusable steps by semantic inputs, model, tools, file reads and output ownership.
- capability (src/capability.mjs) — Constrain permissions before dispatch and classify sealed, compensable and irreversible effects.
- sandbox (src/sandbox.mjs) — Model isolated execution with explicit mounts, resource limits and lifecycle. Deny unsupported providers.
- sync (src/sync.mjs) — Synchronize versioned local records through a host with per-replica cursors and private records.
- branch (src/branch.mjs) — Represent independent workspace changes, declared file ownership, merge conflict and rebase lineage.
- queue (src/queue.mjs) — Serialize publication decisions around a verified head and immutable check evidence.
- model (src/model.mjs) — Route model seats with explicit budgets, tool contracts and auditable usage.
- agent (src/agent.mjs) — Expose one context-bound action loop with declared flow calls, limits and typed completion.
- triggers (src/triggers.mjs) — Map durable event identities to workflow launches without duplicate side effects.
- build (src/build.mjs) — Turn declared targets and their file inputs into hermetic checks and artifact exports.
- evals (src/evals.mjs) — Score actual execution artifacts against independent checks, budgets and comparison baselines.
- control (src/control.mjs) — Expose the same run, watch, inspect and cancel operations over CLI and service boundaries.
- mcp (src/mcp.mjs) — Publish an authorized tool surface over the core with read-only diagnostics by default.
- ui (src/ui.mjs) — Project workflow traces and safe interactive messages from core state. Preserve one view between chat and full screen.
- application (src/application.mjs) — Compose workspace, conversation, local storage and agent services into one client with host adapters.
