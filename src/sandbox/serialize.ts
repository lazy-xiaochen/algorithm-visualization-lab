import type { SerializedValue } from './types'

const MAX_DEPTH = 14
const MAX_ARRAY_ITEMS = 64
const MAX_OBJECT_KEYS = 36

export interface SerializeContext {
  seen: WeakMap<object, number>
  nextId: number
}

export function createSerializeContext(): SerializeContext {
  return { seen: new WeakMap(), nextId: 1 }
}

export function serializeValue(
  value: unknown,
  ctx: SerializeContext = createSerializeContext(),
  depth = 0,
): SerializedValue {
  if (value === undefined) return { kind: 'undefined' }
  if (value === null) return { kind: 'primitive', value: null }

  const type = typeof value
  if (type === 'boolean' || type === 'string') {
    const out = type === 'string' && (value as string).length > 240
      ? (value as string).slice(0, 240) + '…'
      : value as string | boolean
    return { kind: 'primitive', value: out }
  }
  if (type === 'number') {
    if (Number.isNaN(value)) return { kind: 'special', value: 'NaN' }
    if (value === Infinity) return { kind: 'special', value: 'Infinity' }
    if (value === -Infinity) return { kind: 'special', value: '-Infinity' }
    return { kind: 'primitive', value: Object.is(value, -0) ? 0 : (value as number) }
  }
  if (type === 'bigint') {
    return { kind: 'primitive', value: String(value) + 'n' }
  }
  if (type === 'symbol') {
    return { kind: 'primitive', value: String(value) }
  }
  if (type === 'function') {
    return { kind: 'function', name: (value as { name?: string }).name || 'anonymous' }
  }

  const obj = value as object
  const existing = ctx.seen.get(obj)
  if (existing !== undefined) return { kind: 'ref', id: existing }

  const id = ctx.nextId++
  ctx.seen.set(obj, id)

  if (depth >= MAX_DEPTH) {
    return { kind: 'object', id, tag: 'MaxDepth', entries: [], truncated: true }
  }

  if (Array.isArray(obj) || ArrayBuffer.isView(obj)) {
    const list = Array.isArray(obj) ? obj : Array.from(obj as unknown as ArrayLike<number>)
    const limit = Math.min(list.length, MAX_ARRAY_ITEMS)
    const items: SerializedValue[] = []
    for (let i = 0; i < limit; i++) {
      items.push(serializeValue(list[i], ctx, depth + 1))
    }
    return {
      kind: 'array',
      id,
      items,
      length: list.length,
      ...(list.length > limit ? { truncated: true } : {}),
    }
  }

  if (obj instanceof Map) {
    const entries: [SerializedValue, SerializedValue][] = []
    let truncated = false
    for (const [k, v] of obj.entries()) {
      if (entries.length >= MAX_OBJECT_KEYS) {
        truncated = true
        break
      }
      entries.push([serializeValue(k, ctx, depth + 1), serializeValue(v, ctx, depth + 1)])
    }
    return { kind: 'map', id, entries, ...(truncated ? { truncated: true } : {}) }
  }

  if (obj instanceof Set) {
    const items: SerializedValue[] = []
    let truncated = false
    for (const item of obj.values()) {
      if (items.length >= MAX_ARRAY_ITEMS) {
        truncated = true
        break
      }
      items.push(serializeValue(item, ctx, depth + 1))
    }
    return { kind: 'set', id, items, ...(truncated ? { truncated: true } : {}) }
  }

  if (obj instanceof Error) {
    return {
      kind: 'object',
      id,
      tag: obj.name || 'Error',
      entries: [['message', { kind: 'primitive', value: obj.message }]],
    }
  }

  const keys = Object.keys(obj)
  const limit = Math.min(keys.length, MAX_OBJECT_KEYS)
  const entries: [string, SerializedValue][] = []
  const record = obj as Record<string, unknown>
  for (let i = 0; i < limit; i++) {
    const key = keys[i]
    let prop: unknown
    try {
      prop = record[key]
    } catch {
      prop = '[Unreadable]'
    }
    entries.push([key, serializeValue(prop, ctx, depth + 1)])
  }
  const ctorName = obj.constructor && obj.constructor !== Object ? obj.constructor.name : undefined
  return {
    kind: 'object',
    id,
    ...(ctorName ? { tag: ctorName } : {}),
    entries,
    ...(keys.length > limit ? { truncated: true } : {}),
  }
}

