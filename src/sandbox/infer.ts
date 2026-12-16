import { buildRefIndex, formatSerialized, resolveRef, valueFingerprint } from './serialize'
import type { SerializedValue, TraceStep, VizGraph, VizGrid, VizItem } from './types'

export interface InferredArray {
  kind: 'array'
  id: string
  label: string
  values: (number | string | boolean | null)[]
  pointers: Record<string, number>
  changed: number[]
  highlight?: number[]
  sorted?: number[]
  preferredMode: 'bars' | 'cells'
  truncated?: boolean
  length: number
}

export interface InferredMatrix {
  kind: 'matrix'
  id: string
  label: string
  values: (number | string | boolean | null)[][]
  changed: [number, number][]
  active: [number, number][]
  rowLabels?: string[]
  colLabels?: string[]
}

export interface ListNodeView {
  id: number
  label: string
  pointers: string[]
  changed: boolean
}

export interface InferredList {
  kind: 'list'
  id: string
  label: string
  nodes: ListNodeView[]
  cycleTo: number | null
}

export interface TreeNodeView {
  id: number
  label: string
  pointers: string[]
  left?: TreeNodeView
  right?: TreeNodeView
  active?: boolean
}

export interface InferredTree {
  kind: 'tree'
  id: string
  label: string
  root: TreeNodeView
}

export interface InferredGraph {
  kind: 'graph'
  id: string
  label: string
  nodes: VizGraph['nodes']
  edges: VizGraph['edges']
  directed: boolean
}

export interface InferredGrid {
  kind: 'grid'
  id: string
  label: string
  grid: VizGrid
}

export interface InferredCollection {
  kind: 'collection'
  id: string
  label: string
  collectionType: 'map' | 'set'
  entries: { key: string; value?: string; changed: boolean }[]
}

export type VisualCard =
  | InferredArray
  | InferredMatrix
  | InferredList
  | InferredTree
  | InferredGraph
  | InferredGrid
  | InferredCollection

export interface WatchEntry {
  name: string
  scope: 'local' | 'closure' | 'global'
  value: SerializedValue
  formatted: string
  changed: boolean
  isNew: boolean
}

export interface InferredStepView {
  cards: VisualCard[]
  watches: WatchEntry[]
  refs: Map<number, SerializedValue>
}

const POINTER_NAME_RE =
  /^(i|j|k|l|r|m|p|q|u|v|x|y|lo|hi|low|high|left|right|mid|slow|fast|start|end|head|tail|pivot|idx|index|cur|curr|pos|top|best|minIdx|maxIdx|row|col|step|ptr|p1|p2|winL|winR|write|read)$/i

const ROW_NAME_RE = /^(i|r|row|y)$/i
const COL_NAME_RE = /^(j|c|col|x|w|cap|capacity)$/i

function toPrimitiveCell(v: SerializedValue | undefined): number | string | boolean | null {
  if (!v) return null
  if (v.kind === 'primitive') return v.value
  if (v.kind === 'special') return v.value
  if (v.kind === 'undefined') return null
  return formatSerialized(v)
}

function isScalar(v: SerializedValue | undefined): boolean {
  return !v || v.kind === 'primitive' || v.kind === 'special' || v.kind === 'undefined'
}

function getObjectField(
  obj: Extract<SerializedValue, { kind: 'object' }>,
  names: string[],
): SerializedValue | undefined {
  for (const name of names) {
    const found = obj.entries.find(([k]) => k === name)
    if (found) return found[1]
  }
  return undefined
}

function isBinaryTreeObject(v: SerializedValue | undefined): v is Extract<SerializedValue, { kind: 'object' }> {
  if (!v || v.kind !== 'object') return false
  const keys = new Set(v.entries.map(([k]) => k))
  const hasVal = keys.has('val') || keys.has('value') || keys.has('key') || keys.has('data')
  const hasBranch = keys.has('left') || keys.has('right')
  return hasVal && hasBranch && !keys.has('next')
}

