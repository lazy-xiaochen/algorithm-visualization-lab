import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { courses, topics } from './algorithms'
import type { Topic } from './algorithms'
import { languages } from './code'
import type { Language } from './code'
import { initialExperiment, parseExperiment, serialize } from './core/experiment'
import type { Experiment } from './core/experiment'
import type { Locale } from './locale'

interface Saved {
  name: string
  time: number
  data: ReturnType<typeof serialize>
}

export interface Learning {
  locale: Locale
  dark: boolean
  language: Language
  recent: Topic[]
  complete: Topic[]
  favorites: Topic[]
  mistakes: string[]
  solved: string[]
  notes: Partial<Record<Topic, string>>
  saved: Saved[]
}

const key = 'algorithm-visualization-lab/v1/'
function read(name: string) {
  try { return JSON.parse(localStorage.getItem(key + name) ?? 'null') }
  catch { return null }
}

function loadLearning(): Learning {
  const data = read('learning') ?? {}
  const strings = (value: unknown): string[] => Array.isArray(value)
    ? [...new Set(value.filter(x => typeof x === 'string'))] : []
  const validTopics = (value: unknown) => strings(value).filter((id): id is Topic => Object.hasOwn(courses, id))
  const notes: Learning['notes'] = {}
  for (const id of topics) {
    if (typeof data.notes?.[id] === 'string') notes[id] = data.notes[id].slice(0, 5000)
  }
  const saved = Array.isArray(data.saved) ? data.saved.filter((item: Saved) => {
    try {
      parseExperiment(item.data)
      return typeof item.name === 'string' && Number.isSafeInteger(item.time)
    } catch { return false }
  }) : []
  return {
    dark: data.dark === true, locale: data.locale === 'en' ? 'en' : 'zh',
    language: languages.includes(data.language) ? data.language : 'Python',
    recent: validTopics(data.recent), complete: validTopics(data.complete),
    favorites: validTopics(data.favorites), mistakes: strings(data.mistakes), solved: strings(data.solved),
    notes, saved,
  }
}

function usePersist(name: string, value: unknown) {
  const [error, setError] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(key + name, JSON.stringify(value))
      setError(false)
    } catch { setError(true) }
  }, [name, value])
  return error
}

export function useLocalLearning() {
  const [learning, setLearning] = useState(loadLearning)
  const [experiment, setExperiment] = useState(() => {
    try { return parseExperiment(read('experiment')) }
    catch { return initialExperiment() }
  })
  const learningError = usePersist('learning', learning)
  const serialized = useMemo(() => serialize(experiment), [experiment])
  const mapError = usePersist('experiment', serialized)
  const storageError = learningError || mapError
  return { learning, setLearning, experiment, setExperiment, storageError }
}

export interface PlatformState {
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
  return items.includes(item) ? items.filter(x => x !== item) : [item, ...items]
}
