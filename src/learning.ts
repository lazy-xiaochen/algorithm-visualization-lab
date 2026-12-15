import { createContext, useContext, useEffect, useMemo, useState, useRef } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { courses, topics } from './algorithms'
import type { Topic } from './algorithms'
import { languages } from './code'
import { initialExperiment, parseExperiment, serialize, downloadJson } from './core/experiment'
import type { Experiment } from './core/experiment'
import type { Learning, Study, Sync } from '../shared/model'
import { request, useUnloadWarning } from './api'

type Saved = Learning['saved'][number]
const key = 'algorithm-visualization-lab/v1/'
function read(name: string) {
  try {
    return JSON.parse(localStorage.getItem(key + name) ?? 'null')
  } catch {
    return null
  }
}

function loadLearning(): Learning {
  const data = read('learning') ?? {}
  const strings = (value: unknown): string[] =>
    Array.isArray(value) ? [...new Set(value.filter((x) => typeof x === 'string'))] : []
  const validTopics = (value: unknown) =>
    strings(value).filter((id): id is Topic => Object.hasOwn(courses, id))
  const notes: Learning['notes'] = {}
  for (const id of topics) {
    if (typeof data.notes?.[id] === 'string') notes[id] = data.notes[id].slice(0, 5000)
  }
  const saved = Array.isArray(data.saved)
    ? data.saved.filter((item: Saved) => {
        try {
          parseExperiment(item.data)
          return typeof item.name === 'string' && Number.isSafeInteger(item.time)
        } catch {
          return false
        }
      })
    : []
  return {
    dark: data.dark === true,
    locale: data.locale === 'en' ? 'en' : 'zh',
    language: languages.includes(data.language) ? data.language : 'Python',
    recent: validTopics(data.recent),
    complete: validTopics(data.complete),
    favorites: validTopics(data.favorites),
    mistakes: strings(data.mistakes),
    solved: strings(data.solved),
    notes,
    saved,
  }
}

function usePersist(name: string, value: unknown, enabled: boolean) {
  const [error, setError] = useState(false)
  const last = useRef(value)
  useEffect(() => {
    try {
      if (!enabled || last.current === value) return
      localStorage.setItem(key + name, JSON.stringify(value))
      last.current = value
      setError(false)
    } catch {
      setError(true)
    }
  }, [name, value, enabled])
  return error
}

export function exportLearning(study: Study) {
  downloadJson('learning-' + Date.now() + '.json', { format: 'algolab-learning-v1', ...study })
}

export function useLearning(initial?: Sync) {
  const [learning, setLearning] = useState(() => initial?.learning ?? loadLearning())
  const [experiment, setExperiment] = useState(() => {
    if (initial) return parseExperiment(initial.experiment)
    try {
      return parseExperiment(read('experiment'))
    } catch {
      return initialExperiment()
    }
  })
  const serialized = useMemo(() => serialize(experiment), [experiment])
  const learningError = usePersist('learning', learning, !initial)
  const mapError = usePersist('experiment', serialized, !initial)
  const study = useMemo(() => ({ learning, experiment: serialized }), [learning, serialized])
  const json = useMemo(() => (initial ? JSON.stringify(study) : ''), [initial, study])
  const [saved, setSaved] = useState(json)
  const [version, setVersion] = useState(initial?.version)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const busy = useRef(false)
  const dirty = !!version && (json !== saved || saving || !!error)
  useUnloadWarning(dirty)
  useEffect(() => {
    if (!version || busy.current || saving || error || json === saved) return
    const timer = setTimeout(() => {
      busy.current = true
      setSaving(true)
      request<{ version: string }>('admin/study', 'PUT', { study, version })
        .then((result) => {
          setVersion(result.version)
          setSaved(json)
          setNotice('')
        })
        .catch((e) => {
          setSaved('')
          setError(e.message)
        })
        .finally(() => {
          busy.current = false
          setSaving(false)
        })
    }, 850)
    return () => clearTimeout(timer)
  }, [version, json, study, saved, saving, error])
  useEffect(() => {
    if (!error) return
    const retry = () => setError('')
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [error])
  // Check on return to a tab. Never replace an active experiment or pending edits.
  useEffect(() => {
    if (!version || dirty) return
    let relevant = true
    const check = () => {
      if (document.visibilityState !== 'visible') return
      request<string>('admin/study/version')
        .then((latest) => {
          if (relevant && latest !== version) setNotice('其他设备更新了进度，请重新载入')
        })
        .catch((e) => {
          if (relevant && e.status === 401) setNotice(e.message)
        })
    }
    document.addEventListener('visibilitychange', check)
    return () => {
      relevant = false
      document.removeEventListener('visibilitychange', check)
    }
  }, [version, dirty])
  return {
    learning,
    setLearning,
    experiment,
    setExperiment,
    study,
    version,
    owner: !!initial,
    storageError: learningError || mapError,
    dirty,
    saving,
    error,
    notice,
    retry: () => setError(''),
  }
}

export interface PlatformState {
  owner: boolean
  dirty: boolean
  study: Study
  version?: string
  learning: Learning
  setLearning: Dispatch<SetStateAction<Learning>>
  experiment: Experiment
  setExperiment: Dispatch<SetStateAction<Experiment>>
  navigate: (route: string) => void
  message: (text: string) => void
}

export const Platform = createContext<PlatformState | null>(null)
export function usePlatform() {
  return useContext(Platform)!
}

export function toggleItem<T>(items: T[], item: T) {
  return items.includes(item) ? items.filter((x) => x !== item) : [item, ...items]
}
