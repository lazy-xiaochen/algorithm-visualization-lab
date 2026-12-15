import { useState } from 'react'
import { BookOpen, Trash2 } from 'lucide-react'
import { courses, topics } from '../algorithms'
import { parseExperiment } from '../core/experiment'
import { usePlatform, exportLearning } from '../learning'
import { useText } from '../locale'
import { CourseList } from './Courses'
import { Dialog } from './Dialog'

export function Library({ section = 'recent' }: { section?: string }) {
  const { learning, setLearning, setExperiment, navigate, owner, study } = usePlatform()
  const t = useText()
  const [remove, setRemove] = useState<number>()
  const notes = topics.filter(id => learning.notes[id]?.trim())
  const tabs = [
    ['recent','最近学习|Recent',learning.recent.length],
    ['complete','已完成|Completed',learning.complete.length],
    ['favorites','收藏|Bookmarks',learning.favorites.length],
    ['mistakes','错题本|Mistakes',learning.mistakes.length],
    ['notes','学习笔记|Notes',notes.length],
    ['saved','实验记录|Saved labs',learning.saved.length],
  ] as const
  const count = tabs.find(([id]) => id === section)?.[2] ?? 0
  return <>
    <div className="page-heading"><div><h1>{t('学习中心|My learning')}</h1>
      <p>{t(owner?'站长学习记录 · 保存状态见页顶|Owner records · Check sync status above':'记录保存在当前浏览器。清除网站数据会移除这些记录。|Records live in this browser. Clearing site data removes them.')}</p></div>
      <button className="outline" onClick={()=>exportLearning(study)}>{t('导出学习数据|Export learning data')}</button>
      <span className="tag">{learning.complete.length} / {topics.length} {t('节已完成|lessons completed')}</span>
    </div>
    <nav className="filters">{tabs.map(([id,title,n]) => <a key={id} className={section === id ? 'selected' : ''} href={'#me/'+id}>{t(title)} · {n}</a>)}</nav>
    {!count ? <div className="panel empty"><BookOpen/><h2>{t('这里还没有记录|Nothing here yet')}</h2>
      <a href={section === 'saved' ? '#lab' : section === 'mistakes' ? '#practice' : '#courses'}>{t(section === 'saved' ? '进入实验室|Open lab' : section === 'mistakes' ? '做一道练习|Try a question' : '浏览课程|Browse courses')}</a></div> :
      (section === 'recent' || section === 'complete' || section === 'favorites') && <CourseList ids={learning[section]}/>}
    {section === 'notes' && <div className="course-list">{notes.map(id => <article className="panel prose" key={id}>
      <h3><a href={'#course/'+id}>{t(courses[id].name)}</a></h3>
      <p className="note-text">{learning.notes[id]}</p>
    </article>)}</div>}
    {section === 'mistakes' && learning.mistakes.map(item => {
      const [type, id, step] = item.split('/')
      const topic = topics.find(x => x === id)
      return topic && <article key={item} className="panel list-row">
        <div><h3>{t(courses[topic].name)}</h3><p>{t(type === 'quiz' ? courses[topic].question : '预测下一个访问点|Predict the next visit')}
          {step && ' · '+t('第 '+(Number(step)+1)+' 次访问|Visit '+(Number(step)+1))}</p></div>
        <a href={'#practice/'+item} className="button outline">{t('重新练习|Retry')}</a></article>
    })}
    {section === 'saved' && learning.saved.map((item, index) => <article key={item.time} className="panel list-row">
      <div><h3>{item.name}</h3><small>{t(courses[item.data.algorithm].name)} · {item.data.rows} × {item.data.cols} · {new Date(item.time).toLocaleString(learning.locale)}</small></div>
      <div className="row"><button className="outline" onClick={() => {
        const experiment = parseExperiment(item.data)
        setExperiment(experiment)
        navigate('lab/'+experiment.algorithm)
      }}>{t('载入|Load')}</button>
      <button className="icon" aria-label={t('删除记录|Delete record')} onClick={() => setRemove(index)}><Trash2/></button></div>
    </article>)}
    {remove !== undefined && <Dialog title={t('删除这条实验记录？|Delete this experiment?')} onClose={() => setRemove(undefined)}>
      <p>{learning.saved[remove]?.name}</p>
      <div className="row"><button className="outline" onClick={() => setRemove(undefined)}>{t('取消|Cancel')}</button>
        <button className="primary" onClick={() => {
          setLearning({ ...learning, saved: learning.saved.filter((_,i) => i !== remove) })
          setRemove(undefined)
        }}>{t('确认删除|Delete')}</button></div>
    </Dialog>}
  </>
}
