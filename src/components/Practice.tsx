import { useMemo, useState } from 'react'
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, FlaskConical, RotateCcw } from 'lucide-react'
import { courses, topics, shortNames } from '../algorithms'
import type { Topic } from '../algorithms'
import { challenges } from '../core/challenges'
import { ALGORITHMS, runSearch } from '../core/search'
import type { Algorithm } from '../core/search'
import {
  allQuestions,
  getQuestionsForTopic,
  type PracticeQuestion,
  type QuestionDifficulty,
  type QuestionKind,
} from '../content/questions'
import { usePlatform } from '../learning'
import { useText } from '../locale'

const predictionMap = { rows: 5, cols: 7, start: 15, goal: 19, walls: new Set([10, 17, 24]) }
const coordinates = (cell: number) => `(${Math.floor(cell / 7) + 1}, ${cell % 7 + 1})`

const KIND_LABELS: Record<QuestionKind, string> = {
  scenario: '场景选型|Scenario',
  trace: '手动推演|Hand Trace',
  debug: '代码找茬|Debug',
  complexity: '边界复杂度|Complexity',
}

const DIFF_LABELS: Record<QuestionDifficulty, string> = {
  easy: '入门|Easy',
  medium: '进阶|Medium',
  hard: '实战|Hard',
}

const LETTERS = ['A', 'B', 'C', 'D'] as const

