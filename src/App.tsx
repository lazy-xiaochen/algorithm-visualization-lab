import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { BarChart3, BookOpen, ClipboardCheck, Code2, FlaskConical, Languages, Menu, Moon, NotebookTabs, Sparkles, Sun, X } from 'lucide-react'
import { courses, groupIds, groups, isGridTopic, topics } from './algorithms'
import type { Topic } from './algorithms'
import { Mark } from './components/Art'
import { Catalog, Home, Lesson } from './components/Courses'
import { GridLab } from './components/GridLab'
import { Demo } from './components/Demo'
import { Compare } from './components/Compare'
import { Practice } from './components/Practice'
import { Library } from './components/Library'
import { challenges } from './core/challenges'
import { fromFragment } from './core/experiment'
import { Platform, useLocalLearning, usePlatform } from './learning'
import { LocaleContext, translate, useText } from './locale'
import { parseSnippetFragment } from './sandbox/share'
import type { SandboxLanguage } from './sandbox/types'
import type { AnimationDeck } from './studio/types'

const DebuggerPage = lazy(() =>
  import('./components/debugger/DebuggerPage').then(mod => ({ default: mod.DebuggerPage })),
)

const StudioPage = lazy(() =>
  import('./components/studio/StudioPage').then(mod => ({ default: mod.StudioPage })),
)

const EmbedPlayer = lazy(() =>
  import('./components/studio/EmbedPlayer').then(mod => ({ default: mod.EmbedPlayer })),
)

const links = [
  ['studio','动画工作室|Studio',Sparkles], ['debugger','代码调试|Debugger',Code2], ['courses','算法课程|Courses',BookOpen], ['lab','实验室|Lab',FlaskConical],
  ['compare','算法对比|Compare',BarChart3], ['practice','练习中心|Practice',ClipboardCheck], ['me','学习中心|My learning',NotebookTabs],
] as const

function Header({ section }: { section: string }) {
  const { learning, setLearning } = usePlatform()
  const [open, setOpen] = useState(false)
  const { locale, dark } = learning
  const t = useText()
  return <header className="header">
    <div className="header-inner">
      <a href="#studio" className="brand" aria-label="Algorithm Visualization Lab" onClick={() => setOpen(false)}><Mark/>AlgoLab</a>
      <nav className={open ? 'open' : ''} aria-label={t('主导航|Main navigation')}>
        {links.map(([id,label,Icon]) => <a key={id} href={'#'+id} aria-current={section === id ? 'page' : undefined} onClick={() => setOpen(false)}>
          <Icon/>{t(label)}
        </a>)}
      </nav>
      <div className="row header-tools">
        <button onClick={() => setLearning({ ...learning, locale:locale === 'zh' ? 'en' : 'zh' })} aria-label={t('切换到英文|Switch to Chinese')}>
          <Languages/>{t('EN|中文')}
        </button>
        <button className="icon" title={t('切换主题|Switch theme')} aria-label={t('切换主题|Switch theme')}
          onClick={() => setLearning({ ...learning, dark:!dark })}>{dark ? <Sun/> : <Moon/>}</button>
        <button className="icon mobile-menu" aria-expanded={open} aria-label={t('导航菜单|Menu')} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
      </div>
    </div>
  </header>
}

function Lab({ topic, challenge }: { topic:Topic; challenge?:number }) {
  const { navigate } = usePlatform()
  const t = useText()
  return <>
    <div className="page-heading lab-title">
      <div><h1>{t(challenge === undefined ? '可视化实验室|Visualization lab' : '地图挑战|Map challenge')}</h1></div>
      <div className="row wrap">
        {challenge === undefined && <select aria-label={t('切换实验|Change experiment')} value={topic} onChange={e => navigate('lab/'+e.target.value)}>
          {groupIds.map(group => <optgroup label={t(groups[group])} key={group}>
            {topics.filter(id => courses[id].group === group).map(id => <option key={id} value={id}>{t(courses[id].name)}</option>)}
          </optgroup>)}
        </select>}
        {challenge !== undefined && <a href="#practice/challenge">{t('全部挑战|All challenges')}</a>}
        <a className="button outline" href={'#course/'+topic}><BookOpen/>{t('学习原理|Lesson')}</a>
      </div>
    </div>
    {isGridTopic(topic) ? <GridLab topic={topic} challenge={challenge}/> : <Demo topic={topic}/>}
  </>
}

const navigate = (route: string) => { location.hash = route }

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
    navigator.serviceWorker.register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => { if (mounted) setStatus('ready') })
      .catch(() => { if (mounted) setStatus('unavailable') })
      .finally(() => clearTimeout(timeout))
    return () => {
      mounted = false
      clearTimeout(timeout)
    }
  }, [])
  return <span>{t(status === 'ready' ? '已缓存，可离线学习|Ready for offline study'
    : status === 'pending' ? '正在缓存课程…|Caching lessons…' : '离线缓存不可用|Offline cache unavailable')}</span>
}

