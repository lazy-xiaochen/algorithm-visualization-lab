import { useMemo, useState } from 'react'
import { BookOpen, CheckCircle2, FlaskConical, RotateCcw } from 'lucide-react'
import { courses, topics, shortNames } from '../algorithms'
import type { Topic } from '../algorithms'
import { ALGORITHMS, runSearch } from '../core/search'
import type { Algorithm } from '../core/search'
import { challenges } from '../core/challenges'
import { useText } from '../locale'
import { usePlatform } from '../learning'

const predictionMap = { rows:5, cols:7, start:15, goal:19, walls:new Set([10, 17, 24]) }
const coordinates = (cell: number) => `(${Math.floor(cell/7)+1}, ${cell%7+1})`

function useGrade(key: string, mistake = key) {
  const { setLearning } = usePlatform()
  return (correct: boolean) => setLearning(prev => ({
    ...prev,
    mistakes: correct ? prev.mistakes.filter(id => id !== mistake && id !== key) : [...new Set([mistake,...prev.mistakes])],
    solved: correct ? [...new Set([key,...prev.solved])] : prev.solved,
  }))
}

export function Quiz({ topic }: { topic: Topic }) {
  const t = useText()
  const course = courses[topic]
  const [selected, setSelected] = useState('')
  const grade = useGrade('quiz/'+topic)
  const options = [course.answer, course.distractor]
  if ((topics.indexOf(topic) * 13 + topic.length) % 5 < 2) options.reverse()
  const correct = selected === course.answer
  return <section className="panel prose quiz">
    <h2>{t('知识检验|Quick check')}</h2>
    <p>{t(course.question)}</p>
    {options.map((option, i) => <button className="choice" key={option} aria-pressed={selected === option}
      onClick={() => { setSelected(option); grade(option === course.answer) }}>
      <b>{i ? 'B' : 'A'}</b>{t(option)}
    </button>)}
    {selected && <div role="status" className={correct ? 'feedback' : 'feedback incorrect'}>
      <strong>{t(correct ? '回答正确|Correct' : '再想一想|Try again')}</strong>
      <p>{t(course.idea)}</p>
      {!correct && <p>{t(course.pitfall)}</p>}
    </div>}
  </section>
}

function Prediction({ algorithm, retry }: { algorithm: Algorithm; retry?: string }) {
  const t = useText()
  const result = useMemo(() => runSearch(predictionMap,algorithm), [algorithm])
  const initial = Number(retry)
  const [step, setStep] = useState(Number.isInteger(initial) && initial >= 2 && initial < result.visited.length ? initial : 2)
  const [guess, setGuess] = useState<number>()
  const [revealed, setRevealed] = useState(false)
  const grade = useGrade('predict/'+algorithm, 'predict/'+algorithm+'/'+step)
  const answer = result.visited[step]
  const visible = result.visited.slice(0,step + Number(revealed))
  return <section className="panel prose prediction">
    <h2>{shortNames[algorithm]} · {t('预测下一个访问点|Predict the next visit')}</h2>
    <strong>{t('第 '+(step+1)+' 次访问|Visit '+(step+1))}</strong>
    <p>{t('按上、右、下、左的顺序检查邻居，格内数字是访问次序。点击你预测的下一格，提交后查看真实结果。|Neighbors are examined up, right, down, left. Numbers show visit order. Select the next cell, then check your guess.')}</p>
    <div className="predict-grid">
      {Array.from({length:35},(_,i) => {
        const order = visible.indexOf(i)
        const wall = predictionMap.walls.has(i)
        return <button key={i} aria-label={coordinates(i)} aria-pressed={i===guess}
          className={wall ? 'blocked' : i===answer && revealed ? 'revealed' : order >= 0 ? 'seen' : ''}
          disabled={wall || order >= 0 || revealed} onClick={() => setGuess(i)}>
          {i === predictionMap.start ? 'S' : i === predictionMap.goal ? 'G' : order >= 0 ? order+1 : i === guess ? '?' : ''}
        </button>
      })}
    </div>
    <div className="row wrap">
      <button className="primary" disabled={guess === undefined || revealed} onClick={() => { grade(guess === answer); setRevealed(true) }}>{t('验证预测|Check prediction')}</button>
      {revealed && <button className="outline" onClick={() => {
        setStep(step+1 >= result.visited.length ? 2 : step+1)
        setGuess(undefined)
        setRevealed(false)
      }}>{t(step+1 >= result.visited.length ? '重新练习|Restart' : '继续预测|Next prediction')}</button>}
    </div>
    {revealed && <div role="status" className={guess === answer ? 'feedback' : 'feedback incorrect'}>
      <b>{t(guess === answer ? '预测正确|Correct' : '本次访问|Actual visit')} · {coordinates(answer)}</b>
      <p>{t(courses[algorithm].idea)}</p>
    </div>}
  </section>
}

export function Practice({ mode, value, retry }: { mode?: string; value?: string; retry?: string }) {
  const { learning, navigate } = usePlatform()
  const t = useText()
  const algorithm = ALGORITHMS.find(id => id === value) ?? 'bfs'
  const topic = topics.find(id => id === value) ?? 'bfs'
  const next = topics[(topics.indexOf(topic)+1)%topics.length]
  return <>
    <div className="page-heading"><div><h1>{t('练习中心|Practice')}</h1><p>{t('预测下一步，或用一张地图证明自己的判断。|Predict the next operation or test an idea with your own map.')}</p></div>
      <a href="#me/mistakes">{t('错题本|Review mistakes')} · {learning.mistakes.length}</a>
    </div>
    <nav className="filters">
      {[['quiz','知识测验|Knowledge'],['predict','执行预测|Prediction'],['challenge','地图挑战|Map challenges']].map(([id, title]) =>
        <a key={id} href={'#practice/'+id} className={(mode ?? 'quiz') === id ? 'selected' : ''}>{t(title)}</a>)}
    </nav>
    {mode === 'challenge' ? <div className="course-list">{challenges.map((challenge,i) =>
      <article className="panel prose" key={i}>
        <h2>{t(challenge.title)}</h2><p>{t(challenge.goal)}</p>
        <a className="button primary" href={'#challenge/'+i}><FlaskConical/>{t(learning.solved.includes('challenge/'+i) ? '已通过，再挑战|Solved · Retry' : '开始挑战|Start challenge')}</a>
      </article>)}</div> :
      <div className="practice-layout">
        <div className="panel topic-picker">
          <h3>{t('选择题目|Choose a topic')}</h3>
          {(mode === 'predict' ? ALGORITHMS : topics).map(id => {
            const item = (mode === 'predict' ? 'predict/' : 'quiz/')+id
            return <a className={id === (mode === 'predict' ? algorithm : topic) ? 'selected' : ''} href={'#practice/'+item} key={id}>
              {t(courses[id].name)}{learning.solved.includes(item) && <CheckCircle2/>}
            </a>
          })}
        </div>
        <div>
          {mode === 'predict' ? <Prediction key={algorithm+retry} algorithm={algorithm} retry={retry}/> : <Quiz key={topic} topic={topic}/>}
          <div className="row wrap between practice-actions">
            <a href={'#course/'+(mode === 'predict' ? algorithm : topic)}><BookOpen/>{t('复习课程|Review lesson')}</a>
            {mode !== 'predict' && <button className="outline" onClick={() => navigate('practice/quiz/'+next)}><RotateCcw/>{t('换一题|Next question')}</button>}
          </div>
        </div>
      </div>}
  </>
}
