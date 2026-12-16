import { weightedGrid } from '../core/grid'
import { runSearch } from '../core/search'
import { translate, type Locale } from '../locale'
import { createDeck } from './model'
import type {
  AnimationDeck,
  GraphEdge,
  GraphNode,
  MatrixCell,
  SceneFrame,
  StudioThemeId,
} from './types'

export interface StudioPresetMeta {
  id: string
  group: string
  name: string
  description: string
  badge: string
  defaultTheme?: StudioThemeId
  build: (locale: Locale) => AnimationDeck
}

function buildDijkstraPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const baseNodes: Omit<GraphNode, 'tone' | 'sublabel'>[] = [
    { id: 'S', label: 'S', x: 140, y: 300, radius: 32 },
    { id: 'A', label: 'A', x: 390, y: 155, radius: 32 },
    { id: 'B', label: 'B', x: 410, y: 445, radius: 32 },
    { id: 'C', label: 'C', x: 660, y: 165, radius: 32 },
    { id: 'T', label: 'T', x: 860, y: 310, radius: 32 },
  ]
  const baseEdges: Omit<GraphEdge, 'tone'>[] = [
    { id: 'eSA', from: 'S', to: 'A', weight: 2 },
    { id: 'eSB', from: 'S', to: 'B', weight: 7 },
    { id: 'eAB', from: 'A', to: 'B', weight: 3 },
    { id: 'eAC', from: 'A', to: 'C', weight: 6 },
    { id: 'eBC', from: 'B', to: 'C', weight: 1 },
    { id: 'eBT', from: 'B', to: 'T', weight: 6 },
    { id: 'eCT', from: 'C', to: 'T', weight: 2 },
  ]
  const codeVariants = {
    Python: [
      'dist[S] = 0; pq = [(0, S)]',
      'while pq:',
      '    d, u = heapq.heappop(pq)',
      '    for v, w in adj[u]:',
      '        if d + w < dist[v]:',
      '            dist[v] = d + w',
      '            heapq.heappush(pq, (dist[v], v))',
      '',
      '',
      '# Shortest paths settled',
    ],
    C: [
      'dist[S] = 0; heap_push(&pq, 0, S);',
      'while (pq.size > 0) {',
      '  Item cur = heap_pop(&pq);',
      '  for (int e = head[cur.u]; e; e = nxt[e]) {',
      '    if (cur.d + w[e] < dist[to[e]]) {',
      '      dist[to[e]] = cur.d + w[e];',
      '      heap_push(&pq, dist[to[e]], to[e]);',
      '    }',
      '  }',
      '}',
    ],
    TypeScript: [
      'dist[S] = 0; pq.push([0, S]);',
      'while (pq.length) {',
      '  const [d, u] = pq.popMin();',
      '  for (const [v, w] of adj[u]) {',
      '    if (d + w < dist[v]) {',
      '      dist[v] = d + w;',
      '      pq.push([dist[v], v]);',
      '    }',
      '  }',
      '}',
    ],
  }

  function makeFrame(
    id: string,
    title: string,
    caption: string,
    dists: Record<string, string>,
    nodeTones: Record<string, GraphNode['tone']>,
    edgeTones: Record<string, GraphEdge['tone']>,
    activeLine: number,
    callout?: { x: number; y: number; text: string; target?: { x: number; y: number } },
  ): SceneFrame {
    return {
      id,
      title,
      caption,
      durationMs: 1350,
      layers: [
        {
          kind: 'graph',
          id: 'dijkstra-graph',
          directed: true,
          nodes: baseNodes.map(n => ({
            ...n,
            sublabel: `d=${dists[n.id]}`,
            tone: nodeTones[n.id] ?? 'default',
          })),
          edges: baseEdges.map(e => ({
            ...e,
            tone: edgeTones[e.id] ?? 'default',
          })),
        },
        ...(callout
          ? [
              {
                kind: 'callout' as const,
                id: 'dijkstra-callout',
                x: callout.x,
                y: callout.y,
                text: callout.text,
                tone: 'accent' as const,
                target: callout.target,
              },
            ]
          : []),
      ],
      code: { language: 'Python', lines: codeVariants.Python, variants: codeVariants, activeLine },
    }
  }

  return createDeck({
    id: 'preset-dijkstra',
    title: t('Dijkstra 最短路松弛演示|Dijkstra Edge Relaxation'),
    subtitle: t('加权有向图 · 最小堆贪心定型|Weighted DAG · Greedy min-heap settling'),
    showCode: true,
    frames: [
      makeFrame(
        'dj-1',
        t('初始化|Init'),
        t('将起点 S 距离设为 0，其余顶点初始化为 ∞，S 加入最小堆。|Initialize dist[S] = 0 and all others to ∞; push S to min-heap.'),
        { S: '0', A: '∞', B: '∞', C: '∞', T: '∞' },
        { S: 'active' },
        {},
        1,
      ),
      makeFrame(
        'dj-2',
        t('展开 S|Pop S'),
        t('取出最小距离顶点 S (d=0)，松弛出边 S→A (2) 与 S→B (7)。|Pop S (d=0) and relax outgoing edges S→A (2) and S→B (7).'),
        { S: '0', A: '2', B: '7', C: '∞', T: '∞' },
        { S: 'visited', A: 'active', B: 'active' },
        { eSA: 'active', eSB: 'active' },
        6,
      ),
      makeFrame(
        'dj-3',
        t('松弛 B|Relax B'),
        t('取出 A (d=2)：经 A→B 仅需 2+3=5 < 7，成功刷新 dist[B]=5！|Pop A (d=2): 2 + 3 = 5 < 7, relaxing dist[B] from 7 down to 5!'),
        { S: '0', A: '2', B: '5', C: '8', T: '∞' },
        { S: 'visited', A: 'visited', B: 'path', C: 'active' },
        { eSA: 'visited', eAB: 'path', eAC: 'active' },
        6,
        { x: 255, y: 500, text: t('2 + 3 = 5 < 7，成功松弛！|2 + 3 = 5 < 7, relaxed!'), target: { x: 410, y: 445 } },
      ),
      makeFrame(
        'dj-4',
        t('松弛 C|Relax C'),
        t('取出 B (d=5)：经 B→C 仅需 5+1=6 < 8，同时发现候选 T (d=11)。|Pop B (d=5): 5 + 1 = 6 < 8 improves C, and discovers T at d=11.'),
        { S: '0', A: '2', B: '5', C: '6', T: '11' },
        { S: 'visited', A: 'visited', B: 'visited', C: 'path', T: 'active' },
        { eSA: 'visited', eAB: 'visited', eBC: 'path', eBT: 'active' },
        6,
        { x: 675, y: 78, text: t('5 + 1 = 6 < 8，再次更新|5 + 1 = 6 < 8, improved'), target: { x: 660, y: 165 } },
      ),
      makeFrame(
        'dj-5',
        t('刷新 T|Relax T'),
        t('取出 C (d=6)：经 C→T 仅需 6+2=8 < 11，终点距离刷新为 8。|Pop C (d=6): 6 + 2 = 8 < 11, updating goal T to distance 8.'),
        { S: '0', A: '2', B: '5', C: '6', T: '8' },
        { S: 'visited', A: 'visited', B: 'visited', C: 'visited', T: 'path' },
        { eSA: 'visited', eAB: 'visited', eBC: 'visited', eCT: 'path' },
        6,
      ),
      makeFrame(
        'dj-6',
        t('最短路径|Shortest Path'),
        t('定型终点 T：最短路径 S → A → B → C → T，总代价 8。|Settled T: optimal path S → A → B → C → T with total cost 8.'),
        { S: '0', A: '2', B: '5', C: '6', T: '8' },
        { S: 'path', A: 'path', B: 'path', C: 'path', T: 'path' },
        { eSA: 'path', eAB: 'path', eBC: 'path', eCT: 'path' },
        10,
      ),
    ],
  })
}

function buildQuickSortPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const codeVariants = {
    Python: [
      'pivot = a[hi]',
      'i = lo',
      'for j in range(lo, hi):',
      '    if a[j] <= pivot:',
      '        a[i], a[j] = a[j], a[i]',
      '        i += 1',
      '',
      '',
      'a[i], a[hi] = a[hi], a[i]',
    ],
    C: [
      'int pivot = a[hi];',
      'int i = lo;',
      'for (int j = lo; j < hi; j++) {',
      '  if (a[j] <= pivot) {',
      '    int t = a[i]; a[i] = a[j]; a[j] = t;',
      '    i++;',
      '  }',
      '}',
      'int t = a[i]; a[i] = a[hi]; a[hi] = t;',
    ],
    TypeScript: [
      'const pivot = a[hi];',
      'let i = lo;',
      'for (let j = lo; j < hi; j++) {',
      '  if (a[j] <= pivot) {',
      '    [a[i], a[j]] = [a[j], a[i]];',
      '    i++;',
      '  }',
      '}',
      '[a[i], a[hi]] = [a[hi], a[i]];',
    ],
  }

  function step(
    id: string,
    title: string,
    caption: string,
    values: number[],
    tones: Record<number, 'active' | 'visited' | 'path' | 'accent' | 'danger'>,
    pointers: { name: string; index: number }[],
    activeLine: number,
  ): SceneFrame {
    return {
      id,
      title,
      caption,
      durationMs: 1150,
      layers: [
        {
          kind: 'array',
          id: 'qs-arr',
          title: t('Lomuto 分区数组|Lomuto Partition Array'),
          mode: 'bars',
          items: values.map((v, idx) => ({
            id: `bar-${idx}`,
            value: v,
            tone: tones[idx] ?? 'default',
          })),
          pointers: pointers.map((p, idx) => ({ id: `ptr-${idx}`, name: p.name, index: p.index })),
        },
      ],
      code: { language: 'Python', lines: codeVariants.Python, variants: codeVariants, activeLine },
    }
  }

  return createDeck({
    id: 'preset-quicksort',
    title: t('快速排序 · Lomuto 分区过程|QuickSort · Lomuto Partition'),
    subtitle: t('基准值 pivot = 5 · 双指针线性划分|Pivot = 5 · Two-pointer linear split'),
    showCode: true,
    frames: [
      step(
        'qs-1',
        t('选定基准|Pick Pivot'),
        t('选取末尾元素 a[6] = 5 作为基准 pivot，指针 i、j 均从 0 开始。|Choose a[6] = 5 as pivot; pointers i and j start at 0.'),
        [7, 3, 9, 2, 6, 1, 5],
        { 6: 'accent' },
        [{ name: 'i', index: 0 }, { name: 'j', index: 0 }, { name: 'pivot', index: 6 }],
        1,
      ),
      step(
        'qs-2',
        t('比较 a[0]=7|Check 7'),
        t('a[0] = 7 > 5，留在右侧区间，j 继续右移。|a[0] = 7 > 5 stays on the right; advance j.'),
        [7, 3, 9, 2, 6, 1, 5],
        { 0: 'danger', 6: 'accent' },
        [{ name: 'i', index: 0 }, { name: 'j', index: 0 }, { name: 'pivot', index: 6 }],
        4,
      ),
      step(
        'qs-3',
        t('交换 3 与 7|Swap 3 & 7'),
        t('a[1] = 3 ≤ 5，与 a[i]=7 交换，小于基准的区域扩展到索引 0。|a[1] = 3 ≤ 5: swap with a[i]=7 and expand the ≤ pivot zone.'),
        [3, 7, 9, 2, 6, 1, 5],
        { 0: 'visited', 1: 'active', 6: 'accent' },
        [{ name: 'i', index: 1 }, { name: 'j', index: 1 }, { name: 'pivot', index: 6 }],
        5,
      ),
      step(
        'qs-4',
        t('交换 2 与 7|Swap 2 & 7'),
        t('跳过 a[2]=9 后，发现 a[3]=2 ≤ 5，与 a[i]=7 交换。|After skipping 9, a[3] = 2 ≤ 5 swaps with a[i] = 7.'),
        [3, 2, 9, 7, 6, 1, 5],
        { 0: 'visited', 1: 'visited', 3: 'active', 6: 'accent' },
        [{ name: 'i', index: 2 }, { name: 'j', index: 3 }, { name: 'pivot', index: 6 }],
        5,
      ),
      step(
        'qs-5',
        t('交换 1 与 9|Swap 1 & 9'),
        t('发现 a[5]=1 ≤ 5，与 a[i]=9 交换，左区收集全部 ≤ 5 的元素。|a[5] = 1 ≤ 5 swaps with a[i] = 9; all ≤ 5 elements now sit left.'),
        [3, 2, 1, 7, 6, 9, 5],
        { 0: 'visited', 1: 'visited', 2: 'visited', 5: 'active', 6: 'accent' },
        [{ name: 'i', index: 3 }, { name: 'j', index: 5 }, { name: 'pivot', index: 6 }],
        5,
      ),
      step(
        'qs-6',
        t('基准归位|Place Pivot'),
        t('将 pivot=5 换到最终位置 i=3：左侧全 ≤ 5，右侧全 > 5，分区完成！|Swap pivot 5 to index 3: left ≤ 5, right > 5. Partition complete!'),
        [3, 2, 1, 5, 6, 9, 7],
        { 0: 'visited', 1: 'visited', 2: 'visited', 3: 'path' },
        [{ name: 'pivot', index: 3 }],
        9,
      ),
    ],
  })
}

function buildKnapsackPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const weights = [2, 3, 4]
  const values = [3, 4, 6]
  const cap = 6
  const colLabels = ['0', '1', '2', '3', '4', '5', '6']
  const rowLabels = ['0', 'w=2,v=3', 'w=3,v=4', 'w=4,v=6']

  const dp: number[][] = Array.from({ length: 4 }, () => Array(cap + 1).fill(0))
  const frames: SceneFrame[] = []

  function snapshot(
    id: string,
    title: string,
    caption: string,
    active?: [number, number],
    sources?: [number, number][],
    finalPath?: boolean,
  ) {
    const cells: MatrixCell[][] = dp.map((row, r) =>
      row.map((val, c) => {
        if (active && active[0] === r && active[1] === c) {
          return { value: val, tone: finalPath ? 'path' : 'active' }
        }
        if (sources?.some(([sr, sc]) => sr === r && sc === c)) {
          return { value: val, tone: 'visited' }
        }
        return { value: val, tone: val > 0 ? 'default' : 'muted' }
      }),
    )
    frames.push({
      id,
      title,
      caption,
      durationMs: 1300,
      layers: [
        {
          kind: 'matrix',
          id: 'dp-table',
          title: t('dp[i][w] = 前 i 件物品在容量 w 下的最大价值|dp[i][w] = max value using first i items within capacity w'),
          variant: 'dp',
          rows: 4,
          cols: cap + 1,
          rowLabels,
          colLabels,
          cells,
          arrows:
            active && sources
              ? sources.map(src => ({ from: src, to: active }))
              : undefined,
        },
      ],
    })
  }

  snapshot(
    'kp-0',
    t('初始化 DP 表|Init DP Table'),
    t('0 件物品或容量为 0 时价值均为 0，准备逐行填表。|Base row and column are 0; ready to fill row by row.'),
  )

  // Item 1: w=2, v=3
  for (let w = 2; w <= cap; w++) dp[1][w] = 3
  snapshot(
    'kp-1',
    t('物品 1 (w=2,v=3)|Item 1'),
    t('当容量 w ≥ 2 时可装入物品 1，dp[1][2..6] 更新为 3。|For w ≥ 2 we can take item 1, setting dp[1][2..6] = 3.'),
    [1, 2],
    [[0, 2], [0, 0]],
  )

  // Item 2: w=3, v=4
  for (let w = 0; w <= cap; w++) {
    dp[2][w] = dp[1][w]
    if (w >= weights[1]) dp[2][w] = Math.max(dp[1][w], dp[1][w - weights[1]] + values[1])
  }
  snapshot(
    'kp-2',
    t('状态转移 dp[2][5]|Transition dp[2][5]'),
    t('比较不选 dp[1][5]=3 与选入 dp[1][2]+4=7，取更大值 7！|Compare skip dp[1][5]=3 vs take dp[1][2]+4=7 → pick 7!'),
    [2, 5],
    [[1, 5], [1, 2]],
  )

  // Item 3: w=4, v=6
  for (let w = 0; w <= cap; w++) {
    dp[3][w] = dp[2][w]
    if (w >= weights[2]) dp[3][w] = Math.max(dp[2][w], dp[2][w - weights[2]] + values[2])
  }
  snapshot(
    'kp-3',
    t('状态转移 dp[3][6]|Transition dp[3][6]'),
    t('dp[3][6] = max(dp[2][6]=7, dp[2][2]+6=9) = 9，选物品 1 + 物品 3 最优！|dp[3][6] = max(dp[2][6]=7, dp[2][2]+6=9) = 9 — optimal!'),
    [3, 6],
    [[2, 6], [2, 2]],
    true,
  )

  return createDeck({
    id: 'preset-knapsack',
    title: t('0/1 背包 · 动态规划填表与转移箭头|0/1 Knapsack · DP Transitions'),
    subtitle: t('容量 W = 6 · 展示子问题依赖方向|Capacity W = 6 · Subproblem dependency arrows'),
    frames,
  })
}

function buildBstPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const nodes: Omit<GraphNode, 'tone'>[] = [
    { id: '8', label: '8', x: 500, y: 120, radius: 30 },
    { id: '4', label: '4', x: 290, y: 275, radius: 30 },
    { id: '12', label: '12', x: 710, y: 275, radius: 30 },
    { id: '2', label: '2', x: 185, y: 445, radius: 28 },
    { id: '6', label: '6', x: 395, y: 445, radius: 28 },
    { id: '10', label: '10', x: 605, y: 445, radius: 28 },
    { id: '14', label: '14', x: 815, y: 445, radius: 28 },
  ]
  const edges: GraphEdge[] = [
    { id: 'e8-4', from: '8', to: '4' },
    { id: 'e8-12', from: '8', to: '12' },
    { id: 'e4-2', from: '4', to: '2' },
    { id: 'e4-6', from: '4', to: '6' },
    { id: 'e12-10', from: '12', to: '10' },
    { id: 'e12-14', from: '12', to: '14' },
  ]

  const order = ['2', '4', '6', '8', '10', '12', '14']
  const frames: SceneFrame[] = order.map((cur, idx) => {
    const visited = new Set(order.slice(0, idx))
    const out = order.slice(0, idx + 1)
    return {
      id: `bst-${idx}`,
      title: t(`访问 ${cur}|Visit ${cur}`),
      caption: t(
        `中序遍历（左 → 根 → 右）：输出节点 ${cur}，当前结果严格递增。|In-order traversal (Left → Root → Right): emit ${cur}, keeping output sorted.`,
      ),
      durationMs: 950,
      layers: [
        {
          kind: 'graph',
          id: 'bst-tree',
          title: t('二叉搜索树 (BST)|Binary Search Tree'),
          nodes: nodes.map(n => ({
            ...n,
            tone: n.id === cur ? 'active' : visited.has(n.id) ? 'visited' : 'default',
          })),
          edges: edges.map(e => ({
            ...e,
            tone: e.to === cur ? 'active' : visited.has(e.to) ? 'visited' : 'default',
          })),
        },
        {
          kind: 'array',
          id: 'bst-out',
          title: t('中序输出序列|In-order Output'),
          mode: 'cells',
          items: out.map((val, i) => ({
            id: `o-${i}`,
            value: Number(val),
            tone: i === idx ? 'active' : 'visited',
          })),
          pointers: [{ id: 'p-last', name: 'emit', index: idx }],
        },
      ],
    }
  })

  return createDeck({
    id: 'preset-bst',
    title: t('二叉搜索树 · 中序遍历有序输出|BST · Sorted In-Order Traversal'),
    subtitle: t('树结构与输出数组双图层联动|Synced Tree + Output Array layers'),
    frames,
  })
}

function buildFloydCyclePreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const nodes: Omit<GraphNode, 'tone' | 'sublabel'>[] = [
    { id: 'n0', label: '3', x: 140, y: 310, radius: 32 },
    { id: 'n1', label: '2', x: 350, y: 310, radius: 32 },
    { id: 'n2', label: '0', x: 560, y: 195, radius: 32 },
    { id: 'n3', label: '-4', x: 790, y: 310, radius: 32 },
    { id: 'n4', label: '5', x: 560, y: 445, radius: 32 },
  ]
  const edges: GraphEdge[] = [
    { id: 'e01', from: 'n0', to: 'n1' },
    { id: 'e12', from: 'n1', to: 'n2' },
    { id: 'e23', from: 'n2', to: 'n3' },
    { id: 'e34', from: 'n3', to: 'n4' },
    { id: 'e41', from: 'n4', to: 'n1', tone: 'accent', dashed: true, curve: 18 },
  ]

  const states: [number, number, string, string][] = [
    [0, 0, t('起点出发|Start'), t('slow 与 fast 同从头节点出发，slow 每次 1 步，fast 每次 2 步。|Both slow and fast start at head; slow moves 1 step, fast moves 2.')],
    [1, 2, t('第 1 轮|Round 1'), t('slow → 2，fast → 0，两者进入环形区域。|slow moves to 2, fast jumps to 0 inside the cycle.')],
    [2, 4, t('第 2 轮|Round 2'), t('slow → 0，fast → 5，fast 准备沿回边回到节点 2。|slow reaches 0, fast reaches 5 before looping back to 2.')],
    [3, 2, t('第 3 轮|Round 3'), t('slow → -4，fast 跨过回边追至节点 0，距离拉近！|slow is at -4 while fast loops around to 0, closing the gap!')],
    [4, 4, t('环内相遇！|Meet!'), t('slow 与 fast 在节点 5 相遇 → O(1) 空间证实链表存在环！|slow and fast meet at node 5 — cycle detected in O(1) space!')],
  ]

  const frames: SceneFrame[] = states.map(([s, f, title, caption], idx) => {
    const met = s === f && idx > 0
    return {
      id: `cyc-${idx}`,
      title,
      caption,
      durationMs: 1200,
      layers: [
        {
          kind: 'graph',
          id: 'cyc-graph',
          directed: true,
          nodes: nodes.map((n, i) => {
            const isS = i === s
            const isF = i === f
            const sublabel = isS && isF ? 'slow & fast' : isS ? 'slow' : isF ? 'fast' : undefined
            const tone = met && isS ? 'path' : isS ? 'active' : isF ? 'visited' : 'default'
            return { ...n, sublabel, tone }
          }),
          edges,
        },
        ...(met
          ? [
              {
                kind: 'callout' as const,
                id: 'cyc-meet',
                x: 820,
                y: 470,
                text: t('slow === fast · 检测到环！|slow === fast · Cycle found!'),
                tone: 'path' as const,
                target: { x: 560, y: 445 },
              },
            ]
          : []),
      ],
    }
  })

  return createDeck({
    id: 'preset-floyd-cycle',
    title: t('Floyd 判环算法 · 快慢指针相遇|Floyd Cycle Detection'),
    subtitle: t('O(1) 额外空间检测链表环路|O(1) extra space cycle detection'),
    frames,
  })
}

function buildAstarTerrainPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const map = weightedGrid()
  const res = runSearch(map, 'astar', 'manhattan')
  const totalVisited = res.visited.length
  const checkpoints = [0, 0.2, 0.45, 0.72, 0.95, 1]

  const frames: SceneFrame[] = checkpoints.map((ratio, idx) => {
    const count = Math.round(totalVisited * ratio)
    const visitedSet = new Set(res.visited.slice(0, count))
    const current = count > 0 ? res.visited[count - 1] : map.start
    const isFinal = ratio === 1
    const pathSet = new Set(isFinal ? res.path : [])

    const cells: MatrixCell[][] = Array.from({ length: map.rows }, (_, r) =>
      Array.from({ length: map.cols }, (_, c) => {
        const id = r * map.cols + c
        if (id === map.start) return { value: 'S', tone: 'visited' }
        if (id === map.goal) return { value: 'G', tone: 'danger' }
        if (map.walls.has(id)) return { value: '', tone: 'muted', color: '#334155' }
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
      id: `astar-${idx}`,
      title: isFinal
        ? t('绕行最优路径|Optimal Detour')
        : t(`已探索 ${count} 格|Explored ${count}`),
      caption: isFinal
        ? t(
            `A* 主动绕过高代价山地（代价 10），走 ${res.distance} 步总代价仅 ${res.cost}（直穿山地需 120）。|A* detours around mountain tiles (cost 10): ${res.distance} steps for total cost ${res.cost} vs 120 straight through.`,
          )
        : t(
            `按 f = g + h（曼哈顿距离）展开最小估价节点，已探索 ${count} / ${totalVisited} 格。|Expanding lowest f = g + h (Manhattan) nodes: ${count} / ${totalVisited} explored.`,
          ),
      durationMs: isFinal ? 1800 : 850,
      layers: [
        {
          kind: 'matrix',
          id: 'astar-grid',
          variant: 'grid',
          rows: map.rows,
          cols: map.cols,
          cells,
        },
      ],
    }
  })

  return createDeck({
    id: 'preset-astar-terrain',
    title: t('A* 加权地形寻路 · 近路为什么更贵？|A* Weighted Terrain · Why Shortcuts Cost More'),
    subtitle: t('橙褐色为高代价山地 (cost=10) · 自动绕行最优解|Amber tiles = mountains (cost=10) · Optimal detour'),
    frames,
  })
}

function buildRedBlackTreePreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const RED = '#e11d48'
  const BLACK = '#1e293b'
  const codeVariants = {
    Python: [
      '# Insert 30 into right-right chain',
      'uncle = grand.left  # NIL (black)',
      'parent.color = BLACK',
      'grand.color = RED',
      'rotate_left(grand)',
    ],
    C: [
      '/* Insert 30 into right-right chain */',
      'Node *uncle = grand->left; /* BLACK */',
      'parent->color = BLACK;',
      'grand->color = RED;',
      'rotate_left(root, grand);',
    ],
    TypeScript: [
      '// Insert 30 into right-right chain',
      'uncle = grand.left; // NIL (black)',
      'parent.color = BLACK;',
      'grand.color = RED;',
      'rotateLeft(grand);',
    ],
  }

  const frames: SceneFrame[] = [
    {
      id: 'rb-1',
      title: t('初始红黑树|Initial RBT'),
      caption: t('当前满足红黑树性质：根 10 为黑，右子 20 为红，准备插入新节点 30。|Valid RB-Tree: root 10 is black, right child 20 is red. Inserting 30 next.'),
      durationMs: 1200,
      layers: [
        {
          kind: 'graph',
          id: 'rbt-tree',
          title: t('红黑树结构（红=#e11d48 · 黑=#1e293b）|Red-Black Tree'),
          nodes: [
            { id: 'n10', label: '10', sublabel: 'G', x: 380, y: 150, radius: 32, color: BLACK },
            { id: 'n5', label: '5', sublabel: 'U', x: 240, y: 310, radius: 28, color: BLACK },
            { id: 'n20', label: '20', sublabel: 'P', x: 540, y: 310, radius: 32, color: RED },
          ],
          edges: [
            { id: 'e10-5', from: 'n10', to: 'n5' },
            { id: 'e10-20', from: 'n10', to: 'n20' },
          ],
        },
      ],
      code: { language: 'Python', lines: codeVariants.Python, variants: codeVariants, activeLine: 1 },
    },
    {
      id: 'rb-2',
      title: t('插入 30 · 红红冲突|Insert 30 · RR Conflict'),
      caption: t('新节点 30 默认染红挂在 20 右侧，触发「红-红相邻」违规，且叔节点 5 为黑。|New node 30 is red under red parent 20 → red-red violation with black uncle 5!'),
      durationMs: 1400,
      layers: [
        {
          kind: 'graph',
          id: 'rbt-tree',
          title: t('红黑树结构|Red-Black Tree'),
          nodes: [
            { id: 'n10', label: '10', sublabel: 'G', x: 380, y: 140, radius: 32, color: BLACK },
            { id: 'n5', label: '5', sublabel: 'U', x: 240, y: 295, radius: 28, color: BLACK },
            { id: 'n20', label: '20', sublabel: 'P', x: 540, y: 295, radius: 32, color: RED },
            { id: 'n30', label: '30', sublabel: 'N', x: 700, y: 455, radius: 32, color: RED },
          ],
          edges: [
            { id: 'e10-5', from: 'n10', to: 'n5' },
            { id: 'e10-20', from: 'n10', to: 'n20' },
            { id: 'e20-30', from: 'n20', to: 'n30', tone: 'danger' },
          ],
        },
        {
          kind: 'callout',
          id: 'rb-note',
          x: 760,
          y: 230,
          text: t('RR 型冲突：父红叔黑 → 变色 + 左旋|RR case: red parent, black uncle → recolor + left rotate'),
          tone: 'danger',
          target: { x: 540, y: 295 },
        },
      ],
      code: { language: 'Python', lines: codeVariants.Python, variants: codeVariants, activeLine: 2 },
    },
    {
      id: 'rb-3',
      title: t('父黑祖红变色|Recolor P & G'),
      caption: t('先将父节点 20 染黑、祖父节点 10 染红，为绕 10 左旋做好准备。|Recolor parent 20 to BLACK and grandparent 10 to RED before rotating left.'),
      durationMs: 1300,
      layers: [
        {
          kind: 'graph',
          id: 'rbt-tree',
          title: t('红黑树结构|Red-Black Tree'),
          nodes: [
            { id: 'n10', label: '10', sublabel: 'G', x: 380, y: 140, radius: 32, color: RED },
            { id: 'n5', label: '5', sublabel: 'U', x: 240, y: 295, radius: 28, color: BLACK },
            { id: 'n20', label: '20', sublabel: 'P', x: 540, y: 295, radius: 32, color: BLACK },
            { id: 'n30', label: '30', sublabel: 'N', x: 700, y: 455, radius: 32, color: RED },
          ],
          edges: [
            { id: 'e10-5', from: 'n10', to: 'n5' },
            { id: 'e10-20', from: 'n10', to: 'n20', tone: 'path' },
            { id: 'e20-30', from: 'n20', to: 'n30' },
          ],
        },
        {
          kind: 'callout',
          id: 'rb-note',
          x: 680,
          y: 130,
          text: t('绕祖父 10 执行左旋 ↺|Left rotate around 10 ↺'),
          tone: 'path',
          target: { x: 380, y: 140 },
        },
      ],
      code: { language: 'Python', lines: codeVariants.Python, variants: codeVariants, activeLine: 4 },
    },
    {
      id: 'rb-4',
      title: t('左旋完成 · 恢复平衡|Rotated · Balanced'),
      caption: t('节点 20 升为新黑根，10 下沉为其左红子，各路径黑高一致且无红红冲突！|20 rises as the new black root, 10 drops left as red; black-height restored!'),
      durationMs: 1650,
      layers: [
        {
          kind: 'graph',
          id: 'rbt-tree',
          title: t('红黑树平衡恢复|Balanced Red-Black Tree'),
          nodes: [
            { id: 'n20', label: '20', sublabel: 'root', x: 500, y: 145, radius: 32, color: BLACK },
            { id: 'n10', label: '10', x: 330, y: 315, radius: 32, color: RED },
            { id: 'n30', label: '30', x: 670, y: 315, radius: 32, color: RED },
            { id: 'n5', label: '5', x: 215, y: 470, radius: 28, color: BLACK },
          ],
          edges: [
            { id: 'e20-10', from: 'n20', to: 'n10', tone: 'visited' },
            { id: 'e20-30', from: 'n20', to: 'n30', tone: 'visited' },
            { id: 'e10-5', from: 'n10', to: 'n5' },
          ],
        },
      ],
      code: { language: 'Python', lines: codeVariants.Python, variants: codeVariants, activeLine: 5 },
    },
  ]

  return createDeck({
    id: 'preset-rbt-rotate',
    title: t('红黑树插入 · RR 冲突变色与左旋|Red-Black Tree · Recolor & Left Rotation'),
    subtitle: t('平滑补间演示节点旋转轨迹与颜色修复|Smooth tweened node rotation & color fixup'),
    showCode: true,
    transitionMs: 420,
    frames,
  })
}

function buildUnionFindPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const frames: SceneFrame[] = [
    {
      id: 'uf-1',
      title: t('退化长链|Skewed Chain'),
      caption: t('未压缩前查询 find(4) 需沿父指针向上跳 4 步才能找到根节点 0。|Before compression, find(4) must traverse 4 parent hops up to root 0.'),
      durationMs: 1200,
      layers: [
        {
          kind: 'graph',
          id: 'uf-graph',
          directed: true,
          nodes: [
            { id: '0', label: '0', sublabel: 'root', x: 500, y: 95, radius: 30, tone: 'visited' },
            { id: '1', label: '1', x: 500, y: 205, radius: 28 },
            { id: '2', label: '2', x: 500, y: 315, radius: 28 },
            { id: '3', label: '3', x: 500, y: 425, radius: 28 },
            { id: '4', label: '4', x: 500, y: 530, radius: 28, tone: 'active' },
          ],
          edges: [
            { id: 'e10', from: '1', to: '0' },
            { id: 'e21', from: '2', to: '1' },
            { id: 'e32', from: '3', to: '2' },
            { id: 'e43', from: '4', to: '3' },
          ],
        },
      ],
    },
    {
      id: 'uf-2',
      title: t('递归寻根 find(4)|Recursive find(4)'),
      caption: t('沿路径 4 → 3 → 2 → 1 → 0 递归找到代表元 0，回溯途中逐一改写 parent[x] = 0。|Recurse 4 → 3 → 2 → 1 → 0 to locate root 0, then rewrite parent[x] = 0 on unwind.'),
      durationMs: 1300,
      layers: [
        {
          kind: 'graph',
          id: 'uf-graph',
          directed: true,
          nodes: [
            { id: '0', label: '0', sublabel: 'root', x: 500, y: 95, radius: 30, tone: 'path' },
            { id: '1', label: '1', x: 500, y: 205, radius: 28, tone: 'active' },
            { id: '2', label: '2', x: 500, y: 315, radius: 28, tone: 'active' },
            { id: '3', label: '3', x: 500, y: 425, radius: 28, tone: 'active' },
            { id: '4', label: '4', x: 500, y: 530, radius: 28, tone: 'active' },
          ],
          edges: [
            { id: 'e10', from: '1', to: '0', tone: 'path' },
            { id: 'e21', from: '2', to: '1', tone: 'path' },
            { id: 'e32', from: '3', to: '2', tone: 'path' },
            { id: 'e43', from: '4', to: '3', tone: 'path' },
          ],
        },
        {
          kind: 'callout',
          id: 'uf-note',
          x: 750,
          y: 260,
          text: t('回溯执行 parent[x] = 0|Unwind: parent[x] = 0'),
          tone: 'accent',
          target: { x: 500, y: 315 },
        },
      ],
    },
    {
      id: 'uf-3',
      title: t('路径压缩完成！|Compressed!'),
      caption: t('所有沿途节点直连根节点 0，树高降为 2，后续查询摊还复杂度仅 O(α(n)) ≈ O(1)！|Every visited node now points straight to root 0 — amortized O(α(n)) ≈ O(1)!'),
      durationMs: 1700,
      layers: [
        {
          kind: 'graph',
          id: 'uf-graph',
          directed: true,
          nodes: [
            { id: '0', label: '0', sublabel: 'root', x: 500, y: 165, radius: 32, tone: 'path' },
            { id: '1', label: '1', x: 200, y: 420, radius: 28, tone: 'visited' },
            { id: '2', label: '2', x: 400, y: 420, radius: 28, tone: 'visited' },
            { id: '3', label: '3', x: 600, y: 420, radius: 28, tone: 'visited' },
            { id: '4', label: '4', x: 800, y: 420, radius: 28, tone: 'visited' },
          ],
          edges: [
            { id: 'e10', from: '1', to: '0', tone: 'visited' },
            { id: 'e20', from: '2', to: '0', tone: 'visited' },
            { id: 'e30', from: '3', to: '0', tone: 'visited' },
            { id: 'e40', from: '4', to: '0', tone: 'visited' },
          ],
        },
      ],
    },
  ]

  return createDeck({
    id: 'preset-union-find',
    title: t('并查集 · 路径压缩动态压平|Union-Find · Path Compression'),
    subtitle: t('单次 find() 将长链压平为星形树|Flattening a deep chain into a star tree'),
    transitionMs: 440,
    frames,
  })
}

function buildKmpPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const chars = ['A', 'B', 'A', 'B', 'A', 'C']
  const steps: [number, number, (number | string)[], number[], string, string][] = [
    [0, 1, [0, 0, '·', '·', '·', '·'], [1], t('i=1 · 失配|i=1 · Mismatch'), t('p[1]=B ≠ p[0]=A 且 j=0，故 next[1] = 0。|p[1]=B ≠ p[0]=A with j=0 → next[1] = 0.')],
    [0, 2, [0, 0, 1, '·', '·', '·'], [0, 2], t('i=2 · 匹配 A|i=2 · Match A'), t('p[2]=A === p[0]=A，最长相等前后缀长度 j 增至 1，next[2] = 1。|p[2]=A matches p[0]=A → j becomes 1, next[2] = 1.')],
    [1, 3, [0, 0, 1, 2, '·', '·'], [1, 3], t('i=3 · 匹配 B|i=3 · Match B'), t('p[3]=B === p[1]=B，前后缀 "AB" 匹配，next[3] = 2。|p[3]=B matches p[1]=B ("AB") → next[3] = 2.')],
    [2, 4, [0, 0, 1, 2, 3, '·'], [2, 4], t('i=4 · 匹配 A|i=4 · Match A'), t('p[4]=A === p[2]=A，前后缀 "ABA" 匹配，next[4] = 3！|p[4]=A matches p[2]=A ("ABA") → next[4] = 3!')],
    [3, 5, [0, 0, 1, 2, 3, 0], [3, 5], t('i=5 · 回退 j|i=5 · Fallback j'), t('p[5]=C ≠ p[3]=B，沿 j = next[j-1] 连续回退至 0，最终 next[5] = 0。|p[5]=C ≠ p[3]=B; follow j = next[j-1] back to 0 → next[5] = 0.')],
  ]

  const frames: SceneFrame[] = steps.map(([j, i, nextVals, hl, title, caption], idx) => ({
    id: `kmp-${idx}`,
    title,
    caption,
    durationMs: 1250,
    layers: [
      {
        kind: 'array',
        id: 'kmp-pattern',
        title: t('模式串 pattern|Pattern'),
        mode: 'cells',
        items: chars.map((ch, k) => ({
          id: `ch-${k}`,
          value: ch,
          tone: idx === 4 && (k === 3 || k === 5) ? 'danger' : hl.includes(k) ? 'active' : k < i ? 'visited' : 'default',
        })),
        pointers: [
          { id: 'pj', name: 'j', index: j },
          { id: 'pi', name: 'i', index: i },
        ],
      },
      {
        kind: 'array',
        id: 'kmp-next',
        title: t('前缀函数 next[]（最长相等真前后缀长度）|Prefix Function next[]'),
        mode: 'cells',
        items: nextVals.map((v, k) => ({
          id: `nx-${k}`,
          value: v,
          tone: k === i ? 'path' : typeof v === 'number' ? 'visited' : 'muted',
        })),
        pointers: [{ id: 'pfill', name: `next[${i}]`, index: i }],
      },
    ],
  }))

  return createDeck({
    id: 'preset-kmp-next',
    title: t('KMP 算法 · Next 前缀数组构造|KMP · Building the Prefix Table'),
    subtitle: t('模式串 "ABABAC" · 双数组联动展示失配回退|Pattern "ABABAC" · Dual synced array layers'),
    frames,
  })
}

function buildSlidingWindowPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const chars = ['a', 'b', 'c', 'a', 'b', 'd', 'b']
  const steps: [number, number, number | null, string, string][] = [
    [0, 0, null, t('窗口 [0..0] · 长度 1|Window [0..0] · len 1'), t('右指针 r 纳入 "a"，窗口无重复，best = 1。|Expand r to include "a", unique window length = 1.')],
    [0, 2, null, t('窗口 [0..2] · 长度 3|Window [0..2] · len 3'), t('连续扩张纳入 "b"、"c"，当前无重复窗口 "abc"，best = 3。|Expand across "b", "c" → window "abc", best = 3.')],
    [0, 3, 3, t('遇到重复 "a"！|Duplicate "a"!'), t('r=3 指向 "a" 与索引 0 冲突！准备右移左指针 l 收缩窗口。|r=3 sees duplicate "a" (already at index 0) — shrink from left!'),],
    [1, 3, null, t('收缩至 [1..3]|Shrink to [1..3]'), t('左指针 l 跳到 1，窗口恢复合法 "bca"，长度保持 3。|Advance l to 1; window "bca" is unique again (len = 3).')],
    [2, 5, null, t('新纪录 [2..5] · 长度 4！|New Best [2..5] · len 4!'), t('右移至 r=5 ("d")，窗口 "cabd" 无重复，刷新最大长度 best = 4！|Reach r=5 ("d"): window "cabd" hits maximum length 4!')],
  ]

  const frames: SceneFrame[] = steps.map(([l, r, conflict, title, caption], idx) => ({
    id: `sw-${idx}`,
    title,
    caption,
    durationMs: 1150,
    layers: [
      {
        kind: 'array',
        id: 'sw-arr',
        title: t('字符串字符数组 · 绿色为当前无重复滑动窗口|String Array · Active unique window'),
        mode: 'cells',
        items: chars.map((ch, k) => ({
          id: `sw-${k}`,
          value: ch,
          tone:
            conflict === k || (conflict !== null && k === l)
              ? 'danger'
              : idx === 4 && k >= l && k <= r
                ? 'path'
                : k >= l && k <= r
                  ? 'visited'
                  : 'muted',
        })),
        pointers: [
          { id: 'pl', name: 'left', index: l },
          { id: 'pr', name: 'right', index: r },
        ],
      },
    ],
  }))

  return createDeck({
    id: 'preset-sliding-window',
    title: t('滑动窗口 · 最长无重复子串|Sliding Window · Longest Unique Substring'),
    subtitle: t('O(n) 双指针同向扩张与收缩|O(n) two-pointer expand & shrink'),
    frames,
  })
}

