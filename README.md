> Read [.agents/skills/smithers-factory/SKILL.md](.agents/skills/smithers-factory/SKILL.md). Build Smithers with deterministic serial scheduling. Run both examples, show what changed and verify the difference.

# Smithers Factory

A local file-backed workflow runner with dependency scheduling, crash recovery and verified reuse.

## Run it

Use Node 24 and Bun 1.4.5.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run compile
bun run test
node factory.mjs start
node factory.mjs start --product products/serial.json
```

Each command after the tests builds in a fresh workspace, runs Smithers CI and prints a working example. Run the demo to see a diamond graph execute and then reuse four results. Change a task version whenever its implementation or external inputs change. The independent gate exercises a reverse-ordered 25-node graph, cache invalidation, cycle rejection and recovery after failure.

| Profile | Actions | What is available |
| --- | ---: | --- |
| [Default](products/default.json) | 13 | Recorded and runnable offline |
| [serial](products/serial.json) | 13 | Changes three actions and shares ten |
| [smithers architecture](products/repository.json) | 79 | 25 independent test requests ready, 25 implementations to author |

The output is an educational single-writer runtime for local pure JSON tasks. The factory itself runs on actual Smithers. The generated example does not implement distributed scheduling, durable agents, contracts for external effects or the Smithers platform.

## Explore both builds

[Open the interactive comparison](https://factory.smithers.sh/#smithers). Choose a step to inspect its recorded output or compare the two integration files.

After compiling, run `node tools/explorer.mjs` to regenerate the comparison locally. It runs both bundled profiles in new directories, requires passing CI for the corresponding builds, runs each example and checks every published file against its recorded SHA-256. The last line names the new `explorer.json`. Earlier runs stay under `.vibe`. A missing or changed output stops the export. Inspect the associated run and CI reports before publishing.

## Build the wider architecture

[Browse the source-linked modules](docs/architecture.md) and edit the [Markdown prompts](prompts). Inspect the work before dispatching any author.

```sh
node factory.mjs build --product products/repository.json --interfaces
node factory.mjs plan --product products/repository.json --packets .vibe/requests
```

The first command replays the tested interface in isolation. The second exports ready requests without invoking a model. Follow [the author guide](docs/author.md) to supply answers and record them. An unfinished build fails CI. No repository-wide parity is claimed.

[Smithers graph](Factory.vibe) · [Acceptance checks](checks/accept.mjs) · [Provenance](NOTICE.md)

## Check regeneration against upstream

After installing dependencies and compiling the factory, point it at an existing [smithersai/smithers](https://github.com/smithersai/smithers) clone. Refresh the remote tracking branch first.

```sh
git -C ../smithers fetch origin main
node tools/reproduce.mjs ../smithers
```

This runs the recorded CI build twice in separate empty output directories. A changed, missing or additional generated source file fails the repeat check. The command saves both runs and a `comparison.json` in the printed evidence directory.

The report also compares exact relative paths and Git blob IDs against the fetched upstream commit. It includes recognized source and test extensions, excludes symlinks, dependency directories and local build caches, and lists every difference. Upstream code is never executed. Set `REQUIRE_SOURCE_PARITY=1` to exit with code 2 on any upstream source difference. Reproducing the recorded example alone does not establish full behavioral or source parity.
