import type { Topic } from '../algorithms'

export type ExampleTopic = Exclude<Topic, 'bfs' | 'dfs' | 'dijkstra' | 'astar'>
export type Edge = [number, number, number]
export type Value = number | string
export interface DemoFrame {
  line: number
  values: Value[]
  active: number[]
  variables: string
  kind: 'bars' | 'array' | 'matrix' | 'graph' | 'tree' | 'list'
  columns?: number
  edges?: Edge[]
  selected?: Edge[]
  heading?: string
}

export const defaultInput: Partial<Record<ExampleTopic, string>> = {
  fib: '10', knapsack: '8', lcs: 'ABCD,ACBD', queens: '4',
  linear: '7,3,9,2,6,1,8,4', binary: '1,2,3,4,6,7,8,9',
}
export const sampleValues = '7,3,9,2,6,1,8,4'
export const graphTopics = ['bidirectional', 'bellman', 'floyd', 'prim', 'kruskal', 'union']
export const fixedTopics = [...graphTopics, 'sudoku', 'maze']

function integer(input: string, min: number, max: number) {
  const value = Number(input)
  if (!Number.isInteger(value) || value < min || value > max) throw Error('Invalid input')
  return value
}

export function exampleTrace(topic: ExampleTopic, input = defaultInput[topic] ?? sampleValues, target = 6) {
  const frames: DemoFrame[] = []
  function add(frame: DemoFrame) {
    frames.push({ ...frame, values: [...frame.values], selected: frame.selected?.slice() })
  }
  if (graphTopics.includes(topic)) graphDemo(topic, add)
  else if (['fib', 'knapsack', 'lcs'].includes(topic)) tableDemo(topic, input, add)
  else if (['queens', 'sudoku', 'maze'].includes(topic)) puzzleDemo(topic, input, add)
  else {
    const values = input.trim().split(/[,，\s]+/).map(item => integer(item, 1, 99))
    if (values.length < 2 || values.length > 12) throw Error('Invalid length')
    if (topic === 'binary') values.sort((a, b) => a - b)
    arrayDemo(topic, values, target, add)
  }
  return frames
}

type Emit = (frame: DemoFrame) => void

