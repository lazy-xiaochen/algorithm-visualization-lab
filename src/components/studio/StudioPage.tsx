import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Circle,
  CircleHelp,
  CirclePlus,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FilePlus2,
  FileUp,
  Film,
  GitBranch,
  Globe,
  Grid3x3,
  Image as ImageIcon,
  Layers,
  MessageSquarePlus,
  MousePointer2,
  Palette,
  Pause,
  Play,
  Plus,
  Redo2,
  Repeat,
  Save,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Undo2,
  Video,
} from 'lucide-react'
import { courses, isGridTopic, topics } from '../../algorithms'
import type { ExampleTopic } from '../../core/examples'
import { usePlatform } from '../../learning'
import { useText } from '../../locale'
import {
  layoutGraphCircle,
  layoutGraphGrid,
  layoutGraphTree,
  snapNodePosition,
} from '../../studio/autoLayout'
import { buildIframeSnippet, encodeDeckFragment } from '../../studio/embed'
import {
  downloadBlob,
  downloadDeckJson,
  downloadSinglePng,
  downloadSingleSvg,
  downloadSvgZip,
  exportGifBlob,
  exportWebmBlob,
  formatBytes,
  pickWebmMimeType,
  safeFileSlug,
} from '../../studio/export'
import { deckFromDemo } from '../../studio/importers'
import {
  addArrayItemToFrame,
  addEdgeToFrame,
  addNodeToFrame,
  applyElementStyle,
  applyGraphLayoutInDeck,
  cloneDeck,
  createBlankGraphDeck,
  deleteFrameAt,
  deleteSelectedElement,
  duplicateFrameAt,
  insertLayerToFrame,
  makeId,
  moveCalloutInDeck,
  moveFrame,
  moveNodeInDeck,
  patchGraphEdge,
  patchGraphNode,
  toggleArrayMode,
  toggleGraphDirected,
  updateFrameAt,
  validateDeck,
} from '../../studio/model'
import { getPresetById, STUDIO_PRESETS } from '../../studio/presets'
import { SceneSvg, type CanvasInteraction, type CanvasTool, type DragTarget } from '../../studio/SceneSvg'
import { getStudioTheme, STUDIO_THEME_IDS, STUDIO_THEMES } from '../../studio/themes'
import { interpolateFrames } from '../../studio/tween'
import {
  ASPECT_IDS,
  ASPECTS,
  HIGHLIGHT_TONES,
  type AnimationDeck,
  type AspectId,
  type GraphLayer,
  type HighlightTone,
  type SceneFrame,
  type SelectedElement,
  type StudioCodeLang,
  type StudioThemeId,
} from '../../studio/types'
import { useHistory } from '../../studio/useHistory'
import { Dialog } from '../Dialog'

const TONE_LABELS: Record<HighlightTone, string> = {
  default: '默认|Default',
  active: '当前焦点|Active',
  visited: '已处理|Visited',
  path: '路径/结果|Path',
  accent: '强调|Accent',
  danger: '警告/对比|Alert',
  muted: '弱化|Muted',
}

const demoTopics = topics.filter((id): id is ExampleTopic => !isGridTopic(id))
const presetGroups = [...new Set(STUDIO_PRESETS.map(p => p.group))]

interface InspectedElement {
  title: string
  label: string
  sublabel?: string
  tone: HighlightTone
  color: string
  canDelete: boolean
  directed?: boolean
  dashed?: boolean
  curve?: number
  arrayMode?: 'bars' | 'cells'
}

function inspectSelected(frame: SceneFrame, selected: SelectedElement | null): InspectedElement | null {
  if (!selected) return null
  const layer = frame.layers.find(l => l.id === selected.layerId)
  if (!layer) return null
  if (selected.kind === 'graph-node' && layer.kind === 'graph') {
    const node = layer.nodes.find(n => n.id === selected.nodeId)
    if (!node) return null
    return {
      title: `Node · ${node.label}`,
      label: node.label,
      sublabel: node.sublabel ?? '',
      tone: node.tone ?? 'default',
      color: node.color ?? '',
      canDelete: true,
    }
  }
  if (selected.kind === 'graph-edge' && layer.kind === 'graph') {
    const edge = layer.edges.find(e => e.id === selected.edgeId)
    if (!edge) return null
    return {
      title: `Edge · ${edge.from} → ${edge.to}`,
      label: edge.weight !== undefined ? String(edge.weight) : '',
      tone: edge.tone ?? 'default',
      color: edge.color ?? '',
      canDelete: true,
      directed: edge.directed ?? layer.directed ?? false,
      dashed: Boolean(edge.dashed),
      curve: edge.curve ?? 0,
    }
  }
  if (selected.kind === 'array-cell' && layer.kind === 'array') {
    const item = layer.items[selected.cellIndex]
    if (!item) return null
    return {
      title: `Item [${selected.cellIndex}]`,
      label: String(item.value),
      tone: item.tone ?? 'default',
      color: item.color ?? '',
      canDelete: layer.items.length > 1,
      arrayMode: layer.mode,
    }
  }
  if (selected.kind === 'matrix-cell' && layer.kind === 'matrix') {
    const cell = layer.cells[selected.row]?.[selected.col]
    if (!cell) return null
    return {
      title: `Cell (${selected.row}, ${selected.col})`,
      label: String(cell.value),
      tone: cell.tone ?? 'default',
      color: cell.color ?? '',
      canDelete: false,
    }
  }
  if (selected.kind === 'callout' && layer.kind === 'callout') {
    return {
      title: 'Callout',
      label: layer.text,
      tone: layer.tone ?? 'accent',
      color: layer.color ?? '',
      canDelete: true,
    }
  }
  return null
}

