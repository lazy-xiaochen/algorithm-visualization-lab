import { courses, shortNames } from '../algorithms'
import { exampleTrace, type DemoFrame, type ExampleTopic } from '../core/examples'
import type { GridMap } from '../core/grid'
import { runSearch, type Algorithm, type Heuristic } from '../core/search'
import { translate, type Locale } from '../locale'
import { inferStepView, type TreeNodeView, type VisualCard } from '../sandbox/infer'
import type { TraceStep } from '../sandbox/types'
import { createDeck, makeId } from './model'
import type {
  AnimationDeck,
  GraphEdge,
  GraphNode,
  MatrixCell,
  SceneFrame,
  SceneLayer,
} from './types'

function layoutTreeToGraph(
  root: TreeNodeView,
  id: string,
  title: string,
): SceneLayer {
  const nodes: GraphNode[] = []
  const edges: GraphEdge[] = []
  const depthMap = new Map<number, number>()
  let maxDepth = 0

  function measure(node: TreeNodeView, depth: number) {
    maxDepth = Math.max(maxDepth, depth)
    depthMap.set(node.id, depth)
    if (node.left) measure(node.left, depth + 1)
    if (node.right) measure(node.right, depth + 1)
  }
  measure(root, 0)

  const order: TreeNodeView[] = []
  function inorder(node: TreeNodeView) {
    if (node.left) inorder(node.left)
    order.push(node)
    if (node.right) inorder(node.right)
  }
  inorder(root)

  const count = Math.max(1, order.length)
  const xById = new Map<number, number>()
  order.forEach((n, idx) => {
    xById.set(n.id, 90 + ((idx + 0.5) * 820) / count)
  })

  function emit(node: TreeNodeView, depth: number) {
    const x = xById.get(node.id) ?? 500
    const y = maxDepth === 0 ? 280 : 95 + (depth * 410) / maxDepth
    nodes.push({
      id: `t-${node.id}`,
      label: node.label,
      sublabel: node.pointers.length ? node.pointers.join(', ') : undefined,
      x,
      y,
      tone: node.active ? 'active' : node.pointers.length ? 'path' : 'default',
      radius: count > 10 ? 22 : 28,
    })
    if (node.left) {
      edges.push({ id: `e-${node.id}-${node.left.id}`, from: `t-${node.id}`, to: `t-${node.left.id}` })
      emit(node.left, depth + 1)
    }
    if (node.right) {
      edges.push({ id: `e-${node.id}-${node.right.id}`, from: `t-${node.id}`, to: `t-${node.right.id}` })
      emit(node.right, depth + 1)
    }
  }
  emit(root, 0)

  return { kind: 'graph', id, title, directed: false, nodes, edges }
}

