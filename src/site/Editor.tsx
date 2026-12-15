import { Suspense, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { ArrowLeft, Bold, Code, Eye, Heading2, Link, Save } from 'lucide-react'
import { contentSchema, emptyContent } from '../../shared/model'
import type { Content, Entry, IndexItem, Kind } from '../../shared/model'
import { topics, courses } from '../algorithms'
import { usePlatform } from '../learning'
import { downloadJson } from '../core/experiment'
import { request, useUnloadWarning } from '../api'
import { Body } from './Personal'
import { linkFor, titles } from './navigation'
import { useText } from '../locale'

type Action = 'publish' | 'draft' | 'withdraw'
type TextKey = Exclude<keyof Content, 'tags' | 'related' | 'archived' | 'pinned' | 'featured' | 'course'>
type Props = { entry?: Entry; kind: Kind; items: IndexItem[] }
const recoveryKey = 'algolab-pending-editor'
function recovery() {
  try {
    const raw = JSON.parse(sessionStorage.getItem(recoveryKey) ?? 'null')
    if (raw && contentSchema.safeParse(raw.content).success)
      return raw as { id: string; kind: Kind; content: Content }
  } catch {
    /* session storage can be disabled */
  }
}
export function Editor({ entry, kind, items }: Props) {
  const t = useText()
  const { message } = usePlatform()
  const [id] = useState(() => entry?.id ?? (kind === 'about' ? 'about' : crypto.randomUUID()))
  const [version, setVersion] = useState(entry?.version ?? null)
  const [live, setLive] = useState(!!entry?.live)
  const [data, set] = useState(entry?.draft ?? entry?.live ?? emptyContent)
  const [saved, setSaved] = useState(data)
  const [tags, setTags] = useState(data.tags.join(', '))
  const [pending, setPending] = useState(recovery)
  const [busy, working] = useState(false)
  const [error, fail] = useState('')
  const [status, report] = useState(entry?.draft ? '已载入草稿' : entry ? '已载入公开版本' : '尚未保存')
  const [preview, show] = useState(false)
  const editor = useRef<HTMLTextAreaElement>(null)
  const changed = data !== saved
  useUnloadWarning(changed || busy)
  function update(patch: Partial<Content>) {
    set((prev) => ({ ...prev, ...patch }))
    fail('')
  }
  function replace(next: Content) {
    setTags(next.tags.join(', '))
    set(next)
    fail('')
    setPending(undefined)
  }
  useEffect(() => {
    if (!changed) return
    try {
      sessionStorage.setItem(recoveryKey, JSON.stringify({ id, kind, content: data }))
    } catch {
      /* unload guard remains */
    }
  }, [data, changed, id, kind])
  async function submit(action: Action, duplicate = false) {
    if (busy) return
    const validation = contentSchema.safeParse(data)
    if (!validation.success) {
      fail('请检查 ' + validation.error.issues[0].path.join('.') + ' 字段的长度、网址或日期')
      return
    }
    if (action === 'publish' && !data.title.trim()) {
      fail('发布前请填写标题')
      return
    }
    if (action === 'publish' && live && !confirm('用当前内容更新公开版本？')) return
    if (action === 'withdraw' && !confirm('撤下公开版本并保留当前草稿？')) return
    if (duplicate && !confirm('另存为独立草稿，并保留原记录？')) return
    const target = duplicate ? crypto.randomUUID() : id
    working(true)
    fail('')
    try {
      const r = await request<{ version: string; updated: number }>('admin/entries/' + target, 'PUT', {
        kind,
        version: duplicate ? null : version,
        action,
        content: data,
      })
      if (duplicate) {
        setSaved(data)
        setTimeout(() => {
          location.hash = 'admin/edit/' + target
        }, 30)
        return
      }
      if (!version) history.replaceState(null, '', '#admin/edit/' + id)
      setSaved(data)
      setVersion(r.version)
      if (action !== 'draft') setLive(action === 'publish')
      report(
        (action === 'publish' ? '发布成功' : '草稿已保存') + ' · ' + new Date(r.updated).toLocaleTimeString(),
      )
      if (action === 'publish') message('已发布至公开页面')
      try {
        const last = recovery()
        if (last?.id === id && JSON.stringify(last.content) === JSON.stringify(data))
          sessionStorage.removeItem(recoveryKey)
      } catch {
        /* optional draft */
      }
    } catch (e) {
      fail((e as Error).message)
    } finally {
      working(false)
    }
  }
  useEffect(() => {
    if (!changed || busy || error) return
    const timer = setTimeout(() => void submit('draft'), 1800)
    return () => clearTimeout(timer)
  }, [data, busy, changed, error, version])
  useEffect(() => {
    const retry = () => {
      if (changed) fail('')
    }
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [changed])
  function field(key: TextKey, label: string, max: number, area = false, placeholder = '') {
    const props = {
      value: data[key],
      maxLength: max,
      placeholder,
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update({ [key]: e.target.value }),
    }
    return (
      <label>
        {label}
        {area ? <textarea {...props} /> : <input {...props} type={key === 'day' ? 'date' : 'text'} />}
      </label>
    )
  }
  function insert(before: string, after = '') {
    const el = editor.current!
    const { selectionStart: a, selectionEnd: b, value } = el
    update({ body: value.slice(0, a) + before + value.slice(a, b) + after + value.slice(b) })
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(a + before.length, b + before.length)
    })
  }
  const related = items.filter((item) => !item.deleted && item.id !== id)
  const cached = pending && pending.kind === kind && (!entry || pending.id === id)
  const safe = (url: string) => (/^https?:\/\//i.test(url) ? url : '')
  return (
    <div
      className="editor"
      data-unsaved={changed || busy}
      data-route={version ? 'admin/edit/' + id : undefined}
    >
      <div className="editor-actions row between wrap">
        <a href="#admin">
          <ArrowLeft />
          {t(titles[kind])}
        </a>
        <span role="status">{busy ? '正在提交…' : changed ? '有未保存的更改' : status}</span>
        <div className="row wrap">
          {live && (
            <>
              <a href={linkFor(id)}>查看</a>
              <button disabled={busy} onClick={() => submit('withdraw')}>
                撤下
              </button>
            </>
          )}
          <button className="outline" disabled={busy || !changed} onClick={() => submit('draft')}>
            <Save />
            保存草稿
          </button>
          <button disabled={busy || !data.title.trim()} className="primary" onClick={() => submit('publish')}>
            {live ? '更新发布' : '发布'}
          </button>
        </div>
      </div>
      {error && (
        <div role="alert">
          {error}
          <button onClick={() => submit('draft')}>重试保存草稿</button>
          <button onClick={() => downloadJson('backup-draft.json', data)}>下载副本</button>
          <button
            onClick={() => {
              if (confirm('确认已保留副本并重新载入数据库版本？')) location.reload()
            }}
          >
            重新载入
          </button>
          {kind !== 'about' && <button onClick={() => submit('draft', true)}>另存为新草稿</button>}
        </div>
      )}
      {cached && (
        <div className="row wrap">
          本标签页有未提交的副本 · {pending.content.title}
          <button
            onClick={() => {
              if (confirm('用本地副本替换编辑区并自动保存为草稿？')) replace(pending.content)
            }}
          >
            恢复到编辑区
          </button>
          <button onClick={() => setPending(undefined)}>忽略</button>
        </div>
      )}
      <input
        aria-label="标题"
        className="writing-title"
        placeholder={kind === 'about' ? '公开昵称或介绍标题' : '标题'}
        maxLength={180}
        value={data.title}
        onChange={(e) => update({ title: e.target.value })}
      />
      <div className="writing-tools row wrap">
        <button className="icon" title="二级标题" onClick={() => insert('\n## ')}>
          <Heading2 />
        </button>
        <button className="icon" title="粗体" onClick={() => insert('**', '**')}>
          <Bold />
        </button>
        <button className="icon" title="代码块" onClick={() => insert('\n```python\n', '\n```\n')}>
          <Code />
        </button>
        <button className="icon" title="链接" onClick={() => insert('[', '](https://)')}>
          <Link />
        </button>
        <button title="公式" onClick={() => insert('$', '$')}>
          ∑
        </button>
        <button aria-pressed={preview} onClick={() => show(!preview)}>
          <Eye />
          实时预览
        </button>
        <small>{data.body.length} 字符</small>
      </div>
      <div className={preview ? 'writing split' : 'writing'}>
        <textarea
          ref={editor}
          aria-label="Markdown 正文"
          value={data.body}
          maxLength={100000}
          placeholder="写下思路、代码和推导。支持 Markdown、表格与 LaTeX 公式。"
          onChange={(e) => update({ body: e.target.value })}
        />
        {preview && (
          <div className="preview">
            <h1>{data.title}</h1>
            <p>{data.summary}</p>
            <Suspense fallback={<p>正在排版…</p>}>
              <Body
                data={{ ...data, repo: safe(data.repo), demo: safe(data.demo), cover: safe(data.cover) }}
              />
            </Suspense>
          </div>
        )}
      </div>
      <div className="fields">
        {field('summary', kind === 'about' ? '首页个人简介' : '摘要', 600, true)}
        <div className="form-stack">
          {field('day', '记录日期', 10)}
          {kind !== 'about' && field('category', '分类', 60)}
          {kind !== 'about' && (
            <label>
              标签
              <input
                value={tags}
                placeholder="逗号分隔"
                onChange={(e) => {
                  setTags(e.target.value)
                  update({
                    tags: [
                      ...new Set(
                        e.target.value
                          .split(/[,，]/)
                          .map((x) => x.trim())
                          .filter(Boolean),
                      ),
                    ],
                  })
                }}
              />
            </label>
          )}
        </div>
        {kind === 'about' && (
          <>
            {field('focus', '当前学习方向', 240)}
            {field('interests', '技术兴趣', 240)}
            {field('goals', '发展目标', 400, true)}
          </>
        )}
        {kind === 'projects' && (
          <>
            {field('cover', '项目封面 · HTTPS 图片地址', 2048)}
            {field('stack', '技术栈', 200)}
            {field('status', '开发状态', 80)}
          </>
        )}
        {kind === 'practice' && (
          <>
            {field('complexity', '时间与空间复杂度', 200)}
            {field('result', '实验结果', 1500, true)}
            {field('reflection', '错误与改进', 3000, true)}
          </>
        )}
        {field('repo', 'GitHub 链接', 2048)}
        {field('demo', kind === 'projects' ? '在线体验' : '公开链接 / 题目地址', 2048)}
        {kind !== 'about' && (
          <label>
            关联课程和实验
            <select
              value={data.course}
              onChange={(e) => update({ course: e.target.value as Content['course'] })}
            >
              <option value="">无</option>
              {topics.map((id) => (
                <option key={id} value={id}>
                  {t(courses[id].name)}
                </option>
              ))}
            </select>
          </label>
        )}
        {kind !== 'about' && (
          <div className="row wrap">
            {(['pinned', 'featured', 'archived'] as const).map((key, i) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={data[key]}
                  onChange={(e) => update({ [key]: e.target.checked })}
                />
                {['置顶', '首页精选', '标为归档'][i]}
              </label>
            ))}
          </div>
        )}
      </div>
      {!!related.length && (
        <details>
          <summary>关联专题、文章和其他记录 · {data.related.length}</summary>
          <div className="relation-list">
            {related.map((item) => (
              <label key={item.id}>
                <input
                  type="checkbox"
                  checked={data.related.includes(item.id)}
                  onChange={(e) =>
                    update({
                      related: e.target.checked
                        ? [...data.related, item.id]
                        : data.related.filter((x) => x !== item.id),
                    })
                  }
                />
                {t(titles[item.kind])} · {item.title || '无标题'} {!item.published && '（未公开）'}
              </label>
            ))}
          </div>
        </details>
      )}
      {entry && (
        <small>
          创建于 {new Date(entry.created).toLocaleString()} · 打开时版本更新于{' '}
          {new Date(entry.updated).toLocaleString()}
        </small>
      )}
    </div>
  )
}
