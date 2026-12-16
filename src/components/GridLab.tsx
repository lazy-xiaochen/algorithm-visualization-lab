import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BarChart3, BookOpen, Box, CheckCircle2, CircleHelp, Eraser, FileUp, Maximize2, Minimize2,
  PanelLeft, PanelRight, RotateCcw, Save, Share2, Shuffle, SlidersHorizontal, Sparkles, Workflow } from 'lucide-react'
import { courses, shortNames } from '../algorithms'
import { colOf, emptyGrid, exampleGrid, generateMaze, paintCells, randomizeWalls, rowOf, weightedGrid } from '../core/grid'
import type { GridMap } from '../core/grid'
import { ALGORITHMS, compareAlgorithms, estimate } from '../core/search'
import type { Algorithm, Candidate, Heuristic } from '../core/search'
import { inspectSearch, recordSearch } from '../core/replay'
import type { Experiment } from '../core/experiment'
import { usePlatform } from '../learning'
import { useText } from '../locale'
import { usePlayback } from '../useSearchPlayback'
import { Board } from './Board'
import type { Brush } from './Board'
import { LabDialog } from './LabDialogs'
import type { Modal } from './LabDialogs'
import { Player, Source } from './Player'
import { challenges, gradeChallenge } from '../core/challenges'
import { deckFromGridSearch } from '../studio/importers'

const brushes: [Brush,string][] = [
  ['wall','障碍|Wall'], ['erase','橡皮|Erase'], [2,'草地|Grass'], [3,'沙地|Sand'], [5,'泥地|Mud'], [10,'山地|Rock'],
]
const structures = { bfs:'队列|Queue', dfs:'栈|Stack', dijkstra:'最小堆|Min heap', astar:'优先队列|Priority queue' }
const actions = {
  bfs:'取出队首，先处理距离起点更近的层。|Dequeue the oldest entry in the nearest remaining layer.',
  dfs:'弹出栈顶，沿最近加入的分支深入。|Pop the newest candidate and follow this branch.',
  dijkstra:'定型累计代价 g 最小的候选点。|Settle the candidate with the smallest cost g.',
  astar:'取出 f = g + h 最小的候选点。|Pop the candidate with minimum f = g + h.',
}
const coords = (cell: number, cols: number) => `(${rowOf(cell, cols)+1}, ${colOf(cell, cols)+1})`
const format = (n: number) => +n.toFixed(2)
const eventLabels = ['','取出|Pop','回溯|Path','检查|Check','加入|Add','失败|Failed']

function ChallengeBar({ id, active }: { id: number; active: Experiment }) {
  const { learning, setLearning } = usePlatform()
  const t = useText()
  const [attempt, setAttempt] = useState<{ map:GridMap; result: ReturnType<typeof gradeChallenge> }>()
  const challenge = challenges[id]
  const result = attempt?.map === active.map ? attempt.result : null
  return <div className="panel challenge-bar">
    <div><h3>{t(challenge.title)}</h3><p>{t(challenge.goal)}</p>
      {result && <strong role="status">{t(result.success ? '挑战通过|Solved' : '尚未达标|Try again')} · {t(result.feedback)}</strong>}</div>
    <button className="primary" onClick={() => {
      const evaluation = gradeChallenge(id, compareAlgorithms(active.map, active.heuristic))
      setAttempt({ map:active.map, result:evaluation })
      const key = 'challenge/'+id
      if (evaluation.success && !learning.solved.includes(key)) setLearning({ ...learning, solved:[key,...learning.solved] })
    }}><CheckCircle2/>{t('提交地图|Check map')}</button>
  </div>
}

