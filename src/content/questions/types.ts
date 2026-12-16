import type { Topic } from '../../algorithms'

export type QuestionKind = 'scenario' | 'trace' | 'debug' | 'complexity'
export type QuestionDifficulty = 'easy' | 'medium' | 'hard'

export interface PracticeQuestion {
  id: string
  topic: Topic
  kind: QuestionKind
  difficulty: QuestionDifficulty
  prompt: string
  code?: {
    language: 'Python' | 'C'
    snippet: string
  }
  options: [string, string, string, string]
  answerIndex: 0 | 1 | 2 | 3
  explanation: string
}