function isLinkedListObject(v: SerializedValue | undefined): v is Extract<SerializedValue, { kind: 'object' }> {
  if (!v || v.kind !== 'object') return false
  const keys = new Set(v.entries.map(([k]) => k))
  const hasVal = keys.has('val') || keys.has('value') || keys.has('key') || keys.has('data')
  return hasVal && keys.has('next') && !keys.has('left') && !keys.has('right')
}

function is2DMatrix(
  v: Extract<SerializedValue, { kind: 'array' }>,
  refs: Map<number, SerializedValue>,
): boolean {
  if (v.items.length === 0) return false
  let hasRow = false
  for (const rowItem of v.items) {
    const row = resolveRef(rowItem, refs)
    if (!row || row.kind !== 'array') return false
    if (row.items.length > 0) hasRow = true
    if (!row.items.every(cell => isScalar(resolveRef(cell, refs)))) return false
  }
  return hasRow
}

function is1DArray(
  v: Extract<SerializedValue, { kind: 'array' }>,
  refs: Map<number, SerializedValue>,
): boolean {
  return v.items.every(item => isScalar(resolveRef(item, refs)))
}

function isAdjacencyGraph(
  name: string,
  v: SerializedValue | undefined,
  refs: Map<number, SerializedValue>,
): boolean {
  if (!v) return false
  if (v.kind === 'object') {
    if (v.entries.length < 2) return false
    const allArrays = v.entries.every(([, val]) => {
      const resolved = resolveRef(val, refs)
      return resolved?.kind === 'array'
    })
    return allArrays && (/graph|adj|edges|neighbors|dag|net/i.test(name) || v.entries.length >= 3)
  }
  if (v.kind === 'map' && v.entries.length >= 2) {
    const allArrays = v.entries.every(([, val]) => resolveRef(val, refs)?.kind === 'array')
    return allArrays && /graph|adj|edges|neighbors|dag|net/i.test(name)
  }
  return false
}

function convertVizItem(item: VizItem, idx: number, refs: Map<number, SerializedValue>): VisualCard | null {
  switch (item.type) {
    case 'array': {
      const allNumbers = item.values.length >= 2 && item.values.every(v => typeof v === 'number')
      return {
        kind: 'array',
        id: `viz-array-${idx}`,
        label: item.label || 'Array',
        values: item.values,
        pointers: item.pointers ?? {},
        changed: [],
        highlight: item.highlight,
        sorted: item.sorted,
        preferredMode: item.mode ?? (allNumbers ? 'bars' : 'cells'),
        length: item.values.length,
      }
    }
    case 'matrix':
      return {
        kind: 'matrix',
        id: `viz-matrix-${idx}`,
        label: item.label || 'Matrix',
        values: item.values,
        changed: [],
        active: item.active ?? item.highlight ?? [],
        rowLabels: item.rowLabels,
        colLabels: item.colLabels,
      }
    case 'graph':
      return {
        kind: 'graph',
        id: `viz-graph-${idx}`,
        label: item.label || 'Graph',
        nodes: item.nodes,
        edges: item.edges,
        directed: item.directed ?? false,
      }
    case 'grid':
      return {
        kind: 'grid',
        id: `viz-grid-${idx}`,
        label: item.label || 'Grid',
        grid: item,
      }
    case 'tree': {
      const localRefs = buildRefIndex(item.root)
      for (const [k, v] of refs.entries()) {
        if (!localRefs.has(k)) localRefs.set(k, v)
      }
      const rootNode = buildTreeView(item.root, localRefs, new Map(), new Set(), item.activeValues)
      if (!rootNode) return null
      return {
        kind: 'tree',
        id: `viz-tree-${idx}`,
        label: item.label || 'Tree',
        root: rootNode,
      }
    }
  }
}

