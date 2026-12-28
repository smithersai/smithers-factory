# Architecture and validation

The links pin the upstream responsibilities used to write the prompts. The assembly target is a modular reimplementation. It does not reproduce the upstream directory layout.

## Required upstream comparisons

Validate replay at every journal boundary. Check authorization before dispatch, failure and restart equivalence, overlapping independent tasks, conflict rejection, provenance tampering, resource lifecycle and isolation before using a host.

## [smithers](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a)

Use `node factory.mjs plan --product products/repository.json`. The contract covers the following additional modules. Each feature owns a Markdown brief, a test file and an implementation. The [contract](../prompts/choices/contracts-repository.md) is shared across these lanes. Integration reads the actual emitted modules.

| Prompt | Responsibility | Source |
| --- | --- | --- |
| [canonical](../prompts/canonical.md) | Canonicalize supported inputs into stable content identities across host runtimes. | [packages/smithers/flows/canonical](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/canonical) |
| [plan](../prompts/plan.md) | Compile action declarations, conditions, capabilities and file boundaries into a deterministic plan. | [packages/smithers/flows/plan](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/plan) |
| [flow](../prompts/flow.md) | Expose typed actions and flows with explicit payloads, errors, captures and nested calls. | [packages/smithers/flows/flow](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/flow) |
| [engine](../prompts/engine.md) | Implement durable scheduling, bounded concurrency, pause, recovery and retry classification. | [packages/smithers/flows/engine](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/engine) |
| [store](../prompts/store.md) | Provide memory and transactional local stores with explicit migrations and atomic batch writes. | [packages/smithers/flows/database](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/database) |
| [events](../prompts/events.md) | Append ordered run events and derive status and trace views by replaying a cursor. | [packages/smithers/flows/journal](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/journal) |
| [artifacts](../prompts/artifacts.md) | Bind immutable bytes to digests and action provenance with independently checked reads. | [packages/smithers/flows/artifacts](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/artifacts) |
| [cache](../prompts/cache.md) | Index reusable steps by semantic inputs, model, tools, file reads and output ownership. | [packages/smithers/flows/step-cache](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/step-cache) |
| [capability](../prompts/capability.md) | Constrain permissions before dispatch and classify sealed, compensable and irreversible effects. | [packages/smithers/flows/capability](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/capability) |
| [sandbox](../prompts/sandbox.md) | Model isolated execution with explicit mounts, resource limits and lifecycle. Deny unsupported providers. | [packages/smithers/flows/sandbox](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/sandbox) |
| [sync](../prompts/sync.md) | Synchronize versioned local records through a host with per-replica cursors and private records. | [packages/smithers/flows/sync](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/sync) |
| [branch](../prompts/branch.md) | Represent independent workspace changes, declared file ownership, merge conflict and rebase lineage. | [packages/smithers/flows/jj](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/jj) |
| [queue](../prompts/queue.md) | Serialize publication decisions around a verified head and immutable check evidence. | [packages/smithers/flows/merge-queue](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/merge-queue) |
| [model](../prompts/model.md) | Route model seats with explicit budgets, tool contracts and auditable usage. | [packages/smithers/agent/model](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/agent/model) |
| [agent](../prompts/agent.md) | Expose one context-bound action loop with declared flow calls, limits and typed completion. | [packages/smithers/agent](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/agent) |
| [triggers](../prompts/triggers.md) | Map durable event identities to workflow launches without duplicate side effects. | [packages/smithers/agent/triggers](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/agent/triggers) |
| [build](../prompts/build.md) | Turn declared targets and their file inputs into hermetic checks and artifact exports. | [packages/smithers/build](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/build) |
| [evals](../prompts/evals.md) | Score actual execution artifacts against independent checks, budgets and comparison baselines. | [packages/smithers/evals](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/evals) |
| [control](../prompts/control.md) | Expose the same run, watch, inspect and cancel operations over CLI and service boundaries. | [packages/smithers/control](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/control) |
| [mcp](../prompts/mcp.md) | Publish an authorized tool surface over the core with read-only diagnostics by default. | [packages/smithers/mcp](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/mcp) |
| [ui](../prompts/ui.md) | Project workflow traces and safe interactive messages from core state. Preserve one view between chat and full screen. | [packages/smithers/ui](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/ui) |
| [application](../prompts/application.md) | Compose workspace, conversation, local storage and agent services into one client with host adapters. | [apps/mvp](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/apps/mvp) |

## Run the local architecture

Run `node factory.mjs start --product products/repository.json` after compiling. In the printed run directory, the workspace contains public ESM files and a test per feature. Import `assemble` from `workspace/src/index.mjs` for the connected ports. [The cross-module test](../tests/architecture.test.mjs) takes a local build from plan to queued review.

The local engine supports bounded work and restart from injected state. The file store serializes transactions within one process. The agent accepts explicit tools and replays a supplied record. The sandbox port requires a host-supplied provider. Tests use an isolated fixture and never launch commands or grant network access. The UI port renders escaped markup and restores selection. These are local primitives. They do not provide a sandbox implementation, a distributed store, production authorization, an MCP transport or a browser shell. Use the standalone [module proof](regeneration/repository.json) for byte comparison and the [architecture replay](regeneration/repository-replay.json) for the recorded modules.

## Tested examples

<!-- smithers:examples -->
- The comparison uses the fetched upstream revision and rejects a different repository. [Test](../tests/reproduce.test.mjs#L32)
- Editing only a generated test changes the comparison even when the implementation is identical. [Test](../tests/reproduce.test.mjs#L50)
<!-- tests 6eebb8071ec5789b69d422037ab9f162ca464873bda9bf50a7cd9da790711c45 -->
<!-- /smithers:examples -->
