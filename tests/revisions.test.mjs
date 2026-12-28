import { test } from "node:test"
import assert from "node:assert/strict"
import { verifyRevisions } from "../checks/revisions.mjs"
import lesson from "../lessons/consumer-revision.json" with { type: "json" }

// A misleading final value or hit counter must not be enough to pass the gate.
test("the checker refuses a fabricated all-green result", async () => {
  assert.equal(lesson.independentCheck, "checks/revisions.mjs")
  const green = async () => ({ hits: 0, values: { release: ["next", "control"] } })
  await assert.rejects(verifyRevisions(green, "unused"), assert.AssertionError)
})

for (const fault of ["ignore-inputs", "flush-all", "run-before-validation"]) {
  test("the revision lesson rejects " + fault, async () => {
    const cache = new Map()
    const flawed = async tasks => {
      if (fault === "flush-all") cache.clear()
      const values = {}
      let hits = 0
      for (const t of tasks.toReversed()) {
        if (t.external) throw Error("external")
        const deps = Object.fromEntries(t.deps.map(k => [k, values[k]]))
        const key = JSON.stringify([t.id, t.version, fault === "ignore-inputs" ? null : deps])
        if (cache.has(key)) hits++
        else cache.set(key, t.run(deps))
        values[t.id] = cache.get(key)
      }
      return { values, hits }
    }
    await assert.rejects(verifyRevisions(flawed, "unused"), assert.AssertionError)
  })
}
