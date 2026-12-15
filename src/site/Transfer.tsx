import { useState } from 'react'
import { backupSchema, legacySchema, studySchema } from '../../shared/model'
import type { Backup, Study } from '../../shared/model'
import { mergeStudy } from '../../shared/merge'
import { request } from '../api'
import { downloadJson } from '../core/experiment'
import { exportLearning, usePlatform } from '../learning'

type Source = { data: Backup; revision: string }
async function snapshot() {
  const snapshot = await request<Source>('admin/backup')
  downloadJson('backup-' + Date.now() + '.json', snapshot.data)
  return snapshot
}

export function Transfer({ revision }: { revision: string }) {
  const { study, dirty, version } = usePlatform()
  const [legacy, setLegacy] = useState<Study>()
  const [restore, setRestore] = useState<Backup>()
  const [prefer, choose] = useState(false)
  const [replace, map] = useState(false)
  const [result, report] = useState('')
  const [error, fail] = useState('')
  const [busy, setBusy] = useState(false)
  const preview = legacy && mergeStudy(study, legacy, prefer, replace)
  async function run(job: () => Promise<void>) {
    fail('')
    report('')
    setBusy(true)
    try {
      await job()
    } catch (e) {
      fail((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  function load(file: File) {
    setLegacy(undefined)
    setRestore(undefined)
    choose(false)
    map(false)
    return run(async () => {
      if (file.size > 10000000) throw Error('文件过大，请使用 D1 SQL 工具')
      const raw = JSON.parse(await file.text())
      if (raw?.format === 'algolab-learning-v1') {
        const valid = legacySchema.safeParse(raw)
        if (!valid.success) throw Error('学习文件格式、课程 ID 或地图无效，未写入')
        setLegacy({ learning: valid.data.learning, experiment: valid.data.experiment })
      } else {
        const valid = backupSchema.safeParse(raw)
        if (!valid.success) throw Error('备份格式、版本或关联无效，未写入')
        if (new Blob([JSON.stringify(raw)]).size > 1700000)
          throw Error('超过网页恢复容量，请使用 D1 SQL 备份与恢复')
        setRestore(valid.data)
      }
    })
  }
  async function apply() {
    if (!confirm('请确认预览。继续会先下载当前站点备份，再将所选更改提交至数据库。')) return
    let summary = ''
    if (preview) {
      const valid = studySchema.safeParse(preview.next)
      if (!valid.success) throw Error('合并后超过学习数据限制，未写入')
      await snapshot()
      await request('admin/study', 'PUT', { version, study: valid.data })
      summary = `导入成功 · 新增 ${preview.added} 项，重复 ${preview.duplicates} 项，冲突 ${preview.conflicts} 项，替换 ${preview.replaced} 项。`
    } else if (restore) {
      const before = await snapshot()
      if (before.revision !== revision) throw Error('站点已变化，请刷新后再预览')
      await request('admin/restore', 'POST', { revision, data: restore })
      summary = `已恢复 ${restore.entries.length} 条记录及个人学习数据和配置。`
    }
    window.alert(summary)
    location.reload()
  }
  return (
    <section className="transfer">
      <h2>迁移与备份</h2>
      <p>
        旧站在学习中心导出学习数据。导入前先核对预览，原浏览器数据会保留。完整备份含私人草稿和笔记，请妥善保管。
      </p>
      <div className="row wrap">
        <button className="outline" disabled={dirty || busy} onClick={() => exportLearning(study)}>
          导出学习数据
        </button>
        <button
          className="primary"
          disabled={dirty || busy}
          onClick={() =>
            run(async () => {
              const s = await snapshot()
              report(
                new Blob([JSON.stringify(s.data)]).size > 1700000
                  ? '已下载。文件超过网页恢复上限，请另存 D1 SQL 备份。'
                  : '已请求下载完整备份，请核对下载文件。',
              )
            })
          }
        >
          下载完整备份
        </button>
        <label className="upload">
          选择迁移或备份文件
          <input
            type="file"
            disabled={busy}
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void load(file)
            }}
          />
        </label>
      </div>
      {preview && (
        <div className="form-stack">
          <h3>学习数据合并预览</h3>
          <p>
            新增 {preview.added} 项 · 重复 {preview.duplicates} 项 · 冲突 {preview.conflicts} 项 · 将替换{' '}
            {preview.replaced} 项
          </p>
          <p>课程、收藏和练习合并去重，保留云端界面偏好。{preview.details.join('，')}</p>
          {preview.conflicts > 0 && (
            <label>
              <input type="checkbox" checked={prefer} onChange={(e) => choose(e.target.checked)} />
              用文件替换冲突笔记和同时间实验（默认保留云端）
            </label>
          )}
          {preview.mapChanged && (
            <label>
              <input type="checkbox" checked={replace} onChange={(e) => map(e.target.checked)} />
              用文件中的工作地图替换当前地图
            </label>
          )}
          <button
            className="primary"
            disabled={busy || dirty || (!preview.added && !preview.replaced)}
            onClick={() => run(apply)}
          >
            确认合并
          </button>
        </div>
      )}
      {restore && (
        <div className="form-stack">
          <h3>完整恢复预览 · {restore.site.name}</h3>
          <p>
            {restore.entries.length} 条内容，其中 {restore.entries.filter((e) => e.live && !e.deleted).length}{' '}
            条公开，{restore.entries.filter((e) => e.draft).length} 条含草稿。 已完成{' '}
            {restore.study.learning.complete.length} 课，已保存 {restore.study.learning.saved.length} 个实验。
          </p>
          <p className="danger">将替换全部内容、配置、回收站和学习数据。站长身份及会话保持不变。</p>
          <button disabled={busy || dirty} className="outline" onClick={() => run(apply)}>
            确认全量恢复
          </button>
        </div>
      )}
      {busy && <p>正在处理…</p>}
      {result && <p>{result}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
