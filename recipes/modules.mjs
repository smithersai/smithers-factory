import assert from 'node:assert/strict'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import spec from './capabilities.json' with { type: 'json' }

export const profiles = {
  'repository-replay': { upstream: 'smithersai/smithers', product: 'repository' },
  default: { upstream: 'smithersai/smithers' },
  serial: { upstream: 'smithersai/smithers' },
  repository: { upstream: 'smithersai/smithers', generate, verify }
}

const base = 'packages/smithers/flows/capability/src/'
const doc = (text, category) => {
  const lines = text.split('\n').map(line => ' * ' + line)
  const tags = ['@since 0.1.0']
  if (category === 'private') tags.push('@private')
  else if (category) {
    if (category === 'models-first') tags.unshift('@category models')
    else tags.push('@category ' + category)
    tags.push('@slop')
  }
  return ['/**', ...lines, ' *', ...tags.map(tag => ' * ' + tag), ' */'].join('\n')
}

function generate({ operations, tiers, decisions, storeErrors, requiresKey } = spec) {
  const sources = {}
  const emit = (name, ...parts) => { sources[base + name + '.ts'] = parts.join('\n\n') + '\n' }
  const actions = Object.entries(operations).flatMap(([ns, verbs]) => verbs.map(verb => ns + ':' + verb))
  const selectors = [...Object.keys(operations).map(ns => ns + ':*'), '*']
  const list = (values, sep = ', ') => values.map(v => JSON.stringify(v)).join(sep)
  const schema = (name, heading, description, model, expr, supplemental = '') => {
    const legacyOrder = ['RuleEffect', 'GrantStoreErrorCode'].includes(name)
    emit(name, doc(heading), 'import { Schema } from "effect"' + supplemental,
      doc(description, legacyOrder ? 'models-first' : 'schemas') +
        `\nexport const ${name} = Schema.Literals(${expr})`,
      doc(model, legacyOrder ? 'models-first' : 'models') + `\nexport type ${name} = typeof ${name}.Type`)
  }
  schema('Action', 'The closed vocabulary of host operations the permission kernel authorizes.',
    'Schema for host operations that the permission kernel can authorize.',
    'A host operation that the permission kernel can authorize.',
    `\n  [\n    ${list(actions, ',\n    ')}\n  ] as const\n`)
  schema('PatternAction', 'Action selectors a capability pattern may name: every exact action plus the\nnamespace and whole-authority wildcards.',
    'Schema for action selectors accepted in capability patterns.',
    'An action selector accepted in a capability pattern.',
    `\n  [...Action.literals, ${list(selectors)}] as const\n`, '\nimport { Action } from "./Action.ts"')
  schema('EffectTier', 'The durability and retry classification of an effect.',
    'Schema for the durability and retry semantics of an effect.',
    'The durability and retry semantics of an effect.', `[${list(tiers)}] as const`)
  schema('RuleEffect', 'The decision a matching permission rule applies.',
    'Schema for decisions made by matching permission rules.',
    'The decision made by a matching permission rule.', `[${list(decisions)}] as const`)
  schema('GrantStoreErrorCode', 'The stable code vocabulary a grant-store failure carries.',
    'Stable grant-store failure codes.', 'Stable grant-store failure codes.',
    `[\n  ${list(storeErrors, ',\n  ')}\n]`)
  for (const type of ['Action', 'PatternAction']) {
    const set = type[0].toLowerCase() + type.slice(1) + 's'
    emit('internal/is' + type, doc(`Membership test for the ${type === 'Action' ? 'exact' : 'pattern'} action vocabulary.`),
      `import { ${type} } from "../${type}.ts"`,
      `const ${set}: ReadonlySet<string> = new Set(${type}.literals)`,
      `/**\n * @since 0.1.0\n * @private\n */\nexport const is${type} = (value: string): value is ${type} => ${set}.has(value)`)
  }
  assert(tiers.includes(requiresKey))
  emit('requiresIdempotencyKey', doc('Whether an effect tier needs an idempotency key on retry.'),
    'import type { EffectTier } from "./EffectTier.ts"',
    doc('Determines whether retrying an effect requires an idempotency key.', 'predicates') +
      `\nexport const requiresIdempotencyKey = (tier: EffectTier): boolean => tier === ${JSON.stringify(requiresKey)}`)
  return sources
}

async function verify(dir) {
  const load = name => import(pathToFileURL(join(dir, base, name + '.ts')))
  const { Action } = await load('Action')
  const { PatternAction } = await load('PatternAction')
  const { isAction } = await load('internal/isAction')
  const { isPatternAction } = await load('internal/isPatternAction')
  const { requiresIdempotencyKey } = await load('requiresIdempotencyKey')
  assert.equal(new Set(Action.literals).size, 21)
  assert.equal(new Set(PatternAction.literals).size, 30)
  for (const action of Action.literals) {
    assert(isAction(action) && isPatternAction(action))
    const wildcard = action.split(':')[0] + ':*'
    assert(!isAction(wildcard) && isPatternAction(wildcard))
  }
  assert(isAction('proc:spawn') && isAction('jj:op-restore'))
  assert(!isAction('*') && isPatternAction('*'))
  for (const invalid of ['fs:*:*', 'admin:*', 'net:POST', 'constructor', '']) {
    assert(!isAction(invalid) && !isPatternAction(invalid))
  }
  assert.deepEqual((await load('RuleEffect')).RuleEffect.literals, ['allow', 'deny', 'ask'])
  assert.deepEqual((await load('GrantStoreErrorCode')).GrantStoreErrorCode.literals,
    ['duplicate_request', 'request_not_found', 'journal_failed', 'store_closed', 'invalid_resolution'])
  const tiers = (await load('EffectTier')).EffectTier.literals
  assert.deepEqual(tiers, ['sealed', 'compensable', 'irreversible'])
  assert.deepEqual(tiers.map(requiresIdempotencyKey), [false, false, true])
  return { exactActions: 21, selectors: 30, invalidSelectors: 5, tiers: 3, ruleEffects: 3, grantStoreErrors: 5 }
}
