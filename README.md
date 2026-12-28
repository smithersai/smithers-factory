> Read [.agents/skills/smithers-factory/SKILL.md](.agents/skills/smithers-factory/SKILL.md). Build Smithers with deterministic serial scheduling. Run both examples, show what changed and verify the difference.

# Smithers Factory

A local file-backed workflow runner with dependency scheduling, crash recovery and verified reuse.

## Run it

Use Git, Node 26.15.1 and Bun 1.4.5 to match GitHub CI.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run verify
```

GitHub runs `bun run verify`. Smithers runs its two parts, `bun run test` and `bun run build`, as separate jobs. After installation `bun run verify` works offline, compiles the factory, runs its tests and replays both recorded examples without an author. Expect `Verified` before each demo. To rerun either example after compilation, use the corresponding command below.

```sh
node factory.mjs start
node factory.mjs start --product products/serial.json
```

Each generated test file must run at least one passing test. Failures, skips and TODOs fail the unit gate. The reporter keeps the first failure even when later tests print long logs. If verification stops, inspect the first failing command and the run directory printed under `.vibe`. For a failed gate, read `ci-report.json` there, fix the cause and rerun the checks.

Run the demo to see a diamond graph execute and then reuse four results. Change a task version whenever its implementation or external inputs change. The independent gate exercises a reverse-ordered 25-node graph, cache invalidation, cycle rejection and recovery after failure.

| Profile | Actions | What is available |
| --- | ---: | --- |
| [Default](products/default.json) | 13 | Recorded and runnable offline |
| [serial](products/serial.json) | 13 | Changes three actions and shares ten |
| [smithers architecture](products/repository.json) | 79 | Reviewed local modules, 79 reusable actions |

The output is an educational single-writer runtime for local pure JSON tasks. The factory itself runs on actual Smithers. The generated example does not implement distributed scheduling, durable agents, contracts for external effects or the Smithers platform.

## Explore both builds

[Open the interactive comparison](https://factory.smithers.sh/#smithers). Choose a step to inspect its recorded output or compare the two integration files.

After compiling, run `node tools/explorer.mjs` to regenerate the comparison locally. It runs both bundled profiles in new directories, requires passing CI for the corresponding builds, runs each example and checks every published file against its recorded SHA-256. The last line names the new `explorer.json`. Earlier runs stay under `.vibe`. A missing or changed output stops the export. Inspect the associated run and CI reports before publishing.

## Build the wider architecture

[Browse the source-linked modules](docs/architecture.md) and edit the [Markdown prompts](prompts). Inspect the work before dispatching any author.

```sh
node factory.mjs start --product products/repository.json
node tools/interfaces.mjs .vibe/interfaces
node factory.mjs plan --records .vibe/interfaces --product products/repository.json --packets .vibe/requests
```

The start command materializes the reviewed modules, compiles the output, runs every module test and the independent acceptance gate, then executes the local demo. To replace the feature answers, the last two commands prepare a fresh contract-only baseline and export test requests without dispatching a model. Keep passing `--records .vibe/interfaces` through planning and recording. See the [author guide](docs/author.md) for the packet loop. An unfinished build fails CI.

Planning and replay require the same output paths and bytes as the original author receipt. If a repair changes the output, record it as a new generation in a fresh records directory. When appending to existing records, the factory checks the manifest version, format and entries before writing blobs. Re-recording a step key requires the same recipe and outputs.

[Smithers graph](Factory.vibe) · [Acceptance checks](checks/accept.mjs) · [Provenance](NOTICE.md)

## Prove a real module from scratch

The [capability recipe](recipes/capabilities.json) expands namespaces and retry rules into eight TypeScript modules. The checks exercise 21 actions, 30 selectors, rejected inputs, grant-store errors and the idempotency rule.

Run these commands from the factory root after setup. Use fetched clones of the corresponding upstream repositories. A shallow clone with `--filter=blob:none --no-checkout` works.

```sh
git -C ../smithers fetch origin main
node tools/prove.mjs default ../smithers
node tools/prove.mjs serial ../smithers
node tools/prove.mjs repository ../smithers
node tools/prove.mjs repository-replay ../smithers
```

| Profile | Scope | Exact source paths | Behavior on both runs |
| --- | --- | ---: | --- |
| [default](docs/regeneration/default.json) | recorded-example | 0 / 15,944 | Passed |
| [serial](docs/regeneration/serial.json) | recorded-example | 0 / 15,944 | Passed |
| [repository](docs/regeneration/repository.json) | module | 8 / 15,944 | Passed |
| [repository-replay](docs/regeneration/repository-replay.json) | recorded-architecture | 0 / 15,944 | Passed |

Each run writes two clean workspaces under `.vibe`. The module generator reads local rules and templates only. The recorded examples reuse the eight source and test files from their verified actions. The architecture replays validate the broader record sets independently. All paths run behavior checks before inspecting the upstream Git tree. No upstream files are copied or executed. Compiler products are listed separately.

Open `comparison.json` beside the printed summary for every path. Generated, reused and copied describe origin. Identical, divergent, additional and missing compare paths and Git blobs with the fetched revision. The compact summaries retain the missing count and SHA-256 of the sorted JSON path list. Tests check the published blob IDs offline. To refresh a summary, review the full comparison before replacing its file under `docs/regeneration`.

Exit 1 signals a failed check or unstable build. Exit 2 signals upstream drift in an emitted module, or any source difference when `REQUIRE_SOURCE_PARITY=1` is set. These module proofs cover selected files of the wider architecture. The recorded architecture modules use their own public contracts. Their replay is separate from exact upstream regeneration.

## Check regeneration against upstream

After installing dependencies and compiling the factory, point it at an existing [smithersai/smithers](https://github.com/smithersai/smithers) clone. Refresh the remote tracking branch first.

```sh
git -C ../smithers fetch origin main
node tools/reproduce.mjs ../smithers
```

This runs the recorded CI build twice in separate empty output directories. A changed, missing or additional generated source file fails the repeat check. The command saves both runs and a `comparison.json` in the printed evidence directory.

The report also compares exact relative paths and Git blob IDs against the fetched upstream commit. It includes recognized source and test extensions, excludes symlinks, dependency directories and local build caches, and lists every difference. Upstream code is never executed. Set `REQUIRE_SOURCE_PARITY=1` to exit with code 2 on any upstream source difference. Reproducing the recorded example alone does not establish full behavioral or source parity.

## Benchmark offline planning

After installing dependencies and running `bun run compile`, run `bun run bench` from the repository root.
It plans all 79 actions in `products/repository.json` with the pinned `records.sha256` and checks every record.
The control (`separate`) verifies the directory before previewing. The CLI path (`combined`) verifies hits during preview and checks remaining entries before returning.
Both must produce identical rows with every action reused. No agent runs or files are generated.

The JSON reports wall and process CPU milliseconds per plan, including prompt and record reads but excluding runtime startup and output comparisons.
After a parity check and two warmup pairs, nine pairs alternate execution order. Compare medians and ranges on the same machine and Node version.
If verification fails, check that the product, prompts, records and digest come from the same revision.

## Tested examples

<!-- smithers:examples -->
- The comparison uses the fetched upstream revision and rejects a different repository. [Test](tests/reproduce.test.mjs#L32)
- Editing only a generated test changes the comparison even when the implementation is identical. [Test](tests/reproduce.test.mjs#L50)
<!-- tests 6eebb8071ec5789b69d422037ab9f162ca464873bda9bf50a7cd9da790711c45 -->
<!-- /smithers:examples -->

[Refresh these examples](https://github.com/smithersai/action/blob/95e3ad4ecaf677af14df86ef0fbb9805ea0f3a03/docs/README.md) after changing a linked test.

## What survives the next revision?

Every acceptance run executes a [saved consumer lesson](lessons/consumer-revision.json). It changes the package resolution at the root of a five-step graph and injects a failure downstream. The independent check must stay cached. A retry must rerun the failed check and its dependent. Returning to the first version must restore all five results. The [oracle](checks/revisions.mjs) observes actual calls as well as hit counts. It also requires an external task to stop the graph before any local actions run.

This exercises scheduling with small JSON values. [Tevm Factory](https://github.com/evmts/tevm-factory) runs the actual downstream transaction. The [negative controls](tests/revisions.test.mjs) reproduce stale results, complete cache loss, late validation and fabricated success. If the contract changes, review the lesson and its independent test together.
