import { describe, expect, it } from 'vitest'
import { applications, courses, isGridTopic, topics } from '../src/algorithms'
import { excerpts, languages, operations } from '../src/code'
import { gradeChallenge } from '../src/core/challenges'
import { exampleTrace, fixedTopics } from '../src/core/examples'
import { fromFragment, initialExperiment, parseExperiment, serialize, shareFragment } from '../src/core/experiment'
import { emptyGrid, exampleGrid, generateMaze, paintCells, resizeGrid, weightedGrid } from '../src/core/grid'
import { inspectSearch, recordSearch } from '../src/core/replay'
import { ALGORITHMS, compareAlgorithms, runSearch } from '../src/core/search'

const map = weightedGrid()

describe('terrain and grading', () => {
  it('distinguishes a short route from a cheap route', () => {
    const results = compareAlgorithms(map, 'manhattan', 3)
    expect(results[0]).toMatchObject({ distance:21, cost:120 })
    expect(results[2]).toMatchObject({ distance:27, cost:27 })
    expect(results[3].cost).toBe(results[2].cost)
    expect(gradeChallenge(2, results).success).toBe(true)
    expect(gradeChallenge(2, compareAlgorithms(exampleGrid())).success).toBe(false)
  })
  it('grades exploration and detours using the actual routes', () => {
    const results = compareAlgorithms(exampleGrid())
    expect(gradeChallenge(0,results).success).toBe(true)
    expect(gradeChallenge(1,results).success).toBe(true)
    const closed = compareAlgorithms({...map,walls:new Set([map.start-1,map.start+1,map.start-map.cols,map.start+map.cols])})
    for (const id of [0,1,2]) expect(gradeChallenge(id,closed).success).toBe(false)
  })
  it('protects markers and clears old terrain when overwriting or generating', () => {
    const next = paintCells(map,[map.start,map.goal,0,1],5)
    expect(next.terrain?.size).toBe(map.terrain!.size + 2)
    const walls = paintCells(next,[0,map.start],'wall')
    expect(walls.terrain?.has(0)).toBe(false)
    expect(walls.walls.has(map.start)).toBe(false)
    expect(paintCells(walls,[0,1],'erase').terrain?.has(1)).toBe(false)
    expect(generateMaze(next,() => 0.5).terrain).toBeUndefined()
    expect(resizeGrid(next,20,30).terrain?.get(10*30+11)).toBe(10)
  })
  it('agrees across heuristics on seeded weighted maps', () => {
    let seed = 92
    const random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/2**32)
    for (let i = 0; i < 40; i++) {
      const grid = emptyGrid(20,30)
      const terrain = new Map<number,number>()
      const walls = new Set<number>()
      for (let cell = 0; cell < 600; cell++) {
        if (cell === grid.start || cell === grid.goal) continue
        if (random() < .26) walls.add(cell)
        else if (random() < .38) terrain.set(cell,random() < .5 ? 2 : 10)
      }
      const sample = { ...grid, walls, terrain }
      const best = runSearch(sample,'dijkstra')
      for (const heuristic of ['zero','euclidean','manhattan'] as const) {
        const result = runSearch(sample,'astar',heuristic)
        expect(result.cost).toEqual(best.cost)
        if (result.found) expect(result.path.slice(1).reduce((sum, id) => sum + (terrain.get(id) ?? 1),0)).toBe(result.cost)
        if (heuristic === 'zero') expect(result.visited).toEqual(best.visited)
      }
    }
  })
})

it.each(ALGORITHMS)('%s replay restores frontier, route and visited state after seeking', algorithm => {
  const trace = recordSearch(map,algorithm,'manhattan')
  const end = inspectSearch(trace,trace.events.length,algorithm)
  const result = runSearch(map,algorithm)
  expect([...end.path]).toEqual(result.path)
  expect([...end.visited]).toEqual(result.visited)
  expect(inspectSearch(trace,0,algorithm).visited.size).toBe(0)
  for (let i = 1; i < trace.events.length; i++) {
    const event = trace.events[i]
    if (event.line !== 1 || i % 7 !== 0) continue
    const before = inspectSearch(trace,i,algorithm)
    expect(before.pending[0]?.cell).toBe(trace.steps[event.index].cell)
  }
  expect(inspectSearch(trace,trace.events.length,algorithm)).toEqual(end)
})

it('shared data excludes personal fields and validates every tile and endpoint', () => {
  const experiment = { ...initialExperiment(), map:paintCells(map, [17,301], 'wall'), name:'private', notes:'private' }
  const raw = serialize(experiment)
  expect(Object.keys(raw).sort()).toEqual(['version','rows','cols','start','goal','algorithm','heuristic','tiles'].sort())
  expect(shareFragment(experiment)).not.toContain('private')
  expect(fromFragment(shareFragment(experiment)).map).toEqual(experiment.map)
  expect(() => fromFragment('#share/invalid')).toThrow()
  for (const bad of [{version:2}, {rows:9999}, {start:raw.goal}, {start:17}, {algorithm:'toString'},
    {tiles:'_' + raw.tiles.slice(1)}, {tiles:raw.tiles.slice(2)}, {heuristic:'unknown'}]) {
    expect(() => parseExperiment({ ...raw,...bad })).toThrow()
  }
})

