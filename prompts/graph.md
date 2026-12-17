# Graph

Export validate(tasks) returning a topological array of original tasks. Reject cycles, dangling edges, duplicate IDs and duplicate edges before execution. Stable input ordering for peers.

[Reference](https://github.com/smithersai/smithers/tree/2687a4663539d6f7d09d87c3de0967fe33e05e9a/packages/smithers/flows/flow)

## Tests first

Test a diamond, a reverse chain, duplicate, unknown and cyclic graphs.

## Implementation

Write src/graph.mjs with deterministic DFS and explicit validation.
