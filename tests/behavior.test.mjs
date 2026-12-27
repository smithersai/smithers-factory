import { interfacesOnly } from "../tools/interfaces.mjs"
import { after, before, describe, test } from "node:test"
import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { setImmediate as nextTurn } from "node:timers/promises"
import { fileURLToPath, pathToFileURL } from "node:url"
import { promisify } from "node:util"
import { currentBundle, fingerprint, loadRuntime } from "../factory/bundle.mjs"
import { authorSettings, makeSteps, produce } from "../factory/prompts.mjs"
import defaultProduct from "../products/default.json" with { type: "json" }
import serialProduct from "../products/serial.json" with { type: "json" }

const repo = fileURLToPath(new URL("../", import.meta.url))
const readJSON = (path) => JSON.parse(readFileSync(path, "utf8"))
const runNode = promisify(execFile)

function scratch(t) {
  const root = mkdtempSync(join(tmpdir(), "smithers-behavior-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function planningWorkspace(t) {
  const root = scratch(t)
  for (const path of ["products", "prompts", "records", "records.sha256"]) {
    cpSync(join(repo, path), join(root, path), { recursive: true })
  }
  return root
}

async function plan(root, ...args) {
  const { stdout } = await runNode(process.execPath, [join(repo, "factory.mjs"), "plan", ...args], {
    cwd: root,
    env: {},
    timeout: 20000,
  })
  return stdout
}

async function openRecordedProduct(root, product, runtime) {
  const seedDir = join(repo, "records")
  const expectedSeedDigest = readFileSync(join(repo, "records.sha256"), "utf8").trim()
  const { entries } = readJSON(join(seedDir, "manifest.json"))
  const steps = await runtime.previewSteps({ product, seedDir, expectedSeedDigest, author: authorSettings({}) })
  const wanted = ["settings.json", ...Object.values(product.files)]

  // Use the verified plan to select the shipped bytes without invoking a build.
  for (const path of wanted) {
    const step = steps.find((row) => row.path === path)
    assert.equal(step?.status, "reuse", `Expected a recorded product file for ${path}`)
    const [output] = entries[step.stepKey].outputs
    const destination = join(root, path)
    mkdirSync(dirname(destination), { recursive: true })
    cpSync(join(seedDir, "blobs", output.sha256), destination)
  }

  const load = (path) => import(pathToFileURL(join(root, path)).href)
  const [integration, graph, journal, contracts] = await Promise.all([
    load(product.files.integration),
    load(product.files.graph),
    load(product.files.journal),
    load(product.files.contracts),
  ])
  return { execute: integration.execute, validate: graph.validate, open: journal.open, digest: contracts.digest }
}

const task = (id, deps, run) => ({ id, deps, run, version: "1" })

// End-to-end tests of the CLI's packet handoff and the recorded products' public API.
test("cold CLI plan exports the first test packet with its rendered brief", async (t) => {
  const root = planningWorkspace(t)
  const stdout = await plan(root, "--cold", "--packets", "requests")
  const requests = join(root, "requests")
  assert.deepEqual(readdirSync(requests), ["contracts-test.json"])
  const packet = readJSON(join(requests, "contracts-test.json"))
  assert.equal(packet.id, "contracts-test")
  assert.equal(packet.path, "tests/contracts.test.mjs")
  assert.ok(packet.stepKey)
  assert.match(packet.prompt, /tests\/contracts\.test\.mjs/)
  assert.deepEqual(packet.upstreamFiles.map(({ path }) => path), ["docs/contracts.md"])
  assert.match(packet.upstreamFiles[0].content, /digest\(value\)/)
  assert.match(stdout, /^pending\s+contracts\s+src\/contracts\.mjs$/m)
  assert.equal(existsSync(join(root, ".vibe")), false)
})

test("a saved answer unlocks the CLI implementation packet and preserves its exact bytes", async (t) => {
  const root = planningWorkspace(t)
  await plan(root, "--cold", "--packets", "first")
  const first = readJSON(join(root, "first", "contracts-test.json"))
  const content = 'import { test } from "node:test"\n// Résultat attendu\n\n'
  mkdirSync(join(root, "answers"))
  writeFileSync(join(root, "answers", `${first.stepKey}.txt`), content)

  const stdout = await plan(root, "--cold", "--answers", "answers", "--packets", "second")
  const second = join(root, "second")
  assert.match(stdout, /^answered\s+contracts-test\s/m)
  assert.deepEqual(readdirSync(second), ["contracts.json"])
  const packet = readJSON(join(second, "contracts.json"))
  assert.equal(packet.path, "src/contracts.mjs")
  assert.ok(packet.stepKey && packet.stepKey !== first.stepKey)
  const input = packet.upstreamFiles.find(({ path }) => path === first.path)
  assert.equal(input?.content, content)
  assert.ok(packet.prompt.includes(content))
})

test("the repository CLI exports test requests that share the recorded contract", async (t) => {
  const root = planningWorkspace(t)
  interfacesOnly(join(root, "interfaces"))
  await plan(root, "--records", "interfaces", "--product", "products/repository.json", "--packets", "requests")
  const requests = join(root, "requests")
  const names = readdirSync(requests)
  assert.equal(names.length, 25)
  assert.ok(names.every((name) => name.endsWith("-test.json")))
  const integration = readJSON(join(requests, "integration-test.json"))
  const graph = readJSON(join(requests, "graph-test.json"))
  assert.equal(integration.path, "tests/integration.test.mjs")
  assert.equal(graph.path, "tests/graph.test.mjs")
  const integrationContract = integration.upstreamFiles.find(({ path }) => path === "src/contracts.mjs")
  const graphContract = graph.upstreamFiles.find(({ path }) => path === "src/contracts.mjs")
  assert.ok(integrationContract)
  assert.deepEqual(integrationContract, graphContract)
  assert.match(integrationContract.content, /\bconnect\b/)
  assert.deepEqual(integration.upstreamFiles.map(({ path }) => path).sort(), ["docs/integration.md", "src/contracts.mjs"])
})

describe("recorded product behavior", () => {
  let root, core, serial

  before(async () => {
    root = mkdtempSync(join(tmpdir(), "smithers-recorded-products-"))
    const runtime = await loadRuntime()
    core = await openRecordedProduct(join(root, "default"), defaultProduct, runtime)
    serial = await openRecordedProduct(join(root, "serial"), serialProduct, runtime)
  })

  after(() => {
    if (root) rmSync(root, { recursive: true, force: true })
  })

  test("a ready dependent uses a freed worker while an unrelated root is still running", async (t) => {
    const calls = []
    const held = Promise.withResolvers()
    const dependent = Promise.withResolvers()
    const execution = core.execute([
      task("fast", [], () => {
        calls.push("fast")
        return 3
      }),
      task("held", [], () => {
        calls.push("held")
        return held.promise
      }),
      task("dependent", ["fast"], ({ fast }) => {
        calls.push("dependent")
        return dependent.promise.then(() => fast * 2)
      }),
      task("extra", [], () => {
        calls.push("extra")
        return 5
      }),
    ], scratch(t), { jobs: 2 })
    void execution.catch(() => {})
    let result
    try {
      await nextTurn()
      assert.deepEqual(calls, ["fast", "held", "dependent"])
    } finally {
      held.resolve(7)
      dependent.resolve()
      result = await execution
    }
    assert.deepEqual({ ...result.values }, { fast: 3, held: 7, dependent: 6, extra: 5 })
  })

  test("recorded default settings fill the pool while the serial product uses one worker", async (t) => {
    const fixture = scratch(t)
    const jobs = defaultProduct.settings.jobs
    const ids = Array.from({ length: jobs + 1 }, (_, i) => `task-${i}`)
    for (const { execute, name, options, starts } of [
      { execute: core.execute, name: "default", options: undefined, starts: jobs },
      { execute: serial.execute, name: "serial", options: { jobs }, starts: 1 },
    ]) {
      const calls = []
      const barrier = Promise.withResolvers()
      const nodes = ids.map((id) => task(id, [], async () => {
        calls.push(id)
        await barrier.promise
        return id
      }))
      const execution = execute(nodes, join(fixture, name), options)
      void execution.catch(() => {})
      let result
      try {
        await nextTurn()
        assert.deepEqual(calls, ids.slice(0, starts), name)
      } finally {
        barrier.resolve()
        result = await execution
      }
      assert.deepEqual(calls, ids, name)
      assert.deepEqual({ ...result.values }, Object.fromEntries(ids.map((id) => [id, id])))
    }
  })

  test("a consumer's nested mutations stay local to that branch and out of replayed values", async (t) => {
    const journal = scratch(t)
    const nodes = [
      task("source", [], () => ({ items: ["a"] })),
      task("edit", ["source"], ({ source }) => {
        source.items.push("b")
        return source
      }),
      task("read", ["source"], ({ source }) => source.items.join(",")),
    ]
    const first = await core.execute(nodes, journal, { jobs: 1 })
    const expected = { source: { items: ["a"] }, edit: { items: ["a", "b"] }, read: "a" }
    assert.deepEqual({ ...first.values }, expected)
    first.values.source.items.push("caller edit")
    const replay = await core.execute([...nodes].reverse(), journal)
    assert.deepEqual({ ...replay.values }, expected)
    assert.equal(replay.hits, nodes.length)
  })

  test("failure drains a running sibling and a retry reuses its completed output", async (t) => {
    const root = scratch(t)
    const journal = join(root, "retry")
    const gate = Promise.withResolvers()
    const failure = Error("fixture task failed")
    const calls = []
    const keep = task("keep", [], () => {
      calls.push("keep")
      return gate.promise
    })
    const use = task("use", ["fail", "keep"], ({ fail, keep }) => {
      calls.push("use")
      return fail + keep
    })
    const fail = task("fail", [], () => {
      calls.push("fail")
      throw failure
    })
    const initial = core.execute([fail, keep, use], journal, { jobs: 2 })
    let settled = false
    void initial.then(() => { settled = true }, () => { settled = true })
    try {
      await nextTurn()
      assert.equal(settled, false)
      assert.deepEqual(calls, ["fail", "keep"])
    } finally {
      gate.resolve(6)
      await assert.rejects(initial, (error) => error === failure)
    }
    calls.length = 0
    const repair = task("fail", [], () => {
      calls.push("recover")
      return 4
    })
    const repairedTasks = [repair, keep, use]
    const recovered = await core.execute(repairedTasks, journal)
    assert.deepEqual(calls, ["recover", "use"])
    const fresh = await core.execute(repairedTasks, join(root, "fresh"))
    assert.deepEqual(recovered.values, fresh.values)
    assert.equal(recovered.values.use, 10)
    assert.equal(recovered.hits, 1)
    assert.equal(fresh.hits, 0)
  })

  test("a renewed producer with the same JSON output keeps the dependent cached", async (t) => {
    const journal = scratch(t)
    const calls = []
    const source = task("source", [], () => ({ a: 3, b: 4 }))
    const offset = task("offset", [], () => 2)
    const sum = task("sum", ["source", "offset"], ({ source, offset }) => {
      calls.push("sum")
      return source.a + source.b + offset
    })
    const first = await core.execute([source, offset, sum], journal)
    assert.deepEqual(calls, ["sum"])
    const renewed = {
      ...source,
      version: "2",
      run() {
        calls.push("source")
        return { b: 4, a: 3 }
      },
    }
    const second = await core.execute([{ ...sum, deps: ["offset", "source"] }, offset, renewed], journal)
    assert.deepEqual(calls, ["sum", "source"])
    assert.equal(second.hits, 2)
    assert.equal(first.values.sum, 9)
    assert.equal(second.values.sum, 9)
  })

  test("invalid task output fails without preventing a valid retry of the same task", async (t) => {
    const journal = scratch(t)
    const bad = task("result", [], () => ({ total: Infinity }))
    await assert.rejects(core.execute([bad], journal), /JSON/i)
    const good = { ...bad, run: () => false }
    const retry = await core.execute([good], journal)
    assert.equal(retry.hits, 0)
    assert.equal(retry.values.result, false)
    const replay = await core.execute([{ ...good, run: () => assert.fail("cached task ran") }], journal)
    assert.equal(replay.hits, 1)
    assert.equal(replay.values.result, false)
  })

  test("an unresolved dependency invalidates the whole run before touching its journal", async (t) => {
    const journal = join(scratch(t), "journal")
    let calls = 0
    const nodes = [task("ready", [], () => ++calls), task("broken", ["missing"], () => ++calls)]
    await assert.rejects(core.execute(nodes, journal), /unknown dependency.*missing/i)
    assert.equal(calls, 0)
    assert.equal(existsSync(journal), false)
  })

  // Unit tests of the generated graph, JSON contract, and journal ports.
  test("validate returns original peer objects in their input order", () => {
    const peers = [task("zeta", [], () => 1), task("alpha", [], () => 2)]
    const ordered = core.validate(peers)
    assert.equal(ordered.length, 2)
    for (const [i, peer] of ordered.entries()) assert.strictEqual(peer, peers[i])
  })

  test("validate requires a version and a callable handler", () => {
    assert.throws(() => core.validate([{ id: "a", deps: [], run: () => 1 }]), /invalid task/i)
    assert.throws(() => core.validate([{ id: "a", version: "1", deps: [], run: 1 }]), /invalid task/i)
  })

  test("digest treats shared acyclic values as their JSON tree", () => {
    const child = { count: 2 }
    assert.equal(core.digest([child, child]), core.digest([{ count: 2 }, { count: 2 }]))
  })

  test("digest distinguishes primitive types and array versus object structure", () => {
    const values = [null, "null", false, "false", 0, "0", [0], { 0: 0 }]
    assert.equal(new Set(values.map((value) => core.digest(value))).size, values.length)
  })

  test("journal replacement persists null and leaves a neighboring entry intact", (t) => {
    const root = scratch(t)
    const journal = core.open(root)
    journal.write("left", { count: 1 })
    journal.write("right", ["neighbor"])
    journal.write("left", null)
    const reopened = core.open(root)
    assert.equal(reopened.read("left"), null)
    assert.deepEqual(reopened.read("right"), ["neighbor"])
  })

  test("an invalid journal update preserves the last readable value", (t) => {
    const root = scratch(t)
    const journal = core.open(root)
    journal.write("count", 4)
    assert.throws(() => journal.write("count", { count: undefined }), /JSON/i)
    assert.equal(core.open(root).read("count"), 4)
  })
})

// Unit tests of factory configuration, answer handling, and compiled bundle freshness.
test("one factory output cannot have two feature writers", () => {
  const files = { ...defaultProduct.files, journal: defaultProduct.files.graph }
  assert.throws(() => makeSteps({ ...defaultProduct, files }), /Two writers for src\/graph\.mjs/)
})

test("interactive author settings require a model and a bounded integer worker count", () => {
  assert.equal(authorSettings({ model: "manual", jobs: 1 }).identity.model, "manual")
  assert.equal(authorSettings({ jobs: 36 }).jobs, 36)
  for (const jobs of [0, 1.5, 37]) assert.throws(() => authorSettings({ jobs }))
  assert.throws(() => authorSettings({ model: "  " }))
})

test("interactive answers must contain raw source", async (t) => {
  const answers = scratch(t)
  const author = authorSettings({ answers })
  const request = { step: { id: "graph", path: "src/graph.mjs" }, stepKey: "graph-answer" }
  const path = join(answers, "graph-answer.txt")
  for (const invalid of ["\n  ", "```js\nexport default 1\n```\n"]) {
    writeFileSync(path, invalid)
    await assert.rejects(produce(request, author), /Expected raw source for src\/graph\.mjs/)
  }
  const content = "export default 1\n\n"
  writeFileSync(path, content)
  assert.equal((await produce(request, author)).content, content)
})

test("bundle freshness distinguishes a stale runtime from changed flow inputs", (t) => {
  const root = scratch(t)
  mkdirSync(join(root, "dist"))
  mkdirSync(join(root, "factory"))
  const files = [
    "Factory.vibe", "tsconfig.json", "compile.mjs", "project.mjs", "bun.lock", "package.json",
    "dist/Factory.js", "dist/runtime.mjs", "factory/runtime.mjs",
  ]
  for (const file of files) writeFileSync(join(root, file), "fixture\n")
  assert.equal(currentBundle(root), false)
  writeFileSync(join(root, "dist", "runtime.json"), JSON.stringify(fingerprint(root)))
  assert.equal(currentBundle(root), true)
  writeFileSync(join(root, "factory", "runtime.mjs"), "changed runtime source\n")
  assert.equal(currentBundle(root), false)
  writeFileSync(join(root, "Factory.vibe"), "changed flow source\n")
  assert.throws(() => currentBundle(root), /VibeLang inputs changed/)
})

test("a partial recording reuses completed answers without the original answer files", async (t) => {
  const root = planningWorkspace(t)
  await plan(root, "--cold", "--model", "local-fixture", "--packets", "first")
  const first = readJSON(join(root, "first", "contracts-test.json"))
  mkdirSync(join(root, "answers"))
  const path = join(root, "answers", first.stepKey + ".txt")
  writeFileSync(path, "// recorded test\n")
  const record = (...args) => runNode(process.execPath,
    [join(repo, "factory.mjs"), "record", "--answers", "answers", ...args],
    { cwd: root, env: {}, timeout: 20000 },
  )
  await assert.rejects(record("--cold", "--model", "local-fixture", "--out", "partial"), /Answer required for contracts at/)
  const records = join(root, "partial", "records")
  assert.equal(readJSON(records + ".identity.json").provider, "interactive")
  rmSync(path)
  const output = await plan(root, "--records", records, "--packets", "next")
  assert.match(output, /^reuse\s+contracts-test\s/m)
  const second = readJSON(join(root, "next", "contracts.json"))
  writeFileSync(join(root, "answers", second.stepKey + ".txt"), "// recorded implementation\n")
  await assert.rejects(record("--records", records + "/", "--out", "continued"), /Answer required for/)
  const steps = readJSON(join(root, "continued", "run-report.json")).completedSteps
  assert.ok(steps.some((s) => s.stepId === "contracts-test" && s.cache === "hit"))
  assert.ok(steps.some((s) => s.stepId === "contracts" && s.cache === "miss"))
})

test("start rejects --port because the demo does not listen on a socket", async (t) => {
  const root = planningWorkspace(t)
  await assert.rejects(
    runNode(process.execPath, [join(repo, "factory.mjs"), "start", "--port", "8080"], { cwd: root, env: {} }),
    /Unknown option '--port'/,
  )
  assert.equal(existsSync(join(root, ".vibe")), false)
})

async function recordedBuild(t) {
  const dir = scratch(t)
  const { verify, runFactory, authorSettings } = await loadRuntime()
  const seedDir = join(repo, "records")
  const report = await runFactory({
    product: defaultProduct, author: authorSettings({}), seedDir,
    expectedSeedDigest: readFileSync(seedDir + ".sha256", "utf8").trim(),
    outDir: join(dir, "build"),
  })
  return { verify, report, dir }
}

test("verification time excludes startup and the build", async (t) => {
  const { verify, report } = await recordedBuild(t)
  const success = await verify(defaultProduct, report)
  assert.ok(success.totalMs > 0 && success.totalMs <= success.elapsedMs)
})

test("a failed verification report includes the gate and diagnostic tail", async (t) => {
  const { verify, report, dir } = await recordedBuild(t)
  const product = { ...defaultProduct, files: { broken: "broken.mjs" } }
  const declaration = "const " + "x".repeat(4050) + "TAIL_MARKER = 1;\n"
  writeFileSync(join(report.workDir, product.files.broken), declaration.repeat(2))
  await assert.rejects(verify(product, report))
  const failed = readJSON(join(dir, "build", "ci-report.json"))
  assert.equal(failed.passed, false)
  assert.match(failed.error, /compile/)
  assert.match(failed.error, /TAIL_MARKER/)
})

test("the initial input audit records a failure before running any gates", async (t) => {
  const { verify, report, dir } = await recordedBuild(t)
  writeFileSync(join(report.workDir, "settings.json"), "{}")
  await assert.rejects(verify(defaultProduct, report), /Changed input settings\.json/)
  const failed = readJSON(join(dir, "build", "ci-report.json"))
  assert.equal(failed.passed, false)
  assert.deepEqual(failed.checks, {})
  assert.match(failed.error, /Changed input settings\.json/)
})
