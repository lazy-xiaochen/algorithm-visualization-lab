import type { Language } from '../../code'

export interface LessonDeepDive {
  /** Vivid everyday metaphor to build instant intuition */
  metaphor: {
    title: string
    story: string
  }
  /** Plain-language explanation paragraphs (bilingual 'zh|en') */
  intuition: string[]
  /** Concrete step-by-step trace on a small illustrative example */
  walkthrough: {
    input: string
    steps: { label: string; detail: string }[]
  }
  /** One-sentence core invariant that explains why the algorithm works */
  invariant: string
  /** 3 concrete beginner pitfalls with misconception vs fix */
  pitfalls: { wrong: string; fix: string }[]
  /** Plain-language complexity derivation (time, space, stability/tradeoffs) */
  complexityNote: string
  /** Complete, idiomatic, commented reference implementations in all 4 languages */
  referenceCode: Record<Language, string>
}
