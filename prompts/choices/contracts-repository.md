## Repository interfaces

Preserve the core API above. Additionally publish independently compilable signatures, value types, error contracts and host ports for every subsystem below, using JavaScript ESM on Node 24. No implementation bodies for these subsystems belong in the contract. Test that each public port is defined. Test-only doubles must never escape their tests. The public reference is [this pinned tree](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a).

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

## Public operations

Expose ports, a frozen object mapping each module name to its required method names. Export connect(modules) validating the complete registry, binding method receivers and exposing only declared methods. Reject missing APIs at composition. Each feature module exports create(dependencies) returning that interface. Methods accept a single input object and an optional context. Test the contract with isolated functions.

- canonical — encode, identity
- plan — compile, inspect
- flow — declare, call
- engine — execute, resume, cancel
- store — transaction, migrate
- events — append, read
- artifacts — put, get
- cache — lookup, insert
- capability — authorize, verifyReceipt
- sandbox — acquire, release
- sync — push, pull
- branch — fork, merge, rebase
- queue — enqueue, validate
- model — reserve, reconcile
- agent — start, step
- triggers — register, dispatch
- build — plan, verify
- evals — evaluate, compare
- control — inspect, cancel
- mcp — tools, invoke
- ui — render, restore
- application — open, close
