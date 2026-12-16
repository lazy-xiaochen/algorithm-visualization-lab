import { useCallback, useRef, useState } from 'react'

const MAX_HISTORY = 50

export interface HistoryState<T> {
  value: T
  set: (updater: T | ((prev: T) => T), options?: { record?: boolean }) => void
  checkpoint: () => void
  undo: () => void
  redo: () => void
  reset: (next: T) => void
  canUndo: boolean
  canRedo: boolean
}

/**
 * Manages immutable undo/redo stacks with support for silent live drags
 * (call `checkpoint()` once on pointerdown, then `set(..., { record: false })` on pointermove).
 */
export function useHistory<T>(initial: T | (() => T)): HistoryState<T> {
  const [state, setState] = useState<{ past: T[]; present: T; future: T[] }>(() => ({
    past: [],
    present: typeof initial === 'function' ? (initial as () => T)() : initial,
    future: [],
  }))
  const presentRef = useRef(state.present)
  presentRef.current = state.present

  const checkpoint = useCallback(() => {
    setState(prev => {
      if (prev.past.at(-1) === prev.present) return prev
      const past = [...prev.past, prev.present]
      if (past.length > MAX_HISTORY) past.shift()
      return { past, present: prev.present, future: [] }
    })
  }, [])

  const set = useCallback(
    (updater: T | ((prev: T) => T), options: { record?: boolean } = {}) => {
      const record = options.record !== false
      setState(prev => {
        const next =
          typeof updater === 'function' ? (updater as (p: T) => T)(prev.present) : updater
        if (next === prev.present) return prev
        if (!record) {
          return { ...prev, present: next }
        }
        const past = [...prev.past, prev.present]
        if (past.length > MAX_HISTORY) past.shift()
        return { past, present: next, future: [] }
      })
    },
    [],
  )

  const undo = useCallback(() => {
    setState(prev => {
      if (prev.past.length === 0) return prev
      const previous = prev.past[prev.past.length - 1]
      const past = prev.past.slice(0, -1)
      return {
        past,
        present: previous,
        future: [prev.present, ...prev.future].slice(0, MAX_HISTORY),
      }
    })
  }, [])

  const redo = useCallback(() => {
    setState(prev => {
      if (prev.future.length === 0) return prev
      const next = prev.future[0]
      const future = prev.future.slice(1)
      return {
        past: [...prev.past, prev.present].slice(-MAX_HISTORY),
        present: next,
        future,
      }
    })
  }, [])

  const reset = useCallback((next: T) => {
    setState({ past: [], present: next, future: [] })
  }, [])

  return {
    value: state.present,
    set,
    checkpoint,
    undo,
    redo,
    reset,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  }
}
