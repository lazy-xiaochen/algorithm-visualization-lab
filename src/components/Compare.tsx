import { useEffect, useRef, useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'
import { shortNames } from '../algorithms'
import { compareAlgorithms } from '../core/search'
import type { SearchResult } from '../core/search'
import type { GridMap } from '../core/grid'
import { downloadJson, serialize } from '../core/experiment'
import { usePlatform } from '../learning'
import { useText } from '../locale'
import { usePlayback } from '../useSearchPlayback'
import { Player } from './Player'

function MiniMap({ map, result, step }: { map: GridMap; result: SearchResult; step: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    function tile(id: number, color: string) {
      ctx.fillStyle = color
      ctx.fillRect((id%map.cols)*16, Math.floor(id/map.cols)*16, 15, 15)
    }
    ctx.fillStyle = '#dce4e7'
    ctx.fillRect(0,0,map.cols*16,map.rows*16)
    for (let i = 0; i < map.cols*map.rows; i++) tile(i, '#f8fbfc')
    for (const id of map.walls) tile(id,'#3a4a56')
    for (const [id, cost] of map.terrain ?? []) tile(id, cost >= 5 ? '#c78e66' : '#c1d099')
    for (let i = 0; i < step; i++) tile(result.visited[i], '#9cdcd0')
    if (step === result.visited.length) {
      for (const id of result.path) tile(id,'#ffcc5a')
    } else if (step) tile(result.visited[step-1], '#7762e2')
    tile(map.start, '#06896c')
    tile(map.goal, '#d83f59')
  }, [map, result, step])
  return <canvas ref={canvas} width={map.cols*16} height={map.rows*16}/>
}

export function Compare({ challenge }: { challenge?: string }) {
  const { experiment } = usePlatform()
  const { map, heuristic } = experiment
  const t = useText()
  const [samples, setSamples] = useState(5)
  const [results, setResults] = useState(() => compareAlgorithms(map, heuristic, samples))
  const [speed, setSpeed] = useState(60)
  const max = Math.max(...results.map(result => result.visited.length))
  const player = usePlayback(max,speed)
  const [bfs, dfs, dijkstra, astar] = results
  const insights = !bfs.found ? [t('四种搜索都耗尽了候选节点。检查起点周围的障碍或两端之间的隔断。|All four searches exhausted their frontiers. Inspect walls near the start and between endpoints.')] : [
    t(`A* 探索了 ${astar.visited.length} 个节点，Dijkstra 探索了 ${dijkstra.visited.length} 个，两者的最低代价均为 ${astar.cost}。|A* explored ${astar.visited.length} nodes versus Dijkstra’s ${dijkstra.visited.length}. Both reached cost ${astar.cost}.`),
    t(`BFS 找到最少步数 ${bfs.distance}，DFS 沿分支深入，走了 ${dfs.distance} 步。|BFS minimized hops at ${bfs.distance}. DFS followed branches for ${dfs.distance} hops.`),
    t(bfs.cost !== dijkstra.cost ? '加权地形使最少步数的路线更贵。Dijkstra 和 A* 累计每格的进入代价。|The minimum-hop route costs more. Dijkstra and A* accumulate terrain entry costs.' :
      '本图上 BFS 的路径也达到了最低代价。试着在近路上绘制山地。|BFS also achieved minimum cost here. Try adding mountains to the shortcut.'),
  ]
  function benchmark(n: number) {
    player.seek(0)
    setSamples(n)
    setResults(compareAlgorithms(map, heuristic, n))
  }
  return <>
    <div className="page-heading">
      <div><h1>{t('算法对比|Compare algorithms')}</h1><p>{map.rows} × {map.cols} · {map.walls.size} {t('个障碍|walls')} · {map.terrain?.size ?? 0} {t('个加权格|weighted tiles')}</p></div>
      <div className="row wrap">
        <a href={challenge ? '#challenge/'+challenge : '#lab/'+experiment.algorithm} className="button outline">{t(challenge ? '返回挑战|Back to challenge' : '编辑地图|Edit map')}</a>
        <button className="primary" onClick={() => downloadJson('algorithm-report.json', {
          experiment:serialize(experiment), samples, insights,
          results:results.map(r => ({algorithm:r.algorithm, found:r.found, hops:r.distance, cost:r.cost,
            explored:r.visited.length, peakFrontierEntries:r.peak, medianMs:r.elapsedMs})),
        })}><Download/>{t('导出报告|Export report')}</button>
      </div>
    </div>
    <div className="compare-layout">
      <div className="comparison-stage panel">
        <div className="race">
          {results.map(result => {
            const n = Math.min(player.position, result.visited.length)
            const done = n === result.visited.length
            return <article key={result.algorithm}>
              <div className="row between"><h3>{shortNames[result.algorithm]}</h3><small>{n} / {result.visited.length} · {t(done ? result.found ? '已到达|Found' : '无解|No path' : '已探索|Explored')}</small></div>
              <MiniMap map={map} result={result} step={n}/>
            </article>
          })}
        </div>
        <Player player={player} speed={speed} setSpeed={setSpeed} max={240}/>
        <small>{t('每步每种算法各展开一个节点，到达终点后停留。|Each tick expands one node per search. Finished searches stop.')}</small>
      </div>
      <section className="panel report">
        <div className="row between wrap"><h2>{t('实验报告|Report')}</h2>
          <div className="row">
            <select aria-label={t('计时次数|Timing runs')} value={samples} onChange={e => benchmark(+e.target.value)}>
              {[1,5,11,21].map(n => <option key={n} value={n}>{n} {t('次计时|runs')}</option>)}
            </select>
            <button className="icon" aria-label={t('重新计时|Rerun benchmark')} title={t('重新计时|Rerun benchmark')} onClick={() => benchmark(samples)}><RotateCcw/></button>
          </div>
        </div>
        <div className="table-scroll"><table>
          <thead><tr>{['算法|Method','结果|Result','步数|Hops','代价|Cost','峰值|Peak','ms'].map(label => <th key={label}>{t(label)}</th>)}</tr></thead>
          <tbody>{results.map(r => <tr key={r.algorithm}><th>{shortNames[r.algorithm]}</th>
            <td>{t(r.found ? '可达|Found' : '无解|Failed')}</td><td>{r.distance ?? '—'}</td><td>{r.cost ?? '—'}</td><td>{r.peak}</td><td>{r.elapsedMs.toFixed(3)}</td>
          </tr>)}</tbody>
        </table></div>
        <small>{t('峰值为待处理容器的最大条目数，含重复项。耗时取独立计算中位数，浏览器精度可能使短耗时显示为 0。|Peak counts pending entries, including duplicates. Median compute time excludes animation. Short runs can round to zero.')}</small>
        <h3>{t('探索节点数|Explored nodes')}</h3>
        {results.map(r => <div className="bar-row" key={r.algorithm}><span>{shortNames[r.algorithm]}</span><progress max={max} value={r.visited.length}/><b>{r.visited.length}</b></div>)}
        <h3>{t('结果解读|Interpretation')}</h3>
        {insights.map(line => <p key={line}>{line}</p>)}
      </section>
    </div>
  </>
}
