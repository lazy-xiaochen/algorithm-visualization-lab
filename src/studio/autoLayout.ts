import type { GraphLayer, GraphNode } from './types'

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

/** Arrange nodes evenly on a clean ellipse centered in the 1000x600 logical stage. */
export function layoutGraphCircle(layer: GraphLayer): GraphLayer {
  const n = layer.nodes.length
  if (n === 0) return layer
  if (n === 1) {
    return { ...layer, nodes: [{ ...layer.nodes[0], x: 500, y: 300 }] }
  }
  const rx = n <= 4 ? 260 : 340
  const ry = n <= 4 ? 175 : 210
  const nodes: GraphNode[] = layer.nodes.map((node, idx) => {
    const angle = (idx / n) * Math.PI * 2 - Math.PI / 2
    return {
      ...node,
      x: Math.round(500 + Math.cos(angle) * rx),
      y: Math.round(300 + Math.sin(angle) * ry),
    }
  })
  return { ...layer, nodes }
}

/** Arrange nodes on a balanced rows x cols lattice. */
export function layoutGraphGrid(layer: GraphLayer): GraphLayer {
  const n = layer.nodes.length
  if (n === 0) return layer
  const cols = Math.ceil(Math.sqrt(n * 1.45))
  const rows = Math.ceil(n / cols)
  const padX = 130
  const padY = 110
  const spanX = 1000 - padX * 2
  const spanY = 600 - padY * 2

  const nodes: GraphNode[] = layer.nodes.map((node, idx) => {
    const r = Math.floor(idx / cols)
    const c = idx % cols
    const rowCount = r === rows - 1 ? n - r * cols : cols
    const rowSpanX = rowCount === 1 ? 0 : spanX
    const x = rowCount === 1 ? 500 : padX + (c * rowSpanX) / (rowCount - 1)
    const y = rows === 1 ? 300 : padY + (r * spanY) / (rows - 1)
    return {
      ...node,
      x: Math.round(clamp(x, 80, 920)),
      y: Math.round(clamp(y, 80, 520)),
    }
  })
  return { ...layer, nodes }
}

/**
 * Tidy hierarchical tree layout starting from the first zero-indegree node
 * (or node 0 if cyclic). Disconnected components are placed cleanly alongside.
 */
export function layoutGraphTree(layer: GraphLayer): GraphLayer {
  const n = layer.nodes.length
  if (n === 0) return layer
  if (n === 1) return { ...layer, nodes: [{ ...layer.nodes[0], x: 500, y: 180 }] }

  const ids = layer.nodes.map(node => node.id)
  const idSet = new Set(ids)
  const indegree = new Map<string, number>(ids.map(id => [id, 0]))
  const children = new Map<string, string[]>(ids.map(id => [id, []]))

  for (const edge of layer.edges) {
    if (!idSet.has(edge.from) || !idSet.has(edge.to) || edge.from === edge.to) continue
    children.get(edge.from)!.push(edge.to)
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1)
  }

  const visited = new Set<string>()
  const depth = new Map<string, number>()
  const levels = new Map<number, string[]>()

  function bfsFrom(rootId: string) {
    const queue: [string, number][] = [[rootId, 0]]
    visited.add(rootId)
    while (queue.length) {
      const [u, d] = queue.shift()!
      depth.set(u, d)
      const list = levels.get(d) ?? []
      list.push(u)
      levels.set(d, list)
      for (const v of children.get(u) ?? []) {
        if (!visited.has(v)) {
          visited.add(v)
          queue.push([v, d + 1])
        }
      }
      // Also traverse undirected neighbors if graph is undirected
      if (!layer.directed) {
        for (const edge of layer.edges) {
          if (edge.to === u && !visited.has(edge.from)) {
            visited.add(edge.from)
            queue.push([edge.from, d + 1])
          }
        }
      }
    }
  }

  // Pick zero-indegree roots first
  const roots = ids.filter(id => (indegree.get(id) ?? 0) === 0)
  if (roots.length > 0) {
    for (const r of roots) {
      if (!visited.has(r)) bfsFrom(r)
    }
  }
  for (const id of ids) {
    if (!visited.has(id)) bfsFrom(id)
  }

  const maxDepth = Math.max(0, ...levels.keys())
  const pos = new Map<string, { x: number; y: number }>()
  for (let d = 0; d <= maxDepth; d++) {
    const row = levels.get(d) ?? []
    const y = maxDepth === 0 ? 300 : Math.round(105 + (d * 395) / maxDepth)
    row.forEach((id, idx) => {
      const x = Math.round(95 + ((idx + 0.5) * 810) / Math.max(1, row.length))
      pos.set(id, { x, y })
    })
  }

  return {
    ...layer,
    nodes: layer.nodes.map(node => {
      const p = pos.get(node.id)
      return p ? { ...node, x: p.x, y: p.y } : node
    }),
  }
}

/**
 * Snap dragged coordinates (lx, ly) to nearby sibling nodes on X or Y axis
 * within `threshold` logical units, returning snapped coords + guide lines.
 */
export function snapNodePosition(
  nodes: GraphNode[],
  movingNodeId: string,
  lx: number,
  ly: number,
  threshold = 14,
): { x: number; y: number; guideX?: number; guideY?: number } {
  let x = Math.round(clamp(lx, 45, 955))
  let y = Math.round(clamp(ly, 45, 555))
  let bestDx = threshold + 1
  let bestDy = threshold + 1
  let guideX: number | undefined
  let guideY: number | undefined

  for (const other of nodes) {
    if (other.id === movingNodeId) continue
    const dx = Math.abs(other.x - x)
    if (dx <= threshold && dx < bestDx) {
      bestDx = dx
      guideX = other.x
    }
    const dy = Math.abs(other.y - y)
    if (dy <= threshold && dy < bestDy) {
      bestDy = dy
      guideY = other.y
    }
  }

  if (guideX !== undefined) x = guideX
  if (guideY !== undefined) y = guideY
  return { x, y, guideX, guideY }
}
