import { colOf, rowOf } from './grid'
import type { CellId, GridMap } from './grid'
import { PriorityQueue } from './priority-queue'

export const ALGORITHMS = ['bfs', 'dfs', 'dijkstra', 'astar'] as const
export type Algorithm = typeof ALGORITHMS[number]
export type Heuristic = 'manhattan' | 'euclidean' | 'zero'

export interface Candidate {
  cell: CellId
  from: CellId
  cost: number
  heuristic: number
  order: number
}

export interface SearchStep extends Candidate {
  added: Candidate[]
  pending: number
  path?: CellId[]
  failed?: boolean
}

export interface SearchResult {
  found: boolean
  path: CellId[]
  distance: number | null
  cost: number | null
  visited: CellId[]
  elapsedMs: number
  peak: number
}

const ROOT = -1
const UNSEEN = -2

export function neighbors(map: GridMap, cell: CellId): CellId[] {
  const { rows, cols, walls } = map
  const row = rowOf(cell, cols)
  const col = colOf(cell, cols)
  const result: CellId[] = []
  if (row > 0 && !walls.has(cell - cols)) result.push(cell - cols)
  if (col + 1 < cols && !walls.has(cell + 1)) result.push(cell + 1)
  if (row + 1 < rows && !walls.has(cell + cols)) result.push(cell + cols)
  if (col > 0 && !walls.has(cell - 1)) result.push(cell - 1)
  return result
}

export function estimate(map: GridMap, cell: CellId, mode: Heuristic) {
  const dx = Math.abs(colOf(map.goal, map.cols) - colOf(cell, map.cols))
  const dy = Math.abs(rowOf(map.goal, map.cols) - rowOf(cell, map.cols))
  if (mode === 'zero') return 0
  return mode === 'manhattan' ? dx + dy : Math.hypot(dx, dy)
}

function reconstruct(goal: CellId, parents: Int32Array) {
  const path = []
  for (let cell = goal; cell !== ROOT; cell = parents[cell]) path.push(cell)
  return path.reverse()
}

export function priority(a: Candidate, b: Candidate) {
  return (a.cost + a.heuristic) - (b.cost + b.heuristic)
    || a.heuristic - b.heuristic || a.order - b.order
}

export function* searchSteps(map: GridMap, algorithm: Algorithm, mode: Heuristic = 'manhattan'):
  Generator<SearchStep, void, void> {
  const { rows, cols, start, goal, walls } = map
  const size = rows * cols
  if (!Number.isSafeInteger(rows) || !Number.isSafeInteger(cols) || rows <= 0 || cols <= 0
    || !Number.isSafeInteger(size)) throw new RangeError('Invalid grid dimensions')
  for (const cell of [start, goal]) {
    if (!Number.isInteger(cell) || cell < 0 || cell >= size || walls.has(cell)) {
      throw new RangeError('Invalid endpoint')
    }
  }
  for (const weight of map.terrain?.values() ?? []) {
    if (!Number.isFinite(weight) || weight < 1) throw new RangeError('Invalid terrain cost')
  }

  const parents = new Int32Array(size).fill(UNSEEN)
  const distance = new Float64Array(size).fill(Infinity)
  const heap = new PriorityQueue<Candidate>(priority)
  const linear: Candidate[] = []
  let head = 0
  let order = 0
  const byCost = algorithm === 'astar' || algorithm === 'dijkstra'
  const pendingCount = () => byCost ? heap.size : linear.length - head

  function enqueue(cell: number, from: number, cost: number) {
    const heuristic = algorithm === 'astar' ? estimate(map, cell, mode) : 0
    const item = { cell, from, cost, heuristic, order: order++ }
    distance[cell] = cost
    if (byCost) heap.push(item)
    else linear.push(item)
    return item
  }

  enqueue(start, ROOT, 0)
  // A stack or heap may contain superseded entries. Only publish live expansions.
  function take(): Candidate | undefined {
    while (pendingCount()) {
      const next = byCost ? heap.pop()! : algorithm === 'dfs' ? linear.pop()! : linear[head++]
      if (parents[next.cell] !== UNSEEN) continue
      if (byCost && next.cost !== distance[next.cell]) continue
      return next
    }
  }
  let current = take()
  while (current) {
    const { cell, from, cost } = current
    parents[cell] = from
    const added: Candidate[] = []
    if (cell === goal) {
      yield { ...current, pending: pendingCount(), added, path: reconstruct(cell, parents) }
      return
    }
    const adjacent = neighbors(map, cell)
    if (algorithm === 'dfs') adjacent.reverse()
    for (const next of adjacent) {
      if (parents[next] !== UNSEEN) continue
      const nextCost = cost + (map.terrain?.get(next) ?? 1)
      if (algorithm === 'bfs' && distance[next] !== Infinity) continue
      if (byCost && nextCost >= distance[next]) continue
      added.push(enqueue(next, cell, nextCost))
    }
    const pending = pendingCount()
    const following = take()
    yield { ...current, added, pending, failed: !following }
    current = following
  }
}

export function runSearch(map: GridMap, algorithm: Algorithm, mode: Heuristic = 'manhattan'): SearchResult {
  const startedAt = performance.now()
  const visited: CellId[] = []
  let path: CellId[] = []
  let cost = null
  let peak = 1
  for (const step of searchSteps(map, algorithm, mode)) {
    visited.push(step.cell)
    peak = Math.max(peak, step.pending)
    if (step.path) {
      path = step.path
      cost = step.cost
    }
  }
  const elapsedMs = performance.now() - startedAt
  const found = path.length > 0
  return { found, path, cost, distance: found ? path.length - 1 : null, visited, elapsedMs, peak }
}

export function compareAlgorithms(map: GridMap, mode: Heuristic = 'manhattan', samples = 1) {
  return ALGORITHMS.map(algorithm => {
    const result = runSearch(map, algorithm, mode)
    const times = [result.elapsedMs]
    for (let i = 1; i < samples; i++) times.push(runSearch(map, algorithm, mode).elapsedMs)
    times.sort((a, b) => a - b)
    const middle = Math.floor(times.length / 2)
    const elapsedMs = (times[middle] + times[times.length - 1 - middle]) / 2
    return { algorithm, ...result, elapsedMs }
  })
}