function visualCardToLayer(card: VisualCard): SceneLayer | null {
  switch (card.kind) {
    case 'array': {
      const changedSet = new Set(card.changed)
      const hlSet = new Set(card.highlight ?? [])
      const sortedSet = new Set(card.sorted ?? [])
      return {
        kind: 'array',
        id: card.id,
        title: card.label,
        mode: card.preferredMode,
        items: card.values.slice(0, 24).map((val, idx) => ({
          id: `${card.id}-c${idx}`,
          value: val === null ? '·' : typeof val === 'boolean' ? (val ? 'T' : 'F') : val,
          tone: changedSet.has(idx)
            ? 'active'
            : hlSet.has(idx)
              ? 'accent'
              : sortedSet.has(idx)
                ? 'visited'
                : 'default',
        })),
        pointers: Object.entries(card.pointers).map(([name, index], i) => ({
          id: `${card.id}-p${i}`,
          name,
          index,
        })),
      }
    }

    case 'matrix': {
      const changed = new Set(card.changed.map(([r, c]) => `${r},${c}`))
      const active = new Set(card.active.map(([r, c]) => `${r},${c}`))
      const rows = Math.min(16, card.values.length)
      const cols = Math.min(16, Math.max(1, ...card.values.map(r => r.length)))
      return {
        kind: 'matrix',
        id: card.id,
        title: card.label,
        variant: 'dp',
        rows,
        cols,
        rowLabels: card.rowLabels?.slice(0, rows),
        colLabels: card.colLabels?.slice(0, cols),
        cells: Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const raw = card.values[r]?.[c]
            const key = `${r},${c}`
            return {
              value: raw === null || raw === undefined ? '' : typeof raw === 'boolean' ? (raw ? 'T' : 'F') : raw,
              tone: changed.has(key) ? 'active' : active.has(key) ? 'path' : 'default',
            }
          }),
        ),
      }
    }

    case 'list': {
      const n = Math.max(1, card.nodes.length)
      const nodes: GraphNode[] = card.nodes.map((node, idx) => ({
        id: `l-${idx}`,
        label: node.label,
        sublabel: node.pointers.length ? node.pointers.join(', ') : undefined,
        x: 90 + ((idx + 0.5) * 820) / n,
        y: 300,
        tone: node.changed ? 'active' : node.pointers.length ? 'path' : 'default',
        radius: n > 8 ? 22 : 28,
      }))
      const edges: GraphEdge[] = []
      for (let i = 0; i < card.nodes.length - 1; i++) {
        edges.push({ id: `le-${i}`, from: `l-${i}`, to: `l-${i + 1}`, directed: true })
      }
      if (card.cycleTo !== null && card.cycleTo >= 0 && card.cycleTo < card.nodes.length) {
        edges.push({
          id: 'le-cycle',
          from: `l-${card.nodes.length - 1}`,
          to: `l-${card.cycleTo}`,
          directed: true,
          tone: 'accent',
          dashed: true,
          curve: 120,
        })
      }
      return { kind: 'graph', id: card.id, title: card.label, directed: true, nodes, edges }
    }

    case 'tree':
      return layoutTreeToGraph(card.root, card.id, card.label)

    case 'graph': {
      const n = Math.max(1, card.nodes.length)
      const nodes: GraphNode[] = card.nodes.map((node, idx) => {
        const angle = (idx / n) * Math.PI * 2 - Math.PI / 2
        return {
          id: String(node.id),
          label: node.label ?? String(node.id),
          x: 500 + Math.cos(angle) * 310,
          y: 300 + Math.sin(angle) * 200,
          tone: node.state === 'active' ? 'active' : node.state === 'visited' ? 'visited' : node.state === 'path' ? 'path' : 'default',
        }
      })
      const edges: GraphEdge[] = card.edges.map((e, i) => ({
        id: `ge-${i}`,
        from: String(e.from),
        to: String(e.to),
        weight: e.weight,
        tone: e.path ? 'path' : e.active ? 'active' : 'default',
      }))
      return { kind: 'graph', id: card.id, title: card.label, directed: card.directed, nodes, edges }
    }

    case 'grid': {
      const g = card.grid
      const wallSet = new Set((g.walls ?? []).map(([r, c]) => `${r},${c}`))
      const visitedSet = new Set((g.visited ?? []).map(([r, c]) => `${r},${c}`))
      const frontierSet = new Set((g.frontier ?? []).map(([r, c]) => `${r},${c}`))
      const pathSet = new Set((g.path ?? []).map(([r, c]) => `${r},${c}`))
      return {
        kind: 'matrix',
        id: card.id,
        title: card.label,
        variant: 'grid',
        rows: g.rows,
        cols: g.cols,
        cells: Array.from({ length: g.rows }, (_, r) =>
          Array.from({ length: g.cols }, (_, c) => {
            const key = `${r},${c}`
            if (g.start && g.start[0] === r && g.start[1] === c) return { value: 'S', tone: 'visited' }
            if (g.goal && g.goal[0] === r && g.goal[1] === c) return { value: 'G', tone: 'danger' }
            if (wallSet.has(key)) return { value: '', color: '#334155' }
            if (pathSet.has(key)) return { value: '', tone: 'path' }
            if (g.current && g.current[0] === r && g.current[1] === c) return { value: '', tone: 'accent' }
            if (frontierSet.has(key)) return { value: '', tone: 'accent' }
            if (visitedSet.has(key)) return { value: '', tone: 'active' }
            return { value: '', tone: 'default' }
          }),
        ),
      }
    }

    case 'collection':
      return {
        kind: 'array',
        id: card.id,
        title: `${card.label} (${card.collectionType})`,
        mode: 'cells',
        items: card.entries.slice(0, 16).map((e, i) => ({
          id: `${card.id}-e${i}`,
          value: e.value !== undefined ? `${e.key}:${e.value}` : e.key,
          tone: e.changed ? 'active' : 'default',
        })),
        pointers: [],
      }
  }
}

