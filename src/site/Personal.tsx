import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  FlaskConical,
  Maximize2,
  Minimize2,
  Pencil,
  Search,
} from 'lucide-react'
import { courses, topics } from '../algorithms'
import { usePlatform } from '../learning'
import { useText } from '../locale'
import { useRequest } from '../api'
import type { Kind, PublicEntry, Feed, Content } from '../../shared/model'
import { linkFor, titles, routeFor } from './navigation'

const Markdown = lazy(() => import('./Markdown'))
const sections: Kind[] = ['notes', 'articles', 'practice', 'series', 'timeline', 'projects']

export function Loading({ error, retry }: { error?: string; retry: () => void }) {
  const t = useText()
  return error ? (
    <p role="alert">
      {error}{' '}
      <button className="outline" onClick={retry}>
        {t('重试|Retry')}
      </button>
    </p>
  ) : (
    <p aria-busy="true">{t('正在加载…|Loading…')}</p>
  )
}

function Edit({ kind, id }: { kind: Kind; id?: string }) {
  const { owner } = usePlatform()
  const t = useText()
  if (!owner) return null
  return (
    <a className="button outline" href={id ? '#admin/edit/' + id : '#admin/new/' + kind}>
      <Pencil />
      {t(id ? '编辑|Edit' : '新建|New')}
    </a>
  )
}

// A projection of a mathematical surface. Lines are generated locally at every scale.
function Surface() {
  const line = (v: number, transpose = false) =>
    Array.from({ length: 81 }, (_, i) => {
      const [x, y] = transpose ? [v, i / 40 - 1] : [i / 40 - 1, v]
      const z =
        85 * Math.exp(-4 * (x * x + (y + 0.22) ** 2)) -
        41 * Math.exp(-10 * ((x - 0.45) ** 2 + (y - 0.4) ** 2)) +
        30 * Math.sin(x * 3 + y * 1.3)
      return (
        (i ? 'L' : 'M') + (242 + 130 * x + 103 * y).toFixed(1) + ' ' + (161 + 44 * y - 60 * x - z).toFixed(1)
      )
    }).join(' ')
  return (
    <svg className="surface" viewBox="0 0 486 286" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth=".75">
        {[false, true].map((transpose) => (
          <g key={String(transpose)} opacity={transpose ? 0.53 : 0.84}>
            {Array.from({ length: 33 }, (_, i) => (
              <path key={i} d={line(i / 16 - 1, transpose)} />
            ))}
          </g>
        ))}
      </g>
      <path d={line(0.32)} stroke="var(--rust)" strokeWidth="2.6" />
    </svg>
  )
}

function List({ items, timeline = false }: { items: PublicEntry[]; timeline?: boolean }) {
  const t = useText()
  return (
    <div className={timeline ? 'entries narrative' : 'entries'}>
      {items.map((item) => (
        <a href={linkFor(item.id)} key={item.id} className="entry">
          <time>{item.day.replaceAll('-', '.')}</time>
          <div>
            <div className="kicker">
              {item.pinned && <b>{t('置顶|Pinned')}</b>}
              {item.featured && <b>{t('精选|Featured')}</b>}
              {item.archived && <b>{t('已归档|Archived')}</b>}
              {item.category || t(titles[item.kind])}
            </div>
            <h3>{item.title}</h3>
            {item.summary && <p>{item.summary}</p>}
            {!!(item.tags.length || item.stack || item.status) && (
              <small>
                {[item.status, item.stack, ...item.tags.map((s) => '#' + s)].filter(Boolean).join('　')}
              </small>
            )}
          </div>
          {item.cover ? (
            <img alt="" src={item.cover} loading="lazy" referrerPolicy="no-referrer" />
          ) : (
            <ArrowUpRight />
          )}
        </a>
      ))}
    </div>
  )
}