function arrayDemo(topic: ExampleTopic, a: number[], target: number, add: Emit) {
  const n = a.length
  const step = (line: number, active: number[], variables: string) =>
    add({ kind: 'bars', values: a, line, active, variables })
  const swap = (i: number, j: number) => {
    const temp = a[i]
    a[i] = a[j]
    a[j] = temp
  }
  if (topic === 'linear' || topic === 'binary') {
    let left = 0
    let right = n - 1
    step(-1, [], `n = ${n}, x = ${target}`)
    while (left <= right) {
      const mid = topic === 'linear' ? left : Math.floor((left + right) / 2)
      step(0, [mid], `lo = ${left}, hi = ${right}, i = ${mid}, x = ${target}`)
      if (a[mid] === target) {
        step(1, [mid], `index = ${mid}`)
        return
      }
      if (topic === 'linear' || a[mid] < target) left = mid + 1
      else right = mid - 1
      step(2, [mid], `lo = ${left}, hi = ${right}`)
    }
    step(3, [], 'index = −1')
    return
  }
  if (topic === 'list') {
    type Node = { value: number; next: Node | null }
    let head: Node | null = null
    function snapshot(line: number, variables: string) {
      const values: number[] = []
      for (let p = head; p; p = p.next) values.push(p.value)
      add({ kind:'list', values, line, active:values.length ? [0] : [], variables })
    }
    snapshot(-1, 'head = null')
    for (const x of a) {
      head = { value:x, next:head }
      snapshot(0, `head.value = ${x}`)
    }
    while (head) {
      const out = head.value
      head = head.next
      snapshot(1, `out = ${out}`)
    }
    return
  }
  if (topic === 'stack' || topic === 'queue') {
    const kind = 'array'
    const data: number[] = []
    let head = 0
    add({ kind, values:data, line:-1, active:[], variables:'size = 0' })
    for (const x of a) {
      data.push(x)
      add({ kind, values: data, line: 0, active: [data.length - 1], variables: `x = ${x}` })
    }
    while (head < data.length) {
      const x = topic === 'stack' ? data.pop()! : data[head++]
      add({ kind, values: data.slice(head), line: 1, active: [], variables: `out = ${x}` })
    }
    return
  }
  if (topic === 'tree' || topic === 'heap') {
    const tree: number[] = []
    const edges: Edge[] = []
    const children = new Map<number,number>()
    add({ kind:'tree', values:tree, edges:[], line:-1, active:[], variables:'size = 0' })
    const draw = (line: number, i: number, x: number) => add({
      kind: 'tree', values: tree, line, active: [i], edges: edges.slice(), variables: `x = ${x}, i = ${i}`,
    })
    for (const x of a) {
      let i = tree.length
      if (topic === 'heap') {
        tree.push(x)
        if (i > 0) edges.push([Math.floor((i - 1) / 2), i, 0])
        draw(0, i, x)
        while (i > 0) {
          const parent = Math.floor((i - 1) / 2)
          if (tree[parent] >= tree[i]) break
          tree[i] = tree[parent]
          tree[parent] = x
          i = parent
          draw(1, i, x)
        }
      } else {
        if (i) {
          let node = 0
          while (true) {
            draw(0, node, x)
            const side = x < tree[node] ? -1 : 1
            const slot = 2 * node + (side === 1 ? 2 : 1)
            const child = children.get(slot)
            if (child === undefined) {
              children.set(slot, i)
              edges.push([node, i, side])
              break
            }
            node = child
          }
        }
        tree.push(x)
        draw(1, i, x)
      }
    }
    return
  }

  step(-1, [], `n = ${n}`)
  switch (topic) {
    case 'bubble':
      for (let end = n - 1; end > 0; end--) {
        let changed = false
        for (let j = 0; j < end; j++) {
          step(0, [j, j + 1], `j = ${j}, end = ${end}`)
          if (a[j] > a[j + 1]) {
            swap(j, j + 1)
            changed = true
            step(1, [j, j + 1], `swap(${j}, ${j + 1})`)
          }
        }
        if (!changed) break
      }
      break
    case 'selection':
      for (let i = 0; i < n - 1; i++) {
        let best = i
        for (let j = i + 1; j < n; j++) {
          if (a[j] < a[best]) best = j
          step(0, [j, best], `i = ${i}, j = ${j}, min = ${best}`)
        }
        swap(i, best)
        step(1, [i, best], `swap(${i}, ${best})`)
      }
      break
    case 'insertion':
      for (let i = 1; i < n; i++) {
        const x = a[i]
        let j = i
        step(0, [i], `x = ${x}`)
        while (j > 0 && a[j - 1] > x) {
          a[j] = a[j - 1]
          step(1, [j - 1, j], `j = ${j}, x = ${x}`)
          j--
        }
        a[j] = x
        step(2, [j], `a[${j}] = ${x}`)
      }
      break
    case 'quick':
    case 'merge': {
      function divide(lo: number, hi: number) {
        if (lo >= hi) return
        step(0, [lo, hi], `lo = ${lo}, hi = ${hi}`)
        if (topic === 'quick') {
          let i = lo
          for (let j = lo; j < hi; j++) {
            const value = a[j]
            const smaller = value < a[hi]
            if (smaller) swap(i++, j)
            step(1, [smaller ? i - 1 : j, hi], `x = ${value}, pivot = ${a[hi]}, i = ${i}`)
          }
          swap(i, hi)
          step(2, [i], `pivot = ${a[i]}, i = ${i}`)
          divide(lo, i - 1)
          divide(i + 1, hi)
        } else {
          const m = Math.floor((lo + hi) / 2)
          divide(lo, m)
          divide(m + 1, hi)
          const left = a.slice(lo, m + 1)
          const right = a.slice(m + 1, hi + 1)
          let i = 0
          let j = 0
          for (let k = lo; k <= hi; k++) {
            const takeLeft = j === right.length || (i < left.length && left[i] <= right[j])
            a[k] = takeLeft ? left[i++] : right[j++]
            step(takeLeft ? 1 : 2, [k], `L = [${left.slice(i)}], R = [${right.slice(j)}]`)
          }
        }
      }
      divide(0, n - 1)
      break
    }
    case 'heapSort': {
      function sift(root: number, size: number) {
        while (2 * root + 1 < size) {
          let child = 2 * root + 1
          if (child + 1 < size && a[child + 1] > a[child]) child++
          if (a[root] >= a[child]) return
          swap(root, child)
          step(0, [root, child], `root = ${root}, child = ${child}`)
          root = child
        }
      }
      for (let i = Math.floor(n / 2) - 1; i >= 0; i--) sift(i, n)
      for (let end = n - 1; end > 0; end--) {
        swap(0, end)
        step(1, [0, end], `end = ${end}`)
        sift(0, end)
      }
      break
    }
  }
  step(-1, [], `a = [${a.join(', ')}]`)
}

