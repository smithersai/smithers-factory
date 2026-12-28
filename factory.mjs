import { parseArgs } from "node:util"
import { readFileSync, writeFileSync, existsSync, mkdirSync, cpSync, mkdtempSync } from "node:fs"
import { join, resolve } from "node:path"
import assert from "node:assert/strict"
import { loadRuntime } from "./factory/bundle.mjs"

const read = (file) => readFileSync(file, "utf8").trim()
const save = (path, x) => writeFileSync(path, JSON.stringify(x, null, 2) + "\n", { mode: 0o600, flag: "wx" })
async function main() {
  const { values: v, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      ...Object.fromEntries(
        "choice product packets answers agent model jobs limit records out"
          .split(" ")
          .map((k) => [k, { type: "string" }]),
      ),
      reviewed: { type: "boolean" },
      cold: { type: "boolean" },
      "persist-artifacts": { type: "boolean" },
      interfaces: { type: "boolean" },
      "tests-only": { type: "boolean" },
    },
  })
  if (v.help) {
    console.log(`Usage: node factory.mjs <command> [options]

  plan    Preview steps and optionally write requests to --packets DIR
  build   Generate a workspace without running the checks
  record  Save new answers and records for later replay
  ci      Build and verify the result
  start   Build, verify and run the example

  --product FILE     Choose a product (default: products/default.json)
  --choice A=B,C=D   Override decisions by lane
  --records DIR      Use a directory of recorded answers
  --out DIR          Create a new output directory for a build or run
  -h, --help         Show this guide

Example: node factory.mjs plan --product products/default.json`)
    return
  }
  const [cmd] = positionals
  assert(
    positionals.length === 1 && ["plan", "build", "record", "ci", "start"].includes(cmd),
    "Usage: node factory.mjs plan|build|record|ci|start [--product products/default.json]",
  )
  const { previewSteps, runFactory, authorSettings, verifySeedDir, verify } = await loadRuntime()
  const product = JSON.parse(read(v.product ?? "products/default.json"))
  if (v.choice) {
    product.choices = { ...product.choices }
    for (const pair of v.choice.split(",")) {
      assert(/^[a-z][a-z0-9_-]*=[a-z][a-z0-9_-]*$/.test(pair), "Use --choice lane=decision")
      const [lane, decision] = pair.split("=")
      product.choices[lane] = decision
    }
  }
  if (v["tests-only"] || v.interfaces)
    assert(cmd === "record" || cmd === "build", "Tests-only preparation cannot verify a build")
  assert(!v.agent || !v.answers, "Choose one author")
  assert(["record", "plan"].includes(cmd) || (!v.agent && !v.answers && !v.cold), "Replay cannot author code")
  assert(!v.packets || cmd === "plan", "Only plan writes packets")
  const author = authorSettings({
    ...v,
    jobs: Number(v.jobs ?? 4),
    limit: Number(v.limit ?? 0),
  })
  const seedDir = resolve(v.cold ? ".vibe/unseeded" : (v.records ?? "records"))
  if (v.records && !v.cold && !v.agent && !v.model && existsSync(seedDir + ".identity.json")) {
    const identity = JSON.parse(read(seedDir + ".identity.json"))
    assert(["interactive", "agent-cli"].includes(identity.provider) && Array.isArray(identity.tools))
    if (cmd === "record" && identity.provider === "agent-cli")
      throw Error("Pass the original --agent, --model and --limit to continue CLI authorship")
    author.identity = identity
  }
  const expectedSeedDigest = v.cold ? null : read(seedDir + ".sha256")
  if (v.cold) assert(!existsSync(seedDir))
  else {
    assert(/^[0-9a-f]{64}$/.test(expectedSeedDigest), "Invalid record digest")
    // Plan verifies the same snapshot it previews. Build and CI verify inside hydrateSeed.
    if (cmd === "record") verifySeedDir(seedDir, expectedSeedDigest)
  }
  if (cmd === "plan") {
    const rows = await previewSteps({ product, seedDir, expectedSeedDigest, author, verifyAll: true })
    if (v.packets) mkdirSync(v.packets, { recursive: false, mode: 0o700 })
    for (const row of rows) {
      console.log(row.status.padEnd(9), row.id.padEnd(21), row.path)
      if (v.packets && row.request) save(join(v.packets, row.id + ".json"), row.request)
    }
    console.log(
      rows.length + " actions",
      Object.fromEntries(
        Object.entries(Object.groupBy(rows, (r) => r.status)).map(([k, a]) => [k, a.length]),
      ),
    )
    return
  }
  assert(
    !v.records || !["ci", "start"].includes(cmd) || v.reviewed,
    "Review custom code and use --reviewed in isolation",
  )
  mkdirSync(".vibe", { recursive: true })
  const outDir = v.out ? resolve(v.out) : mkdtempSync(resolve(".vibe", "run-"))
  if (v.out) mkdirSync(outDir, { recursive: false, mode: 0o700 })
  const writeSeedDir = cmd === "record" ? join(outDir, "records") : null
  if (writeSeedDir && !v.cold) cpSync(seedDir, writeSeedDir, { recursive: true })
  console.log("Run", outDir)
  const sealRecords = () => {
    const { manifestSha256 } = verifySeedDir(writeSeedDir)
    writeFileSync(writeSeedDir + ".sha256", manifestSha256 + "\n")
    save(writeSeedDir + ".identity.json", author.identity)
  }
  const result = await runFactory({
    product,
    mode: writeSeedDir ? "record" : "replay",
    outDir,
    seedDir,
    expectedSeedDigest,
    writeSeedDir,
    testsOnly: v.interfaces ? "interfaces" : v["tests-only"],
    persistArtifacts: v["persist-artifacts"],
    author,
  }).catch((error) => {
    // A later missing answer or failed step must not cost the earlier answers.
    if (writeSeedDir && existsSync(join(writeSeedDir, "manifest.json"))) {
      try {
        sealRecords()
        console.log("Partial records", writeSeedDir)
      } catch (sealError) {
        console.error("Could not finalize partial records:", sealError.message)
      }
    }
    throw error
  })
  if (writeSeedDir) {
    sealRecords()
    console.log("Review generated code before CI. Records", writeSeedDir)
  }
  console.log(
    result.testsOnly === "interfaces"
      ? "interfaces only"
      : result.testsOnly
        ? "tests only"
        : product.architecture,
    product.language,
    product.id,
    result.hits + " reused",
    result.misses + " new",
    Math.round(result.elapsedMs) + "ms",
    result.journaledEvidenceCount + " receipts",
  )
  if (cmd === "ci" || cmd === "start") {
    const report = await verify(product, result, cmd === "start")
    console.log("Verified", report.checks, Math.round(report.totalMs) + "ms")
    if (cmd === "start") {
      const { start } = await import("./project.mjs")
      await start(result.workDir)
    }
  }
}
main().catch((e) => {
  const message = String(e.message || e)
  console.error(message.length > 1200 ? message.slice(0, 400) + " … " + message.slice(-797) : message)
  if (e.code?.startsWith("ERR_PARSE_ARGS_")) console.error("Run node factory.mjs --help for usage.")
  process.exitCode = 1
})