export function App() {
  const state = useLocalLearning()
  const { learning, setLearning, experiment, setExperiment, storageError } = state
  const [route, setRoute] = useState(() => location.hash.slice(1) || 'studio')
  const [notice, message] = useState('')
  const [pendingSnippet, setPendingSnippet] = useState<{ code: string; inputCode: string; name?: string; language?: SandboxLanguage } | null>(null)
  const [snippetNonce, setSnippetNonce] = useState(0)
  const [pendingDeck, setPendingDeck] = useState<AnimationDeck | null>(null)
  const [deckNonce, setDeckNonce] = useState(0)
  const t = useCallback((phrase: string) => translate(learning.locale, phrase), [learning.locale])
  const openSnippet = useCallback((snippet: { code: string; inputCode: string; name?: string; language?: SandboxLanguage }) => {
    setPendingSnippet(snippet)
    setSnippetNonce(n => n + 1)
    navigate('debugger')
  }, [])
  const openDeck = useCallback((deck: AnimationDeck) => {
    setPendingDeck(deck)
    setDeckNonce(n => n + 1)
    navigate('studio')
  }, [])
  useEffect(() => {
    function onRoute() {
      setRoute(location.hash.slice(1) || 'studio')
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange', onRoute)
    return () => window.removeEventListener('hashchange', onRoute)
  }, [])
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
  const topic = topics.find(x => x === param) ?? experiment.algorithm
  const challenge = page === 'challenge' ? Number(param) : undefined
  useEffect(() => {
    if (page === 'share') {
      let destination = 'home'
      try {
        const next = fromFragment('#'+route)
        setExperiment(next)
        destination = 'lab/'+next.algorithm
        message(t('已载入分享的实验。|Shared experiment loaded.'))
      } catch { message(t('分享链接无效。|Invalid experiment link.')) }
      history.replaceState(null,'','#'+destination)
      setRoute(destination)
      return
    }
    if (page === 'share-code') {
      let destination = 'debugger'
      try {
        const snippet = parseSnippetFragment('#'+route)
        setPendingSnippet(snippet)
        setSnippetNonce(n => n + 1)
        message(t('已载入分享的代码片段。|Shared code snippet loaded.'))
      } catch {
        destination = 'home'
        message(t('代码分享链接无效。|Invalid code share link.'))
      }
      history.replaceState(null,'','#'+destination)
      setRoute(destination)
      return
    }
    if (page !== 'course' && page !== 'lab') return
    if (page === 'course') setLearning(prev => ({
      ...prev, recent:[topic, ...prev.recent.filter(id => id !== topic)],
    }))
    if (isGridTopic(topic)) setExperiment(prev => prev.algorithm === topic ? prev : { ...prev, algorithm:topic })
  }, [page, route, topic, setLearning, setExperiment, t])

  const section = page === 'course' ? 'courses' : page === 'challenge' ? 'practice' : page || 'studio'
  function content() {
    switch (page) {
      case 'home': return <Home/>
      case 'debugger': return <Suspense fallback={<div className="panel empty"><p>{t('正在载入代码调试器…|Loading debugger…')}</p></div>}>
        <DebuggerPage key={snippetNonce} templateId={param} initialSnippet={pendingSnippet} onConsumeInitial={() => setPendingSnippet(null)}/>
      </Suspense>
      case 'courses': return <Catalog filter={param}/>
      case 'course': return <Lesson key={topic} topic={topic}/>
      case 'lab': return <Lab key={topic} topic={topic}/>
      case 'compare': return <Compare challenge={challenges[Number(param)] ? param : undefined}/>
      case 'practice': return <Practice mode={param} value={value} retry={retry}/>
      case 'challenge': return challenge !== undefined && challenges[challenge]
        ? <Lab key={route+experiment.algorithm} topic={experiment.algorithm} challenge={challenge}/> : <Practice mode="challenge"/>
      case 'me': return <Library section={param}/>
      default: return <Suspense fallback={<div className="panel empty"><p>{t('正在载入动画工作室…|Loading Studio…')}</p></div>}>
        <StudioPage key={deckNonce} presetId={param} initialDeck={pendingDeck} onConsumeInitial={() => setPendingDeck(null)}/>
      </Suspense>
    }
  }
  if (page === 'embed') {
    return <LocaleContext.Provider value={learning.locale}>
      <Suspense fallback={<div className="embed-shell"><p>{t('正在载入嵌入动画…|Loading embedded animation…')}</p></div>}>
        <EmbedPlayer routeHash={'#' + route} onOpenInStudio={openDeck} />
      </Suspense>
    </LocaleContext.Provider>
  }
  return <LocaleContext.Provider value={learning.locale}>
    <Platform.Provider value={{ ...state, navigate, message, openSnippet, openDeck }}>
      <Header section={section}/>
      {storageError && <p className="storage-error" role="alert">{t('本地存储不可用或已满，当前更改只在此页面有效。|Local storage is unavailable or full. Changes are temporary.')}</p>}
      <main className={section === 'studio' || section === 'lab' || section === 'debugger' || page === 'challenge' ? 'wide' : undefined}>{content()}</main>
      <footer><span>Algorithm Visualization Lab</span>{import.meta.env.PROD && <OfflineStatus/>}
        <span>{t('学习数据保存在此浏览器|Learning data stays in this browser')}</span></footer>
      {notice && <div className="toast" role="status">{notice}</div>}
    </Platform.Provider>
  </LocaleContext.Provider>
}