export function StudioPage({
  initialDeck,
  presetId,
  onConsumeInitial,
}: {
  initialDeck?: AnimationDeck | null
  presetId?: string
  onConsumeInitial?: () => void
}) {
  const { learning, setLearning, navigate, message } = usePlatform()
  const t = useText()
  const history = useHistory<AnimationDeck>(() =>
    initialDeck ?? getPresetById(presetId).build(learning.locale),
  )
  const deck = history.value
  const setDeck = history.set

  const [activePreset, setActivePreset] = useState<string>(() => (initialDeck ? 'custom' : getPresetById(presetId).id))
  const [frameIndex, setFrameIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [loop, setLoop] = useState(true)
  const [tweenFrame, setTweenFrame] = useState<SceneFrame | undefined>(undefined)
  const [tab, setTab] = useState<'frame' | 'canvas'>('frame')
  const [selected, setSelected] = useState<SelectedElement | null>(null)

  // WYSIWYG authoring tool state (M3)
  const [tool, setTool] = useState<CanvasTool>('select')
  const [connectFrom, setConnectFrom] = useState<{ layerId: string; nodeId: string } | null>(null)
  const [syncFollowing, setSyncFollowing] = useState(true)
  const [snapGuide, setSnapGuide] = useState<{ layerId: string; x?: number; y?: number } | null>(null)
  const labelInputRef = useRef<HTMLInputElement | null>(null)
  const importInputRef = useRef<HTMLInputElement | null>(null)

  // Export & Save dialog state (M2 + M4)
  const [exportOpen, setExportOpen] = useState(false)
  const [gifWidth, setGifWidth] = useState(860)
  const [gifLoop, setGifLoop] = useState(true)
  const [smoothExport, setSmoothExport] = useState(true)
  const [webmWidth, setWebmWidth] = useState(1280)
  const [webmFps, setWebmFps] = useState(30)
  const [exporting, setExporting] = useState<'gif' | 'webm' | null>(null)
  const [exportProgress, setExportProgress] = useState<{ cur: number; total: number; label?: string } | null>(null)
  const [gifResult, setGifResult] = useState<{ url: string; blob: Blob; bytes: number; width: number; height: number } | null>(null)
  const [webmResult, setWebmResult] = useState<{ url: string; blob: Blob; bytes: number; width: number; height: number } | null>(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const [copiedEmbed, setCopiedEmbed] = useState<'iframe' | 'url' | null>(null)

  useEffect(() => {
    if (initialDeck && onConsumeInitial) onConsumeInitial()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    return () => {
      if (gifResult?.url) URL.revokeObjectURL(gifResult.url)
    }
  }, [gifResult])

  useEffect(() => {
    return () => {
      if (webmResult?.url) URL.revokeObjectURL(webmResult.url)
    }
  }, [webmResult])

  const safeIdx = Math.max(0, Math.min(deck.frames.length - 1, frameIndex))
  const currentFrame = deck.frames[safeIdx]
  const theme = getStudioTheme(deck.theme)
  const selectedInfo = useMemo(() => inspectSelected(currentFrame, selected), [currentFrame, selected])
  const primaryGraph = useMemo(
    () => currentFrame.layers.find((l): l is GraphLayer => l.kind === 'graph') ?? null,
    [currentFrame.layers],
  )
  const webmSupported = useMemo(() => pickWebmMimeType() !== null, [])
  const embedInfo = useMemo(() => {
    if (!exportOpen) return null
    const encoded = encodeDeckFragment(deck)
    const url = `${location.origin}${location.pathname}${encoded.fragment}`
    const snippet = buildIframeSnippet(url, deck)
    return { ...encoded, url, snippet }
  }, [exportOpen, deck])

  // Clear connect origin whenever tool or frame changes
  useEffect(() => {
    setConnectFrom(null)
  }, [tool, safeIdx])

  // Frame-accurate playback with smooth real-time inter-frame tweening (M4)
  useEffect(() => {
    if (!playing || deck.frames.length <= 1) {
      setTweenFrame(undefined)
      return
    }
    const cur = deck.frames[safeIdx]
    const nextIdx = safeIdx + 1 < deck.frames.length ? safeIdx + 1 : loop ? 0 : -1
    const duration = Math.max(180, cur.durationMs)
    const transMs =
      nextIdx > safeIdx && deck.transitionMs > 0
        ? Math.min(deck.transitionMs, Math.round(duration * 0.45))
        : 0
    const holdMs = duration - transMs
    const started = performance.now()
    let rafId = 0

    function tick(now: number) {
      const elapsed = now - started
      if (elapsed >= duration) {
        setTweenFrame(undefined)
        if (nextIdx >= 0) setFrameIndex(nextIdx)
        else setPlaying(false)
        return
      }
      if (transMs > 0 && elapsed > holdMs && nextIdx > safeIdx) {
        const progress = (elapsed - holdMs) / transMs
        setTweenFrame(interpolateFrames(cur, deck.frames[nextIdx], progress, deck.theme))
      } else {
        setTweenFrame(undefined)
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      setTweenFrame(undefined)
    }
  }, [playing, safeIdx, deck, loop])

  const patchCurrentFrame = useCallback(
    (updater: (frame: SceneFrame) => SceneFrame, record = true) => {
      setDeck(prev => updateFrameAt(prev, safeIdx, updater), { record })
    },
    [setDeck, safeIdx],
  )

  const handleDeleteSelected = useCallback(() => {
    if (!selected) return
    patchCurrentFrame(frame => deleteSelectedElement(frame, selected))
    setSelected(null)
  }, [selected, patchCurrentFrame])

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Shift+Z / Delete / V / N / E / T / Esc
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      const target = event.target as HTMLElement | null
      const inInput = Boolean(target?.closest('input,textarea,select,[contenteditable]'))

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        if (inInput) return
        event.preventDefault()
        if (event.shiftKey) history.redo()
        else history.undo()
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        if (inInput) return
        event.preventDefault()
        history.redo()
        return
      }
      if (inInput || event.ctrlKey || event.metaKey || event.altKey) return

      if (event.key === 'Escape') {
        setTool('select')
        setConnectFrom(null)
        setSelected(null)
      } else if (event.key === ' ' && !target?.closest('button,a')) {
        event.preventDefault()
        setPlaying(p => {
          if (!p && safeIdx >= deck.frames.length - 1) setFrameIndex(0)
          return !p
        })
      } else if (event.key === 'ArrowLeft' && !target?.closest('button,a')) {
        event.preventDefault()
        setPlaying(false)
        setFrameIndex(i => Math.max(0, i - 1))
      } else if (event.key === 'ArrowRight' && !target?.closest('button,a')) {
        event.preventDefault()
        setPlaying(false)
        setFrameIndex(i => Math.min(deck.frames.length - 1, i + 1))
      } else if ((event.key === 'Delete' || event.key === 'Backspace') && selected) {
        event.preventDefault()
        handleDeleteSelected()
      } else if (event.key.toLowerCase() === 'v') {
        setTool('select')
      } else if (event.key.toLowerCase() === 'n') {
        setTool('add-node')
      } else if (event.key.toLowerCase() === 'e') {
        setTool('connect')
      } else if (event.key.toLowerCase() === 't') {
        setTool('callout')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [history, selected, handleDeleteSelected, safeIdx, deck.frames.length])

  const totalDurationSec = useMemo(
    () => (deck.frames.reduce((sum, f) => sum + f.durationMs, 0) / 1000).toFixed(1),
    [deck.frames],
  )

  function loadPreset(id: string) {
    setPlaying(false)
    setSelected(null)
    setTool('select')
    setActivePreset(id)
    const next = getPresetById(id).build(learning.locale)
    history.reset({ ...next, theme: deck.theme, aspect: deck.aspect })
    setFrameIndex(0)
  }

  function handleNewBlankDeck() {
    setPlaying(false)
    setSelected(null)
    setTool('select')
    setActivePreset('custom')
    const blank = createBlankGraphDeck(learning.locale)
    history.reset({ ...blank, theme: deck.theme, aspect: deck.aspect })
    setFrameIndex(0)
    message(t('已新建空白图解画布。|Created blank graph canvas.'))
  }

  function importDemoTopic(topic: ExampleTopic) {
    setPlaying(false)
    setSelected(null)
    setTool('select')
    setActivePreset('custom')
    const next = deckFromDemo(topic, learning.locale)
    history.reset({ ...next, theme: deck.theme, aspect: deck.aspect })
    setFrameIndex(0)
    message(
      t(
        `已导入「${t(courses[topic].name)}」共 ${next.frames.length} 帧。|Imported "${t(courses[topic].name)}" (${next.frames.length} frames).`,
      ),
    )
  }

  function handleAddCallout(lx = 780, ly = 110) {
    const id = makeId('callout')
    patchCurrentFrame(frame => ({
      ...frame,
      layers: [
        ...frame.layers,
        {
          kind: 'callout',
          id,
          x: Math.round(Math.max(80, Math.min(920, lx))),
          y: Math.round(Math.max(50, Math.min(550, ly))),
          text: t('关键步骤标注|Key step note'),
          tone: 'accent',
        },
      ],
    }))
    setSelected({ kind: 'callout', layerId: id })
    setTab('frame')
    setTool('select')
  }

  const interaction: CanvasInteraction = useMemo(
    () => ({
      tool,
      connectFrom,
      snapGuide,
      onDragStart: () => {
        setPlaying(false)
        history.checkpoint()
      },
      onDragMove: (target: DragTarget, lx: number, ly: number) => {
        if (target.kind === 'node') {
          const graph = currentFrame.layers.find(
            (l): l is GraphLayer => l.kind === 'graph' && l.id === target.layerId,
          )
          const snapped = graph
            ? snapNodePosition(graph.nodes, target.nodeId, lx, ly)
            : { x: lx, y: ly }
          setSnapGuide(
            snapped.guideX !== undefined || snapped.guideY !== undefined
              ? { layerId: target.layerId, x: snapped.guideX, y: snapped.guideY }
              : null,
          )
          setDeck(
            prev =>
              moveNodeInDeck(prev, safeIdx, target.layerId, target.nodeId, snapped.x, snapped.y, syncFollowing),
            { record: false },
          )
        } else {
          setSnapGuide(null)
          setDeck(
            prev => moveCalloutInDeck(prev, safeIdx, target.layerId, lx, ly, syncFollowing),
            { record: false },
          )
        }
      },
      onDragEnd: () => {
        setSnapGuide(null)
      },
      onAddNodeAt: (lx: number, ly: number) => {
        setPlaying(false)
        let created: SelectedElement | null = null
        patchCurrentFrame(frame => {
          const res = addNodeToFrame(frame, lx, ly)
          created = { kind: 'graph-node', layerId: res.layerId, nodeId: res.nodeId }
          return res.frame
        })
        if (created) {
          setSelected(created)
          setTab('frame')
        }
      },
      onAddCalloutAt: (lx: number, ly: number) => {
        setPlaying(false)
        handleAddCallout(lx, ly)
      },
      onConnectNodeClick: (layerId: string, nodeId: string) => {
        setPlaying(false)
        if (!connectFrom) {
          setConnectFrom({ layerId, nodeId })
          setSelected({ kind: 'graph-node', layerId, nodeId })
          return
        }
        if (connectFrom.layerId !== layerId || connectFrom.nodeId === nodeId) {
          setConnectFrom(null)
          return
        }
        let createdEdgeId: string | null = null
        patchCurrentFrame(frame => {
          const res = addEdgeToFrame(frame, layerId, connectFrom.nodeId, nodeId, 1)
          createdEdgeId = res.edgeId
          return res.frame
        })
        setConnectFrom(null)
        if (createdEdgeId) {
          setSelected({ kind: 'graph-edge', layerId, edgeId: createdEdgeId })
          setTab('frame')
        }
      },
      onDoubleClickElement: (item: SelectedElement) => {
        setSelected(item)
        setTab('frame')
        setTimeout(() => {
          labelInputRef.current?.focus()
          labelInputRef.current?.select()
        }, 20)
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tool, connectFrom, snapGuide, currentFrame, safeIdx, syncFollowing, history, setDeck, patchCurrentFrame],
  )

  function handleApplyAutoLayout(kind: 'tree' | 'circle' | 'grid') {
    if (!primaryGraph) return
    const fn = kind === 'tree' ? layoutGraphTree : kind === 'circle' ? layoutGraphCircle : layoutGraphGrid
    setDeck(prev => applyGraphLayoutInDeck(prev, safeIdx, primaryGraph.id, fn, syncFollowing))
  }

  async function handleExportGif() {
    setExporting('gif')
    setExportProgress({ cur: 0, total: deck.frames.length, label: t('正在编码 GIF…|Encoding GIF…') })
    try {
      const out = await exportGifBlob(
        deck,
        { width: gifWidth, loop: gifLoop, smooth: smoothExport },
        (cur, total) => setExportProgress({ cur, total, label: t('正在编码 GIF…|Encoding GIF…') }),
      )
      const url = URL.createObjectURL(out.blob)
      setGifResult({ ...out, url })
      downloadBlob(out.blob, `${safeFileSlug(deck.title)}.gif`)
      message(t(`GIF 导出完成（${formatBytes(out.bytes)}）|GIF exported (${formatBytes(out.bytes)})`))
    } catch (err) {
      message(err instanceof Error ? err.message : t('GIF 导出失败|GIF export failed'))
    } finally {
      setExporting(null)
    }
  }

  async function handleExportWebm() {
    setExporting('webm')
    setExportProgress({ cur: 0, total: deck.frames.length, label: t('正在渲染视频帧…|Preparing frames…') })
    try {
      const out = await exportWebmBlob(
        deck,
        { width: webmWidth, fps: webmFps, smooth: smoothExport },
        (cur, total, phase) =>
          setExportProgress({
            cur,
            total,
            label:
              phase === 'prepare'
                ? t('正在光栅化视频帧…|Rasterizing frames…')
                : t('正在录制 WebM 视频…|Recording WebM video…'),
          }),
      )
      const url = URL.createObjectURL(out.blob)
      setWebmResult({ ...out, url })
      downloadBlob(out.blob, `${safeFileSlug(deck.title)}.webm`)
      message(t(`WebM 视频导出完成（${formatBytes(out.bytes)}）|WebM video exported (${formatBytes(out.bytes)})`))
    } catch (err) {
      message(err instanceof Error ? err.message : t('WebM 导出失败|WebM export failed'))
    } finally {
      setExporting(null)
    }
  }

  function handleSaveToLibrary() {
    const clean = saveName.trim() || deck.title || t('未命名动画|Untitled Animation')
    const snapshot = cloneDeck(deck)
    const entry = { id: makeId('saved-deck'), name: clean.slice(0, 80), time: Date.now(), deck: snapshot }
    setLearning(prev => ({
      ...prev,
      decks: [entry, ...prev.decks.filter(d => d.name !== entry.name)].slice(0, 30),
    }))
    setSaveOpen(false)
    message(t(`已保存到「学习与作品中心 → 动画作品」|Saved to "My library → Animations"`))
  }

  async function handleImportJsonFile(file: File | undefined) {
    if (!file) return
    try {
      const text = await file.text()
      const loaded = validateDeck(JSON.parse(text))
      setPlaying(false)
      setSelected(null)
      setActivePreset('custom')
      history.reset(loaded)
      setFrameIndex(0)
      message(t(`已导入工程「${loaded.title}」（${loaded.frames.length} 帧）。|Imported "${loaded.title}" (${loaded.frames.length} frames).`))
    } catch {
      message(t('工程文件格式无效，请选择 .algodeck.json 文件。|Invalid project file. Please choose a valid .algodeck.json file.'))
    }
  }

  async function copyText(text: string, kind: 'iframe' | 'url') {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedEmbed(kind)
      message(kind === 'iframe' ? t('已复制 iframe 嵌入代码。|Copied iframe embed code.') : t('已复制嵌入链接。|Copied embed URL.'))
      setTimeout(() => setCopiedEmbed(null), 2000)
    } catch {
      message(t('复制失败，请手动选中文本框复制。|Copy failed; select and copy manually.'))
    }
  }

  async function handleExportPng() {
    try {
      await downloadSinglePng(deck, safeIdx, ASPECTS[deck.aspect].width)
      message(t('已下载当前帧高清 PNG。|Downloaded high-res PNG frame.'))
    } catch {
      message(t('PNG 导出失败。|PNG export failed.'))
    }
  }

  function handleExportSvgZip() {
    const out = downloadSvgZip(deck)
    message(
      t(
        `已打包 ${deck.frames.length} 帧高清 SVG（${formatBytes(out.bytes)}）|Exported ${deck.frames.length} SVG frames (${formatBytes(out.bytes)})`,
      ),
    )
  }

  return (
    <div className="studio-page">
      {/* Top Studio Bar */}
      <section className="panel studio-topbar">
        <div className="studio-topbar-title">
          <h1>{t('算法动画工作室|AlgoLab Studio')}</h1>
          <span className="studio-pill">
            <Sparkles />
            {t('所见即所得 · 动图/SVG 生成|WYSIWYG · GIF & SVG Creator')}
          </span>
        </div>

        <div className="studio-toolbar">
          <button
            type="button"
            className="outline"
            onClick={handleNewBlankDeck}
            title={t('从空白画布自由建图/建树|Start from a blank canvas')}
          >
            <FilePlus2 />
            {t('空白画布|Blank')}
          </button>

          <select
            aria-label={t('选择招牌模板|Choose flagship preset')}
            value={activePreset}
            onChange={e => {
              if (e.target.value !== 'custom') loadPreset(e.target.value)
            }}
          >
            {activePreset === 'custom' && (
              <option value="custom">{t('当前自定义作品|Current custom deck')}</option>
            )}
            {presetGroups.map(group => (
              <optgroup key={group} label={t(group)}>
                {STUDIO_PRESETS.filter(p => p.group === group).map(p => (
                  <option key={p.id} value={p.id}>
                    [{p.badge}] {t(p.name)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <select
            aria-label={t('从 25 节算法演示导入|Import from 25 algorithm demos')}
            value=""
            onChange={e => {
              if (e.target.value) importDemoTopic(e.target.value as ExampleTopic)
            }}
          >
            <option value="">{t('+ 从课程演示导入…|+ Import course demo…')}</option>
            {demoTopics.map(id => (
              <option key={id} value={id}>
                {t(courses[id].name)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('画幅比例|Aspect ratio')}
            value={deck.aspect}
            onChange={e => setDeck(prev => ({ ...prev, aspect: e.target.value as AspectId }))}
          >
            {ASPECT_IDS.map(id => (
              <option key={id} value={id}>
                {t(ASPECTS[id].label)}
              </option>
            ))}
          </select>

          <div className="studio-theme-strip" role="group" aria-label={t('视觉主题|Visual theme')}>
            {STUDIO_THEME_IDS.map(id => {
              const th = STUDIO_THEMES[id]
              return (
                <button
                  key={id}
                  type="button"
                  className="studio-theme-btn"
                  aria-pressed={deck.theme === id}
                  title={t(th.tagline)}
                  onClick={() => setDeck(prev => ({ ...prev, theme: id as StudioThemeId }))}
                >
                  <span
                    className="studio-swatch"
                    style={{
                      background: `linear-gradient(135deg, ${th.bgStart}, ${th.tones.active.fill})`,
                    }}
                  />
                  {id === 'studio-mist'
                    ? 'Mist'
                    : id === 'midnight-neon'
                      ? 'Neon'
                      : id === 'paper-academic'
                        ? 'Paper'
                        : 'Sketch'}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className="outline"
            onClick={() => navigate('debugger')}
            title={t('粘贴自己的 JS/TS 代码运行后一键导入工作室|Run your JS/TS code and send steps to Studio')}
          >
            <Code2 />
            {t('代码生成|From code')}
          </button>

          <button
            type="button"
            className="outline"
            title={t('保存到本地作品库|Save to local library')}
            onClick={() => {
              setSaveName(deck.title)
              setSaveOpen(true)
            }}
          >
            <Save />
            {t('保存|Save')}
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept=".json,.algodeck.json"
            style={{ display: 'none' }}
            onChange={e => {
              void handleImportJsonFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button
            type="button"
            className="icon outline"
            title={t('导入 .algodeck.json 工程文件|Import .algodeck.json project')}
            aria-label={t('导入工程|Import project')}
            onClick={() => importInputRef.current?.click()}
          >
            <FileUp />
          </button>

          <button
            type="button"
            className="icon outline"
            title={t('快捷键与创作指南|Shortcuts & quick guide')}
            aria-label={t('使用指南|Quick guide')}
            onClick={() => setHelpOpen(true)}
          >
            <CircleHelp />
          </button>

          <button
            type="button"
            className="primary"
            onClick={() => {
              setExportProgress(null)
              setCopiedEmbed(null)
              setExportOpen(true)
            }}
          >
            <Download />
            {t('导出 / 嵌入|Export / Embed')}
          </button>
        </div>
      </section>

      {/* Main Stage + Right Inspector */}
      <div className="studio-main">
        <section className="panel studio-stage-panel">
          {/* WYSIWYG Canvas Editing Toolbar (M3) */}
          <div className="studio-canvas-tools">
            <div className="studio-tool-group" role="toolbar" aria-label={t('画布编辑工具|Canvas editing tools')}>
              <button
                type="button"
                className="studio-tool-btn"
                aria-pressed={tool === 'select'}
                title={t('选择 / 拖拽节点与标注 (V)|Select & drag (V)')}
                onClick={() => setTool('select')}
              >
                <MousePointer2 />
                {t('拖拽|Select')}
              </button>
              <button
                type="button"
                className="studio-tool-btn"
                aria-pressed={tool === 'add-node'}
                title={t('点击画布添加新节点 (N)|Click canvas to add node (N)')}
                onClick={() => setTool('add-node')}
              >
                <CirclePlus />
                {t('加节点|Node')}
              </button>
              <button
                type="button"
                className="studio-tool-btn"
                aria-pressed={tool === 'connect'}
                title={t('依次点击两个节点连边 (E)|Click two nodes to connect (E)')}
                onClick={() => setTool('connect')}
              >
                <Share2 />
                {t('连边|Edge')}
              </button>
              <button
                type="button"
                className="studio-tool-btn"
                aria-pressed={tool === 'callout'}
                title={t('点击画布添加自由文字标注 (T)|Click canvas to place callout (T)')}
                onClick={() => setTool('callout')}
              >
                <MessageSquarePlus />
                {t('标注|Note')}
              </button>

              <span className="studio-tool-divider" />

              <select
                aria-label={t('插入新图层|Insert new layer')}
                value=""
                onChange={e => {
                  const val = e.target.value as 'graph' | 'array' | 'matrix' | ''
                  if (!val) return
                  patchCurrentFrame(f => insertLayerToFrame(f, val))
                }}
                style={{ fontSize: 12.5, padding: '4px 8px' }}
              >
                <option value="">{t('+ 插入图层|+ Layer')}</option>
                <option value="graph">{t('图 / 树图层|Graph / Tree')}</option>
                <option value="array">{t('数组 / 柱状图|Array / Bars')}</option>
                <option value="matrix">{t('DP 二维矩阵|DP Matrix')}</option>
              </select>

              {primaryGraph && (
                <>
                  <span className="studio-tool-divider" />
                  <button
                    type="button"
                    className="studio-tool-btn"
                    title={t('自动树形层级排版|Auto tree layout')}
                    onClick={() => handleApplyAutoLayout('tree')}
                  >
                    <GitBranch />
                    {t('树排|Tree')}
                  </button>
                  <button
                    type="button"
                    className="studio-tool-btn"
                    title={t('自动圆形排版|Auto circle layout')}
                    onClick={() => handleApplyAutoLayout('circle')}
                  >
                    <Circle />
                    {t('圆排|Circle')}
                  </button>
                  <button
                    type="button"
                    className="studio-tool-btn"
                    title={t('自动网格对齐|Auto grid layout')}
                    onClick={() => handleApplyAutoLayout('grid')}
                  >
                    <Grid3x3 />
                    {t('网排|Grid')}
                  </button>
                  <button
                    type="button"
                    className="studio-tool-btn"
                    title={t('切换有向图 / 无向图|Toggle directed/undirected')}
                    onClick={() => patchCurrentFrame(f => toggleGraphDirected(f, primaryGraph.id))}
                  >
                    {primaryGraph.directed ? t('有向→|Directed') : t('无向—|Undirected')}
                  </button>
                </>
              )}
            </div>

            <div className="studio-tool-group">
              <label
                className="studio-sync-pill"
                title={t('拖拽节点或自动排版时，同步更新后续所有帧的对应节点坐标|Sync dragged/laid-out positions to all following frames')}
              >
                <input
                  type="checkbox"
                  checked={syncFollowing}
                  onChange={e => setSyncFollowing(e.target.checked)}
                />
                {t('同步后续帧|Sync layout')}
              </label>

              <button
                type="button"
                className="studio-tool-btn"
                disabled={!history.canUndo}
                title={t('撤销 (Ctrl+Z)|Undo (Ctrl+Z)')}
                aria-label={t('撤销|Undo')}
                onClick={history.undo}
              >
                <Undo2 />
              </button>
              <button
                type="button"
                className="studio-tool-btn"
                disabled={!history.canRedo}
                title={t('重做 (Ctrl+Shift+Z)|Redo (Ctrl+Shift+Z)')}
                aria-label={t('重做|Redo')}
                onClick={history.redo}
              >
                <Redo2 />
              </button>
            </div>
          </div>

          {tool !== 'select' && (
            <div className="studio-tool-banner" role="status">
              <span>
                {tool === 'add-node'
                  ? t('加节点模式：点击画布任意位置添加新节点（按 Esc 退出）。|Add Node mode: click anywhere on the canvas to place a node (Esc to exit).')
                  : tool === 'callout'
                    ? t('标注模式：点击画布任意位置放置自由文字标注框（按 Esc 退出）。|Callout mode: click anywhere to place a note badge (Esc to exit).')
                    : connectFrom
                      ? t('连边模式：已选定起点，请点击目标节点完成连边！|Connect mode: source selected — click destination node to create edge!')
                      : t('连边模式：请先点击起点节点，再点击终点节点。|Connect mode: click source node, then click target node.')}
              </span>
              <button type="button" className="studio-tool-btn" onClick={() => setTool('select')}>
                {t('完成|Done')}
              </button>
            </div>
          )}

          <div className="studio-canvas-wrap">
            <SceneSvg
              deck={deck}
              frameIndex={safeIdx}
              frameOverride={tweenFrame}
              selected={playing ? null : selected}
              onSelect={setSelected}
              interaction={playing ? undefined : interaction}
              className="studio-svg-stage"
            />
          </div>

          <div className="studio-transport">
            <div className="row wrap">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  if (!playing && safeIdx >= deck.frames.length - 1) setFrameIndex(0)
                  setPlaying(p => !p)
                }}
              >
                {playing ? <Pause /> : <Play />}
                {playing ? t('暂停|Pause') : t('预览播放|Play')}
              </button>
              <button
                type="button"
                className="icon outline"
                aria-label={t('上一帧|Previous frame')}
                disabled={safeIdx <= 0}
                onClick={() => {
                  setPlaying(false)
                  setFrameIndex(Math.max(0, safeIdx - 1))
                }}
              >
                <SkipBack />
              </button>
              <button
                type="button"
                className="icon outline"
                aria-label={t('下一帧|Next frame')}
                disabled={safeIdx >= deck.frames.length - 1}
                onClick={() => {
                  setPlaying(false)
                  setFrameIndex(Math.min(deck.frames.length - 1, safeIdx + 1))
                }}
              >
                <SkipForward />
              </button>
              <button
                type="button"
                className="outline"
                aria-pressed={loop}
                onClick={() => setLoop(l => !l)}
              >
                <Repeat />
                {loop ? t('循环|Loop') : t('单次|Once')}
              </button>
            </div>

            <div className="studio-transport-meta">
              <span>
                {t('第|Frame')} <strong>{safeIdx + 1}</strong> / {deck.frames.length}
              </span>
              <span>·</span>
              <span>
                {t('总时长|Total')} <strong>{totalDurationSec}s</strong>
              </span>
              <span>·</span>
              <span>
                {ASPECTS[deck.aspect].width} × {ASPECTS[deck.aspect].height}
              </span>
            </div>
          </div>
        </section>

        {/* Right Inspector */}
        <aside className="panel studio-inspector">
          <div className="studio-inspector-tabs">
            <button
              type="button"
              className={tab === 'frame' ? 'primary' : 'outline'}
              onClick={() => setTab('frame')}
            >
              <Layers />
              {t('当前帧|Frame')}
            </button>
            <button
              type="button"
              className={tab === 'canvas' ? 'primary' : 'outline'}
              onClick={() => setTab('canvas')}
            >
              <Palette />
              {t('画布与主题|Canvas')}
            </button>
          </div>

          {tab === 'frame' ? (
            <>
              <div className="studio-field">
                <label htmlFor="studio-frame-title">{t('帧标题徽章|Step badge')}</label>
                <input
                  id="studio-frame-title"
                  value={currentFrame.title}
                  onChange={e => patchCurrentFrame(f => ({ ...f, title: e.target.value }))}
                />
              </div>

              <div className="studio-field">
                <label htmlFor="studio-frame-caption">{t('步骤解说字幕|Step caption')}</label>
                <textarea
                  id="studio-frame-caption"
                  value={currentFrame.caption}
                  onChange={e => patchCurrentFrame(f => ({ ...f, caption: e.target.value }))}
                  placeholder={t('输入本步的文字说明，将直接渲染到导出的动图与 SVG 中…|Explain this step; rendered directly into exported GIF/SVG…')}
                />
              </div>

              <div className="studio-field">
                <label htmlFor="studio-frame-duration">
                  {t('本帧停留时长|Frame duration')}: <strong>{currentFrame.durationMs} ms</strong>
                </label>
                <div className="row">
                  <input
                    id="studio-frame-duration"
                    type="range"
                    min={250}
                    max={3000}
                    step={50}
                    value={currentFrame.durationMs}
                    onChange={e => patchCurrentFrame(f => ({ ...f, durationMs: Number(e.target.value) }))}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="outline"
                    onClick={() =>
                      setDeck(prev => ({
                        ...prev,
                        frames: prev.frames.map(f => ({ ...f, durationMs: currentFrame.durationMs })),
                      }))
                    }
                  >
                    {t('应用全部|All')}
                  </button>
                </div>
              </div>

              <div className="studio-section">
                <h3>
                  <span>{t('选中元素属性|Selected element')}</span>
                  <button type="button" className="outline" onClick={() => handleAddCallout()}>
                    <MessageSquarePlus />
                    {t('加标注|Callout')}
                  </button>
                </h3>

                {selected && selectedInfo ? (
                  <>
                    <div className="row between">
                      <strong>{selectedInfo.title}</strong>
                      {selectedInfo.canDelete && (
                        <button
                          type="button"
                          className="icon outline"
                          title={t('删除选中元素 (Delete)|Delete element (Delete)')}
                          aria-label={t('删除元素|Delete element')}
                          onClick={handleDeleteSelected}
                        >
                          <Trash2 />
                        </button>
                      )}
                    </div>

                    <div className="studio-field">
                      <label htmlFor="studio-el-label">
                        {selected.kind === 'graph-edge'
                          ? t('边权 / 标签|Edge weight')
                          : selected.kind === 'callout'
                            ? t('标注文字|Callout text')
                            : t('元素值 / 标签|Value / label')}
                      </label>
                      <input
                        ref={labelInputRef}
                        id="studio-el-label"
                        value={selectedInfo.label}
                        onChange={e =>
                          patchCurrentFrame(frame =>
                            applyElementStyle(
                              frame,
                              selected,
                              selected.kind === 'callout'
                                ? { text: e.target.value }
                                : { label: e.target.value },
                            ),
                          )
                        }
                      />
                    </div>

                    {selected.kind === 'graph-node' && (
                      <div className="studio-field">
                        <label htmlFor="studio-node-sub">{t('底部状态徽章（如 d=4 / slow）|Sub-badge (e.g. d=4)')}</label>
                        <input
                          id="studio-node-sub"
                          value={selectedInfo.sublabel ?? ''}
                          placeholder="d=0"
                          onChange={e =>
                            patchCurrentFrame(frame =>
                              patchGraphNode(frame, selected.layerId, selected.nodeId, {
                                sublabel: e.target.value || undefined,
                              }),
                            )
                          }
                        />
                      </div>
                    )}

                    {selected.kind === 'graph-edge' && (
                      <>
                        <div className="studio-field">
                          <label htmlFor="studio-edge-curve">
                            {t('曲线弯曲度|Curve offset')}: <strong>{selectedInfo.curve ?? 0}</strong>
                          </label>
                          <input
                            id="studio-edge-curve"
                            type="range"
                            min={-120}
                            max={120}
                            step={4}
                            value={selectedInfo.curve ?? 0}
                            onChange={e =>
                              patchCurrentFrame(frame =>
                                patchGraphEdge(frame, selected.layerId, selected.edgeId, {
                                  curve: Number(e.target.value),
                                }),
                              )
                            }
                          />
                        </div>
                        <label className="studio-toggle-row">
                          <span>{t('虚线边|Dashed edge')}</span>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedInfo.dashed)}
                            onChange={e =>
                              patchCurrentFrame(frame =>
                                patchGraphEdge(frame, selected.layerId, selected.edgeId, {
                                  dashed: e.target.checked,
                                }),
                              )
                            }
                          />
                        </label>
                      </>
                    )}

                    {selected.kind === 'array-cell' && (
                      <div className="row wrap">
                        <button
                          type="button"
                          className="outline"
                          onClick={() => patchCurrentFrame(f => addArrayItemToFrame(f, selected.layerId))}
                        >
                          <Plus />
                          {t('追加元素|Add item')}
                        </button>
                        <button
                          type="button"
                          className="outline"
                          onClick={() => patchCurrentFrame(f => toggleArrayMode(f, selected.layerId))}
                        >
                          {selectedInfo.arrayMode === 'bars'
                            ? t('切换为方格|Switch to cells')
                            : t('切换为柱状图|Switch to bars')}
                        </button>
                      </div>
                    )}

                    <div className="studio-field">
                      <label>{t('语义高亮色|Highlight tone')}</label>
                      <div className="studio-tone-grid">
                        {HIGHLIGHT_TONES.map(tone => (
                          <button
                            key={tone}
                            type="button"
                            className="studio-tone-chip"
                            aria-pressed={!selectedInfo.color && selectedInfo.tone === tone}
                            onClick={() =>
                              patchCurrentFrame(frame =>
                                applyElementStyle(frame, selected, { tone, color: '' }),
                              )
                            }
                          >
                            <span
                              className="studio-swatch"
                              style={{ background: theme.tones[tone].fill }}
                            />
                            {t(TONE_LABELS[tone])}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="studio-field">
                      <label htmlFor="studio-el-color">{t('自定义颜色覆盖|Custom color')}</label>
                      <div className="row">
                        <input
                          id="studio-el-color"
                          type="color"
                          value={selectedInfo.color || theme.tones[selectedInfo.tone].fill}
                          onChange={e =>
                            patchCurrentFrame(frame =>
                              applyElementStyle(frame, selected, { color: e.target.value }),
                            )
                          }
                          style={{ width: 44, height: 34, padding: 2 }}
                        />
                        {selectedInfo.color && (
                          <button
                            type="button"
                            className="outline"
                            onClick={() =>
                              patchCurrentFrame(frame =>
                                applyElementStyle(frame, selected, { color: '' }),
                              )
                            }
                          >
                            {t('恢复主题色|Reset')}
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="studio-hint">
                    {t(
                      '拖拽画布节点可直接调整位置（自动对齐吸附）；双击任意节点、边权或数组项可快速编辑；按 V/N/E/T 切换工具，Ctrl+Z 撤销。|Drag nodes to reposition (with snap guides); double-click any node, edge, or cell to edit; press V/N/E/T to switch tools, Ctrl+Z to undo.',
                    )}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="studio-field">
                <label htmlFor="studio-deck-title">{t('作品标题|Deck title')}</label>
                <input
                  id="studio-deck-title"
                  value={deck.title}
                  onChange={e => setDeck(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="studio-field">
                <label htmlFor="studio-deck-sub">{t('副标题|Subtitle')}</label>
                <input
                  id="studio-deck-sub"
                  value={deck.subtitle ?? ''}
                  onChange={e => setDeck(prev => ({ ...prev, subtitle: e.target.value }))}
                />
              </div>

              <div className="studio-field">
                <label htmlFor="studio-deck-wm">{t('右下角署名 / 水印（留空隐藏）|Watermark (empty to hide)')}</label>
                <input
                  id="studio-deck-wm"
                  value={deck.watermark ?? ''}
                  onChange={e => setDeck(prev => ({ ...prev, watermark: e.target.value }))}
                />
              </div>

              <div className="studio-field">
                <label htmlFor="studio-deck-trans">
                  {t('帧间平滑过渡时长|Transition duration')}: <strong>{deck.transitionMs} ms</strong>
                </label>
                <input
                  id="studio-deck-trans"
                  type="range"
                  min={0}
                  max={600}
                  step={20}
                  value={deck.transitionMs}
                  onChange={e => setDeck(prev => ({ ...prev, transitionMs: Number(e.target.value) }))}
                />
              </div>

              <div className="studio-section">
                <h3>{t('图层显示开关|Visibility')}</h3>
                <label className="studio-toggle-row">
                  <span>{t('显示顶部标题栏|Show header bar')}</span>
                  <input
                    type="checkbox"
                    checked={deck.showHeader}
                    onChange={e => setDeck(prev => ({ ...prev, showHeader: e.target.checked }))}
                  />
                </label>
                <label className="studio-toggle-row">
                  <span>{t('显示底部讲解字幕|Show bottom caption')}</span>
                  <input
                    type="checkbox"
                    checked={deck.showCaption}
                    onChange={e => setDeck(prev => ({ ...prev, showCaption: e.target.checked }))}
                  />
                </label>
                <label className="studio-toggle-row">
                  <span>{t('显示同步代码面板|Show synced code panel')}</span>
                  <input
                    type="checkbox"
                    checked={deck.showCode}
                    onChange={e => setDeck(prev => ({ ...prev, showCode: e.target.checked }))}
                  />
                </label>
                {deck.showCode && currentFrame.code?.variants && (
                  <div className="studio-field">
                    <label htmlFor="studio-code-lang">{t('同步代码语言|Code language')}</label>
                    <select
                      id="studio-code-lang"
                      value={deck.codeLanguage ?? 'Python'}
                      onChange={e =>
                        setDeck(prev => ({ ...prev, codeLanguage: e.target.value as StudioCodeLang }))
                      }
                    >
                      {(['Python', 'C', 'TypeScript'] as const).map(lang => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="studio-section">
                <h3>{t('视觉主题风格|Theme presets')}</h3>
                {STUDIO_THEME_IDS.map(id => {
                  const item = STUDIO_THEMES[id]
                  return (
                    <button
                      key={id}
                      type="button"
                      className={deck.theme === id ? 'primary' : 'outline'}
                      style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                      onClick={() => setDeck(prev => ({ ...prev, theme: id }))}
                    >
                      <span
                        className="studio-swatch"
                        style={{
                          background: `linear-gradient(135deg, ${item.bgStart}, ${item.tones.active.fill})`,
                        }}
                      />
                      <span>
                        <strong>{t(item.name)}</strong>
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Bottom Storyboard Timeline */}
      <section className="panel studio-timeline">
        <div className="studio-timeline-head">
          <strong>
            {t('故事板时间轴|Storyboard')} ({deck.frames.length} {t('帧|frames')})
          </strong>
          <div className="row wrap">
            <button
              type="button"
              className="outline"
              onClick={() => {
                setPlaying(false)
                const res = duplicateFrameAt(deck, safeIdx)
                setDeck(res.deck)
                setFrameIndex(res.nextIndex)
              }}
            >
              <Copy />
              {t('复制当前帧|Duplicate')}
            </button>
            <button
              type="button"
              className="icon outline"
              aria-label={t('向前移动一帧|Move frame left')}
              disabled={safeIdx <= 0}
              onClick={() => {
                const res = moveFrame(deck, safeIdx, safeIdx - 1)
                setDeck(res.deck)
                setFrameIndex(res.nextIndex)
              }}
            >
              <ArrowLeft />
            </button>
            <button
              type="button"
              className="icon outline"
              aria-label={t('向后移动一帧|Move frame right')}
              disabled={safeIdx >= deck.frames.length - 1}
              onClick={() => {
                const res = moveFrame(deck, safeIdx, safeIdx + 1)
                setDeck(res.deck)
                setFrameIndex(res.nextIndex)
              }}
            >
              <ArrowRight />
            </button>
            <button
              type="button"
              className="icon outline"
              aria-label={t('删除当前帧|Delete frame')}
              disabled={deck.frames.length <= 1}
              onClick={() => {
                setPlaying(false)
                const res = deleteFrameAt(deck, safeIdx)
                setDeck(res.deck)
                setFrameIndex(res.nextIndex)
                setSelected(null)
              }}
            >
              <Trash2 />
            </button>
          </div>
        </div>

        <div className="studio-timeline-strip">
          {deck.frames.map((frame, idx) => (
            <button
              key={frame.id}
              type="button"
              className={`studio-thumb ${idx === safeIdx ? 'is-active' : ''}`}
              onClick={() => {
                setPlaying(false)
                setFrameIndex(idx)
                setSelected(null)
              }}
            >
              <div className="studio-thumb-svg">
                <SceneSvg deck={deck} frameIndex={idx} />
              </div>
              <div className="studio-thumb-meta">
                <span>
                  {idx + 1}. {frame.title}
                </span>
                <small>{(frame.durationMs / 1000).toFixed(1)}s</small>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Export Dialog (M2 + M4: GIF / WebM / iframe Embed / SVG ZIP / PNG / JSON) */}
      {exportOpen && (
        <Dialog title={t('导出算法动画、视频与嵌入卡片|Export Animation, Video & Embed')} onClose={() => setExportOpen(false)}>
          <div className="studio-export-grid">
            <label className="studio-toggle-row">
              <span>{t('启用帧间平滑补间过渡（GIF / WebM）|Smooth inter-frame tweening (GIF / WebM)')}</span>
              <input
                type="checkbox"
                checked={smoothExport}
                onChange={e => setSmoothExport(e.target.checked)}
              />
            </label>

            {/* 1. GIF */}
            <div className="studio-export-card">
              <h3>
                <Film />
                {t('GIF 动图（博客 / 微信 / Notion 直贴）|Animated GIF')}
              </h3>
              <p>
                {t(
                  `共 ${deck.frames.length} 帧，总时长 ${totalDurationSec}s，保留每帧独立停留节奏。|${deck.frames.length} frames, ${totalDurationSec}s total, preserving per-frame timings.`,
                )}
              </p>
              <div className="row wrap">
                <select
                  aria-label={t('GIF 宽度|GIF width')}
                  value={gifWidth}
                  onChange={e => setGifWidth(Number(e.target.value))}
                >
                  <option value={640}>640px · {t('轻量小体积|Compact')}</option>
                  <option value={860}>860px · {t('博客推荐|Recommended')}</option>
                  <option value={1200}>1200px · {t('高清大屏|HD')}</option>
                </select>
                <label className="row" style={{ fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={gifLoop}
                    onChange={e => setGifLoop(e.target.checked)}
                  />
                  {t('循环播放|Loop forever')}
                </label>
                <button
                  type="button"
                  className="primary"
                  disabled={exporting !== null}
                  onClick={() => void handleExportGif()}
                >
                  <Download />
                  {exporting === 'gif' ? t('正在编码 GIF…|Encoding GIF…') : t('生成并下载 GIF|Generate GIF')}
                </button>
              </div>

              {gifResult && (
                <div className="studio-field">
                  <img src={gifResult.url} alt="GIF preview" className="studio-gif-preview" />
                  <small className="studio-hint">
                    {gifResult.width} × {gifResult.height} · {formatBytes(gifResult.bytes)}
                  </small>
                </div>
              )}
            </div>

            {/* 2. WebM Video */}
            <div className="studio-export-card">
              <h3>
                <Video />
                {t('WebM 高清视频（B站 / YouTube / PPT 嵌入）|WebM HD Video')}
              </h3>
              <p>
                {webmSupported
                  ? t('流畅 30/60fps 补间录制，体积远小于 GIF，画质更锐利。|Crisp 30/60fps smooth recording — sharper and smaller than GIF.')
                  : t('当前浏览器不支持 MediaRecorder WebM 录制，请使用 Chrome / Edge / Firefox。|MediaRecorder WebM is unavailable in this browser; try Chrome / Edge / Firefox.')}
              </p>
              <div className="row wrap">
                <select
                  aria-label={t('视频分辨率|Video width')}
                  value={webmWidth}
                  onChange={e => setWebmWidth(Number(e.target.value))}
                >
                  <option value={1280}>1280px · 720p HD</option>
                  <option value={1920}>1920px · 1080p Full HD</option>
                </select>
                <select
                  aria-label={t('视频帧率|Video FPS')}
                  value={webmFps}
                  onChange={e => setWebmFps(Number(e.target.value))}
                >
                  <option value={30}>30 fps</option>
                  <option value={60}>60 fps</option>
                </select>
                <button
                  type="button"
                  className="primary"
                  disabled={!webmSupported || exporting !== null}
                  onClick={() => void handleExportWebm()}
                >
                  <Download />
                  {exporting === 'webm' ? t('正在录制 WebM…|Recording WebM…') : t('录制并下载 WebM|Export WebM')}
                </button>
              </div>

              {webmResult && (
                <div className="studio-field">
                  <video src={webmResult.url} controls loop className="studio-gif-preview" />
                  <small className="studio-hint">
                    {webmResult.width} × {webmResult.height} · {formatBytes(webmResult.bytes)}
                  </small>
                </div>
              )}
            </div>

            {exportProgress && exporting && (
              <div className="studio-field">
                <small className="studio-hint">
                  {exportProgress.label} ({exportProgress.cur} / {exportProgress.total})
                </small>
                <div className="studio-progress" aria-label="Export progress">
                  <div
                    style={{
                      width: `${Math.round((exportProgress.cur / Math.max(1, exportProgress.total)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* 3. Lightweight iframe Embed Card */}
            {embedInfo && (
              <div className="studio-export-card">
                <h3>
                  <Globe />
                  {t('轻量 iframe 嵌入卡片（Notion / 博客交互播放）|Lightweight iframe Embed')}
                </h3>
                <p>
                  {t(
                    `零后端静态 URL 压缩编码（${formatBytes(embedInfo.length)}），读者可在博客或 Notion 内交互单步播放。|Zero-backend compressed URL (${formatBytes(embedInfo.length)}) for interactive playback inside Notion or blogs.`,
                  )}
                </p>
                {embedInfo.tooLargeForUrl && (
                  <p className="studio-warn">
                    {t(
                      '当前动画数据较长（> 16 KB），部分平台可能截断超长 URL；建议精简帧数或改用 GIF/WebM。|Payload exceeds 16 KB; some platforms truncate very long URLs. Consider fewer frames or GIF/WebM.',
                    )}
                  </p>
                )}
                <textarea readOnly className="studio-embed-code" value={embedInfo.snippet} />
                <div className="row wrap">
                  <button
                    type="button"
                    className="outline"
                    onClick={() => void copyText(embedInfo.snippet, 'iframe')}
                  >
                    <Copy />
                    {copiedEmbed === 'iframe' ? t('已复制！|Copied!') : t('复制 iframe 代码|Copy iframe')}
                  </button>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => void copyText(embedInfo.url, 'url')}
                  >
                    <Copy />
                    {copiedEmbed === 'url' ? t('已复制！|Copied!') : t('复制嵌入链接|Copy URL')}
                  </button>
                  <a
                    className="button outline"
                    href={embedInfo.fragment}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink />
                    {t('新标签预览|Preview')}
                  </a>
                </div>
              </div>
            )}

            {/* 4. SVG ZIP + Static Frame + Project JSON */}
            <div className="studio-export-card">
              <h3>
                <ImageIcon />
                {t('高清矢量 SVG / PNG 与工程文件|Vector SVG, PNG & Project JSON')}
              </h3>
              <div className="row wrap">
                <button type="button" className="outline" onClick={handleExportSvgZip}>
                  <Download />
                  {t(`${deck.frames.length} 帧 SVG (.zip)|${deck.frames.length} SVGs (.zip)`)}
                </button>
                <button type="button" className="outline" onClick={() => downloadSingleSvg(deck, safeIdx)}>
                  <Download />
                  {t('当前帧 SVG|Frame SVG')}
                </button>
                <button type="button" className="outline" onClick={() => void handleExportPng()}>
                  <Download />
                  {t('当前帧 PNG|Frame PNG')}
                </button>
                <button type="button" className="outline" onClick={() => downloadDeckJson(deck)}>
                  <FileJson />
                  {t('工程 (.algodeck.json)|Project JSON')}
                </button>
              </div>
            </div>
          </div>
        </Dialog>
      )}

      {/* Save to My Animations Dialog */}
      {saveOpen && (
        <Dialog title={t('保存动画作品到本地|Save Animation Locally')} onClose={() => setSaveOpen(false)}>
          <div className="studio-field" style={{ minWidth: 'min(360px, 78vw)' }}>
            <label htmlFor="studio-save-name">{t('作品名称|Animation name')}</label>
            <input
              id="studio-save-name"
              value={saveName}
              maxLength={80}
              onChange={e => setSaveName(e.target.value)}
            />
            <div className="row" style={{ marginTop: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="outline" onClick={() => setSaveOpen(false)}>
                {t('取消|Cancel')}
              </button>
              <button type="button" className="primary" onClick={handleSaveToLibrary}>
                <Save />
                {t('保存作品|Save')}
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {/* Quick Guide & Keyboard Shortcuts Dialog */}
      {helpOpen && (
        <Dialog title={t('AlgoLab Studio 创作指南与快捷键|Studio Guide & Shortcuts')} onClose={() => setHelpOpen(false)}>
          <div className="prose" style={{ maxWidth: 480 }}>
            <p>
              {t(
                '选择 11 套招牌模板、从 25 节算法演示或 TS / Python / C 代码调试器一键导入，或从空白画布自由搭建算法图解，支持帧间平滑补间与全格式无后端导出。|Start from 11 flagship presets, import from 25 demos or the TS / Python / C Code Debugger, or build from a blank canvas with smooth tweening and zero-backend multi-format export.',
              )}
            </p>
            <ul>
              <li><code>V / N / E / T</code> — {t('切换 拖拽 / 加节点 / 连边 / 标注 工具|Switch Select / Add Node / Connect / Callout')}</li>
              <li><code>Space / ← / →</code> — {t('预览播放、上一帧、下一帧|Play/Pause, Previous & Next frame')}</li>
              <li><code>Ctrl+Z / Ctrl+Shift+Z</code> — {t('撤销与重做（最多 50 步）|Undo & Redo (up to 50 steps)')}</li>
              <li><code>Delete / Backspace</code> — {t('删除选中节点、边、标注或数组元素|Delete selected node, edge, callout or array cell')}</li>
              <li>{t('双击画布任意元素即可快速改值；开启「同步后续帧」拖好第 1 帧布局，后续帧自动对齐。|Double-click any element to edit value/weight; keep "Sync layout" ON to align all following frames.')}</li>
            </ul>
          </div>
        </Dialog>
      )}
    </div>
  )
}