export function deckFromDebuggerTrace(
  title: string,
  code: string,
  steps: TraceStep[],
  options: { maxFrames?: number; locale?: Locale; language?: string } = {},
): AnimationDeck {
  const maxFrames = options.maxFrames ?? 32
  const locale = options.locale ?? 'zh'
  const codeLanguage = options.language ?? 'TypeScript'
  const t = (s: string) => translate(locale, s)
  const codeLines = code.replace(/\r/g, '').split('\n')

  // Deduplicate visually identical consecutive frames while preserving viz/note changes
  const candidates: { step: TraceStep; layers: SceneLayer[]; caption: string }[] = []
  let lastSig = ''
  let carryViz = steps[0]?.viz

  for (let i = 0; i < steps.length; i++) {
    const raw = steps[i]
    if (raw.viz && raw.viz.length > 0) carryViz = raw.viz
    const effective = raw.viz && raw.viz.length > 0 ? raw : carryViz ? { ...raw, viz: carryViz } : raw
    const prev = i > 0 ? steps[i - 1] : undefined
    const view = inferStepView(effective, prev)
    const layers = view.cards
      .slice(0, 2)
      .map(visualCardToLayer)
      .filter((layer): layer is SceneLayer => layer !== null)
    if (layers.length === 0) continue

    const sig = JSON.stringify(layers) + '|' + (raw.note ?? '')
    if (sig === lastSig && i !== steps.length - 1) continue
    lastSig = sig

    const watchSummary = view.watches
      .filter(w => w.changed || w.isNew)
      .slice(0, 4)
      .map(w => `${w.name}=${w.formatted}`)
      .join(' · ')
    const caption =
      raw.note ||
      watchSummary ||
      t(`执行第 ${raw.line} 行|Executing line ${raw.line}`)

    candidates.push({ step: raw, layers, caption })
  }

  // Uniformly downsample if still over maxFrames, always keeping first & last
  let chosen = candidates
  if (candidates.length > maxFrames) {
    chosen = []
    for (let i = 0; i < maxFrames; i++) {
      const idx = Math.round((i * (candidates.length - 1)) / (maxFrames - 1))
      chosen.push(candidates[idx])
    }
  }

  const frames: SceneFrame[] = chosen.map((item, idx) => ({
    id: makeId('dbg'),
    title: `L${item.step.line} · #${idx + 1}`,
    caption: item.caption,
    durationMs: 900,
    layers: item.layers,
    code: {
      language: codeLanguage,
      lines: codeLines,
      activeLine: item.step.line,
    },
  }))

  return createDeck({
    title: title || t('代码执行动画|Code Execution Animation'),
    subtitle: t('由代码调试器自动生成 · 可继续微调配色与字幕|Generated from Code Debugger · Editable in Studio'),
    showCode: true,
    frames: frames.length
      ? frames
      : [
          {
            id: makeId('empty'),
            title: 'Step 1',
            caption: t('未检测到可视化数据结构，可添加数组、对象或 viz.* 调用。|No visual structures detected; add arrays, objects or viz.* calls.'),
            durationMs: 1200,
            layers: [],
            code: { language: codeLanguage, lines: codeLines, activeLine: 1 },
          },
        ],
  })
}