function tableDemo(topic: ExampleTopic, input: string, add: Emit) {
  if (topic === 'fib') {
    const n = integer(input, 2, 16)
    const values = [0, 1]
    add({ kind:'array', values, line:-1, active:[], variables:`n = ${n}, F[0] = 0, F[1] = 1` })
    for (let i = 2; i <= n; i++) {
      add({ kind: 'array', values, line: 0, active: [i - 1, i - 2], variables: `i = ${i}` })
      values.push(values[i - 1] + values[i - 2])
      add({ kind: 'array', values, line: 1, active: [i], variables: `F[${i}] = ${values[i]}` })
    }
    return
  }
  const bag = topic === 'knapsack'
  const [a, b, extra] = input.split(/[,，]/)
  if (!bag && (!a || !b || extra !== undefined || a.length > 9 || b.length > 9 || !/^[A-Za-z]+$/.test(a + b))) {
    throw Error('Invalid strings')
  }
  const weights = [0, 2, 3, 4, 5]
  const prices = [0, 3, 4, 5, 8]
  const columns = bag ? integer(input, 1, 12) + 1 : b.length + 1
  const rows = bag ? weights.length : a.length + 1
  const values: Value[] = Array(rows * columns).fill('·')
  for (let i = 0; i < values.length; i++) if (i < columns || i % columns === 0) values[i] = 0
  add({ kind:'matrix', columns, values, active:[], line:-1,
    variables:bag ? `w = [${weights.slice(1)}], v = [${prices.slice(1)}]` : `A = ${a}, B = ${b}` })
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < columns; j++) {
      const k = i * columns + j
      const above = Number(values[k - columns])
      let line = 0
      if (bag) {
        const w = weights[i]
        const take = j >= w ? Number(values[k - columns - w]) + prices[i] : -Infinity
        values[k] = Math.max(above, take)
        if (take > above) line = 1
      } else if (a[i - 1] === b[j - 1]) {
        values[k] = Number(values[k - columns - 1]) + 1
        line = 1
      } else values[k] = Math.max(above, Number(values[k - 1]))
      add({ kind: 'matrix', columns, values, active: [k], line,
        variables: `dp[${i}][${j}] = ${values[k]}`,
        heading: bag ? `w = ${weights[i]}, v = ${prices[i]}, C = ${j}` : `${a.slice(0, i)} / ${b.slice(0, j)}` })
    }
  }
}

