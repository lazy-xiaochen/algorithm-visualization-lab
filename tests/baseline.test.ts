import { expect, it } from 'vitest'
import { courses, topics, groupIds } from '../src/algorithms'
import { excerpts, languages } from '../src/code'
import { initialExperiment, parseExperiment, serialize } from '../src/core/experiment'
import { weightedGrid } from '../src/core/grid'
import { compareAlgorithms } from '../src/core/search'

it('keeps every original course ID, bilingual material and language mapping', () => {
  const ids =
    'bfs dfs bidirectional dijkstra astar bellman floyd bubble selection insertion merge quick heapSort linear binary stack queue list tree heap union prim kruskal fib knapsack lcs queens sudoku maze'.split(
      ' ',
    )
  expect(topics).toEqual(expect.arrayContaining(ids))
  expect(groupIds.length).toBeGreaterThanOrEqual(8)
  for (const id of topics) {
    const { name, idea, pitfall, experiment, question, answer, distractor } = courses[id]
    expect(answer && distractor).toBeTruthy()
    for (const s of [name, idea, pitfall, experiment, question]) {
      expect(s).toMatch(/.+\|.+/)
    }
    expect(excerpts[id].every((line) => line.length === languages.length && line.every(Boolean))).toBe(true)
  }
})
it('keeps the v1 working map format and weighted lesson results', () => {
  const map = serialize(initialExperiment())
  expect(map.version).toBe(1)
  expect(serialize(parseExperiment(map))).toEqual(map)
  const [bfs, , dijkstra, astar] = compareAlgorithms(weightedGrid())
  expect([bfs.distance, bfs.cost]).toEqual([21, 120])
  for (const r of [dijkstra, astar]) expect([r.distance, r.cost]).toEqual([27, 27])
})
