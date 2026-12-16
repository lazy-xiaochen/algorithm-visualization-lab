import { createSerializeContext, serializeValue } from './serialize'
import type { VizArray, VizGraph, VizGrid, VizItem, VizMatrix, VizTree } from './types'

type PrimitiveCell = number | string | boolean | null

function toCell(value: unknown): PrimitiveCell {
  if (value === null || value === undefined) return null
  if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean') {
    if (typeof value === 'number' && !Number.isFinite(value)) return String(value)
    return value
  }
  return String(value)
}

export interface VizCollector {
  api: Record<string, unknown>
  flush(): { items: VizItem[]; note?: string }
}

export function createVizCollector(onExplicitStep: (line?: number) => void): VizCollector {
  let pending: VizItem[] = []
  let pendingNote: string | undefined

  function push(item: VizItem, immediate?: boolean) {
    pending.push(item)
    if (immediate) onExplicitStep()
  }

  const api = {
    array(
      values: unknown[],
      options: {
        label?: string
        pointers?: Record<string, number>
        highlight?: number[]
        sorted?: number[]
        mode?: 'bars' | 'cells'
        step?: boolean
      } = {},
    ) {
      if (!Array.isArray(values)) return
      const item: VizArray = {
        type: 'array',
        label: options.label,
        values: values.slice(0, 64).map(toCell),
        pointers: options.pointers ? { ...options.pointers } : undefined,
        highlight: options.highlight ? [...options.highlight] : undefined,
        sorted: options.sorted ? [...options.sorted] : undefined,
        mode: options.mode,
      }
      push(item, options.step)
    },

    matrix(
      values: unknown[][],
      options: {
        label?: string
        active?: [number, number][]
        highlight?: [number, number][]
        rowLabels?: string[]
        colLabels?: string[]
        step?: boolean
      } = {},
    ) {
      if (!Array.isArray(values)) return
      const item: VizMatrix = {
        type: 'matrix',
        label: options.label,
        values: values.slice(0, 24).map(row => (Array.isArray(row) ? row.slice(0, 24).map(toCell) : [toCell(row)])),
        active: options.active?.map(([r, c]) => [r, c]),
        highlight: options.highlight?.map(([r, c]) => [r, c]),
        rowLabels: options.rowLabels?.slice(),
        colLabels: options.colLabels?.slice(),
      }
      push(item, options.step)
    },

    graph(
      nodes: (string | number | { id: string | number; label?: string; state?: 'default' | 'active' | 'visited' | 'path' })[],
      edges: ([string | number, string | number, (number | string)?] | {
        from: string | number
        to: string | number
        weight?: number | string
        active?: boolean
        path?: boolean
      })[],
      options: { label?: string; directed?: boolean; step?: boolean } = {},
    ) {
      if (!Array.isArray(nodes) || !Array.isArray(edges)) return
      const item: VizGraph = {
        type: 'graph',
        label: options.label,
        directed: options.directed,
        nodes: nodes.slice(0, 32).map(n =>
          typeof n === 'object' && n !== null
            ? { id: n.id, label: n.label, state: n.state }
            : { id: n, label: String(n) },
        ),
        edges: edges.slice(0, 96).map(e =>
          Array.isArray(e)
            ? { from: e[0], to: e[1], weight: e[2] }
            : { from: e.from, to: e.to, weight: e.weight, active: e.active, path: e.path },
        ),
      }
      push(item, options.step)
    },

    tree(
      root: unknown,
      options: { label?: string; activeValues?: (string | number)[]; step?: boolean } = {},
    ) {
      const ctx = createSerializeContext()
      const item: VizTree = {
        type: 'tree',
        label: options.label,
        root: serializeValue(root, ctx),
        activeValues: options.activeValues?.slice(),
      }
      push(item, options.step)
    },

    grid(
      options: Omit<VizGrid, 'type'> & { step?: boolean },
    ) {
      if (!options || typeof options.rows !== 'number' || typeof options.cols !== 'number') return
      const item: VizGrid = {
        type: 'grid',
        label: options.label,
        rows: Math.min(36, Math.max(1, Math.floor(options.rows))),
        cols: Math.min(60, Math.max(1, Math.floor(options.cols))),
        walls: options.walls?.map(([r, c]) => [r, c]),
        start: options.start ? [options.start[0], options.start[1]] : undefined,
        goal: options.goal ? [options.goal[0], options.goal[1]] : undefined,
        visited: options.visited?.map(([r, c]) => [r, c]),
        frontier: options.frontier?.map(([r, c]) => [r, c]),
        path: options.path?.map(([r, c]) => [r, c]),
        current: options.current ? [options.current[0], options.current[1]] : undefined,
      }
      push(item, options.step)
    },

    note(text: string) {
      pendingNote = String(text)
    },

    step(note?: string) {
      if (note !== undefined) pendingNote = String(note)
      onExplicitStep()
    },
  }

  return {
    api,
    flush() {
      const items = pending
      const note = pendingNote
      pending = []
      pendingNote = undefined
      return { items, note }
    },
  }
}
