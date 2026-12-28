import { verifyRevisions } from "./revisions.mjs"
import { resolve } from "node:path"
import assert from "node:assert/strict"
const { execute } = await import(resolve("src/index.mjs"))
let calls = 0
const root = resolve("verified")
const nodes = Array.from({ length: 25 }, (_, i) => ({
  id: String(i),
  version: "1",
  deps: i ? [String((i - 1) >> 1)] : [],
  async run(deps) {
    calls++
    return { n: i + (Object.values(deps)[0]?.n ?? 0) }
  },
}))
const first = await execute(nodes.reverse(), root, { jobs: 3 })
assert.equal(first.values[24].n, 24 + 11 + 5 + 2 + 0)
const second = await execute(nodes, root)
assert.equal(second.hits, 25)
assert.equal(calls, 25)
const after = nodes.map((n) => (n.id === "12" ? { ...n, version: "changed" } : n))
assert.equal((await execute(after, root)).hits, 24)
await assert.rejects(execute([...nodes, { ...nodes[0], id: "bad", deps: ["bad"] }], root))
const retry = [
  {
    id: "retry",
    version: "1",
    deps: [],
    run() {
      throw Error("fail")
    },
  },
]
await assert.rejects(execute(retry, root))
retry[0].run = () => 42
assert.equal((await execute(retry, root)).hits, 0)
await verifyRevisions(execute, resolve("consumer-revisions"))
console.log("verified")
