import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

test('review a build through the assembled local ports without ambient side effects', async t => {
  mkdirSync('.vibe', { recursive: true })
  const dir = mkdtempSync(resolve('.vibe', 'architecture-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const out = join(dir, 'run')
  execFileSync(process.execPath, ['factory.mjs', 'build', '--product', 'products/repository.json', '--out', out])
  const { assemble } = await import(pathToFileURL(join(out, 'workspace/src/index.mjs')))
  const isolated = assemble()
  const grants = [{ workspace: 'review', action: 'read' }]
  const client = assemble({ capability: { grants }, model: { budget: 5 }, agent: { tools: { read: x => x.toUpperCase() } },
    sandbox: { provider: { acquire: () => ({ kind: 'test' }), release: h => { h.released = true } } },
    triggers: { now: () => 1 } })
  const spec = { nodes: [{ id: 'read', writes: ['x'] }, { id: 'check', reads: ['x'] }] }
  const key = client.canonical.identity({ value: spec })
  assert.deepEqual(client.plan.inspect(client.plan.compile(spec)), [['read'], ['check']])
  const draft = client.branch.fork({ files: { 'workflow.json': key } })
  assert.deepEqual(client.build.plan({ targets: { test: ['workflow.json'] }, files: draft.files }).dirty, ['test'])
  const flow = client.flow.declare({ nodes: [{ id: 'tag', deps: [], run: payload => payload + '!' }] })
  const tag = await client.flow.call({ flow, payload: 'review' })
  client.application.open({ workspace: 'review' })
  const handle = await client.sandbox.acquire({ mounts: [] })
  client.triggers.register({ topic: 'start', launch: () => client.engine.execute({
    id: key, tasks: [{ id: 'read', async run() {
      assert.equal(client.capability.authorize(grants[0]), 'sealed')
      client.model.reserve({ id: key, cost: 2 })
      const result = await client.agent.step({ run: client.agent.start({ limit: 1 }), tool: 'read', input: tag.tag })
      client.model.reconcile({ id: key, cost: 1 })
      return result
    } }]
  }) })
  const result = await client.triggers.dispatch({ topic: 'start', id: key, expires: 3 })
  await client.sandbox.release({ handle })
  assert(handle.released)
  const receipt = client.artifacts.put({ path: 'report', bytes: Buffer.from(result.read) })
  client.cache.insert({ key, value: receipt })
  const text = client.artifacts.get(client.cache.lookup({ key })).toString()
  const check = await client.evals.evaluate({ artifact: key, build: true, checks: [() => text === 'REVIEW!'] })
  assert.equal(check.status, 'pass')
  await client.store.transaction({ apply: state => { state.last = check } })
  client.events.append({ seq: 1, id: key, status: check.status, private: 'hidden' })
  client.sync.push({ changes: [{ id: key, source: 'here', version: 1, status: check.status }] })
  assert.equal(client.sync.pull({}).items[0].status, 'pass')
  const view = client.mcp.invoke({ server: 'local', tool: 'inspect' })
  assert.deepEqual(view, [{ id: key, status: 'pass' }])
  assert.equal(client.ui.render({ rows: view.map(x => x.status) }).html, '<li aria-selected="true">pass</li>')
  assert.deepEqual(isolated.control.inspect({}), [])
  client.queue.enqueue({ id: 'candidate', head: key })
  assert.throws(() => client.queue.validate({ id: 'candidate', head: key, approved: 'old' }))
  client.application.close({ workspace: 'review', draft: text, run: 'never' })
  await assert.rejects(client.engine.execute({ id: 'never', tasks: [] }), /Cancelled/)
})