/** Deterministically shuffle [0,1,2,3] per question ID so correct answers are evenly distributed across A/B/C/D. */
function optionOrderFor(id: string): number[] {
  let hash = 2166136261
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  const order = [0, 1, 2, 3]
  for (let i = 3; i > 0; i--) {
    hash = Math.imul(hash ^ (hash >>> 13), 1597334677)
    const j = (hash >>> 0) % (i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

function useGrade(key: string, mistake = key, legacyKey?: string) {
  const { setLearning } = usePlatform()
  return (correct: boolean) =>
    setLearning(prev => ({
      ...prev,
      mistakes: correct
        ? prev.mistakes.filter(id => id !== mistake && id !== key && id !== legacyKey)
        : [...new Set([mistake, ...prev.mistakes])],
      solved: correct ? [...new Set([key, ...prev.solved])] : prev.solved,
    }))
}

export function Quiz({
  topic,
  initialQuestionId,
  filterKind = 'all',
}: {
  topic: Topic
  initialQuestionId?: string
  filterKind?: QuestionKind | 'all'
}) {
  const t = useText()
  const { learning } = usePlatform()
  const topicQuestions = useMemo(() => getQuestionsForTopic(topic), [topic])
  const questions = useMemo(
    () => (filterKind === 'all' ? topicQuestions : topicQuestions.filter(q => q.kind === filterKind)),
    [topicQuestions, filterKind],
  )

  const initialIdx = useMemo(() => {
    if (!initialQuestionId) return 0
    const found = questions.findIndex(q => q.id === initialQuestionId)
    return found >= 0 ? found : 0
  }, [questions, initialQuestionId])

  const [qIdx, setQIdx] = useState(initialIdx)
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({})

  const safeIdx = Math.max(0, Math.min(questions.length - 1, qIdx))
  const question: PracticeQuestion | undefined = questions[safeIdx]

  const order = useMemo(() => (question ? optionOrderFor(question.id) : [0, 1, 2, 3]), [question])
  const key = question ? `quiz/${topic}/${question.id}` : `quiz/${topic}`
  const grade = useGrade(key, key, `quiz/${topic}`)

  if (!question) {
    return (
      <section className="panel prose quiz">
        <h2>{t('知识测验|Knowledge check')}</h2>
        <p>{t('当前筛选条件下暂无题目，请切换题型查看。|No questions under this filter.')}</p>
      </section>
    )
  }

  const pickedOriginal = selectedMap[question.id]
  const answered = pickedOriginal !== undefined
  const correct = pickedOriginal === question.answerIndex

  return (
    <section className="panel prose quiz">
      <div className="row between wrap quiz-head">
        <h2>
          {t('专题刷题|Topic quiz')} · {t(courses[topic].name)}
        </h2>
        <div className="quiz-pills" role="tablist" aria-label={t('选择题号|Select question')}>
          {questions.map((item, idx) => {
            const itemKey = `quiz/${topic}/${item.id}`
            const isSolved = learning.solved.includes(itemKey)
            const isMistake = learning.mistakes.includes(itemKey)
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIdx}
                className={`quiz-pill ${idx === safeIdx ? 'is-active' : ''} ${isSolved ? 'is-solved' : isMistake ? 'is-mistake' : ''}`}
                onClick={() => setQIdx(idx)}
              >
                {idx + 1}
              </button>
            )
          })}
        </div>
      </div>

      <div className="row wrap quiz-meta">
        <span className="quiz-badge">{t(KIND_LABELS[question.kind])}</span>
        <span className={`quiz-badge diff-${question.difficulty}`}>{t(DIFF_LABELS[question.difficulty])}</span>
        <small>
          {t('第|Question')} {safeIdx + 1} / {questions.length}
        </small>
      </div>

      <p className="quiz-prompt">{t(question.prompt)}</p>

      {question.code && (
        <div className="quiz-code-wrap">
          <span className="quiz-code-lang">{question.code.language}</span>
          <pre className="quiz-code">
            <code>{question.code.snippet}</code>
          </pre>
        </div>
      )}

      <div className="quiz-options">
        {order.map((origIdx, displayIdx) => {
          const isPicked = pickedOriginal === origIdx
          const isRightOption = answered && origIdx === question.answerIndex
          const isWrongPicked = answered && isPicked && !correct
          return (
            <button
              type="button"
              key={origIdx}
              className={`choice ${isRightOption ? 'is-right' : ''} ${isWrongPicked ? 'is-wrong' : ''}`}
              aria-pressed={isPicked}
              onClick={() => {
                setSelectedMap(prev => ({ ...prev, [question.id]: origIdx }))
                grade(origIdx === question.answerIndex)
              }}
            >
              <b>{LETTERS[displayIdx]}</b>
              <span>{t(question.options[origIdx])}</span>
            </button>
          )
        })}
      </div>

      {answered && (
        <div role="status" className={correct ? 'feedback' : 'feedback incorrect'}>
          <strong>{t(correct ? '回答正确！|Correct!' : '再核对一下思路|Not quite — see explanation')}</strong>
          <p>{t(question.explanation)}</p>
        </div>
      )}

      <div className="row between wrap quiz-nav">
        <button
          type="button"
          className="outline"
          disabled={safeIdx <= 0}
          onClick={() => setQIdx(Math.max(0, safeIdx - 1))}
        >
          <ChevronLeft />
          {t('上一题|Prev')}
        </button>
        <button
          type="button"
          className="outline"
          disabled={safeIdx >= questions.length - 1}
          onClick={() => setQIdx(Math.min(questions.length - 1, safeIdx + 1))}
        >
          {t('下一题|Next')}
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}

function Prediction({ algorithm, retry }: { algorithm: Algorithm; retry?: string }) {
  const t = useText()
  const result = useMemo(() => runSearch(predictionMap, algorithm), [algorithm])
  const initial = Number(retry)
  const [step, setStep] = useState(
    Number.isInteger(initial) && initial >= 2 && initial < result.visited.length ? initial : 2,
  )
  const [guess, setGuess] = useState<number>()
  const [revealed, setRevealed] = useState(false)
  const grade = useGrade('predict/' + algorithm, 'predict/' + algorithm + '/' + step)
  const answer = result.visited[step]
  const visible = result.visited.slice(0, step + Number(revealed))
  return (
    <section className="panel prose prediction">
      <h2>
        {shortNames[algorithm]} · {t('预测下一个访问点|Predict the next visit')}
      </h2>
      <strong>{t('第 ' + (step + 1) + ' 次访问|Visit ' + (step + 1))}</strong>
      <p>
        {t(
          '按上、右、下、左的顺序检查邻居，格内数字是访问次序。点击你预测的下一格，提交后查看真实结果。|Neighbors are examined up, right, down, left. Numbers show visit order. Select the next cell, then check your guess.',
        )}
      </p>
      <div className="predict-grid">
        {Array.from({ length: 35 }, (_, i) => {
          const order = visible.indexOf(i)
          const wall = predictionMap.walls.has(i)
          return (
            <button
              key={i}
              aria-label={coordinates(i)}
              aria-pressed={i === guess}
              className={
                wall ? 'blocked' : i === answer && revealed ? 'revealed' : order >= 0 ? 'seen' : ''
              }
              disabled={wall || order >= 0 || revealed}
              onClick={() => setGuess(i)}
            >
              {i === predictionMap.start
                ? 'S'
                : i === predictionMap.goal
                  ? 'G'
                  : order >= 0
                    ? order + 1
                    : i === guess
                      ? '?'
                      : ''}
            </button>
          )
        })}
      </div>
      <div className="row wrap">
        <button
          className="primary"
          disabled={guess === undefined || revealed}
          onClick={() => {
            grade(guess === answer)
            setRevealed(true)
          }}
        >
          {t('验证预测|Check prediction')}
        </button>
        {revealed && (
          <button
            className="outline"
            onClick={() => {
              setStep(step + 1 >= result.visited.length ? 2 : step + 1)
              setGuess(undefined)
              setRevealed(false)
            }}
          >
            {t(step + 1 >= result.visited.length ? '重新练习|Restart' : '继续预测|Next prediction')}
          </button>
        )}
      </div>
      {revealed && (
        <div role="status" className={guess === answer ? 'feedback' : 'feedback incorrect'}>
          <b>
            {t(guess === answer ? '预测正确|Correct' : '本次访问|Actual visit')} · {coordinates(answer)}
          </b>
          <p>{t(courses[algorithm].idea)}</p>
        </div>
      )}
    </section>
  )
}

export function Practice({ mode, value, retry }: { mode?: string; value?: string; retry?: string }) {
  const { learning, navigate } = usePlatform()
  const t = useText()
  const [kindFilter, setKindFilter] = useState<QuestionKind | 'all'>('all')
  const algorithm = ALGORITHMS.find(id => id === value) ?? 'bfs'
  const topic = topics.find(id => id === value) ?? 'bfs'
  const next = topics[(topics.indexOf(topic) + 1) % topics.length]

  const solvedQuizCount = useMemo(
    () => allQuestions.filter(q => learning.solved.includes(`quiz/${q.topic}/${q.id}`)).length,
    [learning.solved],
  )

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{t('练习中心|Practice')}</h1>
          <p>
            {t(
              `共 ${allQuestions.length} 道精选场景/推演/找茬/复杂度题，搭配执行预测与地图挑战。|${allQuestions.length} curated scenario, trace, debug & complexity questions, plus predictions and map challenges.`,
            )}
          </p>
        </div>
        <div className="row wrap">
          <span className="tag">
            {solvedQuizCount} / {allQuestions.length} {t('题已掌握|mastered')}
          </span>
          <a href="#me/mistakes">
            {t('错题本|Review mistakes')} · {learning.mistakes.length}
          </a>
        </div>
      </div>

      <nav className="filters">
        {[
          ['quiz', `专题题库 (${allQuestions.length})|Question bank (${allQuestions.length})`],
          ['predict', '执行预测|Prediction'],
          ['challenge', '地图挑战|Map challenges'],
        ].map(([id, title]) => (
          <a key={id} href={'#practice/' + id} className={(mode ?? 'quiz') === id ? 'selected' : ''}>
            {t(title)}
          </a>
        ))}
      </nav>

      {(mode ?? 'quiz') === 'quiz' && (
        <div className="row wrap quiz-kind-filters" role="group" aria-label={t('按题型筛选|Filter by question type')}>
          {(['all', 'scenario', 'trace', 'debug', 'complexity'] as const).map(kind => (
            <button
              key={kind}
              type="button"
              className={kindFilter === kind ? 'primary' : 'outline'}
              onClick={() => setKindFilter(kind)}
            >
              {kind === 'all' ? t('全部题型|All types') : t(KIND_LABELS[kind])}
            </button>
          ))}
        </div>
      )}

      {mode === 'challenge' ? (
        <div className="course-list">
          {challenges.map((challenge, i) => (
            <article className="panel prose" key={i}>
              <h2>{t(challenge.title)}</h2>
              <p>{t(challenge.goal)}</p>
              <a className="button primary" href={'#challenge/' + i}>
                <FlaskConical />
                {t(learning.solved.includes('challenge/' + i) ? '已通过，再挑战|Solved · Retry' : '开始挑战|Start challenge')}
              </a>
            </article>
          ))}
        </div>
      ) : (
        <div className="practice-layout">
          <div className="panel topic-picker">
            <h3>{t('选择专题|Choose a topic')}</h3>
            {(mode === 'predict' ? ALGORITHMS : topics).map(id => {
              if (mode === 'predict') {
                const item = 'predict/' + id
                return (
                  <a
                    className={id === algorithm ? 'selected' : ''}
                    href={'#practice/' + item}
                    key={id}
                  >
                    <span>{t(courses[id].name)}</span>
                    {learning.solved.includes(item) && <CheckCircle2 />}
                  </a>
                )
              }
              const qs = getQuestionsForTopic(id)
              const doneCount = qs.filter(q => learning.solved.includes(`quiz/${id}/${q.id}`)).length
              return (
                <a
                  className={id === topic ? 'selected' : ''}
                  href={'#practice/quiz/' + id}
                  key={id}
                >
                  <span>{t(courses[id].name)}</span>
                  <small className="topic-picker-progress">
                    {doneCount === qs.length && qs.length > 0 ? (
                      <CheckCircle2 />
                    ) : (
                      `${doneCount}/${qs.length}`
                    )}
                  </small>
                </a>
              )
            })}
          </div>
          <div>
            {mode === 'predict' ? (
              <Prediction key={algorithm + retry} algorithm={algorithm} retry={retry} />
            ) : (
              <Quiz
                key={`${topic}-${retry ?? ''}-${kindFilter}`}
                topic={topic}
                initialQuestionId={retry}
                filterKind={kindFilter}
              />
            )}
            <div className="row wrap between practice-actions">
              <a href={'#course/' + (mode === 'predict' ? algorithm : topic)}>
                <BookOpen />
                {t('复习本课教程|Review lesson')}
              </a>
              {mode !== 'predict' && (
                <button className="outline" onClick={() => navigate('practice/quiz/' + next)}>
                  <RotateCcw />
                  {t('切换下一专题|Next topic')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
