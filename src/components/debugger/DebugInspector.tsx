import { useState } from 'react'
import { Layers, Terminal, Variable } from 'lucide-react'
import type { WatchEntry } from '../../sandbox/infer'
import { formatSerialized } from '../../sandbox/serialize'
import type { LogEntry, SerializedValue, TraceStep } from '../../sandbox/types'
import { useText } from '../../locale'

export function DebugInspector({
  step,
  watches,
  refs,
  logs,
  selectedFrame,
  onSelectFrame,
  onSeekStep,
  returnValue,
}: {
  step: TraceStep | undefined
  watches: WatchEntry[]
  refs: Map<number, SerializedValue>
  logs: LogEntry[]
  selectedFrame: number | undefined
  onSelectFrame: (index: number | undefined) => void
  onSeekStep: (stepIndex: number) => void
  returnValue?: SerializedValue
}) {
  const t = useText()
  const [tab, setTab] = useState<'watch' | 'console'>('watch')
  const visibleLogs = step ? logs.slice(0, step.logCount) : []
  const stack = step?.stack ?? []
  const activeFrameIdx = selectedFrame !== undefined && selectedFrame < stack.length
    ? selectedFrame
    : stack.length - 1

  return (
    <aside className="panel dbg-inspector">
      <div className="tabs">
        <button type="button" aria-pressed={tab === 'watch'} onClick={() => setTab('watch')}>
          <Variable />
          {t('状态监视|Watch')}
        </button>
        <button type="button" aria-pressed={tab === 'console'} onClick={() => setTab('console')}>
          <Terminal />
          {t('输出|Console')} ({visibleLogs.length})
        </button>
      </div>

      {tab === 'watch' ? (
        <>
          <section className="dbg-section">
            <div className="row between">
              <h3>
                <Layers />
                {t('调用栈|Call stack')}
              </h3>
              <small>{stack.length} {t('层|frames')}</small>
            </div>
            {stack.length === 0 ? (
              <p className="dbg-muted">{t('全局作用域|Global scope')}</p>
            ) : (
              <div className="dbg-stack">
                {[...stack].reverse().map((frame, revIdx) => {
                  const actualIdx = stack.length - 1 - revIdx
                  const argsText = Object.entries(frame.args)
                    .map(([k, v]) => `${k}=${formatSerialized(v, refs)}`)
                    .join(', ')
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      className={`dbg-frame ${actualIdx === activeFrameIdx ? 'is-active' : ''}`}
                      onClick={() => onSelectFrame(actualIdx === stack.length - 1 ? undefined : actualIdx)}
                    >
                      <span className="dbg-frame-name">
                        {frame.name}({argsText})
                      </span>
                      <small>L{frame.line}</small>
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          <section className="dbg-section">
            <div className="row between">
              <h3>{t('局部变量与作用域|Variables')}</h3>
              <small>{watches.length}</small>
            </div>
            {step?.kind === 'return' && step.returnValue && (
              <div className="dbg-return-pill">
                <span>return</span>
                <code>{formatSerialized(step.returnValue, refs)}</code>
              </div>
            )}
            {watches.length === 0 ? (
              <p className="dbg-muted">{t('当前作用域暂无变量|No variables in scope')}</p>
            ) : (
              <div className="dbg-watches">
                {watches.map(item => (
                  <div
                    key={`${item.scope}-${item.name}`}
                    className={`dbg-watch-row ${item.changed ? 'is-changed' : item.isNew ? 'is-new' : ''}`}
                  >
                    <div className="row">
                      <code className="dbg-var-name">{item.name}</code>
                      {item.scope !== 'local' && <span className="dbg-scope-tag">{item.scope}</span>}
                      {item.changed && <span className="dbg-diff-tag">Δ</span>}
                      {item.isNew && <span className="dbg-new-tag">new</span>}
                    </div>
                    <code className="dbg-var-val">{item.formatted}</code>
                  </div>
                ))}
              </div>
            )}
          </section>

          {returnValue && (
            <section className="dbg-section">
              <h3>{t('最终返回值|Final return')}</h3>
              <div className="dbg-return-pill is-final">
                <code>{formatSerialized(returnValue)}</code>
              </div>
            </section>
          )}
        </>
      ) : (
        <section className="dbg-section dbg-console">
          {visibleLogs.length === 0 ? (
            <p className="dbg-muted">
              {t('截至当前步骤无 console.log 输出。|No console.log output up to this step.')}
            </p>
          ) : (
            visibleLogs.map((entry, idx) => (
              <button
                key={idx}
                type="button"
                className="dbg-log-line"
                onClick={() => onSeekStep(Math.min(entry.step, Math.max(0, entry.step)))}
              >
                <small>L{entry.line}</small>
                <code>{entry.text}</code>
              </button>
            ))
          )}
        </section>
      )}
    </aside>
  )
}
