import type { Topic } from '../../algorithms'
import { backtrackLessons } from './backtrack'
import { dynamicLessons } from './dynamic'
import { lookupLessons } from './lookup'
import { routesLessons } from './routes'
import { sortLessons } from './sort'
import { spanningLessons } from './spanning'
import { structureLessons } from './structure'
import { traversalLessons } from './traversal'
import type { LessonDeepDive } from './types'

export type { LessonDeepDive } from './types'

export const deepLessons: Record<Topic, LessonDeepDive> = {
  ...traversalLessons,
  ...routesLessons,
  ...sortLessons,
  ...lookupLessons,
  ...structureLessons,
  ...spanningLessons,
  ...dynamicLessons,
  ...backtrackLessons,
}

export function getDeepLesson(topic: Topic): LessonDeepDive {
  return deepLessons[topic]
}
