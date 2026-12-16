import { useState } from 'react'
import { BookOpen, Trash2 } from 'lucide-react'
import { courses, topics } from '../algorithms'
import { getQuestionById } from '../content/questions'
import { parseExperiment } from '../core/experiment'
import { usePlatform } from '../learning'
import { useText } from '../locale'
import { CourseList } from './Courses'
import { Dialog } from './Dialog'

export function Library({ section = 'decks' }: { section?: string }) {
  const { learning, setLearning, setExperiment, navigate, openSnippet, openDeck } = usePlatform()
  const t = useText()
  const [remove, setRemove] = useState<{ kind: 'saved' | 'snippet' | 'deck'; index: number }>()
  const notes = topics.filter(id => learning.notes[id]?.trim())
  const tabs = [
    ['decks','动画作品|Animations',learning.decks.length],
    ['snippets','代码片段|Code snippets',learning.snippets.length],
    ['saved','实验记录|Saved labs',learning.saved.length],
    ['recent','最近学习|Recent',learning.recent.length],
    ['complete','已完成|Completed',learning.complete.length],
    ['favorites','收藏|Bookmarks',learning.favorites.length],
    ['mistakes','错题本|Mistakes',learning.mistakes.length],
    ['notes','学习笔记|Notes',notes.length],
  ] as const
  const count = tabs.find(([id]) => id === section)?.[2] ?? 0
  return <>
    <div className="page-heading"><div><h1>{t('学习与作品中心|My library & works')}</h1>
      <p>{t('动画作品、代码片段和学习记录均保存在当前浏览器。清除网站数据会移除这些记录。|Animations, code snippets and records live in this browser.')}</p></div>
      <span className="tag">{learning.decks.length} {t('部作品|animations')} · {learning.complete.length} / {topics.length} {t('节已完成|lessons')}</span>
    </div>
    <nav className="filters">{tabs.map(([id,title,n]) => <a key={id} className={section === id ? 'selected' : ''} href={'#me/'+id}>{t(title)} · {n}</a>)}</nav>
    {!count ? <div className="panel empty"><BookOpen/><h2>{t('这里还没有记录|Nothing here yet')}</h2>
      <a href={section === 'decks' ? '#studio' : section === 'snippets' ? '#debugger' : section === 'saved' ? '#lab' : section === 'mistakes' ? '#practice' : '#courses'}>
        {t(section === 'decks' ? '去创作算法动画|Create in Studio' : section === 'snippets' ? '打开代码调试器|Open debugger' : section === 'saved' ? '进入实验室|Open lab' : section === 'mistakes' ? '做一道练习|Try a question' : '浏览课程|Browse courses')}
      </a></div> :
      (section === 'recent' || section === 'complete' || section === 'favorites') && <CourseList ids={learning[section]}/>}
    {section === 'decks' && learning.decks.map((item, index) => <article key={item.id} className="panel list-row">
      <div><h3>{item.name}</h3><small>{item.deck.frames.length} {t('帧|frames')} · {item.deck.aspect} · {item.deck.theme} · {new Date(item.time).toLocaleString(learning.locale)}</small></div>
      <div className="row">
        <button className="outline" onClick={() => openDeck(item.deck)}>{t('在工作室打开|Open in Studio')}</button>
        <button className="icon" aria-label={t('删除作品|Delete animation')} onClick={() => setRemove({ kind: 'deck', index })}><Trash2/></button>
      </div>
    </article>)}
    {section === 'notes' && <div className="course-list">{notes.map(id => <article className="panel prose" key={id}>
      <h3><a href={'#course/'+id}>{t(courses[id].name)}</a></h3>
      <p className="note-text">{learning.notes[id]}</p>
    </article>)}</div>}
    {section === 'mistakes' && learning.mistakes.map(item => {
      const [type, id, detail] = item.split('/')
      const topic = topics.find(x => x === id)
      const q = type === 'quiz' && detail ? getQuestionById(detail) : undefined
      return topic && <article key={item} className="panel list-row">
        <div><h3>{t(courses[topic].name)}</h3><p>{t(q ? q.prompt : type === 'quiz' ? courses[topic].question : '预测下一个访问点|Predict the next visit')}
          {type === 'predict' && detail && ' · '+t('第 '+(Number(detail)+1)+' 次访问|Visit '+(Number(detail)+1))}</p></div>
        <a href={'#practice/'+item} className="button outline">{t('重新练习|Retry')}</a></article>
    })}
    {section === 'saved' && learning.saved.map((item, index) => <article key={item.time} className="panel list-row">
      <div><h3>{item.name}</h3><small>{t(courses[item.data.algorithm].name)} · {item.data.rows} × {item.data.cols} · {new Date(item.time).toLocaleString(learning.locale)}</small></div>
      <div className="row"><button className="outline" onClick={() => {
        const experiment = parseExperiment(item.data)
        setExperiment(experiment)
        navigate('lab/'+experiment.algorithm)
      }}>{t('载入|Load')}</button>
      <button className="icon" aria-label={t('删除记录|Delete record')} onClick={() => setRemove({ kind: 'saved', index })}><Trash2/></button></div>
    </article>)}
    {section === 'snippets' && learning.snippets.map((item, index) => <article key={item.id} className="panel list-row">
      <div><h3>{item.name}</h3><small>{(item.language === 'c' ? 'C (C99)' : item.language === 'python' ? 'Python' : 'TypeScript')} · {item.code.split('\n').length} {t('行代码|lines')} · {new Date(item.time).toLocaleString(learning.locale)}</small></div>
      <div className="row">
        <button className="outline" onClick={() => openSnippet({ code: item.code, inputCode: item.inputCode, name: item.name, language: item.language })}>{t('在调试器打开|Open in debugger')}</button>
        <button className="icon" aria-label={t('删除代码片段|Delete snippet')} onClick={() => setRemove({ kind: 'snippet', index })}><Trash2/></button>
      </div>
    </article>)}
    {remove !== undefined && <Dialog title={t(remove.kind === 'deck' ? '删除这个动画作品？|Delete this animation?' : remove.kind === 'snippet' ? '删除这段代码片段？|Delete this snippet?' : '删除这条实验记录？|Delete this experiment?')} onClose={() => setRemove(undefined)}>
      <p>{remove.kind === 'deck' ? learning.decks[remove.index]?.name : remove.kind === 'snippet' ? learning.snippets[remove.index]?.name : learning.saved[remove.index]?.name}</p>
      <div className="row"><button className="outline" onClick={() => setRemove(undefined)}>{t('取消|Cancel')}</button>
        <button className="primary" onClick={() => {
          if (remove.kind === 'deck') {
            setLearning({ ...learning, decks: learning.decks.filter((_,i) => i !== remove.index) })
          } else if (remove.kind === 'snippet') {
            setLearning({ ...learning, snippets: learning.snippets.filter((_,i) => i !== remove.index) })
          } else {
            setLearning({ ...learning, saved: learning.saved.filter((_,i) => i !== remove.index) })
          }
          setRemove(undefined)
        }}>{t('确认删除|Delete')}</button></div>
    </Dialog>}
  </>
}
