import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, BookOpen, Languages, Menu, Moon, Sun, X } from 'lucide-react'
import { useRequest } from './api'
import type { Session } from '../shared/model'
import { Personal } from './site/Personal'
import { kindPath, titles } from './site/navigation'
import { courses, groupIds, groups, isGridTopic, topics } from './algorithms'
import type { Topic } from './algorithms'
import { Catalog, Home, Lesson } from './components/Courses'
import { GridLab } from './components/GridLab'
import { Demo } from './components/Demo'
import { Compare } from './components/Compare'
import { Practice } from './components/Practice'
import { Library } from './components/Library'
import { challenges } from './core/challenges'
import { fromFragment } from './core/experiment'
import { Platform, useLearning, usePlatform, exportLearning } from './learning'
import { LocaleContext, translate, useText } from './locale'

const Admin = __PAGES__ ? null : lazy(() => import('./site/Admin'))
const academy = ['learn', 'courses', 'course', 'lab', 'compare', 'practice', 'challenge', 'me']
const courseLinks = [
  ['learn', '学习路线|Paths'],
  ['courses', '算法课程|Courses'],
  ['lab', '实验室|Lab'],
  ['compare', '算法对比|Compare'],
  ['practice', '练习中心|Exercises'],
  ['me', '学习中心|Progress'],
]
function Header({ section }: { section: string }) {
  const { learning, setLearning, owner } = usePlatform()
  const [open, setOpen] = useState(false)
  const { locale, dark } = learning
  const t = useText()
  const links = __PAGES__
    ? courseLinks
    : [
        ['home', '首页|Home'],
        ['notes', titles.notes],
        ['articles', titles.articles],
        ['work', titles.practice],
        ['series', titles.series],
        ['timeline', titles.timeline],
        ['projects', titles.projects],
        ['about', titles.about],
      ]
  useEffect(() => {
    setOpen(false)
  }, [section])
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <a
            href="#home"
            className="brand"
            aria-label="Algorithm Visualization Lab"
            onClick={() => setOpen(false)}
          >
            <svg viewBox="0 0 36 36" width="35" height="35" aria-hidden="true">
              <path
                d="M3 29 17 5 32 29H3L25 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <circle cx="25" cy="16" r="4.2" fill="var(--rust)" />
            </svg>
            AlgoLab
          </a>
          <nav className={open ? 'open' : ''} aria-label={t('主导航|Navigation')}>
            {links.map(([id, label]) => (
              <a
                key={id}
                href={'#' + id}
                onClick={() => setOpen(false)}
                aria-current={
                  section === id || (__PAGES__ && id === 'learn' && section === 'home') ? 'page' : undefined
                }
              >
                {t(label)}
              </a>
            ))}
            {owner && (
              <a href="#admin" onClick={() => setOpen(false)}>
                {t('管理|Admin')}
              </a>
            )}
          </nav>
          <div className="row header-tools">
            {__PAGES__ ? (
              <a
                className="portal main-site"
                href="https://algorithm-visualization-lab.lazy-xiaochen.workers.dev/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('访问个人技术主站（新标签页）|Visit main site (opens in a new tab)')}
                onClick={() => setOpen(false)}
              >
                <span>{t('访问个人技术主站|Visit main site')}</span>
                <span>{t('主站|Main site')}</span>
                <ArrowUpRight aria-hidden="true" />
              </a>
            ) : (
              <a className="portal" href="#courses">
                {t('课程与实验|Lab')}
                <ArrowUpRight />
              </a>
            )}
            <button
              className="icon"
              onClick={() => setLearning({ ...learning, locale: locale === 'zh' ? 'en' : 'zh' })}
              aria-label={t('切换到英文|Switch to Chinese')}
              title={t('切换到英文|Switch to Chinese')}
            >
              <Languages />
            </button>
            <button
              className="icon"
              title={t('切换主题|Switch theme')}
              aria-label={t('切换主题|Switch theme')}
              onClick={() => setLearning({ ...learning, dark: !dark })}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="icon mobile-menu"
              aria-expanded={open}
              aria-label={t('导航菜单|Menu')}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {!__PAGES__ && academy.includes(section) && (
        <nav className="academy">
          {courseLinks.map(([id, label]) => (
            <a key={id} href={'#' + id} aria-current={section === id ? 'page' : undefined}>
              {t(label)}
            </a>
          ))}
        </nav>
      )}
    </>
  )
}