function buildNQueensPreset(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const makeBoard = (
    queens: [number, number][],
    conflict?: [number, number],
    attacked: [number, number][] = [],
    solved = false,
  ): MatrixCell[][] => {
    const qSet = new Set(queens.map(([r, c]) => `${r},${c}`))
    const aSet = new Set(attacked.map(([r, c]) => `${r},${c}`))
    return Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 4 }, (_, c) => {
        const key = `${r},${c}`
        if (conflict && conflict[0] === r && conflict[1] === c) return { value: '✕', tone: 'danger' }
        if (qSet.has(key)) return { value: '♛', tone: solved ? 'path' : 'active' }
        if (aSet.has(key)) return { value: '·', tone: 'danger', color: '#fda4af' }
        return { value: '', tone: (r + c) % 2 === 0 ? 'default' : 'muted' }
      }),
    )
  }

  const frames: SceneFrame[] = [
    {
      id: 'nq-1',
      title: t('第 0 行放 (0,0)|Row 0 at (0,0)'),
      caption: t('尝试在第 0 行第 0 列放置皇后，随后检查第 1 行可用列。|Place Queen at (0,0), then search row 1 for safe columns.'),
      durationMs: 1100,
      layers: [
        {
          kind: 'matrix',
          id: 'nq-board',
          title: t('4 × 4 棋盘回溯搜索|4 × 4 Backtracking Board'),
          variant: 'dp',
          rows: 4,
          cols: 4,
          rowLabels: ['r0', 'r1', 'r2', 'r3'],
          colLabels: ['c0', 'c1', 'c2', 'c3'],
          cells: makeBoard([[0, 0]], undefined, [[1, 0], [1, 1]]),
        },
      ],
    },
    {
      id: 'nq-2',
      title: t('第 2 行无解 · 剪枝回溯|Row 2 Dead End · Backtrack'),
      caption: t('放置 (0,0) 与 (1,2) 后，第 2 行所有列均被攻击 → 剪枝并回溯第 0 行！|With (0,0) and (1,2), every cell in row 2 is attacked → prune & backtrack!'),
      durationMs: 1350,
      layers: [
        {
          kind: 'matrix',
          id: 'nq-board',
          title: t('4 × 4 棋盘回溯搜索|4 × 4 Backtracking Board'),
          variant: 'dp',
          rows: 4,
          cols: 4,
          rowLabels: ['r0', 'r1', 'r2', 'r3'],
          colLabels: ['c0', 'c1', 'c2', 'c3'],
          cells: makeBoard([[0, 0], [1, 2]], [2, 1], [[2, 0], [2, 2], [2, 3]]),
        },
      ],
    },
    {
      id: 'nq-3',
      title: t('回溯尝试 (0,1)|Try (0,1)'),
      caption: t('回溯至第 0 行改为 (0,1)，第 1 行安全落子 (1,3)，第 2 行落子 (2,0)。|Backtrack to (0,1) → place safely at (1,3) and (2,0).'),
      durationMs: 1200,
      layers: [
        {
          kind: 'matrix',
          id: 'nq-board',
          title: t('4 × 4 棋盘回溯搜索|4 × 4 Backtracking Board'),
          variant: 'dp',
          rows: 4,
          cols: 4,
          rowLabels: ['r0', 'r1', 'r2', 'r3'],
          colLabels: ['c0', 'c1', 'c2', 'c3'],
          cells: makeBoard([[0, 1], [1, 3], [2, 0]]),
        },
      ],
    },
    {
      id: 'nq-4',
      title: t('找到合法解！|Valid Solution!'),
      caption: t('第 3 行落子 (3,2)，4 个皇后互不攻击，找到完整合法解 [1, 3, 0, 2]！|Place final Queen at (3,2) — valid 4-Queens solution [1, 3, 0, 2]!'),
      durationMs: 1700,
      layers: [
        {
          kind: 'matrix',
          id: 'nq-board',
          title: t('4 × 4 棋盘回溯搜索|4 × 4 Backtracking Board'),
          variant: 'dp',
          rows: 4,
          cols: 4,
          rowLabels: ['r0', 'r1', 'r2', 'r3'],
          colLabels: ['c0', 'c1', 'c2', 'c3'],
          cells: makeBoard([[0, 1], [1, 3], [2, 0], [3, 2]], undefined, [], true),
        },
      ],
    },
  ]

  return createDeck({
    id: 'preset-n-queens',
    title: t('N 皇后 · 回溯剪枝与可行解|N-Queens · Backtracking & Pruning'),
    subtitle: t('展示冲突剪枝、回溯退栈与最终解|Conflict pruning, backtracking & final solution'),
    frames,
  })
}

export const STUDIO_PRESETS: StudioPresetMeta[] = [
  {
    id: 'dijkstra-relax',
    group: '图与最短路径|Graphs & Shortest Path',
    name: 'Dijkstra 最短路松弛|Dijkstra Relaxation',
    description: '带权图节点距离更新与最短路定型，附同步代码|Weighted graph relaxation with live distance badges & synced code',
    badge: 'Graph',
    build: buildDijkstraPreset,
  },
  {
    id: 'rbt-rotate',
    group: '树与高级结构|Trees & Structures',
    name: '红黑树变色与左旋|Red-Black Tree Rotation',
    description: 'RR 冲突变色与平滑旋转补间演示|RR conflict recolor & smooth left rotation',
    badge: 'RBT',
    build: buildRedBlackTreePreset,
  },
  {
    id: 'knapsack-dp',
    group: '动态规划与回溯|DP & Backtracking',
    name: '0/1 背包 DP 填表|0/1 Knapsack DP',
    description: '二维 DP 表配子问题状态转移依赖箭头|2D DP table with transition dependency arrows',
    badge: 'DP',
    build: buildKnapsackPreset,
  },
  {
    id: 'quicksort-partition',
    group: '排序与字符串|Sorting & Strings',
    name: '快速排序分区|QuickSort Partition',
    description: '柱状图 + pivot/i/j 三指针划分过程|Bar chart with pivot/i/j pointers & step highlights',
    badge: 'Array',
    build: buildQuickSortPreset,
  },
  {
    id: 'kmp-next',
    group: '排序与字符串|Sorting & Strings',
    name: 'KMP Next 前缀数组|KMP Prefix Table',
    description: '模式串与 next[] 双数组联动展示失配回退|Dual synced pattern & next[] array fallback',
    badge: 'KMP',
    build: buildKmpPreset,
  },
  {
    id: 'sliding-window',
    group: '排序与字符串|Sorting & Strings',
    name: '滑动窗口最长无重复子串|Sliding Window',
    description: 'O(n) 左右双指针扩张、冲突收缩与刷新最优解|O(n) two-pointer expand, conflict & shrink',
    badge: 'Window',
    build: buildSlidingWindowPreset,
  },
  {
    id: 'union-find',
    group: '树与高级结构|Trees & Structures',
    name: '并查集路径压缩|Union-Find Compression',
    description: '长链查询后动态压平为星形树的补间效果|Flattening skewed chains into a star tree',
    badge: 'DSU',
    build: buildUnionFindPreset,
  },
  {
    id: 'bst-traverse',
    group: '树与高级结构|Trees & Structures',
    name: 'BST 中序遍历|BST In-order',
    description: '树结构 + 实时增长的输出数组双图层联动|Synced tree & output array layers',
    badge: 'Tree',
    build: buildBstPreset,
  },
  {
    id: 'floyd-cycle',
    group: '树与高级结构|Trees & Structures',
    name: 'Floyd 链表判环|Floyd Cycle Detection',
    description: '带环链表回边展示与快慢指针相遇标注|Cyclic list back-edge with slow/fast pointer meetup',
    badge: 'List',
    build: buildFloydCyclePreset,
  },
  {
    id: 'n-queens',
    group: '动态规划与回溯|DP & Backtracking',
    name: 'N 皇后回溯与剪枝|N-Queens Backtracking',
    description: '4×4 棋盘冲突剪枝、回溯退栈与合法解展示|Conflict pruning, backtracking & final board',
    badge: 'Backtrack',
    build: buildNQueensPreset,
  },
  {
    id: 'astar-terrain',
    group: '图与最短路径|Graphs & Shortest Path',
    name: 'A* 加权地形寻路|A* Weighted Terrain',
    description: '绕过山地障碍的最优代价对比演示|Optimal cost detour around mountain terrain',
    badge: 'Grid',
    build: buildAstarTerrainPreset,
  },
]

export function getPresetById(id?: string): StudioPresetMeta {
  return STUDIO_PRESETS.find(p => p.id === id) ?? STUDIO_PRESETS[0]
}
