import type { Topic } from '../../algorithms'
import { questionsPart1 } from './part1'
import { questionsPart2 } from './part2'
import { questionsPart3 } from './part3'
import { questionsPart4 } from './part4'
import type { PracticeQuestion } from './types'

export type { PracticeQuestion, QuestionDifficulty, QuestionKind } from './types'

export const allQuestions: PracticeQuestion[] = [
  ...questionsPart1,
  ...questionsPart2,
  ...questionsPart3,
  ...questionsPart4,
]

const byTopic = new Map<Topic, PracticeQuestion[]>()
const byId = new Map<string, PracticeQuestion>()

for (const q of allQuestions) {
  byId.set(q.id, q)
  const list = byTopic.get(q.topic) ?? []
  list.push(q)
  byTopic.set(q.topic, list)
}

export function getQuestionsForTopic(topic: Topic): PracticeQuestion[] {
  return byTopic.get(topic) ?? []
}

export function getQuestionById(id: string): PracticeQuestion | undefined {
  return byId.get(id)
}
