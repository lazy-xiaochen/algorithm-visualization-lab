import { exampleGrid, GRID_LIMITS, TERRAIN_COSTS } from './grid'
import type { GridMap } from './grid'
import { ALGORITHMS } from './search'
import type { Algorithm, Heuristic } from './search'

export interface Experiment {
  map: GridMap
  algorithm: Algorithm
  heuristic: Heuristic
}

export function initialExperiment(): Experiment {
  return { map: exampleGrid(), algorithm: 'bfs', heuristic: 'manhattan' }
}

export function serialize({ map, algorithm, heuristic }: Experiment) {
  const { rows, cols, start, goal } = map
  // Two four-bit terrain codes per byte. Only map and search settings travel.
  const bytes = new Uint8Array(Math.ceil(rows * cols / 2))
  for (let cell = 0; cell < rows * cols; cell++) {
    const weight = map.terrain?.get(cell) ?? 1
    const code = map.walls.has(cell) ? 1 : [1, 0, ...TERRAIN_COSTS].indexOf(weight)
    bytes[cell >> 1] |= code << (4 * (cell % 2))
  }
  const tiles = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  return { version: 1, rows, cols, start, goal, algorithm, heuristic, tiles }
}

export function parseExperiment(input: unknown): Experiment {
  if (!input || typeof input !== 'object') throw Error('Invalid data')
  const data = input as Record<string, unknown>
  const { rows, cols, start, goal, algorithm, heuristic, tiles } = data
  function inRange(n: unknown, min: number, max: number): n is number {
    return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max
  }
  if (data.version !== 1 || !inRange(rows, GRID_LIMITS.rows.min, GRID_LIMITS.rows.max)
    || !inRange(cols, GRID_LIMITS.cols.min, GRID_LIMITS.cols.max)
    || !inRange(start, 0, rows * cols - 1) || !inRange(goal, 0, rows * cols - 1) || start === goal
    || !ALGORITHMS.includes(algorithm as Algorithm)
    || !['manhattan', 'euclidean', 'zero'].includes(heuristic as string)
    || typeof tiles !== 'string' || tiles.length > 1500 || !/^[\w-]+$/.test(tiles)) {
    throw Error('Invalid experiment')
  }
  const bytes = atob(tiles.replaceAll('-', '+').replaceAll('_', '/'))
  if (bytes.length !== Math.ceil(rows * cols / 2)) throw Error('Invalid tile count')
  const walls = new Set<number>()
  const terrain = new Map<number, number>()
  for (let cell = 0; cell < rows * cols; cell++) {
    const code = (bytes.charCodeAt(cell >> 1) >> (4 * (cell % 2))) & 15
    if (code > 5) throw Error('Invalid tile')
    if (code === 1) walls.add(cell)
    if (code > 1) terrain.set(cell, TERRAIN_COSTS[code - 2])
  }
  if (walls.has(start) || walls.has(goal)) throw Error('Blocked endpoint')
  return { algorithm: algorithm as Algorithm, heuristic: heuristic as Heuristic, map: { rows, cols, start, goal, walls, terrain } }
}

export function shareFragment(experiment: Experiment) {
  const { rows, cols, start, goal, algorithm, heuristic, tiles } = serialize(experiment)
  return `#share/1.${rows}.${cols}.${start}.${goal}.${algorithm}.${heuristic}.${tiles}`
}

export function fromFragment(hash: string) {
  const parts = hash.slice('#share/'.length).split('.')
  if (!hash.startsWith('#share/') || parts.length !== 8) throw Error('Invalid fragment')
  const [version, rows, cols, start, goal, algorithm, heuristic, tiles] = parts
  return parseExperiment({ version: +version, rows: +rows, cols: +cols, start: +start, goal: +goal, algorithm, heuristic, tiles })
}

export function downloadJson(name: string, value: unknown) {
  const anchor = document.createElement('a')
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }))
  anchor.href = url
  anchor.download = name
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
