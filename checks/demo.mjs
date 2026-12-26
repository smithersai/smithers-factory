import { resolve } from "node:path"
const { execute } = await import(resolve("src/index.mjs"))
const task = (id, deps, run) => ({ id, deps, version: "1", run })
const tasks = [
  task("value", [], () => 7),
  task("double", ["value"], (x) => x.value * 2),
  task("square", ["value"], (x) => x.value ** 2),
  task("sum", ["double", "square"], (x) => x.double + x.square),
]
const result = []
for (let i = 0; i < 2; i++) result.push(await execute(tasks, "demo"))
if (process.argv.includes("--json")) console.log(JSON.stringify(result))
else for (const pass of result) console.log(pass)
