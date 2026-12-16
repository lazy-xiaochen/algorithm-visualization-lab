import { useCallback, useMemo, useState } from 'react'
import { RotateCcw, Sparkles } from 'lucide-react'
import { defaultInput, exampleTrace, fixedTopics, sampleValues } from '../core/examples'
import type { DemoFrame, ExampleTopic } from '../core/examples'
import { courses } from '../algorithms'
import { operations } from '../code'
import { usePlatform } from '../learning'
import { usePlayback } from '../useSearchPlayback'
import { useText } from '../locale'
import { deckFromDemo } from '../studio/importers'
import { Player, Source } from './Player'

function Graph({ frame, topic }: { frame: DemoFrame; topic: ExampleTopic }) {
  const edges = frame.edges ?? []
  const tree = frame.kind === 'tree'
  const directed = topic === 'bellman'
  const points = [[42,124],[170,48],[170,202],[335,48],[335,202],[466,124]]
  let height = 250
  if (tree) {
    let rank = 0
    function layout(node: number, depth: number) {
      const children = edges.filter(([parent]) => parent === node)
      const left = children.find(edge => edge[2] === -1 || edge[2] === 0)
      const right = children.find(edge => edge[2] === 1 || (edge[2] === 0 && edge !== left))
      if (left) layout(left[1], depth + 1)
      const y = 31 + depth * 58
      points[node] = [32 + (rank++ + .5) * 446 / frame.values.length, y]
      height = Math.max(height, y + 32)
      if (right) layout(right[1], depth + 1)
    }
    layout(0, 0)
  }
  return <svg role="img" aria-label={frame.variables} className="graph-demo" viewBox={`0 0 510 ${height}`}>
    {edges.map((edge, i) => {
      const [u,v,w] = edge
      const [x,y] = points[u]
      const [a,b] = points[v]
      const angle = Math.atan2(b-y, a-x)
      const selected = frame.selected?.includes(edge)
      const color = selected ? 'var(--accent)' : 'var(--edge)'
      return <g key={i}>
        <line x1={x} y1={y} x2={a} y2={b} stroke={color} strokeWidth={selected ? 5 : 2.5}/>
        {directed && <path transform={`translate(${a - 22*Math.cos(angle)} ${b - 22*Math.sin(angle)}) rotate(${angle*180/Math.PI})`} d="M0 0 -11 -6 -11 6Z" fill={color}/>}
        {!tree && topic !== 'bidirectional' && topic !== 'union' && <text x={(x+a)/2+12} y={(y+b)/2-7}>{w}</text>}
      </g>
    })}
    {frame.values.map((value, i) => <g key={i} transform={`translate(${points[i].join(' ')})`}>
      <circle r={tree ? 18 : 22} fill={frame.active.includes(i) ? 'var(--accent)' : 'var(--panel)'} stroke="var(--accent)" strokeWidth="2"/>
      <text y="5" style={{fill:frame.active.includes(i) ? 'white' : 'var(--ink)'}}>{value}</text>
      {!tree && <text y="-28" className="node-index">{i}</text>}
    </g>)}
  </svg>
}

export function FrameView({ frame, topic }: { frame: DemoFrame; topic: ExampleTopic }) {
  const current = (i: number) => frame.active.includes(i) ? 'hot' : ''
  const t = useText()
  if (!frame.values.length) return <p>∅ {t('空结构|Empty')}</p>
  if (frame.kind === 'tree' || frame.kind === 'graph') return <Graph frame={frame} topic={topic} />
  if (frame.kind === 'bars') return <div className="bars">
    {frame.values.map((x,i) => <div key={i} className={current(i)}
      style={{height: `${Number(x) / Math.max(...frame.values.map(Number)) * 78 + 6}%`}}><strong>{x}</strong><small>{i}</small></div>)}
  </div>
  return <div className={`demo-values ${frame.kind} ${topic}`}
    style={frame.columns ? { gridTemplateColumns: `repeat(${frame.columns}, minmax(0, 1fr))` } : undefined}>
    {frame.values.map((x,i) => <span className={current(i)} key={i}>{x}</span>)}
  </div>
}

