import { useState } from 'react'
import { Plus, Trash2, Undo2 } from 'lucide-react'
import { request, useRequest } from '../api'
import { usePlatform } from '../learning'
import { useText } from '../locale'
import { kinds } from '../../shared/model'
import { loginErrors, type LoginFailure } from '../../shared/login'
import type { Dashboard, Entry, IndexItem, Login } from '../../shared/model'
import { Loading } from './Personal'
import { titles, linkFor } from './navigation'
import { Editor } from './Editor'
import { Transfer } from './Transfer'

function LoginPanel({ login, denied }: { login: Login; denied?: string }) {
  const [key, set] = useState('')
  const [error, fail] = useState(() => {
    if (!denied) return ''
    return Object.hasOwn(loginErrors, denied)
      ? loginErrors[denied as LoginFailure]
      : '授权失败，请重新登录。'
  })
  return (
    <div className="login form-stack">
      <div className="overline">EDITOR</div>
      <h1>站长登录</h1>
      {login === 'github' ? (
        <a className="button primary" href="/api/auth/github">
          通过 GitHub 登录
        </a>
      ) : login === 'local' ? (
        <form
          className="form-stack"
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              await request('local', 'POST', { key })
              location.reload()
            } catch (e) {
              fail((e as Error).message)
            }
          }}
        >
          <label>
            本地开发密钥
            <input
              required
              type="password"
              value={key}
              onChange={(e) => set(e.target.value)}
              autoComplete="off"
            />
          </label>
          <button className="primary">本地登录</button>
        </form>
      ) : (
        <p>站长登录未配置或服务不可用。</p>
      )}
      {error && <p role="alert">{error}</p>}
      <a href="#home">返回首页</a>
    </div>
  )
}

function Desk({ index }: { index: Dashboard }) {
  const { dirty } = usePlatform()
  const t = useText()
  const [category, filter] = useState('')
  const [query, search] = useState('')
  const [site, change] = useState(index.site)
  const [trash, toggle] = useState(false)
  const [error, fail] = useState('')
  const [busy, working] = useState(false)
  const all = index.entries
  const matches = all.filter(
    (i) =>
      i.deleted === trash &&
      (!category || i.kind === category) &&
      i.title.toLowerCase().includes(query.toLowerCase()),
  )
  const about = all.find((i) => i.id === 'about')
  async function apply(path: string, method: string, data: unknown) {
    working(true)
    try {
      await request(path, method, data)
      location.reload()
    } catch (e) {
      fail((e as Error).message)
      working(false)
    }
  }
  function remove(item: IndexItem) {
    if (!confirm(item.deleted ? '恢复这条内容及之前的公开状态？' : '移入回收站并从公开页面移除？')) return
    void apply('admin/entries/' + item.id + (trash ? '/recover' : ''), trash ? 'POST' : 'DELETE', {
      version: item.version,
    })
  }
  return (
    <div className="desk folio">
      <div className="page-heading">
        <h1>站长工作台</h1>
        <div className="row wrap">
          <a href="#me">课程进度与笔记</a>
          <button
            className="outline"
            disabled={busy || dirty}
            onClick={async () => {
              try {
                await request('logout', 'POST', {})
                try {
                  sessionStorage.removeItem('algolab-pending-editor')
                } catch {
                  /* storage disabled */
                }
                history.replaceState(null, '', '/')
                location.reload()
              } catch (e) {
                fail((e as Error).message)
              }
            }}
          >
            注销
          </button>
        </div>
      </div>
      <div className="creation">
        {kinds.map((k) =>
          k === 'about' && about ? (
            about.deleted ? (
              <button
                key={k}
                onClick={() => {
                  toggle(true)
                  filter('about')
                  search('')
                }}
              >
                从回收站恢复简介
              </button>
            ) : (
              <a key={k} href="#admin/edit/about">
                编辑个人简介
              </a>
            )
          ) : (
            <a className="button outline" key={k} href={'#admin/new/' + k}>
              <Plus />
              {t(titles[k])}
            </a>
          ),
        )}
      </div>
      <p>勾选置顶或首页精选并发布，可调整首页展示。已公开内容的自动草稿仅自己可见。</p>
      {error && <p role="alert">{error}</p>}
      <div className="filter-bar">
        <input
          placeholder="按标题查找"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select value={category} aria-label="内容类型" onChange={(e) => filter(e.target.value)}>
          <option value="">全部类型</option>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {t(titles[k])}
            </option>
          ))}
        </select>
        <button aria-pressed={trash} onClick={() => toggle(!trash)}>
          <Trash2 />
          {trash ? '返回列表' : '回收站'}
        </button>
      </div>
      {!matches.length && <p className="quiet">暂无匹配内容</p>}
      {matches.map((i) => (
        <div key={i.id} className="manage-line">
          <small>
            {t(titles[i.kind])} · {new Date(i.updated).toLocaleDateString()}
          </small>
          <strong>{i.title || '无标题'}</strong>
          <small>{i.published ? (i.draft ? '已公开 · 有新草稿' : '已公开') : '私人草稿'}</small>
          <div className="row">
            {!trash && (
              <>
                {i.published && <a href={linkFor(i.id)}>查看</a>}
                <a href={'#admin/edit/' + i.id}>编辑</a>
              </>
            )}
            <button
              className="icon"
              disabled={busy || dirty}
              aria-label={trash ? '恢复' : '删除'}
              onClick={() => remove(i)}
            >
              {trash ? <Undo2 /> : <Trash2 />}
            </button>
          </div>
        </div>
      ))}
      <div className="admin-bottom">
        <section className="form-stack">
          <h2>站点设置</h2>
          <label>
            站点名称
            <input
              value={site.name}
              maxLength={36}
              onChange={(e) => change({ ...site, name: e.target.value })}
            />
          </label>
          <label>
            首页说明
            <textarea
              maxLength={200}
              value={site.tagline}
              onChange={(e) => change({ ...site, tagline: e.target.value })}
            />
          </label>
          <button
            className="outline"
            disabled={busy || dirty || !site.name.trim() || site === index.site}
            onClick={() => {
              if (confirm('更新首页公开配置？'))
                void apply('admin/site', 'PUT', { site, revision: index.revision })
            }}
          >
            保存设置
          </button>
        </section>
        <Transfer revision={index.revision} />
      </div>
    </div>
  )
}

export default function Admin({ mode, value, login }: { mode?: string; value?: string; login: Login }) {
  const { owner } = usePlatform()
  const desk = useRequest<Dashboard>(owner ? 'admin/index' : null)
  const editing = mode === 'edit' && value
  const row = useRequest<Entry>(owner && editing ? 'admin/entries/' + encodeURIComponent(value) : null)
  if (!owner) return <LoginPanel login={login} denied={mode === 'denied' ? value || 'unknown' : undefined} />
  if (!desk.value) return <Loading error={desk.error} retry={desk.reload} />
  if (editing && !row.value) return <Loading error={row.error} retry={row.reload} />
  const kind = row.value?.kind ?? (mode === 'new' ? kinds.find((k) => k === value) : undefined)
  if (
    row.value?.deleted ||
    (!row.value && kind === 'about' && desk.value.entries.some((e) => e.id === 'about'))
  )
    return <a href="#admin">请返回工作台，编辑或恢复现有内容。</a>
  return kind ? (
    <Editor kind={kind} entry={row.value} items={desk.value.entries} />
  ) : (
    <Desk index={desk.value} />
  )
}