function buildTreeView(
  val: SerializedValue | undefined,
  refs: Map<number, SerializedValue>,
  objPointers: Map<number, string[]>,
  seen: Set<number>,
  activeValues?: (string | number)[],
): TreeNodeView | undefined {
  const resolved = resolveRef(val, refs)
  if (!resolved || resolved.kind !== 'object') return undefined
  if (seen.has(resolved.id)) return undefined
  seen.add(resolved.id)
  const rawVal = getObjectField(resolved, ['val', 'value', 'key', 'data'])
  const label = rawVal?.kind === 'primitive' ? String(rawVal.value) : formatSerialized(rawVal, refs)
  const left = buildTreeView(getObjectField(resolved, ['left']), refs, objPointers, seen, activeValues)
  const right = buildTreeView(getObjectField(resolved, ['right']), refs, objPointers, seen, activeValues)
  const pointers = objPointers.get(resolved.id) ?? []
  const active =
    pointers.length > 0 ||
    (activeValues !== undefined && rawVal?.kind === 'primitive' && activeValues.includes(rawVal.value as string | number))
  return { id: resolved.id, label, pointers, left, right, active }
}

function collectTreeIds(node: TreeNodeView | undefined, out: Set<number>) {
  if (!node) return
  out.add(node.id)
  collectTreeIds(node.left, out)
  collectTreeIds(node.right, out)
}

function buildListView(
  startVal: SerializedValue,
  refs: Map<number, SerializedValue>,
  objPointers: Map<number, string[]>,
  prevRefs: Map<number, SerializedValue>,
): { nodes: ListNodeView[]; cycleTo: number | null; visitedIds: Set<number> } | null {
  const nodes: ListNodeView[] = []
  const indexById = new Map<number, number>()
  const visitedIds = new Set<number>()
  let cursor: SerializedValue | undefined = resolveRef(startVal, refs)
  let cycleTo: number | null = null

  while (cursor && cursor.kind === 'object' && nodes.length < 32) {
    if (indexById.has(cursor.id)) {
      cycleTo = indexById.get(cursor.id)!
      break
    }
    indexById.set(cursor.id, nodes.length)
    visitedIds.add(cursor.id)
    const rawVal = getObjectField(cursor, ['val', 'value', 'key', 'data'])
    const label = rawVal?.kind === 'primitive' ? String(rawVal.value) : formatSerialized(rawVal, refs)
    const prevNode = prevRefs.get(cursor.id)
    let changed = false
    if (prevNode && prevNode.kind === 'object') {
      const prevRaw = getObjectField(prevNode, ['val', 'value', 'key', 'data'])
      changed = valueFingerprint(rawVal) !== valueFingerprint(prevRaw)
    }
    nodes.push({
      id: cursor.id,
      label,
      pointers: objPointers.get(cursor.id) ?? [],
      changed,
    })
    cursor = resolveRef(getObjectField(cursor, ['next']), refs)
  }

  if (!nodes.length) return null
  return { nodes, cycleTo, visitedIds }
}

function buildAdjacencyGraphCard(
  name: string,
  val: Extract<SerializedValue, { kind: 'object' | 'map' }>,
  refs: Map<number, SerializedValue>,
  scalarActiveNodes: Set<string>,
): InferredGraph {
  const nodeMap = new Map<string, VizGraph['nodes'][number]>()
  const edges: VizGraph['edges'] = []

  const pairs: [string, SerializedValue][] =
    val.kind === 'object'
      ? val.entries
      : val.entries.map(([k, v]) => [formatSerialized(k, refs).replace(/^"|"$/g, ''), v])

  for (const [u, listVal] of pairs) {
    if (!nodeMap.has(u)) {
      nodeMap.set(u, { id: u, label: u, state: scalarActiveNodes.has(u) ? 'active' : 'default' })
    }
    const list = resolveRef(listVal, refs)
    if (!list || list.kind !== 'array') continue
    for (const edgeItem of list.items) {
      const resolved = resolveRef(edgeItem, refs)
      if (!resolved) continue
      if (resolved.kind === 'primitive') {
        const v = String(resolved.value)
        if (!nodeMap.has(v)) nodeMap.set(v, { id: v, label: v, state: scalarActiveNodes.has(v) ? 'active' : 'default' })
        edges.push({ from: u, to: v })
      } else if (resolved.kind === 'array' && resolved.items.length >= 1) {
        const target = toPrimitiveCell(resolveRef(resolved.items[0], refs))
        const weight = resolved.items.length >= 2 ? toPrimitiveCell(resolveRef(resolved.items[1], refs)) : undefined
        if (target !== null) {
          const v = String(target)
          if (!nodeMap.has(v)) nodeMap.set(v, { id: v, label: v, state: scalarActiveNodes.has(v) ? 'active' : 'default' })
          edges.push({ from: u, to: v, weight: weight === null ? undefined : (weight as string | number) })
        }
      } else if (resolved.kind === 'object') {
        const target = toPrimitiveCell(getObjectField(resolved, ['to', 'node', 'v', 'id']))
        const weight = toPrimitiveCell(getObjectField(resolved, ['weight', 'w', 'cost']))
        if (target !== null) {
          const v = String(target)
          if (!nodeMap.has(v)) nodeMap.set(v, { id: v, label: v, state: scalarActiveNodes.has(v) ? 'active' : 'default' })
          edges.push({ from: u, to: v, weight: weight === null ? undefined : (weight as string | number) })
        }
      }
    }
  }

  return {
    kind: 'graph',
    id: `graph-${name}`,
    label: name,
    nodes: [...nodeMap.values()],
    edges,
    directed: true,
  }
}