export function deckFromGridSearch(
  map: GridMap,
  algorithm: Algorithm,
  heuristic: Heuristic,
  locale: Locale,
  frameCount = 14,
): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const result = runSearch(map, algorithm, heuristic)
  const totalVisited = result.visited.length
  const steps = Math.max(2, Math.min(24, frameCount))

  const frames: SceneFrame[] = Array.from({ length: steps }, (_, idx) => {
    const ratio = idx / (steps - 1)
    const count = Math.round(totalVisited * ratio)
    const visitedSet = new Set(result.visited.slice(0, count))
    const current = count > 0 ? result.visited[count - 1] : map.start
    const isFinal = idx === steps - 1
    const pathSet = new Set(isFinal ? result.path : [])

    const cells: MatrixCell[][] = Array.from({ length: map.rows }, (_, r) =>
      Array.from({ length: map.cols }, (_, c) => {
        const id = r * map.cols + c
        if (id === map.start) return { value: 'S', tone: 'visited' }
        if (id === map.goal) return { value: 'G', tone: 'danger' }
        if (map.walls.has(id)) return { value: '', color: '#334155' }
        if (pathSet.has(id)) return { value: '', tone: 'path' }
        if (id === current && !isFinal) return { value: '', tone: 'accent' }
        if (visitedSet.has(id)) return { value: '', tone: 'active' }
        const cost = map.terrain?.get(id) ?? 1
        if (cost >= 10) return { value: '', color: '#b45309' }
        if (cost >= 5) return { value: '', color: '#d97706' }
        if (cost >= 2) return { value: '', color: '#a3e635' }
        return { value: '', tone: 'default' }
      }),
    )

    return {
      id: makeId('grid'),
      title: isFinal
        ? result.found
          ? t('找到路径|Path Found')
          : t('无可达路径|Unreachable')
        : t(`探索 ${count}/${totalVisited}|Explored ${count}/${totalVisited}`),
      caption: isFinal
        ? result.found
          ? t(
              `${shortNames[algorithm]} 完成搜索：共探索 ${totalVisited} 格，路径 ${result.distance} 步，总代价 ${result.cost}。|${shortNames[algorithm]} finished: ${totalVisited} explored, ${result.distance} steps, total cost ${result.cost}.`,
            )
          : t(`${shortNames[algorithm]} 耗尽所有候选节点，起点与终点间不可达。|${shortNames[algorithm]} exhausted frontier; goal unreachable.`)
        : t(`${shortNames[algorithm]} 正在搜索中：已展开 ${count} 个网格节点。|${shortNames[algorithm]} searching: ${count} cells expanded.`),
      durationMs: isFinal ? 1800 : 520,
      layers: [
        {
          kind: 'matrix',
          id: 'grid-map',
          variant: 'grid',
          rows: map.rows,
          cols: map.cols,
          cells,
        },
      ],
    }
  })

  return createDeck({
    title: `${shortNames[algorithm]} · ${t('网格搜索可视化|Grid Search Visualization')}`,
    subtitle: `${map.rows} × ${map.cols} · ${t('来自实验室地图|From Grid Lab')}`,
    frames,
  })
}