function puzzleDemo(topic: ExampleTopic, input: string, add: Emit) {
  const n = topic === 'queens' ? integer(input, 4, 8) : topic === 'maze' ? 6 : 4
  const values: Value[] = Array(n * n).fill('·')
  function initial() {
    add({ kind:'matrix', values, columns:n, active:[], line:-1, variables:`n = ${n}` })
  }
  function draw(index: number, line: number) {
    add({ kind: 'matrix', values, columns: n, active: [index], line,
      variables: `row = ${Math.floor(index / n)}, col = ${index % n}` })
  }
  if (topic === 'maze') {
    const walls = [4, 7, 8, 9, 10, 13, 19, 21, 22, 28, 31]
    for (const k of walls) values[k] = '■'
    initial()
    const seen = new Set<number>()
    function walk(k: number): boolean {
      if (seen.has(k) || walls.includes(k)) return false
      seen.add(k)
      values[k] = '●'
      draw(k, 0)
      if (k === n * n - 1) return true
      if (k % n < n - 1 && walk(k + 1)) return true
      if (k + n < n * n && walk(k + n)) return true
      if (k % n > 0 && walk(k - 1)) return true
      if (k >= n && walk(k - n)) return true
      values[k] = '×'
      draw(k, 1)
      return false
    }
    walk(0)
    return
  }
  const used = new Set<string>()
  const sudoku = topic === 'sudoku'
  function constraints(row: number, col: number, digit: number) {
    return sudoku
      ? [`r${row}:${digit}`, `c${col}:${digit}`, `b${Math.floor(row / 2) * 2 + Math.floor(col / 2)}:${digit}`]
      : [`c${col}`, `d${row - col}`, `s${row + col}`]
  }
  if (sudoku) {
    // The first locally valid digit forces a conflict in the next cell.
    const clues = [0, 0, 3, 4, 3, 4, 0, 0, 0, 2, 4, 0, 4, 0, 0, 2]
    clues.forEach((digit, i) => {
      if (!digit) return
      values[i] = digit
      constraints(Math.floor(i / n), i % n, digit).forEach(key => used.add(key))
    })
  }
  function solve(k: number): boolean {
    if (k === (sudoku ? n * n : n)) return true
    if (sudoku && values[k] !== '·') return solve(k + 1)
    for (let i = 0; i < n; i++) {
      const index = sudoku ? k : k * n + i
      const keys = constraints(Math.floor(index / n), index % n, i + 1)
      if (keys.some(key => used.has(key))) continue
      keys.forEach(key => used.add(key))
      values[index] = sudoku ? i + 1 : '♛'
      draw(index, 0)
      if (solve(k + 1)) return true
      keys.forEach(key => used.delete(key))
      values[index] = '·'
      draw(index, 1)
    }
    return false
  }
  initial()
  solve(0)
}

