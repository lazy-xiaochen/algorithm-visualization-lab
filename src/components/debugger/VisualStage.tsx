import { useState } from 'react'
import { BarChart2, Eye, EyeOff, Grid2x2 } from 'lucide-react'
import type {
  InferredArray,
  InferredCollection,
  InferredGraph,
  InferredGrid,
  InferredList,
  InferredMatrix,
  InferredTree,
  TreeNodeView,
  VisualCard,
} from '../../sandbox/infer'
import { useText } from '../../locale'

const POINTER_COLORS = ['#087b61', '#4773dd', '#d4792b', '#815ac9', '#c55c84', '#be6340', '#167e9e']

function pointerColor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return POINTER_COLORS[hash % POINTER_COLORS.length]
}

function formatCell(value: number | string | boolean | null): string {
  if (value === null) return '·'
  if (typeof value === 'boolean') return value ? 'T' : 'F'
  return String(value)
}

function ArrayView({ card }: { card: InferredArray }) {
  const t = useText()
  const [mode, setMode] = useState<'bars' | 'cells'>(card.preferredMode)
  const changedSet = new Set(card.changed)
  const highlightSet = new Set(card.highlight ?? [])
  const sortedSet = new Set(card.sorted ?? [])
  const pointersByIndex = new Map<number, string[]>()
  for (const [name, idx] of Object.entries(card.pointers)) {
    const list = pointersByIndex.get(idx) ?? []
    list.push(name)
    pointersByIndex.set(idx, list)
  }

  const numericValues = card.values.map(v => (typeof v === 'number' && Number.isFinite(v) ? v : 0))
  const canBars = card.values.length >= 2 && card.values.every(v => typeof v === 'number' && Number.isFinite(v))
  const effectiveMode = canBars ? mode : 'cells'
  const minVal = Math.min(0, ...numericValues)
  const maxVal = Math.max(1, ...numericValues)
  const span = Math.max(1, maxVal - minVal)

  return (
    <div className="viz-card">
      <div className="viz-card-head">
        <div className="row">
          <span className="viz-badge">Array</span>
          <strong>{card.label}</strong>
          <small>[{card.length}]</small>
        </div>
        {canBars && (
          <div className="viz-mode-toggle">
            <button
              type="button"
              className="icon-xs"
              aria-pressed={effectiveMode === 'bars'}
              title={t('柱状图|Bars')}
              onClick={() => setMode('bars')}
            >
              <BarChart2 />
            </button>
            <button
              type="button"
              className="icon-xs"
              aria-pressed={effectiveMode === 'cells'}
              title={t('数组格|Cells')}
              onClick={() => setMode('cells')}
            >
              <Grid2x2 />
            </button>
          </div>
        )}
      </div>

      {card.values.length === 0 ? (
        <div className="viz-empty">[] ({t('空数组|Empty')})</div>
      ) : effectiveMode === 'bars' ? (
        <div className="dbg-bars">
          {card.values.map((val, idx) => {
            const num = typeof val === 'number' ? val : 0
            const pct = Math.max(8, Math.round(((num - minVal) / span) * 78 + 10))
            const ptrs = pointersByIndex.get(idx) ?? []
            const cls = [
              'dbg-bar-col',
              changedSet.has(idx) ? 'is-changed' : '',
              highlightSet.has(idx) ? 'is-highlight' : '',
              sortedSet.has(idx) ? 'is-sorted' : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <div key={idx} className={cls}>
                <div className="dbg-ptrs">
                  {ptrs.map(p => (
                    <span key={p} className="dbg-ptr" style={{ background: pointerColor(p) }}>
                      {p}
                    </span>
                  ))}
                </div>
                <div className="dbg-bar-track">
                  <div className="dbg-bar" style={{ height: `${pct}%` }}>
                    <span>{formatCell(val)}</span>
                  </div>
                </div>
                <small className="dbg-idx">{idx}</small>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="dbg-cells">
          {card.values.map((val, idx) => {
            const ptrs = pointersByIndex.get(idx) ?? []
            const cls = [
              'dbg-cell-wrap',
              changedSet.has(idx) ? 'is-changed' : '',
              highlightSet.has(idx) ? 'is-highlight' : '',
              sortedSet.has(idx) ? 'is-sorted' : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <div key={idx} className={cls}>
                <div className="dbg-ptrs">
                  {ptrs.map(p => (
                    <span key={p} className="dbg-ptr" style={{ background: pointerColor(p) }}>
                      {p}
                    </span>
                  ))}
                </div>
                <div className="dbg-cell">{formatCell(val)}</div>
                <small className="dbg-idx">{idx}</small>
              </div>
            )
          })}
        </div>
      )}
      {card.truncated && <small className="viz-note">{t('已截断前 64 项|Showing first 64 items')}</small>}
    </div>
  )
}

function MatrixView({ card }: { card: InferredMatrix }) {
  const changedSet = new Set(card.changed.map(([r, c]) => `${r},${c}`))
  const activeSet = new Set(card.active.map(([r, c]) => `${r},${c}`))
  const cols = Math.max(0, ...card.values.map(r => r.length))

  return (
    <div className="viz-card">
      <div className="viz-card-head">
        <div className="row">
          <span className="viz-badge">Matrix</span>
          <strong>{card.label}</strong>
          <small>
            {card.values.length} × {cols}
          </small>
        </div>
      </div>
      <div className="dbg-matrix-scroll">
        <table className="dbg-matrix">
          <thead>
            <tr>
              <th className="dbg-matrix-corner" />
              {Array.from({ length: cols }, (_, c) => (
                <th key={c}>{card.colLabels?.[c] ?? c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {card.values.map((row, r) => (
              <tr key={r}>
                <th>{card.rowLabels?.[r] ?? r}</th>
                {Array.from({ length: cols }, (_, c) => {
                  const key = `${r},${c}`
                  const cls = [
                    changedSet.has(key) ? 'is-changed' : '',
                    activeSet.has(key) ? 'is-active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')
                  return (
                    <td key={c} className={cls}>
                      {c < row.length ? formatCell(row[c]) : ''}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ListView({ card }: { card: InferredList }) {
  const t = useText()
  const stepX = 96
  const width = Math.max(260, card.nodes.length * stepX + 86)
  const hasCycle = card.cycleTo !== null
  const height = hasCycle ? 156 : 114
  const cy = 68

  return (
    <div className="viz-card">
      <div className="viz-card-head">
        <div className="row">
          <span className="viz-badge">LinkedList</span>
          <strong>{card.label}</strong>
          <small>
            {card.nodes.length} {t('节点|nodes')}
            {hasCycle ? ` · ${t('检测到环|Cycle detected')}` : ''}
          </small>
        </div>
      </div>
      <div className="dbg-svg-scroll">
        <svg className="dbg-svg" viewBox={`0 0 ${width} ${height}`} style={{ minWidth: `${Math.min(width, 640)}px` }}>
          <defs>
            <marker id="dbg-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--edge)" />
            </marker>
            <marker id="dbg-arrow-cycle" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--bad)" />
            </marker>
          </defs>
          {card.nodes.map((node, i) => {
            const x = 44 + i * stepX
            const hasNext = i + 1 < card.nodes.length
            return (
              <g key={node.id}>
                {hasNext && (
                  <line
                    x1={x + 26}
                    y1={cy}
                    x2={x + stepX - 28}
                    y2={cy}
                    stroke="var(--edge)"
                    strokeWidth="2.2"
                    markerEnd="url(#dbg-arrow)"
                  />
                )}
                {!hasNext && !hasCycle && (
                  <>
                    <line
                      x1={x + 26}
                      y1={cy}
                      x2={x + 56}
                      y2={cy}
                      stroke="var(--edge)"
                      strokeWidth="2"
                      markerEnd="url(#dbg-arrow)"
                    />
                    <text x={x + 76} y={cy + 4} textAnchor="middle" className="dbg-null-label">
                      null
                    </text>
                  </>
                )}
                <rect
                  x={x - 26}
                  y={cy - 20}
                  width="52"
                  height="40"
                  rx="10"
                  className={`dbg-list-node ${node.changed ? 'is-changed' : ''} ${node.pointers.length ? 'has-ptr' : ''}`}
                />
                <text x={x} y={cy + 5} textAnchor="middle" className="dbg-node-text">
                  {node.label}
                </text>
                {node.pointers.map((p, pi) => (
                  <g key={p} transform={`translate(${x}, ${cy - 32 - pi * 18})`}>
                    <rect x="-24" y="-10" width="48" height="16" rx="5" fill={pointerColor(p)} />
                    <text y="2" textAnchor="middle" className="dbg-ptr-svg">
                      {p}
                    </text>
                  </g>
                ))}
              </g>
            )
          })}
          {hasCycle && card.cycleTo !== null && (
            <g>
              {(() => {
                const fromX = 44 + (card.nodes.length - 1) * stepX
                const toX = 44 + card.cycleTo * stepX
                const loopY = cy + 60
                return (
                  <>
                    <path
                      d={`M ${fromX} ${cy + 20} C ${fromX} ${loopY}, ${toX} ${loopY}, ${toX} ${cy + 24}`}
                      fill="none"
                      stroke="var(--bad)"
                      strokeWidth="2.2"
                      strokeDasharray="5 4"
                      markerEnd="url(#dbg-arrow-cycle)"
                    />
                    <text x={(fromX + toX) / 2} y={loopY - 2} textAnchor="middle" fill="var(--bad)" fontSize="11" fontWeight="700">
                      cycle
                    </text>
                  </>
                )
              })()}
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}

function TreeView({ card }: { card: InferredTree }) {
  interface LaidOut {
    node: TreeNodeView
    x: number
    y: number
    parent?: LaidOut
  }
  const laidOut: LaidOut[] = []
  let rank = 0
  let maxDepth = 0

  function countNodes(n: TreeNodeView | undefined): number {
    if (!n) return 0
    return 1 + countNodes(n.left) + countNodes(n.right)
  }
  const total = Math.max(1, countNodes(card.root))
  const width = Math.max(360, total * 56)

  function walk(node: TreeNodeView | undefined, depth: number, parent?: LaidOut) {
    if (!node) return
    maxDepth = Math.max(maxDepth, depth)
    const entry: LaidOut = { node, x: 0, y: 48 + depth * 66, parent }
    walk(node.left, depth + 1, entry)
    entry.x = 36 + ((rank++ + 0.5) * (width - 72)) / total
    laidOut.push(entry)
    walk(node.right, depth + 1, entry)
  }

  walk(card.root, 0)
  const height = Math.max(170, (maxDepth + 1) * 66 + 44)

  return (
    <div className="viz-card">
      <div className="viz-card-head">
        <div className="row">
          <span className="viz-badge">Tree</span>
          <strong>{card.label}</strong>
        </div>
      </div>
      <div className="dbg-svg-scroll">
        <svg className="dbg-svg" viewBox={`0 0 ${width} ${height}`}>
          {laidOut.map(
            item =>
              item.parent && (
                <line
                  key={`e-${item.parent.node.id}-${item.node.id}`}
                  x1={item.parent.x}
                  y1={item.parent.y}
                  x2={item.x}
                  y2={item.y}
                  stroke="var(--edge)"
                  strokeWidth="2.2"
                />
              ),
          )}
          {laidOut.map(item => (
            <g key={item.node.id} transform={`translate(${item.x}, ${item.y})`}>
              <circle
                r="19"
                fill={item.node.active ? 'var(--accent)' : 'var(--panel)'}
                stroke="var(--accent)"
                strokeWidth="2.2"
              />
              <text
                y="5"
                textAnchor="middle"
                className="dbg-node-text"
                style={{ fill: item.node.active ? '#fff' : 'var(--ink)' }}
              >
                {item.node.label}
              </text>
              {item.node.pointers.map((p, pi) => (
                <g key={p} transform={`translate(0, ${-28 - pi * 17})`}>
                  <rect x="-22" y="-9" width="44" height="15" rx="5" fill={pointerColor(p)} />
                  <text y="2" textAnchor="middle" className="dbg-ptr-svg">
                    {p}
                  </text>
                </g>
              ))}
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}

function GraphView({ card }: { card: InferredGraph }) {
  const n = card.nodes.length
  const width = 460
  const height = 270
  const cx = width / 2
  const cy = height / 2
  const rx = Math.min(170, 75 + n * 16)
  const ry = Math.min(100, 55 + n * 8)

  const pos = new Map<string, [number, number]>()
  card.nodes.forEach((node, idx) => {
    const angle = -Math.PI / 2 + (idx / Math.max(1, n)) * Math.PI * 2
    pos.set(String(node.id), [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry])
  })

  return (
    <div className="viz-card">
      <div className="viz-card-head">
        <div className="row">
          <span className="viz-badge">Graph</span>
          <strong>{card.label}</strong>
          <small>
            V={card.nodes.length} · E={card.edges.length}
          </small>
        </div>
      </div>
      <svg className="dbg-svg" viewBox={`0 0 ${width} ${height}`}>
        {card.edges.map((edge, idx) => {
          const a = pos.get(String(edge.from))
          const b = pos.get(String(edge.to))
          if (!a || !b) return null
          const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
          const color = edge.path ? '#d4792b' : edge.active ? 'var(--accent)' : 'var(--edge)'
          const strokeWidth = edge.path || edge.active ? 3.5 : 2
          const mx = (a[0] + b[0]) / 2
          const my = (a[1] + b[1]) / 2
          return (
            <g key={idx}>
              <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={strokeWidth} />
              {card.directed && (
                <path
                  transform={`translate(${b[0] - 21 * Math.cos(angle)} ${b[1] - 21 * Math.sin(angle)}) rotate(${(angle * 180) / Math.PI})`}
                  d="M0 0 -10 -5 -10 5Z"
                  fill={color}
                />
              )}
              {edge.weight !== undefined && (
                <text x={mx + 9} y={my - 6} className="dbg-weight-text">
                  {edge.weight}
                </text>
              )}
            </g>
          )
        })}
        {card.nodes.map(node => {
          const coords = pos.get(String(node.id))
          if (!coords) return null
          const fill =
            node.state === 'active'
              ? '#7958d7'
              : node.state === 'path'
                ? '#d4792b'
                : node.state === 'visited'
                  ? 'var(--accent)'
                  : 'var(--panel)'
          const textFill = node.state && node.state !== 'default' ? '#fff' : 'var(--ink)'
          return (
            <g key={String(node.id)} transform={`translate(${coords[0]}, ${coords[1]})`}>
              <circle r="19" fill={fill} stroke="var(--accent)" strokeWidth="2.2" />
              <text y="5" textAnchor="middle" className="dbg-node-text" style={{ fill: textFill }}>
                {node.label ?? String(node.id)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function GridView({ card }: { card: InferredGrid }) {
  const { grid } = card
  const walls = new Set((grid.walls ?? []).map(([r, c]) => `${r},${c}`))
  const visited = new Set((grid.visited ?? []).map(([r, c]) => `${r},${c}`))
  const frontier = new Set((grid.frontier ?? []).map(([r, c]) => `${r},${c}`))
  const path = new Set((grid.path ?? []).map(([r, c]) => `${r},${c}`))
  const key = (r: number, c: number) => `${r},${c}`
  const isPt = (pt: [number, number] | undefined, r: number, c: number) => pt?.[0] === r && pt?.[1] === c

  return (
    <div className="viz-card">
      <div className="viz-card-head">
        <div className="row">
          <span className="viz-badge">Grid</span>
          <strong>{card.label}</strong>
          <small>
            {grid.rows} × {grid.cols}
          </small>
        </div>
      </div>
      <div className="dbg-mini-grid" style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: grid.rows * grid.cols }, (_, idx) => {
          const r = Math.floor(idx / grid.cols)
          const c = idx % grid.cols
          const k = key(r, c)
          let cls = 'dbg-gcell'
          if (isPt(grid.start, r, c)) cls += ' is-start'
          else if (isPt(grid.goal, r, c)) cls += ' is-goal'
          else if (walls.has(k)) cls += ' is-wall'
          else if (isPt(grid.current, r, c)) cls += ' is-current'
          else if (path.has(k)) cls += ' is-path'
          else if (visited.has(k)) cls += ' is-visited'
          else if (frontier.has(k)) cls += ' is-frontier'
          return <div key={k} className={cls} />
        })}
      </div>
    </div>
  )
}

function CollectionView({ card }: { card: InferredCollection }) {
  const t = useText()
  return (
    <div className="viz-card">
      <div className="viz-card-head">
        <div className="row">
          <span className="viz-badge">{card.collectionType === 'map' ? 'Map' : 'Set'}</span>
          <strong>{card.label}</strong>
          <small>({card.entries.length})</small>
        </div>
      </div>
      {card.entries.length === 0 ? (
        <div className="viz-empty">∅ ({t('空集合|Empty')})</div>
      ) : (
        <div className="dbg-kv-list">
          {card.entries.map((entry, idx) => (
            <span key={idx} className={`dbg-kv ${entry.changed ? 'is-changed' : ''}`}>
              <b>{entry.key}</b>
              {entry.value !== undefined && (
                <>
                  <i>→</i>
                  <code>{entry.value}</code>
                </>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function VisualStage({
  cards,
  note,
  hasRun,
}: {
  cards: VisualCard[]
  note?: string
  hasRun: boolean
}) {
  const t = useText()
  const [hidden, setHidden] = useState<string[]>([])

  function toggleHide(label: string) {
    setHidden(prev => (prev.includes(label) ? prev.filter(x => x !== label) : [...prev, label]))
  }

  const visibleCards = cards.filter(c => !hidden.includes(c.label))

  return (
    <div className="dbg-stage">
      {note && (
        <div className="dbg-note-banner" role="status">
          {note}
        </div>
      )}
      {cards.length > 1 && (
        <div className="dbg-card-filters">
          {cards.map(card => {
            const isHidden = hidden.includes(card.label)
            return (
              <button
                key={card.id}
                type="button"
                className={`dbg-filter-pill ${isHidden ? 'is-off' : ''}`}
                onClick={() => toggleHide(card.label)}
              >
                {isHidden ? <EyeOff /> : <Eye />}
                {card.label}
              </button>
            )
          })}
        </div>
      )}
      {!hasRun ? (
        <div className="dbg-placeholder">
          <p>{t('点击「运行并追踪」开始可视化调试。|Click "Run & trace" to visualize execution.')}</p>
        </div>
      ) : visibleCards.length === 0 ? (
        <div className="dbg-placeholder">
          <p>
            {cards.length > 0
              ? t('所有数据结构视图已被隐藏，点击上方标签恢复显示。|All visual cards are hidden. Click pills above to show.')
              : t('当前步骤没有数组、矩阵、链表、树、图或集合变量。可在右侧查看标量变量与调用栈，或调用 viz.* 自定义视图。|No arrays, matrices, lists, trees, graphs, or collections in this step. Check scalar watches on the right or call viz.*.')}
          </p>
        </div>
      ) : (
        <div className="dbg-cards">
          {visibleCards.map(card => {
            switch (card.kind) {
              case 'array':
                return <ArrayView key={card.id} card={card} />
              case 'matrix':
                return <MatrixView key={card.id} card={card} />
              case 'list':
                return <ListView key={card.id} card={card} />
              case 'tree':
                return <TreeView key={card.id} card={card} />
              case 'graph':
                return <GraphView key={card.id} card={card} />
              case 'grid':
                return <GridView key={card.id} card={card} />
              case 'collection':
                return <CollectionView key={card.id} card={card} />
            }
          })}
        </div>
      )}
    </div>
  )
}