export function serializeRecord(
  record: Record<string, unknown>,
  ctx: SerializeContext,
): Record<string, SerializedValue> {
  const out: Record<string, SerializedValue> = {}
  for (const [key, val] of Object.entries(record)) {
    out[key] = serializeValue(val, ctx)
  }
  return out
}

export function buildRefIndex(
  ...records: (Record<string, SerializedValue> | SerializedValue | undefined)[]
): Map<number, SerializedValue> {
  const index = new Map<number, SerializedValue>()
  function visit(node: SerializedValue | undefined) {
    if (!node) return
    switch (node.kind) {
      case 'array':
        index.set(node.id, node)
        for (const item of node.items) visit(item)
        break
      case 'object':
        index.set(node.id, node)
        for (const [, val] of node.entries) visit(val)
        break
      case 'map':
        index.set(node.id, node)
        for (const [k, v] of node.entries) {
          visit(k)
          visit(v)
        }
        break
      case 'set':
        index.set(node.id, node)
        for (const item of node.items) visit(item)
        break
      default:
        break
    }
  }
  for (const rec of records) {
    if (!rec) continue
    if ('kind' in rec && typeof rec.kind === 'string') {
      visit(rec as SerializedValue)
    } else {
      for (const val of Object.values(rec as Record<string, SerializedValue>)) {
        visit(val)
      }
    }
  }
  return index
}

export function resolveRef(
  value: SerializedValue | undefined,
  refs: Map<number, SerializedValue>,
): SerializedValue | undefined {
  if (!value) return undefined
  if (value.kind === 'ref') return refs.get(value.id)
  return value
}

export function formatSerialized(
  value: SerializedValue | undefined,
  refs?: Map<number, SerializedValue>,
  depth = 0,
): string {
  if (!value) return 'undefined'
  switch (value.kind) {
    case 'undefined':
      return 'undefined'
    case 'special':
      return value.value
    case 'primitive':
      return typeof value.value === 'string' ? JSON.stringify(value.value) : String(value.value)
    case 'function':
      return `ƒ ${value.name}()`
    case 'ref': {
      const target = refs?.get(value.id)
      if (!target || depth > 0) return `#${value.id}`
      return formatSerialized(target, refs, depth + 1)
    }
    case 'array': {
      if (depth >= 2) return `[Array(${value.length})]`
      const preview = value.items.slice(0, 8).map(item => formatSerialized(item, refs, depth + 1)).join(', ')
      const more = value.length > 8 ? `, …+${value.length - 8}` : ''
      return `[${preview}${more}]`
    }
    case 'set': {
      if (depth >= 2) return `Set(${value.items.length})`
      const preview = value.items.slice(0, 6).map(item => formatSerialized(item, refs, depth + 1)).join(', ')
      const more = value.items.length > 6 ? ', …' : ''
      return `Set{${preview}${more}}`
    }
    case 'map': {
      if (depth >= 2) return `Map(${value.entries.length})`
      const preview = value.entries
        .slice(0, 5)
        .map(([k, v]) => `${formatSerialized(k, refs, depth + 1)}⇒${formatSerialized(v, refs, depth + 1)}`)
        .join(', ')
      const more = value.entries.length > 5 ? ', …' : ''
      return `Map{${preview}${more}}`
    }
    case 'object': {
      const label = value.tag ? `${value.tag} ` : ''
      if (depth >= 2) return `${label}{…}`
      const preview = value.entries
        .slice(0, 5)
        .map(([k, v]) => `${k}: ${formatSerialized(v, refs, depth + 1)}`)
        .join(', ')
      const more = value.entries.length > 5 ? ', …' : ''
      return `${label}{${preview}${more}}`
    }
  }
}

export function valueFingerprint(value: SerializedValue | undefined): string {
  if (!value) return 'undefined'
  return JSON.stringify(value)
}
