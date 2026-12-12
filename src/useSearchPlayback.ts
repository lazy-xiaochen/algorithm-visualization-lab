import { useCallback, useEffect, useRef, useState } from 'react'

export function usePlayback(total: number, speed: number, stopAt?: (position: number) => boolean) {
  const [position, setPosition] = useState(0)
  const [playing, setPlaying] = useState(false)
  const cursor = useRef(0)
  const running = useRef(false)

  const pause = useCallback(() => {
    running.current = false
    setPlaying(false)
  }, [])

  const seek = useCallback((target: number) => {
    pause()
    cursor.current = Math.min(total, Math.max(0, target))
    setPosition(cursor.current)
  }, [pause, total])

  function toggle() {
    if (running.current) return pause()
    if (!total) return
    if (cursor.current >= total) seek(0)
    running.current = true
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let handle = 0
    function tick(now: number) {
      if (!running.current) return
      const count = Math.min(12, Math.floor((now - last) * speed / 1000))
      if (count > 0) {
        last = Math.max(last + count * 1000 / speed, now - 100)
        for (let i = 0; i < count; i++) {
          cursor.current++
          if (cursor.current >= total || stopAt?.(cursor.current)) {
            pause()
            break
          }
        }
        setPosition(cursor.current)
      }
      if (running.current) handle = requestAnimationFrame(tick)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [playing, speed, stopAt, total, pause])

  return { position, total, playing, toggle, seek, pause }
}
