import { priority, searchSteps } from './search'
import type { Algorithm, Candidate, Heuristic, SearchStep } from './search'
import type { GridMap } from './grid'

export interface Event {
  index: number
  line: number
  elapsed: number
}

export function recordSearch(map: GridMap, algorithm: Algorithm, mode: Heuristic) {
  const steps: SearchStep[] = []
  const events: Event[] = []
  const iterator = searchSteps(map, algorithm, mode)
  let elapsed = 0
  while (true) {
    const start = performance.now()
    const next = iterator.next()
    elapsed += performance.now() - start
    if (next.done) break
    const step = next.value
    const index = steps.push(step) - 1
    events.push({ index, line: 1, elapsed })
    if (step.path) events.push({ index, line: 2, elapsed })
    else {
      events.push({ index, line: 3, elapsed })
      if (step.added.length) events.push({ index, line: 4, elapsed })
      if (step.failed) events.push({ index, line: 5, elapsed })
    }
  }
  return { events, steps }
}

export function inspectSearch(trace: ReturnType<typeof recordSearch>, position: number, algorithm: Algorithm) {
  const event = trace.events[position - 1]
  const step = event ? trace.steps[event.index] : undefined
  const visited = new Set<number>()
  const frontier = new Map<number, Candidate>()
  // Rebuild from deltas, keeping the trace linear in the number of explored edges.
  for (let i = 0; event && i <= event.index; i++) {
    const item = trace.steps[i]
    visited.add(item.cell)
    frontier.delete(item.cell)
    if (i < event.index || event.line === 4) {
      for (const addition of item.added) frontier.set(addition.cell, addition)
    }
  }
  const pending = [...frontier.values()]
  if (algorithm === 'dfs') pending.sort((a, b) => b.order - a.order)
  if (algorithm === 'astar' || algorithm === 'dijkstra') pending.sort(priority)
  const path = new Set(event?.line === 2 ? step?.path : [])
  return { visited, path, pending, frontier, step, event }
}