function DemoPlayer({ frames, topic }: { frames: DemoFrame[]; topic: ExampleTopic }) {
  const t = useText()
  const [speed, setSpeed] = useState(3)
  const [breakpoint, setBreakpoint] = useState(-1)
  const stopAt = useCallback((step: number) => breakpoint >= 0 && frames[step]?.line === breakpoint, [frames, breakpoint])
  const player = usePlayback(frames.length - 1, speed, stopAt)
  const frame = frames[player.position]
  const explanation = frame.line >= 0 ? operations[topic][frame.line] : player.position
    ? '所有元素已经按升序排列。|All values are now sorted in ascending order.'
    : '这是初始状态。点击下一步，观察第一处变化。|This is the initial state. Step forward to see the first operation.'
  return <div className="demo-layout">
    <div className="demo-canvas">
      <div className="demo-head">
        <span>{player.position === player.total ? t('执行完毕|Complete') : t('执行过程|Execution')}</span>
        <code>{frame.heading}</code>
      </div>
      <div className="demo-stage"><FrameView frame={frame} topic={topic} /></div>
      <div className="watch"><span>{t('变量|Variables')}</span><code>{frame.variables}</code></div>
      <p className="step-caption">{t(explanation)}</p>
      <Player player={player} speed={speed} setSpeed={setSpeed} max={16} />
    </div>
    <div className="demo-side">
      <Source topic={topic} line={player.position ? frame.line : -1} breakpoint={breakpoint} setBreakpoint={setBreakpoint} />
      <h3>{t('观察任务|Try this')}</h3>
      <p>{t(courses[topic].experiment)}</p>
      <details>
        <summary>{t('执行历史|History')} · {player.position}</summary>
        <div className="history">{frames.slice(1, player.position + 1).reverse().map((item, i) =>
          <button key={player.position-i} onClick={() => player.seek(player.position-i)}>{player.position-i} · {item.variables}</button>)}</div>
      </details>
    </div>
  </div>
}

export function Demo({ topic }: { topic: ExampleTopic }) {
  const { learning, openDeck, message } = usePlatform()
  const t = useText()
  const initial = defaultInput[topic] ?? sampleValues
  const [input, setInput] = useState(initial)
  const [target, setTarget] = useState('6')
  const [config, setConfig] = useState({ input: initial, target: 6, version: 0 })
  const [invalid, setInvalid] = useState(false)
  const frames = useMemo(() => exampleTrace(topic, config.input, config.target), [topic, config])
  const search = topic === 'linear' || topic === 'binary'
  const hint = topic === 'fib' ? 'n (2–16)' : topic === 'queens' ? 'n (4–8)' : topic === 'knapsack' ? '容量 (1–12)|Capacity (1–12)'
    : topic === 'lcs' ? '两串英文字母，逗号分隔，各 1–9 位|Two comma-separated strings of 1–9 letters'
      : '2–12 个整数，范围 1–99|2–12 integers, each 1–99'
  const exportToStudio = () => {
    const deck = deckFromDemo(topic, learning.locale, config.input, config.target)
    openDeck(deck)
    message(t('已将当前算法演示发送到动画工作室。|Sent algorithm demo to Studio.'))
  }
  return <div className="panel demo">
    <div className="row between wrap" style={{ marginBottom: 8 }}>
      {!fixedTopics.includes(topic) ? <form className="demo-input row wrap" onSubmit={event => {
        event.preventDefault()
        try {
          exampleTrace(topic, input, +target)
          setConfig({input, target: +target, version: config.version + 1})
          setInvalid(false)
        } catch { setInvalid(true) }
      }}>
        <label>{t(hint)}<input value={input} maxLength={60} onChange={e => setInput(e.target.value)}/></label>
        {search && <label>{t('目标值|Target')}<input type="number" required min={1} max={99} value={target} onChange={e => setTarget(e.target.value)}/></label>}
        <button className="outline"><RotateCcw />{t('载入数据|Load data')}</button>
        {topic === 'binary' && <small>{t('载入时自动升序排列|Sorted on load')}</small>}
        {invalid && <span role="alert">{t('请检查输入格式和范围。|Check the format and range.')}</span>}
      </form> : <span/>}
      <button type="button" className="outline" onClick={exportToStudio}><Sparkles/>{t('导出动图|To Studio')}</button>
    </div>
    <DemoPlayer key={config.version} frames={frames} topic={topic}/>
  </div>
}
