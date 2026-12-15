import type { Study } from './model'

// Preserve cloud order, and append unseen items. Never erase unrelated notes or labs.
export function mergeStudy(current: Study, incoming: Study, preferFile = false, replaceMap = false) {
  const next = structuredClone(current)
  const to = next.learning,
    from = incoming.learning
  let added = 0,
    duplicates = 0,
    conflicts = 0,
    replaced = 0
  const details: string[] = []
  function union<T>(dest: T[], src: T[]) {
    for (const value of src) {
      if (dest.includes(value)) duplicates++
      else {
        dest.push(value)
        added++
      }
    }
  }
  union(to.recent, from.recent)
  union(to.favorites, from.favorites)
  union(to.complete, from.complete)
  union(to.solved, from.solved)
  union(to.mistakes, from.mistakes)
  for (const k of Object.keys(from.notes) as (keyof typeof from.notes)[]) {
    const note = from.notes[k]
    if (note === to.notes[k]) duplicates++
    else if (!to.notes[k]) {
      to.notes[k] = note
      added++
    } else {
      conflicts++
      details.push('课程笔记 · ' + k)
      if (preferFile) {
        to.notes[k] = note
        replaced++
      }
    }
  }
  for (const item of from.saved) {
    const i = to.saved.findIndex((s) => s.time === item.time)
    if (i < 0) {
      to.saved.push(item)
      added++
    } else if (
      item.name === to.saved[i].name &&
      JSON.stringify(item.data) === JSON.stringify(to.saved[i].data)
    )
      duplicates++
    else {
      conflicts++
      details.push('同一时刻的实验 · ' + item.name)
      if (preferFile) {
        to.saved[i] = item
        replaced++
      }
    }
  }
  to.saved.sort((a, b) => b.time - a.time)
  const mapChanged = JSON.stringify(incoming.experiment) !== JSON.stringify(current.experiment)
  if (mapChanged && replaceMap) {
    next.experiment = incoming.experiment
    replaced++
  }
  return { next, added, duplicates, conflicts, replaced, details, mapChanged }
}
