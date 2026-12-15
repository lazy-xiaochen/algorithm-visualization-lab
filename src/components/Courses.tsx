import { useState } from 'react'
import { Bookmark, BookOpen, Check, CheckCircle2, CircleDashed, FlaskConical, GraduationCap, Search } from 'lucide-react'
import { applications, courses, groups, groupIds, isGridTopic, shortNames, topics } from '../algorithms'
import type { Group, Topic } from '../algorithms'
import { useText } from '../locale'
import { toggleItem, usePlatform } from '../learning'
import { HeroMap, palette, TopicArt } from './Art'
import { Demo } from './Demo'
import { GridLab } from './GridLab'
import { Quiz } from './Practice'

const inGroup = (group: Group) => topics.filter(id => courses[id].group === group)

export function Home() {
  const { learning, navigate } = usePlatform()
  const { complete, recent, solved, saved } = learning
  const t = useText()
  const topic = recent.find(id => !complete.includes(id)) ?? topics.find(id => !complete.includes(id)) ?? 'bfs'
  const course = courses[topic]
  const percentage = Math.round(complete.length / topics.length * 100)
  return <>
    <div className="welcome">
      <section className="hero">
        <HeroMap />
        <div className="hero-copy">
          <div className="eyebrow"><BookOpen />{recent.includes(topic) ? t('继续学习|Continue learning') : t('推荐课程|Recommended lesson')}<span>·</span>{t(groups[course.group])}</div>
          <h1>{t(course.name)}{isGridTopic(topic) && topic !== 'dijkstra' && topic !== 'astar' && <em>{shortNames[topic]}</em>}</h1>
          <p>{t(course.idea)}</p>
          <div className="row wrap">
            <button className="hero-primary" onClick={() => navigate('course/'+topic)}><GraduationCap />{recent.includes(topic) ? t('继续学习|Continue') : t('开始学习|Start learning')}</button>
            <button className="hero-alt" onClick={() => navigate('lab/'+topic)}><FlaskConical />{t('进入实验室|Open lab')}</button>
          </div>
        </div>
      </section>
      <section className="panel overview">
        <div className="row between"><h2>{t('学习概览|Your progress')}</h2><a href="#me">{t('查看记录|History')}</a></div>
        <div className="ring-row">
          <div className="ring" style={{background: `conic-gradient(var(--accent) ${percentage}%, var(--line) 0)`}}><b>{percentage}%</b></div>
          <div><strong>{complete.length} <span>/ {topics.length}</span></strong><p>{t('已完成课程|Lessons completed')}</p></div>
        </div>
        <div className="overview-foot">
          <a href="#practice"><strong>{solved.length}</strong>{t('通过练习|Solved')}</a>
          <a href="#me/favorites"><strong>{learning.favorites.length}</strong>{t('收藏课程|Bookmarks')}</a>
          <a href="#me/saved"><strong>{saved.length}</strong>{t('保存实验|Saved labs')}</a>
        </div>
      </section>
    </div>
    <div className="section-head"><div><h2>{t('学习路线|Learning paths')}</h2><p>{t('从基础遍历到复杂问题求解，按主题选择课程。|Choose a topic, from traversal basics to problem solving.')}</p></div>
      <a href="#courses">{t('全部课程|All lessons')} · {topics.length}</a></div>
    <div className="tracks">
      {groupIds.map(group => {
        const ids = inGroup(group)
        const done = ids.filter(id => complete.includes(id)).length
        return <a href={'#courses/'+group} className="panel track" key={group}>
          <div className="row between"><div><h3>{t(groups[group])}</h3><small>{ids.length} {t('节课程|lessons')}</small></div><TopicArt group={group}/></div>
          <div className="row"><progress style={{accentColor:palette[group]}} value={done} max={ids.length}/><small>{done}/{ids.length}</small></div>
        </a>
      })}
    </div>
    {recent.length > 0 && <><div className="section-head"><h2>{t('最近学习|Recently viewed')}</h2></div><CourseList ids={recent.slice(0,3)}/></>}
  </>
}

export function Favorite({ topic }: { topic: Topic }) {
  const { learning, setLearning } = usePlatform()
  const t = useText()
  const active = learning.favorites.includes(topic)
  const label = t(active ? '取消收藏|Remove bookmark' : '收藏课程|Bookmark lesson')
  return <button className="icon" aria-label={label} title={label} aria-pressed={active}
    onClick={() => setLearning({ ...learning, favorites: toggleItem(learning.favorites, topic) })}>
    <Bookmark fill={active ? 'currentColor' : 'none'}/>
  </button>
}

export function CourseList({ ids }: { ids: Topic[] }) {
  const { learning } = usePlatform()
  const t = useText()
  return <div className="course-list">
    {ids.map(topic => {
      const course = courses[topic]
      return <div key={topic} className="panel course-tile">
        <div className="row between"><span className="category"><span style={{background:palette[course.group]}}/>{t(groups[course.group])}</span><Favorite topic={topic}/></div>
        <a href={'#course/'+topic}><h3>{t(course.name)}</h3><p>{t(course.idea)}</p></a>
        <div className="row between">
          {learning.complete.includes(topic) ? <span className="tag"><CheckCircle2 />{t('已完成|Completed')}</span> :
            <a href={'#course/'+topic}>{t('学习课程|Read lesson')}</a>}
          <a href={'#lab/'+topic}><FlaskConical />{t('实验|Try it')}</a>
        </div>
      </div>
    })}
  </div>
}