it.each(topics)('%s has a lesson, a question, and mapped executable trace events', id => {
  expect(courses[id].answer).not.toBe(courses[id].distractor)
  expect(applications[id].split('|')).toHaveLength(2)
  if (!isGridTopic(id)) {
    expect(exampleTrace(id)[0]).toMatchObject({line:-1,active:id === 'prim' ? [0] : []})
    expect(operations[id]).toHaveLength(excerpts[id].length)
    for (const caption of operations[id]) expect(caption.split('|')).toHaveLength(2)
  }
  const events = isGridTopic(id) ? recordSearch(map,id,'manhattan').events : exampleTrace(id)
  expect(events.length).toBeGreaterThan(1)
  const lines = new Set(events.map(event => event.line))
  if (fixedTopics.includes(id)) {
    for (const index of excerpts[id].keys()) expect(lines.has(index)).toBe(true)
  }
  for (const line of lines) {
    if (line !== -1) {
      expect(excerpts[id][line]).toHaveLength(languages.length)
      expect(excerpts[id][line].every(text => !!text)).toBe(true)
    }
  }
  expect(languages).toEqual(['Python', 'C', 'C++', 'JavaScript'])
})

it('restores initial, intermediate and final states of linear structures', () => {
  for (const id of ['list','stack','queue'] as const) {
    const trace = exampleTrace(id, '5,1,8')
    expect(trace[0].values).toEqual([])
    expect(trace[3].values).toEqual(id === 'list' ? [8,1,5] : [5,1,8])
    expect(trace[4].variables).toBe(id === 'queue' ? 'out = 5' : 'out = 8')
    expect(trace.at(-1)?.values).toEqual([])
  }
})

it('constructs valid trees with repeated keys and keeps heap order', () => {
  const tree = exampleTrace('tree', '5,3,5,4,1').at(-1)!
  expect(tree.edges).toEqual([[0,1,-1],[0,2,1],[1,3,1],[1,4,-1]])
  const heap = exampleTrace('heap', '1,1,3,10,6,4').at(-1)!
  for (const [parent,child] of heap.edges!) expect(heap.values[parent]).toBeGreaterThanOrEqual(heap.values[child] as number)
})

it('rejects unsafe or malformed teaching inputs', () => {
  expect(() => exampleTrace('queens','12')).toThrow()
  expect(() => exampleTrace('fib','Infinity')).toThrow()
  expect(() => exampleTrace('lcs','ABC,2')).toThrow()
  expect(() => exampleTrace('knapsack','0')).toThrow()
  expect(() => exampleTrace('bubble','3,4,-1')).toThrow()
})

it.each(['bubble','insertion','selection','merge','quick','heapSort'] as const)('%s sorts duplicates and reversed inputs', id => {
  for (const input of ['8,2,4,4,1','7,6,5,4,3,2,1','1,2,3,4','1,1']) {
    expect(exampleTrace(id,input).at(-1)?.values).toEqual(input.split(',').map(Number).sort((a,b) => a-b))
  }
})

it('computes graph, DP, search, and backtracking examples', () => {
  expect(exampleTrace('prim').at(-1)?.variables).toContain('Σ = 11')
  expect(exampleTrace('kruskal').at(-1)?.variables).toContain('Σ = 11')
  expect(exampleTrace('bidirectional').at(-1)?.variables).toContain('distance = 3')
  expect(exampleTrace('bellman').at(-1)?.values).toEqual([0,4,1,7,6,9])
  expect(exampleTrace('floyd').at(-1)?.values[5]).toBe(9)
  expect(exampleTrace('lcs').at(-1)?.values.at(-1)).toBe(3)
  expect(exampleTrace('knapsack').at(-1)?.values.at(-1)).toBe(12)
  expect(exampleTrace('fib').at(-1)?.values.at(-1)).toBe(55)
  expect(exampleTrace('binary','1,2,3',4).at(-1)?.variables).toContain('−1')
  expect(exampleTrace('maze').at(-1)?.active).toEqual([35])
  expect(exampleTrace('queens','8').at(-1)?.values.filter(x => x === '♛')).toHaveLength(8)
  const solved = exampleTrace('sudoku').at(-1)!.values
  for (let i = 0; i < 4; i++) {
    const first = Math.floor(i/2)*8 + (i%2)*2
    const box = [first,first+1,first+4,first+5].map(index => solved[index])
    const row = solved.slice(4*i,4*i+4)
    const column = solved.filter((_,index) => index%4 === i)
    for (const unit of [row,column,box]) expect(unit.sort()).toEqual([1,2,3,4])
  }
})