export function GridLab({ topic, embedded = false, challenge }: {
  topic: Algorithm
  embedded?: boolean
  challenge?: number
}) {
  const { learning, experiment, setExperiment, navigate, openDeck, message } = usePlatform()
  const t = useText()
  const [brush, setBrush] = useState<Brush>('wall')
  const [dialog, setDialog] = useState<Modal>()
  const [left, setLeft] = useState(!embedded)
  const [right, setRight] = useState(true)
  const [full, setFull] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const active = { ...experiment, algorithm:topic }
  const { map, heuristic } = experiment
  const [speed, setSpeed] = useState(28)
  const [breakpoint, setBreakpoint] = useState(-1)
  const [tab, setTab] = useState('code')
  const [historySize, setHistorySize] = useState(50)
  const [inspected, setInspected] = useState<number | null>(null)
  const trace = useMemo(() => recordSearch(map, topic, heuristic), [map, topic, heuristic])
  const stopAt = useCallback((n: number) => trace.events[n-1]?.line === breakpoint, [breakpoint, trace])
  const player = usePlayback(trace.events.length, speed, stopAt)
  const position = Math.min(player.position, player.total)
  const historyStart = Math.max(0,position-historySize)
  const snapshot = useMemo(() => inspectSearch(trace, position, topic), [trace, position, topic])
  const { visited, path, pending, frontier, step, event } = snapshot
  const line = event?.line ?? 0
  const end = line === 2 || line === 5
  const current = step?.cell
  const candidate = inspected === null ? step : frontier.get(inspected) ?? (visited.has(inspected) ? trace.steps.find(s => s.cell === inspected) : undefined)
  const observed = inspected ?? current ?? map.start
  const h = topic === 'astar' ? estimate(map, observed, heuristic) : 0
  const g = candidate?.cost ?? (observed === map.start ? 0 : null)
  const nextEvent = trace.events[position]
  useEffect(() => {
    function update() { setFull(!!document.fullscreenElement) }
    function escape(e: KeyboardEvent) { if (e.key === 'Escape' && !document.fullscreenElement) setFull(false) }
    document.addEventListener('fullscreenchange', update)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('fullscreenchange', update)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  function open(mode: Modal) {
    player.pause()
    setDialog(mode)
  }
  function load(next: Experiment) {
    player.seek(0)
    setInspected(null)
    setDialog(undefined)
    setExperiment(next)
    if (next.algorithm !== topic && challenge === undefined) navigate('lab/'+next.algorithm)
  }
  const replaceMap = (next: GridMap) => load({ ...active, map: next })
  function edit(update: (previous: GridMap) => GridMap) {
    player.seek(0)
    setExperiment(previous => {
      const next = update(previous.map)
      return next === previous.map ? previous : { ...previous, map:next }
    })
  }
  function describeCandidate(item: Candidate) {
    const cell = coords(item.cell,map.cols)
    if (topic === 'astar') return cell+' · f='+format(item.cost+item.heuristic)
    if (topic === 'dijkstra') return cell+' · g='+item.cost
    return cell
  }
  const explain = [
    '起点加入候选集合。按播放开始，或点下一步逐项检查。|Seed the frontier with the start. Play or step through operations.',
    actions[topic],
    '到达终点。沿前驱链反向回溯，得到完整路径。|Goal reached. Follow parents back to reconstruct the route.',
    '检查四邻域，排除越界、障碍和已访问节点。|Check four neighbors. Exclude boundaries, walls and settled nodes.',
    (topic === 'bfs' || topic === 'dfs') ? '把新候选加入待处理集合。|Push the new candidates onto the frontier.' : '更新更低的累计代价，记录前驱并加入堆。|Relax better costs, record parents and enqueue.',
    '候选集合已空，终点不可达。|Frontier exhausted. No path exists.',
  ][line]
  const status = end ? (path.size ? '找到路径|Path found' : '无可达路径|No path') : player.playing ? '搜索中|Running' : position ? '已暂停|Paused' : '就绪|Ready'
  return <div ref={wrapper} className={`grid-lab ${full ? 'full' : ''}`}>
    {challenge !== undefined && challenges[challenge] && <ChallengeBar id={challenge} active={active}/>}
    <div className="lab-head row between wrap">
      <div className="row wrap">
        <button className="icon" aria-pressed={left} title={t('地图工具|Map tools')} aria-label={t('地图工具|Map tools')} onClick={() => setLeft(!left)}><PanelLeft/></button>
        <h2>{shortNames[topic]}</h2>
        <span className={`tag ${line === 5 ? 'danger' : ''}`} role="status">{t(status)}</span>
        <small>{map.rows} × {map.cols}</small>
      </div>
      <div className="row wrap tools">
        <button className="outline" onClick={() => {
          const deck = deckFromGridSearch(map, topic, heuristic, learning.locale)
          openDeck(deck)
          message(t('已将当前地图搜索发送到动画工作室。|Sent grid search to Studio.'))
        }}><Sparkles/>{t('导出动图|To Studio')}</button>
        <button className="outline" onClick={() => open('save')}><Save/>{t('保存|Save')}</button>
        <button className="outline" onClick={() => open('share')}><Share2/>{t('分享|Share')}</button>
        <a className="button primary" href={challenge === undefined ? '#compare' : '#compare/'+challenge}><BarChart3/>{t('同屏对比|Compare')}</a>
        <button className="icon" aria-label={t('帮助|Help')} title={t('帮助|Help')} onClick={() => open('help')}><CircleHelp/></button>
        <button className="icon" aria-label={t('全屏演示|Full screen')} title={t('全屏演示|Full screen')} onClick={async () => {
          if (document.fullscreenElement) await document.exitFullscreen()
          else if (full) setFull(false)
          else {
            setFull(true)
            try { await wrapper.current?.requestFullscreen() } catch { /* CSS presentation mode */ }
          }
        }}>{full ? <Minimize2/> : <Maximize2/>}</button>
        <button className="icon" aria-pressed={right} aria-label={t('调试面板|Inspector')} title={t('调试面板|Inspector')} onClick={() => setRight(!right)}><PanelRight/></button>
      </div>
    </div>
    <div className={`lab-columns ${left ? 'with-left' : ''} ${right ? 'with-right' : ''}`}>
      {left && <aside className="panel tools-panel">
        <h3>{t('搜索算法|Algorithm')}</h3>
        <div className="tool-grid">{ALGORITHMS.map(id => <button key={id} aria-pressed={id === topic}
          onClick={() => { if (id !== topic) load({ ...active, algorithm:id }) }}>{shortNames[id]}</button>)}</div>
        {topic === 'astar' && <label>{t('启发函数|Heuristic')}<select value={heuristic} onChange={e => load({ ...active, heuristic:e.target.value as Heuristic })}>
          <option value="manhattan">{t('曼哈顿距离|Manhattan')}</option>
          <option value="euclidean">{t('欧氏距离|Euclidean')}</option><option value="zero">{t('零启发|Zero')}</option>
        </select></label>}
        <h3>{t('绘制地形|Terrain brushes')}</h3>
        <div className="tool-grid brushes">{brushes.map(([value,label]) => <button key={value} aria-pressed={brush === value} onClick={() => setBrush(value)}>
          {value === 'wall' ? <Box/> : value === 'erase' ? <Eraser/> : <b data-weight={value}>{value}</b>}{t(label)}
        </button>)}</div>
        <h3>{t('地图工具|Map tools')}</h3>
        <select aria-label={t('示例地图|Map presets')} value="" onChange={e => {
          if (e.target.value) replaceMap(e.target.value === 'sample' ? exampleGrid() : weightedGrid())
        }}>
          <option value="" disabled>{t('载入示例地图|Load a preset')}</option>
          <option value="sample">{t('街区绕行|City blocks')}</option>
          <option value="weight">{t('加权地形|Weighted terrain')}</option>
        </select>
        <div className="tool-list">
          <button onClick={() => replaceMap(randomizeWalls(map))}><Shuffle/>{t('随机障碍|Random walls')}</button>
          <button onClick={() => replaceMap(generateMaze(map))}><Workflow/>{t('连通迷宫|Generate maze')}</button>
          <button onClick={() => open('size')}><SlidersHorizontal/>{t('网格尺寸|Grid size')}</button>
          <button onClick={() => open('import')}><FileUp/>{t('导入实验|Import experiment')}</button>
          <button onClick={() => replaceMap(emptyGrid(map.rows,map.cols))}><RotateCcw/>{t('重置地图|Reset map')}</button>
        </div>
      </aside>}
      <section className="panel canvas-panel">
        <div className="row between board-info wrap">
          <span id="board-instructions">{t('拖动标记移动端点，拖过网格绘制地形。|Drag markers to move endpoints. Drag cells to paint.')}</span>
          <b>{t(brushes.find(([id]) => id === brush)![1])}</b>
        </div>
        <div className="board-shell">
          <Board map={map} brush={brush} current={end ? null : current ?? null} path={path} visited={visited}
            frontier={frontier} onInspect={setInspected}
            onPaint={(cells, mode) => edit(previous => paintCells(previous, cells, mode))}
            onMove={(endpoint, cell) => edit(previous =>
              cell === previous.start || cell === previous.goal || previous.walls.has(cell)
                ? previous : { ...previous, [endpoint]:cell })}/>
        </div>
        <div className="legend">
          {['起点|Start','终点|Goal','障碍|Wall','候选|Pending','当前|Current','已访问|Visited','路径|Path'].map((item,i) =>
            <span key={item}><b className={'key-'+i}/>{t(item)}</span>)}
        </div>
        <Player player={player} speed={speed} setSpeed={setSpeed} />
        <div className="explain">
          <b>{current !== undefined ? coords(current, map.cols) : shortNames[topic]}</b> {t(explain)}
          {line === 4 && step && <code> {step.added.map(node => coords(node.cell,map.cols)).join(' ')}</code>}
        </div>
        <div className="metrics">
          <div>{t('已探索|Explored')}<b>{visited.size}</b></div>
          <div>{t('路径步数|Hops')}<b>{path.size ? path.size - 1 : '—'}</b></div>
          <div>{t('总代价|Cost')}<b>{path.size ? step?.cost : '—'}</b></div>
          <div>{t('计算耗时|Compute')}<b>{event ? event.elapsed.toFixed(2)+' ms' : '—'}</b></div>
        </div>
      </section>
      {right && <aside className="panel inspector">
        <div className="tabs">
          {[['code','代码|Code'],['idea','原理|Theory'],['history','历史|History']].map(([id, title]) =>
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{t(title)}</button>)}
        </div>
        {tab === 'code' && <Source topic={topic} line={line} breakpoint={breakpoint} setBreakpoint={setBreakpoint}/>}
        {tab === 'idea' && <div className="prose"><h3>{t(courses[topic].name)}</h3><p>{t(courses[topic].idea)}</p>
          <p>{t(courses[topic].pitfall)}</p><a href={'#course/'+topic}><BookOpen/>{t('完整课程|Full lesson')}</a></div>}
        {tab === 'history' && <div className="history">{position === 0 && <p>{t('播放后可在这里回看操作。|Run the search to review events.')}</p>}
          {trace.events.slice(historyStart,position).reverse().map((item,i) => <button key={position-i} onClick={() => player.seek(position-i)}>
            {position-i} · {coords(trace.steps[item.index].cell,map.cols)} · {t(eventLabels[item.line])}
          </button>)}
          {historyStart > 0 && <button onClick={() => { player.pause(); setHistorySize(historySize + 100) }}>{t('更早的操作|Earlier steps')}</button>}
        </div>}
        <div className="inspector-data">
          <h3>{t('变量监视|Variables')}</h3>
          <div className="row between"><span>{t(inspected === null ? '当前节点|Current' : '指向节点|Hovered')}</span><code>{coords(observed,map.cols)}</code></div>
          <div className="row between"><span>{t('进入代价|Tile cost')}</span><code>{map.walls.has(observed) ? '∞' : map.terrain?.get(observed) ?? 1}</code></div>
          <div className="row between"><span>{t('前驱节点|Parent')}</span>
            <code>{candidate && candidate.from >= 0 ? coords(candidate.from,map.cols) : '—'}</code>
          </div>
          <div className="costs"><code>g = {g ?? '—'}</code>{topic === 'astar' && <><code>h = {format(h)}</code><code>f = {g === null ? '—' : format(g+h)}</code></>}</div>
          <h3>{t(structures[topic])} · {position ? pending.length : 1}</h3>
          <div className="pending">
            {!position && <code>{coords(map.start,map.cols)}</code>}
            {pending.slice(0,6).map(item => <code key={item.cell}>{describeCandidate(item)}</code>)}
            {pending.length > 6 && <small>+{pending.length-6}</small>}
            {!!position && !pending.length && '∅'}
          </div>
          <small>{t('按取出顺序显示有效候选，最多六项。|Up to six live candidates in extraction order.')}</small>
          {nextEvent && <details><summary>{t('预览下一步|Preview next step')}</summary>
            {t(eventLabels[nextEvent.line])} · {coords(trace.steps[nextEvent.index].cell,map.cols)}
          </details>}
          <details><summary>{t('已访问集合|Visited set')} · {visited.size}</summary>
            <div className="visited-list">{[...visited].map(cell => coords(cell,map.cols)).join(' ')}</div>
          </details>
        </div>
      </aside>}
    </div>
    {dialog && <LabDialog mode={dialog} active={active} load={load} close={() => setDialog(undefined)}/>}
  </div>
}