function Lab({ topic, challenge }: { topic: Topic; challenge?: number }) {
  const { navigate } = usePlatform()
  const t = useText()
  return (
    <>
      <div className="page-heading lab-title">
        <div>
          <h1>{t(challenge === undefined ? '可视化实验室|Visualization lab' : '地图挑战|Map challenge')}</h1>
        </div>
        <div className="row wrap">
          {challenge === undefined && (
            <select
              aria-label={t('切换实验|Change experiment')}
              value={topic}
              onChange={(e) => navigate('lab/' + e.target.value)}
            >
              {groupIds.map((group) => (
                <optgroup label={t(groups[group])} key={group}>
                  {topics
                    .filter((id) => courses[id].group === group)
                    .map((id) => (
                      <option key={id} value={id}>
                        {t(courses[id].name)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          )}
          {challenge !== undefined && <a href="#practice/challenge">{t('全部挑战|All challenges')}</a>}
          <a className="button outline" href={'#course/' + topic}>
            <BookOpen />
            {t('学习原理|Lesson')}
          </a>
        </div>
      </div>
      {isGridTopic(topic) ? <GridLab topic={topic} challenge={challenge} /> : <Demo topic={topic} />}
    </>
  )
}

const navigate = (route: string) => {
  location.hash = route
}

function OfflineStatus() {
  const t = useText()
  const [status, setStatus] = useState('pending')
  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      setStatus('unavailable')
      return
    }
    let mounted = true
    const timeout = setTimeout(() => setStatus('unavailable'), 30000)
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        if (mounted) setStatus('ready')
      })
      .catch(() => {
        if (mounted) setStatus('unavailable')
      })
      .finally(() => clearTimeout(timeout))
    return () => {
      mounted = false
      clearTimeout(timeout)
    }
  }, [])
  return (
    <span>
      {t(
        status === 'ready'
          ? '已缓存，可离线学习|Ready for offline study'
          : status === 'pending'
            ? '正在缓存课程…|Caching lessons…'
            : '离线缓存不可用|Offline cache unavailable',
      )}
    </span>
  )
}

export function App() {
  const session = useRequest<Session>(__PAGES__ ? null : 'session')
  if (!__PAGES__ && !session.value && !session.error)
    return (
      <main>
        <p>正在连接…</p>
      </main>
    )
  return <Workspace initial={session.value} offline={session.error} />
}

function Workspace({ initial, offline }: { initial?: Session; offline?: string }) {
  const state = useLearning(initial?.study)
  const { learning, setLearning, experiment, setExperiment, storageError } = state
  const [route, setRoute] = useState(() => location.hash.slice(1) || 'home')
  const [notice, message] = useState('')
  const t = useCallback((phrase: string) => translate(learning.locale, phrase), [learning.locale])
  useEffect(() => {
    function onRoute() {
      const editor = document.querySelector<HTMLElement>('[data-unsaved="true"]')
      if (editor && !confirm('仍有未保存的内容，确认离开编辑器？')) {
        history.replaceState(null, '', '#' + (editor.dataset.route ?? route))
        return
      }
      setRoute(location.hash.slice(1) || 'home')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onRoute)
    return () => window.removeEventListener('hashchange', onRoute)
  }, [route])
  useEffect(() => {
    document.documentElement.lang = learning.locale === 'zh' ? 'zh-CN' : 'en'
    document.documentElement.dataset.theme = learning.dark ? 'dark' : 'light'
  }, [learning.locale, learning.dark])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => message(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])

  const [page, param, value, retry] = route.split('/')
  const topic = topics.find((x) => x === param) ?? experiment.algorithm
  const challenge = page === 'challenge' ? Number(param) : undefined
  useEffect(() => {
    if (page === 'share') {
      let destination = 'home'
      try {
        const next = fromFragment('#' + route)
        if (
          state.owner &&
          !confirm(t('载入分享会替换并同步当前工作地图，继续吗？|Replace and sync the current map?'))
        ) {
          history.replaceState(null, '', '#home')
          setRoute('home')
          return
        }
        setExperiment(next)
        destination = 'lab/' + next.algorithm
        message(t('已载入分享的实验。|Shared experiment loaded.'))
      } catch {
        message(t('分享链接无效。|Invalid experiment link.'))
      }
      history.replaceState(null, '', '#' + destination)
      setRoute(destination)
      return
    }
    if (page !== 'course' && page !== 'lab') return
    if (page === 'course')
      setLearning((prev) => ({
        ...prev,
        recent: [topic, ...prev.recent.filter((id) => id !== topic)],
      }))
    if (isGridTopic(topic))
      setExperiment((prev) => (prev.algorithm === topic ? prev : { ...prev, algorithm: topic }))
  }, [page, route, topic, setLearning, setExperiment, t])

  const section = page === 'course' ? 'courses' : page === 'challenge' ? 'practice' : page
  function content() {
    switch (page) {
      case 'courses':
        return <Catalog filter={param} />
      case 'course':
        return <Lesson key={topic} topic={topic} />
      case 'lab':
        return <Lab key={topic} topic={topic} />
      case 'compare':
        return <Compare challenge={challenges[Number(param)] ? param : undefined} />
      case 'practice':
        return <Practice mode={param} value={value} retry={retry} />
      case 'challenge':
        return challenge !== undefined && challenges[challenge] ? (
          <Lab key={route + experiment.algorithm} topic={experiment.algorithm} challenge={challenge} />
        ) : (
          <Practice mode="challenge" />
        )
      case 'me':
        return <Library section={param} />
      case 'learn':
        return <Home />
      default:
        if (__PAGES__) return <Home />
        if (offline && (page === 'home' || page === 'admin')) return <Home />
        if (Admin && page === 'admin')
          return (
            <Suspense fallback={<p>正在加载…</p>}>
              <Admin key={route} mode={param} value={value} login={initial?.login ?? 'disabled'} />
            </Suspense>
          )
        return <Personal key={route} kind={kindPath(page)} id={page === 'read' ? param : undefined} />
    }
  }
  return (
    <LocaleContext.Provider value={learning.locale}>
      <Platform.Provider value={{ ...state, navigate, message }}>
        <Header section={section} />
        {offline && (
          <div className="sync-line" role="alert">
            {offline} · 当前为本机访客模式 <button onClick={() => location.reload()}>重新连接</button>
          </div>
        )}
        {state.owner && (
          <div className="sync-line" role="status">
            {state.error ? (
              <>
                <span className="danger">{state.error} · 本次更改未确认</span>
                <button onClick={state.retry}>重试</button>
                <button onClick={() => exportLearning(state.study)}>导出本地副本</button>
                <button
                  onClick={() => {
                    if (confirm('放弃未同步的学习更改并载入云端版本？')) location.reload()
                  }}
                >
                  重新载入
                </button>
              </>
            ) : state.dirty ? (
              t('学习数据待同步…|Learning changes pending…')
            ) : state.notice ? (
              <>
                {state.notice}
                <button onClick={() => location.reload()}>重新载入</button>
              </>
            ) : (
              t('学习数据已同步|Learning data saved')
            )}
            <a href="#admin">{t('站长管理|Admin')} ↗</a>
          </div>
        )}
        {storageError && (
          <p className="storage-error" role="alert">
            {t(
              '本地存储不可用或已满，当前更改只在此页面有效。|Local storage is unavailable or full. Changes are temporary.',
            )}
          </p>
        )}
        <main className={section === 'lab' || page === 'challenge' ? 'wide' : undefined}>{content()}</main>
        <footer>
          <span>Algorithm Visualization Lab</span>
          {import.meta.env.PROD && <OfflineStatus />}
          <a href="#me">
            {t(state.owner ? '站长学习中心|My learning' : '学习中心 · 本机记录|Learning · Local records')}
          </a>
        </footer>
        {notice && (
          <div className="toast" role="status">
            {notice}
          </div>
        )}
      </Platform.Provider>
    </LocaleContext.Provider>
  )
}