function graphDemo(topic: ExampleTopic, add: Emit) {
  const edges: Edge[] = [[0, 1, 4], [0, 2, 2], [1, 2, 1], [1, 3, 3], [2, 4, 5], [3, 4, 2], [3, 5, 6], [4, 5, 3]]
  const n = 6
  const selected: Edge[] = []
  const draw = (line: number, active: number[], variables: string, values: Value[]) =>
    add({ kind: 'graph', edges, selected, line, active, variables, values })
  if (topic === 'bidirectional') {
    const queues = [[0], [5]]
    const dist = [new Map([[0, 0]]), new Map([[5, 0]])]
    const labels: Value[] = ['S0', '·', '·', '·', '·', 'T0']
    draw(-1, [], 'S = 0, T = 5', labels)
    for (let side = 0; queues[0].length && queues[1].length; side = 1 - side) {
      const layer = queues[side]
      queues[side] = []
      let best = Infinity
      let meet = -1
      for (const u of layer) {
        for (const edge of edges) {
          const [a, b] = edge
          const v = a === u ? b : b === u ? a : -1
          if (v < 0 || dist[side].has(v)) continue
          const d = dist[side].get(u)! + 1
          dist[side].set(v, d)
          queues[side].push(v)
          selected.push(edge)
          const other = dist[1 - side].get(v)
          labels[v] = (side ? 'T' : 'S') + d
          if (other !== undefined) {
            labels[v] += '/' + (side ? 'S' : 'T') + other
            if (d + other < best) {
              best = d + other
              meet = v
            }
          }
          draw(0, [u, v], `Qₛ = [${queues[0]}], Qₜ = [${queues[1]}]`, labels)
        }
      }
      if (meet !== -1) {
        draw(1, [meet], `meet = ${meet}, distance = ${best}`, labels)
        return
      }
    }
    return
  }
  if (topic === 'bellman' || topic === 'floyd') {
    edges[2] = [1, 2, -3]
    const dist = Array(n).fill(Infinity)
    dist[0] = 0
    if (topic === 'bellman') {
      draw(-1, [], 's = 0', dist.map(d => isFinite(d) ? d : '∞'))
      for (let pass = 1; pass < n; pass++) {
        let changed = false
        for (const [u, v, w] of edges) {
          const improve = dist[u] + w < dist[v]
          if (improve) {
            dist[v] = dist[u] + w
            changed = true
          }
          draw(improve ? 1 : 0, [u, v], `pass = ${pass}, ${u} → ${v}, w = ${w}`, dist.map(d => isFinite(d) ? d : '∞'))
        }
        if (!changed) break
      }
    } else {
      const matrix: number[] = Array(n * n).fill(Infinity)
      for (let i = 0; i < n; i++) matrix[i * n + i] = 0
      for (const [u, v, w] of edges) matrix[u * n + v] = w
      const display = () => matrix.map(x => isFinite(x) ? x : '∞')
      add({ kind:'matrix', columns:n, line:-1, values:display(), active:[], variables:`n = ${n}` })
      for (let k = 0; k < n; k++) {
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            const via = matrix[i * n + k] + matrix[k * n + j]
            if (via >= matrix[i * n + j]) continue
            add({ kind:'matrix', columns:n, line:0, values:display(), active:[i*n+k,k*n+j],
              variables:`i = ${i}, k = ${k}, j = ${j}, via = ${via}` })
            matrix[i * n + j] = via
            add({ kind: 'matrix', columns: n, line: 1, values: display(),
              active: [i * n + j], variables: `k = ${k}, d[${i}][${j}] = ${via}` })
          }
        }
      }
    }
    return
  }
  // This triangle closes before the last vertex joins the spanning tree.
  edges[0] = [0, 1, 3]
  const parent = Array.from({ length: n }, (_, i) => i)
  draw(-1, topic === 'prim' ? [0] : [], topic === 'prim' ? 'T = {0}' : `V = ${n}`, parent)
  const sizes = Array(n).fill(1)
  function find(x: number): number {
    if (parent[x] !== x) parent[x] = find(parent[x])
    return parent[x]
  }
  let total = 0
  const inTree = new Set([0])
  const ordered = topic === 'kruskal' ? [...edges].sort((a, b) => a[2] - b[2]) : edges
  for (const candidate of ordered) {
    let edge = candidate
    if (topic === 'prim') {
      let lightest: Edge | undefined
      for (const e of edges) {
        if (inTree.has(e[0]) === inTree.has(e[1])) continue
        if (!lightest || e[2] < lightest[2]) lightest = e
      }
      if (!lightest) break
      edge = lightest
      draw(0, edge.slice(0, 2), `w = ${edge[2]}`, parent.map((_, i) => i))
    }
    const [a, b, w] = edge
    let x = find(a)
    let y = find(b)
    const accept = x !== y
    if (accept) {
      if (sizes[x] < sizes[y]) [x, y] = [y, x]
      parent[y] = x
      sizes[x] += sizes[y]
      total += w
      selected.push(edge)
      inTree.add(a).add(b)
    }
    draw(accept ? 1 : 0, [a, b], topic === 'union' ? `root = [${parent.map(find)}]` : `w = ${w}, Σ = ${total}`,
      parent.map((_, i) => topic === 'union' ? find(i) : i))
    if (selected.length === n - 1 && topic !== 'union') break
  }
}
