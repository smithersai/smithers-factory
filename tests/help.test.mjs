import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const entry = fileURLToPath(new URL("../factory.mjs", import.meta.url))

test("help needs neither a compiled factory nor a product file", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "factory-help-"))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const args of [["--help"], ["-h"], ["plan", "--help", "--product", "missing.json"]]) {
    const result = spawnSync(process.execPath, [entry, ...args], { cwd, encoding: "utf8" })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Usage: node factory\.mjs/)
    assert.match(result.stdout, /node factory\.mjs plan --product/)
    assert.equal(result.stderr, "")
  }
  assert.deepEqual(readdirSync(cwd), [])
})

test("misspelled options still fail and point to help", () => {
  const result = spawnSync(process.execPath, [entry, "plan", "--prdct"], { encoding: "utf8" })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /--prdct/)
  assert.match(result.stderr, /--help/)
})
