import assert from "node:assert/strict"
import { join } from "node:path"

// A scheduling oracle. Real consumer executions and the EVM fixture live in Tevm Factory.
export async function verifyRevisions(execute, root) {
  const calls = []
  const graph = (version, reject) => {
    const task = (id, deps, run) => ({
      id, deps, version: id === "resolve" ? version : "1",
      run(input) { calls.push(id); return run(input) },
    })
    return [
      task("release", ["check", "independent"], ({ check, independent }) => [check, independent]),
      task("check", ["consumer"], ({ consumer }) => {
        if (reject) throw Error("new revision rejected")
        return consumer.vm
      }),
      task("consumer", ["resolve"], ({ resolve }) => ({ vm: resolve.package.vm })),
      task("independent", [], () => "control"),
      task("resolve", [], () => ({ package: { vm: version } })),
    ]
  }
  const run = (version, reject = false) => execute(graph(version, reject), root)
  const check = expected => assert.deepEqual(calls.splice(0).sort(), expected.sort())
  const baseline = await run("next")
  check(["resolve", "consumer", "check", "independent", "release"])
  assert.deepEqual(baseline.values.release, ["next", "control"])
  assert.equal(baseline.hits, 0)

  // Only the version at the root changes. A stale hit here hides a new failure.
  await assert.rejects(run("rc", true), /new revision rejected/)
  check(["resolve", "consumer", "check"])
  const retry = await run("rc")
  check(["check", "release"])
  assert.equal(retry.hits, 3)
  assert.deepEqual(retry.values.release, ["rc", "control"])

  // Returning to the earlier graph must return the old value without writes.
  const restored = await run("next")
  check([])
  assert.deepEqual(restored.values.release, baseline.values.release)
  assert.equal(restored.hits, 5)

  const unsafe = graph("new", false)
  unsafe[0].external = true
  await assert.rejects(execute(unsafe, join(root, "external")))
  check([])
}
