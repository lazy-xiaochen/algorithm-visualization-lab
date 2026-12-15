import { useEffect, useRef, useState } from 'react'
import { Copy, Download, FileUp, Save } from 'lucide-react'
import { GRID_LIMITS, resizeGrid } from '../core/grid'
import { downloadJson, parseExperiment, serialize, shareFragment } from '../core/experiment'
import { usePlatform } from '../learning'
import { useText } from '../locale'
import { Dialog } from './Dialog'
import type { Experiment } from '../core/experiment'

export type Modal = 'size' | 'save' | 'share' | 'import' | 'help'

export function LabDialog({ mode, active, close, load }: {
  mode: Modal
  active: Experiment
  close: () => void
  load: (next: Experiment) => void
}) {
  const t = useText()
  const { learning, setLearning, message, owner } = usePlatform()
  const { map } = active
  const [rows, setRows] = useState(String(map.rows))
  const [cols, setCols] = useState(String(map.cols))
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const request = useRef(0)
  useEffect(() => () => { request.current++ }, [])
  const titles = { size: '网格尺寸|Grid size', save: '保存实验|Save experiment', share: '分享与导出|Share and export',
    import: '导入实验|Import experiment', help: '实验室指南|Lab guide' }
  const link = mode === 'share' ? location.origin + location.pathname + shareFragment(active) : ''
  return <Dialog title={t(titles[mode])} onClose={close}>
    {mode === 'size' && <form onSubmit={e => {
      e.preventDefault()
      load({ ...active, map:resizeGrid(map, +rows, +cols) })
    }}>
      <p>{t('保留新边界内的地形与障碍，自动调整超出范围的端点。|Terrain inside the new bounds is retained. Endpoints are clamped to the grid.')}</p>
      <div className="dimensions">
        <label>{t('行数|Rows')} (20–36)<input type="number" required {...GRID_LIMITS.rows} value={rows} onChange={e => setRows(e.target.value)}/></label>
        <label>{t('列数|Columns')} (30–60)<input type="number" required {...GRID_LIMITS.cols} value={cols} onChange={e => setCols(e.target.value)}/></label>
      </div>
      <button className="primary">{t('应用尺寸|Apply size')}</button>
    </form>}
    {mode === 'save' && <form onSubmit={e => {
      e.preventDefault()
      if (!name.trim()) return
      const saved = { name:name.trim(), time:Date.now(), data:serialize(active) }
      setLearning({ ...learning, saved:[saved, ...learning.saved] })
      message(t(owner?'已加入待同步列表，请查看页顶状态。|Queued for sync. Check status above.':'已添加到学习中心的实验记录。|Added to saved experiments.'))
      close()
    }}>
      <label>{t('实验名称|Experiment name')}<input required autoFocus maxLength={60} value={name} onChange={e => setName(e.target.value)}
        placeholder={t('例如，山地绕行|For example, Mountain detour')} /></label>
      <p>{t(owner?'提交当前地图和搜索设置至站长学习中心。|Submit this map and settings to your account.':'将当前地图和搜索设置保存在此浏览器，可在学习中心重新载入。|Save this map and search settings in this browser. Reopen them in My learning.')}</p>
      <button className="primary" disabled={!name.trim()}><Save/>{t(owner?'提交保存|Save':'保存到本机|Save locally')}</button>
    </form>}
    {mode === 'share' && <>
      <p>{t('链接和 JSON 文件仅包含地图与搜索设置。请用已部署站点生成供其他设备访问的链接。|Links and JSON contain only map and search settings. Use a deployed site to share across devices.')}</p>
      <input aria-label={t('实验链接|Experiment URL')} readOnly value={link} onFocus={e => e.target.select()}/>
      <div className="row wrap">
        <button className="primary" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setCopied(true); setError('') }
          catch { setError(t('请选中上方链接手动复制。|Select the URL above and copy it manually.')) }
        }}><Copy/>{t(copied ? '已复制|Copied' : '复制链接|Copy link')}</button>
        <button className="outline" onClick={() => downloadJson('experiment.json', serialize(active))}><Download/>{t('导出 JSON|Export JSON')}</button>
      </div>
    </>}
    {mode === 'import' && <>
      <p>{t('选择导出的实验 JSON 文件。验证成功后会替换当前工作地图。|Choose an experiment JSON file. A valid file replaces the working map.')}</p>
      <label className="upload"><FileUp/>{t('选择文件|Choose file')}<input type="file" accept=".json,application/json" onChange={async e => {
        const file = e.target.files?.[0]
        if (!file) return
        e.target.value = ''
        const id = ++request.current
        try {
          if (file.size > 16384) throw Error('Too large')
          const content = await file.text()
          const next=parseExperiment(JSON.parse(content))
          if (request.current === id && (!owner || confirm(t('导入会替换并同步工作地图，继续吗？|Replace and sync the current map?')))) load(next)
        } catch {
          if (request.current === id) setError(t('实验文件无效，请检查文件格式、版本和地图数据。|Invalid experiment. Check format, version and map data.'))
        }
      }}/></label>
    </>}
    {mode === 'help' && <div className="help">
      <h3>{t('编辑地图|Edit the map')}</h3>
      <p>{t('选择笔刷后点击或拖动，拖动标记移动起点和终点。聚焦网格后用方向键移动，空格绘制，S / G 设置端点。|Choose a brush and drag. Move either marker to relocate it. Focus the grid and use arrow keys, Space to paint and S / G to move endpoints.')}</p>
      <h3>{t('调试执行|Debug a run')}</h3>
      <p>{t('在控件外按空格播放或暂停，左右方向键逐步回放。代码行可设置断点，历史记录可跳转。每次展开节点对应多个教学步骤。|Outside controls, Space toggles playback, Left and Right step through operations. Click code rows for breakpoints or history to seek. A node expansion spans several steps.')}</p>
      <h3>{t('理解代价|Understand cost')}</h3>
      <p>{t('只允许上、右、下、左移动。普通格代价为 1，带数字的地形按进入时的数字计费。DFS 反向压栈以优先向上。A* 先比较 f，再比较 h，最后按入队顺序。坐标按行、列，从 1 开始。|Move up, right, down, left. Entering a plain tile costs 1. Numbered tiles charge their printed cost. DFS pushes in reverse order. A* breaks ties by h and insertion order. Coordinates are 1-based (row, column).')}</p>
    </div>}
    {error && <p role="alert">{error}</p>}
  </Dialog>
}