function Homepage({ data }: { data: Feed }) {
  const t = useText()
  const { entries, site } = data
  const profile = entries.find((e) => e.kind === 'about')
  const work = entries.filter((e) => e.kind !== 'about')
  const highlights = work.filter((e) => e.featured || e.pinned).slice(0, 4)
  const recent = work
    .filter((e) => !highlights.includes(e) && !e.archived)
    .sort((a, b) => b.published - a.published)
    .slice(0, 5)
  const heading = profile?.title || site.name
  const intro =
    profile?.summary ||
    site.tagline ||
    t(
      '在这里记录算法学习、代码实践与项目进展。也欢迎打开实验室，亲手试一试每一步是怎样发生的。|A personal journal of algorithms, code and projects, with an interactive lab to explore each step.',
    )
  return (
    <div className="folio">
      <section className="masthead">
        <div>
          <div className="overline">
            <i /> {profile ? site.name : 'ALGORITHM VISUALIZATION LAB'}
          </div>
          <h1>
            {heading}
            <span>.</span>
          </h1>
          <p>{intro}</p>
          {profile?.focus && (
            <p className="focus">
              {t('正在探索|Exploring')}　{profile.focus}
            </p>
          )}
          <div className="row wrap">
            <a href="#notes" className="button primary">
              {t('学习记录|Journal')}
              <ArrowRight />
            </a>
            <a href="#about" className="button">
              {t('关于我|About me')}
              <ArrowUpRight />
            </a>
          </div>
        </div>
        <Surface />
      </section>
      {highlights.length > 0 && (
        <section className="collection">
          <h2>{t('精选与置顶|Highlights')}</h2>
          <List items={highlights} />
        </section>
      )}
      <section className="home-columns">
        <div>
          <div className="section-head">
            <h2>{t(recent.length ? '近期动态|Recent updates' : '学习与实践|Learning & practice')}</h2>
            <a href="#timeline">{t('成长历程|Timeline')} →</a>
          </div>
          {recent.length ? (
            <List items={recent} />
          ) : (
            <div className="quiet">
              {!work.length && <p>{t('暂时还没有公开的记录。|No entries published yet.')}</p>}
              {sections.slice(0, 3).map((k) => (
                <a key={k} href={'#' + routeFor(k)}>
                  {t(titles[k])}
                  <ArrowUpRight />
                </a>
              ))}
            </div>
          )}
        </div>
        <aside className="experiment-link">
          <div className="overline">INTERACTIVE LAB</div>
          <h2>{t('算法可视化实验室|Algorithm lab')}</h2>
          <p>
            {t(
              '编辑一张带权地图，观察 BFS 和 A* 为什么会走出不同的路径。|Edit a weighted map to see why BFS and A* can take different paths.',
            )}
          </p>
          <a href="#lab/astar">
            <FlaskConical />
            {t('进入实验室|Open lab')}
            <ArrowRight />
          </a>
          <a href="#courses">
            <BookOpen />
            {t('浏览全部课程|All lessons')} · {topics.length}
            <ArrowRight />
          </a>
          <a href="#compare">
            {t('同屏对比|Compare searches')}
            <ArrowRight />
          </a>
        </aside>
      </section>
      {sections.map((kind) => {
        const items = work.filter((e) => e.kind === kind && !recent.includes(e) && !highlights.includes(e))
        if (!items.length) return null
        return (
          <section key={kind} className="collection">
            <div className="section-head">
              <h2>{t(titles[kind])}</h2>
              <a href={'#' + routeFor(kind)}>{t('查看全部|View all')} →</a>
            </div>
            <List items={items.slice(0, 3)} timeline={kind === 'timeline'} />
          </section>
        )
      })}
    </div>
  )
}