export function Catalog({ filter }: { filter?: string }) {
  const t = useText()
  const [query, setQuery] = useState('')
  const selected = groupIds.find(group => group === filter)
  const results = topics.filter(id => (!selected || courses[id].group === selected)
    && (courses[id].name + ' ' + id + (isGridTopic(id) ? ' ' + shortNames[id] : '')).toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <div className="page-heading">
      <div><h1>{t('算法课程|Courses')}</h1><p>{t('阅读原理，在可视化实验中验证，再试着回答问题。|Study the idea, test it in the lab, then check your understanding.')}</p></div>
      <label className="search-field"><Search /><input placeholder={t('搜索算法或数据结构|Search lessons')} value={query} onChange={e => setQuery(e.target.value)}/></label>
    </div>
    <nav className="filters">
      <a className={!selected ? 'selected' : ''} href="#courses">{t('全部|All')} {topics.length}</a>
      {groupIds.map(id => <a key={id} href={'#courses/'+id} className={id === selected ? 'selected' : ''}>{t(groups[id])}</a>)}
    </nav>
    {results.length ? <CourseList ids={results}/> : <p className="empty">{t('没有匹配的课程，试试其他关键词。|No matches. Try another search.')}</p>}
  </>
}

export function Lesson({ topic }: { topic: Topic }) {
  const t = useText()
  const { learning, setLearning, navigate, owner } = usePlatform()
  const course = courses[topic]
  const done = learning.complete.includes(topic)
  const next = topics[topics.indexOf(topic)+1]
  const single = course.group === 'structure'
  return <>
    <div className="breadcrumb"><a href="#courses">{t('课程|Courses')}</a> / <a href={'#courses/'+course.group}>{t(groups[course.group])}</a></div>
    <div className="page-heading">
      <h1>{t(course.name)}</h1>
      <div className="row"><Favorite topic={topic}/><button className="primary" onClick={() => navigate('lab/'+topic)}><FlaskConical />{t('打开实验室|Open lab')}</button></div>
    </div>
    <div className="lesson-intro">
      <article className="panel prose">
        <h2>{t('思考问题|Start with a question')}</h2><p>{t(course.question)}</p>
        <h2>{t('核心原理|How it works')}</h2><p>{t(course.idea)}</p>
        <h2>{t('应用场景|When to use it')}</h2><p>{t(applications[topic])}</p>
        <h2>{t('容易忽略的细节|Watch out')}</h2><p>{t(course.pitfall)}</p>
      </article>
      <aside className="panel prose">
        <h2>{t('复杂度|Complexity')}</h2>
        <div className="complexity"><span>{single ? t('单次操作|Per operation') : t('时间上界|Time bound')}<b>O({course.time})</b></span><span>{single ? t('存储|Storage') : t('辅助空间|Extra space')}<b>O({course.space})</b></span></div>
        <small>{t('V 为顶点数，E 为边数，n、m 为输入规模，h 为树高，C 为容量。复杂度不含动画记录。|V vertices, E edges, n and m input sizes, h height, C capacity. Excludes animation storage.')}</small>
        <h2>{t('动手试试|Try this')}</h2><p>{t(course.experiment)}</p>
      </aside>
    </div>
    <div className="section-head"><h2>{t('交互演示|Interactive walkthrough')}</h2></div>
    {isGridTopic(topic) ? <GridLab topic={topic} embedded /> : <Demo topic={topic}/>}
    <div className="lesson-intro lower">
      <Quiz topic={topic}/>
      <div className="panel prose">
        <h2>{t('我的笔记|My notes')}</h2>
        <textarea maxLength={5000} aria-label={t('我的笔记|My notes')} placeholder={t('记下你的发现…|Write down an observation…')} value={learning.notes[topic] ?? ''}
          onChange={e => setLearning({...learning, notes:{ ...learning.notes, [topic]:e.target.value }})}/>
        <small>{t(owner?'自动提交，保存状态见页顶。|Check sync status at the top.':'自动保存在当前浏览器。|Automatically saved in this browser.')}</small>
      </div>
    </div>
    <div className="lesson-footer row wrap">
      <button className={done ? 'outline' : 'primary'} onClick={() => setLearning({ ...learning, complete:toggleItem(learning.complete, topic) })}>
        {done ? <Check/> : <CircleDashed/>}{t(done ? '已完成 · 撤销|Completed · Undo' : '标记为已学完|Mark complete')}
      </button>
      {next && <a href={'#course/'+next}>{t('下一课|Next')} · {t(courses[next].name)}</a>}
    </div>
    <div className="section-head"><h2>{t('相关课程|Related lessons')}</h2></div>
    <CourseList ids={inGroup(course.group).filter(id=>id!==topic).slice(0,3)}/>
  </>
}
