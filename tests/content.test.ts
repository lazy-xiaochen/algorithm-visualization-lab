import { describe, expect, it } from 'vitest'
import { topics } from '../src/algorithms'
import { languages } from '../src/code'
import { deepLessons } from '../src/content/lessons'
import { allQuestions, getQuestionById, getQuestionsForTopic } from '../src/content/questions'

describe('Deep-dive lesson content quality & 29/29 4-language coverage', () => {
  it('covers all 29 algorithm topics', () => {
    expect(Object.keys(deepLessons)).toHaveLength(topics.length)
    expect(topics).toHaveLength(29)
  })

  it.each(topics)('%s has bilingual metaphor, intuition, walkthrough, 3 pitfalls, and 4-language code', id => {
    const deep = deepLessons[id]
    expect(deep).toBeDefined()

    expect(deep.metaphor.title.split('|')).toHaveLength(2)
    expect(deep.metaphor.story.split('|')).toHaveLength(2)
    expect(deep.intuition.length).toBeGreaterThanOrEqual(3)
    for (const p of deep.intuition) expect(p.split('|')).toHaveLength(2)
    expect(deep.walkthrough.input.split('|')).toHaveLength(2)
    expect(deep.walkthrough.steps.length).toBeGreaterThanOrEqual(2)
    for (const step of deep.walkthrough.steps) {
      expect(step.label.split('|')).toHaveLength(2)
      expect(step.detail.split('|')).toHaveLength(2)
    }
    expect(deep.invariant.split('|')).toHaveLength(2)
    expect(deep.pitfalls).toHaveLength(3)
    for (const pit of deep.pitfalls) {
      expect(pit.wrong.split('|')).toHaveLength(2)
      expect(pit.fix.split('|')).toHaveLength(2)
    }
    expect(deep.complexityNote.split('|')).toHaveLength(2)

    for (const lang of languages) {
      expect(deep.referenceCode[lang].trim().length).toBeGreaterThan(40)
    }
  })
})

describe('Practice question bank integrity (29 topics x 4 = 116 questions)', () => {
  it('contains 116 unique questions across all 29 topics', () => {
    expect(allQuestions).toHaveLength(29 * 4)
    const ids = new Set(allQuestions.map(q => q.id))
    expect(ids.size).toBe(allQuestions.length)
  })

  it.each(topics)('%s has 4 valid questions covering scenario, trace, debug, and complexity', id => {
    const qs = getQuestionsForTopic(id)
    expect(qs).toHaveLength(4)
    expect(new Set(qs.map(q => q.kind))).toEqual(new Set(['scenario', 'trace', 'debug', 'complexity']))

    for (const q of qs) {
      expect(getQuestionById(q.id)).toBe(q)
      expect(q.prompt.split('|')).toHaveLength(2)
      expect(q.explanation.split('|')).toHaveLength(2)
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.answerIndex).toBeGreaterThanOrEqual(0)
      expect(q.answerIndex).toBeLessThanOrEqual(3)
      for (const opt of q.options) {
        expect(opt.trim().length).toBeGreaterThan(0)
        // Either language-neutral token/formula (1 part) or clean zh|en (2 parts), never stray pipes
        expect(opt.split('|').length).toBeLessThanOrEqual(2)
      }
      if (q.code) {
        expect(['Python', 'C']).toContain(q.code.language)
        expect(q.code.snippet.trim().length).toBeGreaterThan(10)
      }
    }
  })
})