function Archive({ kind, items }: { kind: Kind; items: PublicEntry[] }) {
  const t = useText()
  const [category, setCategory] = useState('')
  const [tag, setTag] = useState('')
  const [year, setYear] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [byCategory, group] = useState(false)
  const results = useRequest<Feed>(search ? 'public?q=' + encodeURIComponent(search) : null)
  const all = items.filter((e) => e.kind === kind)
  const rows = (search ? (results.value?.entries ?? []) : all).filter(
    (e) =>
      e.kind === kind &&
      (!category || category === e.category) &&
      (!year || e.day.startsWith(year)) &&
      (!tag || e.tags.includes(tag)),
  )
  if (kind !== 'timeline') rows.sort((a, b) => Number(b.pinned) - Number(a.pinned))
  const options = (label: string, values: string[], value: string, set: (s: string) => void) => (
    <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
      <option value="">{label}</option>
      {[...new Set(values.filter(Boolean))].map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  )
  const groups = new Map<string, PublicEntry[]>()
  for (const i of rows) {
    const key = byCategory
      ? i.category || t('未分类|Uncategorized')
      : kind === 'articles' || kind === 'timeline'
        ? i.day.slice(0, 4)
        : ''
    groups.set(key, [...(groups.get(key) ?? []), i])
  }
  return (
    <div className="folio narrow">
      <div className="overline">{titles[kind].split('|')[1]}</div>
      <div className="page-heading">
        <h1>{t(titles[kind])}</h1>
        <Edit kind={kind} />
      </div>
      {!!all.length && (
        <div className="filter-bar">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setSearch(query.trim())
            }}
          >
            <input
              value={query}
              maxLength={120}
              onChange={(e) => {
                setQuery(e.target.value)
                if (!e.target.value) setSearch('')
              }}
              type="search"
              placeholder={t('搜索标题或正文|Title or body')}
            />
            <button aria-label={t('搜索|Search')}>
              <Search />
            </button>
          </form>
          {options(
            t('全部分类|Category'),
            all.map((x) => x.category),
            category,
            setCategory,
          )}
          {options(
            t('全部标签|Tags'),
            all.flatMap((x) => x.tags),
            tag,
            setTag,
          )}
          {options(
            t('年份归档|Year'),
            all.map((x) => x.day.slice(0, 4)),
            year,
            setYear,
          )}
          <button className="outline" aria-pressed={byCategory} onClick={() => group(!byCategory)}>
            {t(byCategory ? '按时间浏览|By date' : '按分类浏览|By category')}
          </button>
        </div>
      )}
      {search && !results.value ? (
        <Loading error={results.error} retry={results.reload} />
      ) : !rows.length ? (
        <p className="quiet">
          {t(all.length ? '没有匹配的记录。|No matches.' : '暂无公开内容。|No entries published yet.')}
        </p>
      ) : (
        [...groups].map(([name, list]) => (
          <section key={name}>
            {name && <h2 className="group-name">{name}</h2>}
            <List items={list} timeline={kind === 'timeline'} />
          </section>
        ))
      )}
    </div>
  )
}

export function Body({ data }: { data: Content }) {
  const t = useText()
  return (
    <>
      {data.cover && <img className="cover" src={data.cover} alt={data.title} referrerPolicy="no-referrer" />}
      {(
        [
          ['focus', '当前方向|Focus'],
          ['interests', '技术兴趣|Interests'],
          ['goals', '发展目标|Goals'],
          ['status', '开发状态|Status'],
          ['stack', '技术栈|Stack'],
        ] as const
      ).map(
        ([k, label]) =>
          data[k] && (
            <p className="attribute" key={k}>
              <b>{t(label)}</b>　{data[k]}
            </p>
          ),
      )}
      <Markdown source={data.body} />
      {(
        [
          ['complexity', '复杂度|Complexity'],
          ['result', '实验结果|Results'],
          ['reflection', '反思与改进|Reflection'],
        ] as const
      ).map(
        ([k, label]) =>
          data[k] && (
            <section key={k}>
              <h2>{t(label)}</h2>
              <Markdown source={data[k]} />
            </section>
          ),
      )}
      <div className="row wrap resources">
        {data.repo && (
          <a href={data.repo} rel="noreferrer">
            GitHub ↗
          </a>
        )}
        {data.demo && (
          <a href={data.demo} rel="noreferrer">
            {t('相关链接|Website')} ↗
          </a>
        )}
        {data.course && (
          <>
            <a href={'#course/' + data.course}>{t(courses[data.course].name)} →</a>
            <a href={'#lab/' + data.course}>{t('打开实验|Open lab')} →</a>
          </>
        )}
      </div>
    </>
  )
}

