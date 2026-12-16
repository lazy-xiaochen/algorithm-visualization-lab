import { useEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, Pause, Play, Repeat, SkipBack, SkipForward } from 'lucide-react'
import { useText } from '../../locale'
import { decodeDeckFragment } from '../../studio/embed'
import { SceneSvg } from '../../studio/SceneSvg'
import { interpolateFrames } from '../../studio/tween'
import type { AnimationDeck, SceneFrame } from '../../studio/types'

export function EmbedPlayer({
  routeHash,
  onOpenInStudio,
}: {
  routeHash: string
  onOpenInStudio: (deck: AnimationDeck) => void
}) {
  const t = useText()
  const parsed = useMemo(() => {
    try {
      return { ok: true as const, deck: decodeDeckFragment(routeHash) }
    } catch {
      return { ok: false as const, deck: null }
    }
  }, [routeHash])

  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [loop, setLoop] = useState(true)
  const [tweenFrame, setTweenFrame] = useState<SceneFrame | undefined>(undefined)
  const rafRef = useRef<number>(0)

  const deck = parsed.deck
  const total = deck ? deck.frames.length : 0
  const safeIdx = total > 0 ? Math.max(0, Math.min(total - 1, index)) : 0

  useEffect(() => {
    if (!deck || !playing || total <= 1) {
      setTweenFrame(undefined)
      return
    }

    const cur = deck.frames[safeIdx]
    const nextIdx = safeIdx + 1 < total ? safeIdx + 1 : loop ? 0 : -1
    const duration = Math.max(200, cur.durationMs)
    const transMs = nextIdx > safeIdx && deck.transitionMs > 0
      ? Math.min(deck.transitionMs, Math.round(duration * 0.45))
      : 0
    const holdMs = duration - transMs
    const started = performance.now()

    function tick(now: number) {
      if (!deck) return
      const elapsed = now - started
      if (elapsed >= duration) {
        setTweenFrame(undefined)
        if (nextIdx >= 0) {
          setIndex(nextIdx)
        } else {
          setPlaying(false)
        }
        return
      }
      if (transMs > 0 && elapsed > holdMs && nextIdx > safeIdx) {
        const progress = (elapsed - holdMs) / transMs
        setTweenFrame(interpolateFrames(cur, deck.frames[nextIdx], progress, deck.theme))
      } else {
        setTweenFrame(undefined)
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafRef.current)
      setTweenFrame(undefined)
    }
  }, [deck, playing, safeIdx, total, loop])

  useEffect(() => {
    if (!deck) return
    function onKey(e: KeyboardEvent) {
      if (e.key === ' ') {
        e.preventDefault()
        setPlaying(p => !p)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setPlaying(false)
        setIndex(i => Math.max(0, i - 1))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setPlaying(false)
        setIndex(i => Math.min(total - 1, i + 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [deck, total])

  if (!parsed.ok || !deck) {
    return (
      <div className="embed-shell">
        <div className="panel empty">
          <h2>{t('嵌入动画链接无效或已损坏|Invalid or corrupted embed link')}</h2>
          <a href="#studio">{t('打开 AlgoLab Studio|Open AlgoLab Studio')}</a>
        </div>
      </div>
    )
  }

  return (
    <div className="embed-shell">
      <div className="embed-stage">
        <SceneSvg deck={deck} frameIndex={safeIdx} frameOverride={tweenFrame} className="embed-svg" />
      </div>
      <div className="embed-bar">
        <div className="row">
          <button
            type="button"
            className="primary"
            onClick={() => {
              if (!playing && safeIdx >= total - 1) setIndex(0)
              setPlaying(p => !p)
            }}
          >
            {playing ? <Pause /> : <Play />}
            {playing ? t('暂停|Pause') : t('播放|Play')}
          </button>
          <button
            type="button"
            className="icon outline"
            aria-label={t('上一帧|Previous')}
            disabled={safeIdx <= 0}
            onClick={() => {
              setPlaying(false)
              setIndex(Math.max(0, safeIdx - 1))
            }}
          >
            <SkipBack />
          </button>
          <button
            type="button"
            className="icon outline"
            aria-label={t('下一帧|Next')}
            disabled={safeIdx >= total - 1}
            onClick={() => {
              setPlaying(false)
              setIndex(Math.min(total - 1, safeIdx + 1))
            }}
          >
            <SkipForward />
          </button>
          <button
            type="button"
            className="icon outline"
            aria-pressed={loop}
            title={t('循环播放|Loop')}
            aria-label={t('循环播放|Loop')}
            onClick={() => setLoop(l => !l)}
          >
            <Repeat />
          </button>
        </div>

        <input
          type="range"
          className="embed-scrubber"
          aria-label={t('时间轴|Timeline')}
          min={0}
          max={Math.max(0, total - 1)}
          value={safeIdx}
          onChange={e => {
            setPlaying(false)
            setIndex(Number(e.target.value))
          }}
        />

        <div className="row">
          <small className="embed-counter">
            {safeIdx + 1} / {total}
          </small>
          <button
            type="button"
            className="outline"
            title={t('在 AlgoLab Studio 中编辑此动画|Edit in AlgoLab Studio')}
            onClick={() => onOpenInStudio(deck)}
          >
            <ExternalLink />
            Studio
          </button>
        </div>
      </div>
    </div>
  )
}