export function inferStepView(
  step: TraceStep | undefined,
  prevStep: TraceStep | undefined,
  selectedFrameIndex?: number,
): InferredStepView {
  if (!step) return { cards: [], watches: [], refs: new Map() }

  const refs = buildRefIndex(
    step.globals,
    ...step.stack.flatMap(frame => [frame.locals, frame.args]),
  )
  const prevRefs = prevStep
    ? buildRefIndex(prevStep.globals, ...prevStep.stack.flatMap(frame => [frame.locals, frame.args]))
    : new Map<number, SerializedValue>()

  const frameIdx =
    step.stack.length > 0
      ? Math.max(0, Math.min(step.stack.length - 1, selectedFrameIndex ?? step.stack.length - 1))
      : -1
  const activeFrame = frameIdx >= 0 ? step.stack[frameIdx] : undefined
  const prevActiveFrame =
    prevStep && activeFrame
      ? prevStep.stack.find(f => f.id === activeFrame.id) ?? prevStep.stack.at(-1)
      : undefined

  // Build watches & scope variable pool
  const watchMap = new Map<string, { scope: WatchEntry['scope']; value: SerializedValue }>()
  if (activeFrame) {
    for (const [k, v] of Object.entries(activeFrame.locals)) {
      watchMap.set(k, { scope: 'local', value: v })
    }
  }
  // Include outer stack frame structures / closure vars
  for (let idx = frameIdx - 1; idx >= 0; idx--) {
    for (const [k, v] of Object.entries(step.stack[idx].locals)) {
      if (!watchMap.has(k)) watchMap.set(k, { scope: 'closure', value: v })
    }
  }
  for (const [k, v] of Object.entries(step.globals)) {
    if (!watchMap.has(k)) watchMap.set(k, { scope: 'global', value: v })
  }

  const prevVarLookup = new Map<string, SerializedValue>()
  if (prevActiveFrame) {
    for (const [k, v] of Object.entries(prevActiveFrame.locals)) prevVarLookup.set(k, v)
  }
  if (prevStep) {
    for (const frame of prevStep.stack) {
      for (const [k, v] of Object.entries(frame.locals)) {
        if (!prevVarLookup.has(k)) prevVarLookup.set(k, v)
      }
    }
    for (const [k, v] of Object.entries(prevStep.globals)) {
      if (!prevVarLookup.has(k)) prevVarLookup.set(k, v)
    }
  }

  const watches: WatchEntry[] = []
  for (const [name, { scope, value }] of watchMap.entries()) {
    const prevVal = prevVarLookup.get(name)
    const isNew = prevStep !== undefined && prevVal === undefined
    const changed = prevStep !== undefined && prevVal !== undefined && valueFingerprint(value) !== valueFingerprint(prevVal)
    watches.push({
      name,
      scope,
      value,
      formatted: formatSerialized(value, refs),
      changed,
      isNew,
    })
  }

  // Extract integer pointers and object-id pointers
  const intPointers: [string, number][] = []
  const objPointers = new Map<number, string[]>()
  const scalarActiveNodes = new Set<string>()
  let activeRow: number | null = null
  let activeCol: number | null = null

  for (const [name, { scope, value }] of watchMap.entries()) {
    if (scope === 'local' || step.stack.length === 0) {
      if (value.kind === 'primitive' && typeof value.value === 'number' && Number.isInteger(value.value)) {
        if (POINTER_NAME_RE.test(name)) intPointers.push([name, value.value])
        if (activeRow === null && ROW_NAME_RE.test(name)) activeRow = value.value
        if (activeCol === null && COL_NAME_RE.test(name)) activeCol = value.value
      }
      if (value.kind === 'primitive' && /^(u|v|curr|cur|node|next|target)$/i.test(name)) {
        scalarActiveNodes.add(String(value.value))
      }
    }
    const targetId = value.kind === 'ref' ? value.id : value.kind === 'object' ? value.id : undefined
    if (targetId !== undefined) {
      const list = objPointers.get(targetId) ?? []
      list.push(name)
      objPointers.set(targetId, list)
    }
  }

  const cards: VisualCard[] = []
  const explicitViz = step.viz ?? []
  explicitViz.forEach((item, idx) => {
    const converted = convertVizItem(item, idx, refs)
    if (converted) cards.push(converted)
  })

  // Track rendered object IDs to prevent duplicate views of subtrees / list tails / aliased arrays
  const renderedObjectIds = new Set<number>()

  // Pass 1: Linked lists & Binary trees (prefer root/head/dummy candidates first)
  const listCandidates: [string, Extract<SerializedValue, { kind: 'object' }>][] = []
  const treeCandidates: [string, Extract<SerializedValue, { kind: 'object' }>][] = []

  for (const [name, { value }] of watchMap.entries()) {
    const resolved = resolveRef(value, refs)
    if (!resolved) continue
    if (isBinaryTreeObject(resolved)) treeCandidates.push([name, resolved])
    else if (isLinkedListObject(resolved)) listCandidates.push([name, resolved])
  }

  // Sort candidates so dummy/head/root come first, ensuring sub-pointers fold into the full structure
  const headRank = (name: string) =>
    /^(dummy|sentinel)$/i.test(name) ? 0 : /^(head|root|list|l1|l2|tree)$/i.test(name) ? 1 : 2
  listCandidates.sort((a, b) => headRank(a[0]) - headRank(b[0]))
  treeCandidates.sort((a, b) => headRank(a[0]) - headRank(b[0]))

  for (const [name, obj] of listCandidates) {
    if (renderedObjectIds.has(obj.id)) continue
    const listView = buildListView(obj, refs, objPointers, prevRefs)
    if (!listView) continue
    for (const id of listView.visitedIds) renderedObjectIds.add(id)
    cards.push({
      kind: 'list',
      id: `list-${name}-${obj.id}`,
      label: name,
      nodes: listView.nodes,
      cycleTo: listView.cycleTo,
    })
  }

  for (const [name, obj] of treeCandidates) {
    if (renderedObjectIds.has(obj.id)) continue
    const treeRoot = buildTreeView(obj, refs, objPointers, new Set())
    if (!treeRoot) continue
    collectTreeIds(treeRoot, renderedObjectIds)
    cards.push({
      kind: 'tree',
      id: `tree-${name}-${obj.id}`,
      label: name,
      root: treeRoot,
    })
  }

  // Pass 2: Matrices, Arrays, Graphs, Maps, Sets
  for (const [name, { value }] of watchMap.entries()) {
    const resolved = resolveRef(value, refs)
    if (!resolved) continue
    if ('id' in resolved && renderedObjectIds.has(resolved.id)) continue

    if (resolved.kind === 'array' && is2DMatrix(resolved, refs)) {
      renderedObjectIds.add(resolved.id)
      const values = resolved.items.map(rowItem => {
        const row = resolveRef(rowItem, refs) as Extract<SerializedValue, { kind: 'array' }>
        return row.items.map(cell => toPrimitiveCell(resolveRef(cell, refs)))
      })
      const changed: [number, number][] = []
      const prevRaw = resolveRef(prevVarLookup.get(name), prevRefs)
      if (prevRaw && prevRaw.kind === 'array') {
        values.forEach((row, r) => {
          const prevRow = resolveRef(prevRaw.items[r], prevRefs)
          if (!prevRow || prevRow.kind !== 'array') return
          row.forEach((cell, c) => {
            const prevCell = toPrimitiveCell(resolveRef(prevRow.items[c], prevRefs))
            if (cell !== prevCell) changed.push([r, c])
          })
        })
      }
      const active: [number, number][] = []
      if (
        activeRow !== null &&
        activeCol !== null &&
        activeRow >= 0 &&
        activeRow < values.length &&
        activeCol >= 0 &&
        activeCol < (values[activeRow]?.length ?? 0)
      ) {
        active.push([activeRow, activeCol])
      }
      cards.push({
        kind: 'matrix',
        id: `matrix-${name}-${resolved.id}`,
        label: name,
        values,
        changed,
        active,
      })
      continue
    }

    if (resolved.kind === 'array' && is1DArray(resolved, refs)) {
      renderedObjectIds.add(resolved.id)
      const values = resolved.items.map(item => toPrimitiveCell(resolveRef(item, refs)))
      const changed: number[] = []
      const prevRaw = resolveRef(prevVarLookup.get(name), prevRefs)
      if (prevRaw && prevRaw.kind === 'array') {
        values.forEach((cell, idx) => {
          if (idx >= prevRaw.items.length) changed.push(idx)
          else if (cell !== toPrimitiveCell(resolveRef(prevRaw.items[idx], prevRefs))) changed.push(idx)
        })
      }
      const pointers: Record<string, number> = {}
      for (const [pName, pVal] of intPointers) {
        if (pVal >= 0 && pVal < values.length) pointers[pName] = pVal
      }
      const allNonNegativeNumbers =
        values.length >= 2 &&
        values.length <= 32 &&
        values.every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0)
      const preferredMode =
        allNonNegativeNumbers && !/dp|dist|memo|stack|queue|path|res|ans|result/i.test(name) ? 'bars' : 'cells'
      cards.push({
        kind: 'array',
        id: `array-${name}-${resolved.id}`,
        label: name,
        values,
        pointers,
        changed,
        preferredMode,
        truncated: resolved.truncated,
        length: resolved.length,
      })
      continue
    }

    if (isAdjacencyGraph(name, resolved, refs) && (resolved.kind === 'object' || resolved.kind === 'map')) {
      renderedObjectIds.add(resolved.id)
      cards.push(buildAdjacencyGraphCard(name, resolved, refs, scalarActiveNodes))
      continue
    }

    if (resolved.kind === 'map') {
      renderedObjectIds.add(resolved.id)
      const prevRaw = resolveRef(prevVarLookup.get(name), prevRefs)
      const prevEntries = new Map<string, string>()
      if (prevRaw && prevRaw.kind === 'map') {
        for (const [pk, pv] of prevRaw.entries) {
          prevEntries.set(formatSerialized(pk, prevRefs), formatSerialized(pv, prevRefs))
        }
      }
      const entries = resolved.entries.map(([k, v]) => {
        const ks = formatSerialized(k, refs)
        const vs = formatSerialized(v, refs)
        return { key: ks, value: vs, changed: prevStep !== undefined && prevEntries.get(ks) !== vs }
      })
      cards.push({
        kind: 'collection',
        id: `map-${name}-${resolved.id}`,
        label: name,
        collectionType: 'map',
        entries,
      })
      continue
    }

    if (resolved.kind === 'set') {
      renderedObjectIds.add(resolved.id)
      const prevRaw = resolveRef(prevVarLookup.get(name), prevRefs)
      const prevItems = new Set<string>()
      if (prevRaw && prevRaw.kind === 'set') {
        for (const pi of prevRaw.items) prevItems.add(formatSerialized(pi, prevRefs))
      }
      const entries = resolved.items.map(item => {
        const ks = formatSerialized(item, refs)
        return { key: ks, changed: prevStep !== undefined && !prevItems.has(ks) }
      })
      cards.push({
        kind: 'collection',
        id: `set-${name}-${resolved.id}`,
        label: name,
        collectionType: 'set',
        entries,
      })
    }
  }

  return { cards, watches, refs }
}