function Reader({ entry, items }: { entry: PublicEntry; items: PublicEntry[] }) {
  const t = useText()
  const { message } = usePlatform()
  const [reading, focus] = useState(false)
  const [copied, copy] = useState(false)
  const [toc, setToc] = useState<HTMLElement[]>([])
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!root.current) return
    const update = () => setToc([...root.current!.querySelectorAll<HTMLElement>('h1,h2,h3,h4')])
    const observer = new MutationObserver(update)
    observer.observe(root.current, { childList: true, subtree: true })
    update()
    return () => observer.disconnect()
  }, [])
  const siblings = items.filter((e) => e.kind === entry.kind)
  const index = siblings.findIndex((e) => e.id === entry.id)
  const linked = items.filter(
    (e) => e.id !== entry.id && (entry.related.includes(e.id) || e.related.includes(entry.id)),
  )
  const similar = siblings
    .filter(
      (e) =>
        e.id !== entry.id &&
        !linked.includes(e) &&
        ((entry.category && entry.category === e.category) || entry.tags.some((tag) => e.tags.includes(tag))),
    )
    .slice(0, 3)
  const kind = entry.kind
  return (
    <div className={'reader' + (reading ? ' reading' : '')}>
      <article>
        <div className="row between wrap">
          <a href={'#' + routeFor(kind)}>{t(titles[kind])}</a>
          <div className="row">
            <Edit kind={kind} id={entry.id} />
            <button
              className="icon"
              aria-label={t('复制链接|Copy link')}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href)
                  copy(true)
                  message(t('已复制链接|Link copied'))
                } catch {
                  message(t('请从地址栏复制链接|Copy the address from your browser'))
                }
              }}
            >
              {copied ? <Check /> : <Copy />}
            </button>
            <button
              className="icon"
              aria-label={t('阅读模式|Reading mode')}
              aria-pressed={reading}
              onClick={() => focus(!reading)}
            >
              {reading ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
        <h1>{entry.title}</h1>
        <small>
          {[
            entry.day,
            entry.category,
            ...entry.tags.map((v) => '#' + v),
            entry.archived ? t('已归档|Archived') : '',
          ]
            .filter(Boolean)
            .join('　')}
        </small>
        {entry.summary && <p className="abstract">{entry.summary}</p>}
        <div ref={root}>
          <Suspense fallback={<p>…</p>}>
            <Body data={entry} />
          </Suspense>
        </div>
        {!reading && (
          <>
            {index >= 0 && (
              <div className="neighbors">
                {[index + 1, index - 1].map(
                  (n, i) =>
                    siblings[n] && (
                      <a key={n} href={linkFor(siblings[n].id)}>
                        <small>{t(i ? '下一篇|Next' : '上一篇|Previous')}</small>
                        {siblings[n].title}
                      </a>
                    ),
                )}
              </div>
            )}
            {!!linked.length && (
              <>
                <h2>{t('关联内容|Linked entries')}</h2>
                <List items={linked} />
              </>
            )}
            {!!similar.length && (
              <>
                <h2>{t('相关阅读|Related reading')}</h2>
                <List items={similar} />
              </>
            )}
          </>
        )}
      </article>
      {!reading && toc.length > 0 && (
        <aside className="toc">
          <strong>{t('本文目录|Contents')}</strong>
          {toc.map((el, i) => (
            <button
              key={i}
              style={{ paddingLeft: Math.max(+el.tagName[1] - 2, 0) * 14 }}
              onClick={() => el.scrollIntoView()}
            >
              {el.textContent}
            </button>
          ))}
        </aside>
      )}
    </div>
  )
}

export function Personal({ kind, id }: { kind?: Kind; id?: string }) {
  const feed = useRequest<Feed>('public')
  const t = useText()
  const about = kind === 'about'
  const target = about ? feed.value?.entries.find((e) => e.kind === 'about')?.id : id
  const detail = useRequest<PublicEntry>(target ? 'public/' + encodeURIComponent(target) : null)
  useEffect(() => {
    const site = feed.value?.site.name ?? 'AlgoLab'
    const title = detail.value?.title ?? (kind ? t(titles[kind]) : feed.value?.site.tagline)
    document.title = title
      ? title + ' · ' + site
      : site + ' · ' + t('算法可视化微型实验室|Algorithm Visualization Lab')
    return () => {
      document.title = 'AlgoLab · Algorithm Visualization Lab'
    }
  }, [detail.value, feed.value, kind, t])
  if (!feed.value) return <Loading error={feed.error} retry={feed.reload} />
  if (target)
    return detail.value ? (
      <Reader entry={detail.value} items={feed.value.entries} />
    ) : (
      <Loading error={detail.error} retry={detail.reload} />
    )
  if (about)
    return (
      <div className="folio narrow">
        <h1>{t(titles.about)}</h1>
        <p className="quiet">{t('暂未发布个人介绍。|No profile published yet.')}</p>
        <Edit kind="about" />
      </div>
    )
  return kind ? <Archive kind={kind} items={feed.value.entries} /> : <Homepage data={feed.value} />
}
