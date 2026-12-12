import { useEffect } from 'react'
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { useText } from '../locale'
import type { usePlayback } from '../useSearchPlayback'
import { isGridTopic } from '../algorithms'
import type { Topic } from '../algorithms'
import { excerpts, languages } from '../code'
import type { Language } from '../code'
import { usePlatform } from '../learning'

export type Playback = ReturnType<typeof usePlayback>

export function Player({ player, speed, setSpeed, max = 120 }: {
  player: Playback
  speed: number
  setSpeed: (n: number) => void
  max?: number
}) {
  const t = useText()
  const { position, total, playing, toggle, seek } = player
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return
      if ((event.target as HTMLElement).closest('input,button,select,textarea,a,[role=grid],[contenteditable]')) return
      if (event.key === ' ') toggle()
      else if (event.key === 'ArrowLeft') seek(position - 1)
      else if (event.key === 'ArrowRight') seek(position + 1)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [position, seek, toggle])
  const Primary = playing ? Pause : Play
  const label = playing ? '暂停|Pause' : position === total ? '重播|Replay' : position ? '继续|Resume' : '播放|Play'
  return <div className="player">
    <div className="timeline">
      <input type="range" min="0" max={total} value={position} aria-label={t('时间轴|Timeline')}
        onChange={event => seek(+event.target.value)} />
      <output>{position} / {total}</output>
    </div>
    <div className="row wrap">
      <button className="icon" disabled={!position} title={t('上一步|Previous step')} aria-label={t('上一步|Previous step')} onClick={() => seek(position - 1)}><SkipBack /></button>
      <button className="primary" onClick={toggle} disabled={!total}><Primary fill="currentColor" />{t(label)}</button>
      <button className="icon" disabled={position >= total} title={t('下一步|Next step')} aria-label={t('下一步|Next step')} onClick={() => seek(position + 1)}><SkipForward /></button>
      <button className="icon" title={t('清空轨迹|Clear trace')} aria-label={t('清空轨迹|Clear trace')} onClick={() => seek(0)}><RotateCcw /></button>
      <label className="speed">{t('速度|Speed')}<input aria-label={t('播放速度|Playback speed')} type="range" min={1} max={max} value={speed}
        onChange={event => setSpeed(+event.target.value)} /><output>{speed}/s</output></label>
    </div>
  </div>
}

export function Source({ topic, line, breakpoint, setBreakpoint }: {
  topic: Topic
  line: number
  breakpoint: number
  setBreakpoint: (index: number) => void
}) {
  const t = useText()
  const { learning, setLearning } = usePlatform()
  const index = languages.indexOf(learning.language)
  return <section className="source">
    <div className="row between"><h3>{t('核心代码|Key operations')}</h3>
      <select aria-label={t('代码语言|Code language')} value={learning.language}
        onChange={e => setLearning({ ...learning, language: e.target.value as Language })}>
        {languages.map(lang => <option key={lang}>{lang}</option>)}
      </select>
    </div>
    <div className="code-lines">
      {excerpts[topic].map((row, i) => <button className={i === line ? 'current' : ''} key={i}
        disabled={isGridTopic(topic) && i === 0} aria-pressed={breakpoint === i}
        title={isGridTopic(topic) && i === 0 ? t('初始状态|Initial state') : t('设置或取消断点|Toggle breakpoint')}
        onClick={() => setBreakpoint(breakpoint === i ? -1 : i)}>
        <span>{breakpoint === i ? '●' : i + 1}</span><code>{row[index]}</code>
      </button>)}
    </div>
    <small>{t('对应步骤的代码片段，省略外围控制逻辑。|Selected operations with surrounding control flow omitted.')}
      {t('点击操作行设置断点。| Click an operation to toggle a breakpoint.')}</small>
  </section>
}