function demoFrameToLayer(frame: DemoFrame, topic: ExampleTopic): SceneLayer {
  if (frame.kind === 'bars' || frame.kind === 'array') {
    return {
      kind: 'array',
      id: 'demo-arr',
      mode: frame.kind === 'bars' ? 'bars' : 'cells',
      items: frame.values.map((v, i) => ({
        id: `d-${i}`,
        value: v,
        tone: frame.active.includes(i) ? 'active' : 'default',
      })),
      pointers: [],
    }
  }

  if (frame.kind === 'list') {
    const n = Math.max(1, frame.values.length)
    return {
      kind: 'graph',
      id: 'demo-list',
      directed: true,
      nodes: frame.values.map((v, i) => ({
        id: `l-${i}`,
        label: String(v),
        x: 90 + ((i + 0.5) * 820) / n,
        y: 300,
        tone: frame.active.includes(i) ? 'active' : 'default',
      })),
      edges: frame.values.slice(0, -1).map((_, i) => ({
        id: `le-${i}`,
        from: `l-${i}`,
        to: `l-${i + 1}`,
        directed: true,
      })),
    }
  }

  if (frame.kind === 'matrix') {
    const cols = frame.columns ?? Math.max(1, Math.ceil(Math.sqrt(frame.values.length)))
    const rows = Math.max(1, Math.ceil(frame.values.length / cols))
    return {
      kind: 'matrix',
      id: 'demo-mat',
      variant: 'dp',
      rows,
      cols,
      cells: Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          const idx = r * cols + c
          return {
            value: frame.values[idx] ?? '',
            tone: frame.active.includes(idx) ? 'active' : 'default',
          }
        }),
      ),
    }
  }

  // graph or tree
  const edges = frame.edges ?? []
  const isTree = frame.kind === 'tree'
  const pts: [number, number][] = [
    [130, 300],
    [355, 145],
    [355, 455],
    [645, 145],
    [645, 455],
    [870, 300],
  ]

  if (isTree && frame.values.length > 0) {
    let rank = 0
    const placed: [number, number][] = []
    function layout(node: number, depth: number) {
      const children = edges.filter(([p]) => p === node)
      const left = children.find(e => e[2] === -1 || e[2] === 0)
      const right = children.find(e => e[2] === 1 || (e[2] === 0 && e !== left))
      if (left) layout(left[1], depth + 1)
      placed[node] = [100 + ((rank++ + 0.5) * 800) / frame.values.length, 95 + depth * 115]
      if (right) layout(right[1], depth + 1)
    }
    layout(0, 0)
    for (let i = 0; i < frame.values.length; i++) pts[i] = placed[i] ?? [500, 300]
  }

  return {
    kind: 'graph',
    id: 'demo-graph',
    directed: topic === 'bellman',
    nodes: frame.values.map((v, i) => ({
      id: `n-${i}`,
      label: String(v),
      x: pts[i]?.[0] ?? 120 + i * 90,
      y: pts[i]?.[1] ?? 300,
      tone: frame.active.includes(i) ? 'active' : 'default',
    })),
    edges: edges.map((e, i) => ({
      id: `e-${i}`,
      from: `n-${e[0]}`,
      to: `n-${e[1]}`,
      weight: !isTree && topic !== 'bidirectional' && topic !== 'union' ? e[2] : undefined,
      tone: frame.selected?.includes(e) ? 'path' : 'default',
    })),
  }
}

export function deckFromDemo(
  topic: ExampleTopic,
  locale: Locale,
  input?: string,
  target?: number,
  maxFrames = 24,
): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const rawFrames = exampleTrace(topic, input, target)
  let sampled = rawFrames
  if (rawFrames.length > maxFrames) {
    sampled = Array.from({ length: maxFrames }, (_, i) =>
      rawFrames[Math.round((i * (rawFrames.length - 1)) / (maxFrames - 1))],
    )
  }

  const frames: SceneFrame[] = sampled.map((frame, idx) => ({
    id: makeId('demo'),
    title: frame.heading ? t(frame.heading) : `${t('步骤|Step')} ${idx + 1}`,
    caption: frame.variables || t(courses[topic].idea),
    durationMs: 900,
    layers: [demoFrameToLayer(frame, topic)],
  }))

  return createDeck({
    title: t(courses[topic].name),
    subtitle: t('来自交互课程演示 · 可微调配色、字幕并导出|From Interactive Demo · Customize & Export'),
    frames,
  })
}
