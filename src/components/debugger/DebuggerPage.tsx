import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CircleHelp,
  Copy,
  CornerDownRight,
  CornerUpLeft,
  Download,
  FileUp,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Zap,
} from 'lucide-react'
import { downloadJson } from '../../core/experiment'
import { usePlatform } from '../../learning'
import { useText } from '../../locale'
import { inferStepView } from '../../sandbox/infer'
import { CSandboxRunner } from '../../sandbox/c/runner'
import { PythonSandboxRunner, type PythonRuntimeStatus } from '../../sandbox/python/runner'
import { JsSandboxRunner } from '../../sandbox/runner'
import { parseSnippet, serializeSnippet, snippetShareFragment } from '../../sandbox/share'
import { debuggerTemplates, getTemplateById, getTemplateVariant } from '../../sandbox/templates'
import type { RunResult, RunnerAdapter, SandboxLanguage, TestCase } from '../../sandbox/types'
import { deckFromDebuggerTrace } from '../../studio/importers'
import { usePlayback } from '../../useSearchPlayback'
import { Dialog } from '../Dialog'
import { CodeEditor } from './CodeEditor'
import { DebugInspector } from './DebugInspector'
import { VisualStage } from './VisualStage'

type DebuggerModal = 'save' | 'share' | 'import' | 'help'

const templateGroups = [...new Set(debuggerTemplates.map(item => item.group))]

const DEBUGGER_LANGUAGES: { id: SandboxLanguage; label: string }[] = [
  { id: 'typescript', label: 'TypeScript / JS' },
  { id: 'python', label: 'Python 3' },
  { id: 'c', label: 'C (C99)' },
]

function studioLanguageLabel(language: SandboxLanguage): string {
  if (language === 'c') return 'C'
  if (language === 'python') return 'Python'
  return 'TypeScript'
}

export function DebuggerPage({
  templateId,
  initialSnippet,
  onConsumeInitial,
}: {
  templateId?: string
  initialSnippet?: { code: string; inputCode: string; name?: string; language?: SandboxLanguage } | null
  onConsumeInitial?: () => void
}) {
  const { learning, setLearning, message, openDeck } = usePlatform()
  const t = useText()
  const initialTemplate = getTemplateById(templateId)
  const initialLang: SandboxLanguage =
    initialSnippet?.language === 'python'
      ? 'python'
      : initialSnippet?.language === 'c'
        ? 'c'
        : !initialSnippet && learning.language === 'C'
          ? 'c'
          : 'typescript'
  const initialVariant = getTemplateVariant(initialTemplate, initialLang)

  const [language, setLanguage] = useState<SandboxLanguage>(initialLang)
  const [pythonStatus, setPythonStatus] = useState<PythonRuntimeStatus>('idle')
  const [selectedTemplateId, setSelectedTemplateId] = useState(initialTemplate.id)
  const [code, setCode] = useState(() => initialSnippet?.code ?? initialVariant.code)
  const [cases, setCases] = useState<TestCase[]>(() =>
    initialSnippet
      ? [{ id: 'loaded', name: initialSnippet.name || '已载入用例|Loaded case', inputCode: initialSnippet.inputCode }]
      : initialVariant.cases,
  )
  const [activeCaseId, setActiveCaseId] = useState(() =>
    initialSnippet ? 'loaded' : initialVariant.cases[0]?.id ?? 'custom',
  )
  const [inputCode, setInputCode] = useState(
    () => initialSnippet?.inputCode ?? initialVariant.cases[0]?.inputCode ?? '',
  )
  const [breakpoints, setBreakpoints] = useState<number[]>([])
  const [maxSteps, setMaxSteps] = useState(2000)
  const [speed, setSpeed] = useState(6)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<RunResult | null>(null)
  const [selectedFrame, setSelectedFrame] = useState<number | undefined>(undefined)
  const [modal, setModal] = useState<DebuggerModal | undefined>(undefined)
  const [saveName, setSaveName] = useState('')
  const [modalError, setModalError] = useState('')
  const [copied, setCopied] = useState(false)

  const runnersRef = useRef<Partial<Record<SandboxLanguage, RunnerAdapter>>>({})
  const runCounter = useRef(0)

  const getRunner = useCallback((lang: SandboxLanguage): RunnerAdapter => {
    const key: SandboxLanguage = lang === 'javascript' ? 'typescript' : lang
    let runner = runnersRef.current[key]
    if (!runner) {
      if (key === 'c') runner = new CSandboxRunner()
      else if (key === 'python') runner = new PythonSandboxRunner(setPythonStatus)
      else runner = new JsSandboxRunner()
      runnersRef.current[key] = runner
    }
    return runner
  }, [])

  useEffect(() => {
    const runners = runnersRef.current
    return () => {
      for (const r of Object.values(runners)) {
        r?.dispose()
      }
      runnersRef.current = {}
    }
  }, [])

  // Handle initial snippet consumption once loaded
  useEffect(() => {
    if (initialSnippet && onConsumeInitial) onConsumeInitial()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const steps = result?.steps ?? []
  const total = Math.max(0, steps.length - 1)
  const breakpointSet = useMemo(() => new Set(breakpoints), [breakpoints])

  const stopAt = useCallback(
    (pos: number) => {
      const target = steps[pos]
      return target ? breakpointSet.has(target.line) : false
    },
    [steps, breakpointSet],
  )

  const player = usePlayback(total, speed, stopAt)

  const execute = useCallback(
    async (src: string, testInput: string, limit = maxSteps, lang: SandboxLanguage = language) => {
      const runner = getRunner(lang)
      const id = ++runCounter.current
      player.pause()
      setRunning(true)
      const res = await runner.run(src, { inputCode: testInput, maxSteps: limit })
      if (runCounter.current !== id) return
      setResult(res)
      setSelectedFrame(undefined)
      player.seek(0)
      setRunning(false)
    },
    [getRunner, language, maxSteps, player],
  )

  // Auto-run once on mount so the user immediately sees live visualizations
  useEffect(() => {
    void execute(code, inputCode, maxSteps, language)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Respond when URL templateId changes while staying on debugger page
  useEffect(() => {
    if (!templateId || templateId === selectedTemplateId) return
    const next = debuggerTemplates.find(item => item.id === templateId)
    if (!next) return
    const variant = getTemplateVariant(next, language)
    setSelectedTemplateId(next.id)
    setCode(variant.code)
    setCases(variant.cases)
    const first = variant.cases[0]
    setActiveCaseId(first?.id ?? 'custom')
    setInputCode(first?.inputCode ?? '')
    setBreakpoints([])
    void execute(variant.code, first?.inputCode ?? '', maxSteps, language)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId])

  const position = Math.min(player.position, total)
  const currentStep = steps[position]
  const prevStep = position > 0 ? steps[position - 1] : undefined
  const effectiveStep = useMemo(() => {
    if (!currentStep || (currentStep.viz && currentStep.viz.length > 0)) return currentStep
    for (let i = position - 1; i >= 0; i--) {
      const prior = steps[i]
      if (prior?.viz && prior.viz.length > 0) {
        return { ...currentStep, viz: prior.viz }
      }
    }
    return currentStep
  }, [currentStep, position, steps])
  const view = useMemo(
    () => inferStepView(effectiveStep, prevStep, selectedFrame),
    [effectiveStep, prevStep, selectedFrame],
  )

  const activeLine = currentStep?.line ?? null
  const errorLine = result?.error?.line ?? null

  function toggleBreakpoint(line: number) {
    setBreakpoints(prev => (prev.includes(line) ? prev.filter(n => n !== line) : [...prev, line]))
  }

  function applyTemplate(id: string, targetLang: SandboxLanguage = language) {
    const tpl = getTemplateById(id)
    const variant = getTemplateVariant(tpl, targetLang)
    setSelectedTemplateId(tpl.id)
    setCode(variant.code)
    setCases(variant.cases)
    const first = variant.cases[0]
    setActiveCaseId(first?.id ?? 'custom')
    setInputCode(first?.inputCode ?? '')
    setBreakpoints([])
    void execute(variant.code, first?.inputCode ?? '', maxSteps, targetLang)
  }

  function switchLanguage(nextLang: SandboxLanguage) {
    if (nextLang === language) return
    setLanguage(nextLang)
    applyTemplate(selectedTemplateId, nextLang)
  }

  function selectCase(tc: TestCase) {
    setActiveCaseId(tc.id)
    setInputCode(tc.inputCode)
    void execute(code, tc.inputCode, maxSteps, language)
  }

  function addCustomCase() {
    const id = 'case-' + Date.now()
    const next: TestCase = {
      id,
      name: `${t('用例|Case')} ${cases.length + 1}`,
      inputCode,
    }
    setCases(prev => [...prev, next])
    setActiveCaseId(id)
  }

  const stepOver = useCallback(() => {
    if (!steps.length || position >= total) return
    const baseDepth = steps[position].stack.length
    let next = position + 1
    while (next < total && steps[next].stack.length > baseDepth && !breakpointSet.has(steps[next].line)) {
      next++
    }
    setSelectedFrame(undefined)
    player.seek(next)
  }, [steps, position, total, breakpointSet, player])

  const stepOut = useCallback(() => {
    if (!steps.length || position >= total) return
    const baseDepth = steps[position].stack.length
    if (baseDepth <= 1) {
      player.seek(total)
      return
    }
    let next = position + 1
    while (next < total && steps[next].stack.length >= baseDepth && !breakpointSet.has(steps[next].line)) {
      next++
    }
    setSelectedFrame(undefined)
    player.seek(next)
  }, [steps, position, total, breakpointSet, player])

  // Global keyboard shortcuts when focus is outside editor/inputs
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input,button,select,textarea,a,[contenteditable],.cm-editor')) return
      if (event.key === ' ') player.toggle()
      else if (event.key === 'ArrowLeft') player.seek(position - 1)
      else if (event.key === 'ArrowRight') player.seek(position + 1)
      else if (event.key === 'F10') stepOver()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [player, position, stepOver])

  const shareUrl =
    modal === 'share' ? location.origin + location.pathname + snippetShareFragment(code, inputCode, language) : ''
  const PrimaryIcon = player.playing ? Pause : Play
  const playLabel = player.playing
    ? '暂停|Pause'
    : position >= total && total > 0
      ? '重播|Replay'
      : position > 0
        ? '继续|Resume'
        : '播放|Play'

  return (
    <div className="dbg-page">
      <div className="page-heading dbg-top">
        <div>
          <h1>{t('算法代码调试器|Code visual debugger')}</h1>
          <p>
            {t(
              '编写或粘贴真实 TypeScript / JS、Python 3 或 C99 算法，在隔离沙盒中逐行追踪数组指针、DP 矩阵、链表、树与调用栈。|Write or paste real TypeScript/JS, Python 3, or C99 code. Trace arrays, pointers, DP matrices, lists, trees and call stacks in an isolated sandbox.',
            )}
          </p>
        </div>
        <div className="row wrap">
          <select
            aria-label={t('选择编程语言|Choose language')}
            value={language}
            onChange={e => switchLanguage(e.target.value as SandboxLanguage)}
          >
            {DEBUGGER_LANGUAGES.map(item => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            aria-label={t('选择算法模板|Choose a template')}
            value={selectedTemplateId}
            onChange={e => applyTemplate(e.target.value)}
          >
            {templateGroups.map(group => (
              <optgroup key={group} label={t(group)}>
                {debuggerTemplates
                  .filter(item => item.group === group)
                  .map(item => (
                    <option key={item.id} value={item.id}>
                      {t(item.name)}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <select
            aria-label={t('最大步数上限|Step limit')}
            value={maxSteps}
            onChange={e => setMaxSteps(Number(e.target.value))}
          >
            {[500, 2000, 5000].map(n => (
              <option key={n} value={n}>
                {n} {t('步上限|max steps')}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="primary"
            disabled={running}
            onClick={() => void execute(code, inputCode, maxSteps, language)}
          >
            <Zap />
            {running ? t('运行中…|Running…') : t('运行并追踪|Run & trace')}
          </button>
          <button
            type="button"
            className="outline"
            disabled={!steps.length}
            onClick={() => {
              const tpl = getTemplateById(selectedTemplateId)
              const deck = deckFromDebuggerTrace(t(tpl.name), code, steps, {
                locale: learning.locale,
                language: studioLanguageLabel(language),
              })
              openDeck(deck)
              message(t(`已导入 ${deck.frames.length} 帧到动画工作室。|Sent ${deck.frames.length} frames to Studio.`))
            }}
          >
            <Sparkles />
            {t('生成动图|To Studio')}
          </button>
          <button
            type="button"
            className="outline"
            onClick={() => {
              setModalError('')
              setSaveName('')
              setModal('save')
            }}
          >
            <Save />
            {t('保存|Save')}
          </button>
          <button
            type="button"
            className="outline"
            onClick={() => {
              setModalError('')
              setCopied(false)
              setModal('share')
            }}
          >
            <Share2 />
            {t('分享|Share')}
          </button>
          <button
            type="button"
            className="icon outline"
            title={t('导入片段|Import snippet')}
            aria-label={t('导入片段|Import snippet')}
            onClick={() => {
              setModalError('')
              setModal('import')
            }}
          >
            <FileUp />
          </button>
          <button
            type="button"
            className="icon outline"
            title={t('使用指南与 viz API|Guide & viz API')}
            aria-label={t('使用指南与 viz API|Guide & viz API')}
            onClick={() => {
              setModalError('')
              setModal('help')
            }}
          >
            <CircleHelp />
          </button>
        </div>
      </div>

      <div className="dbg-workbench">
        {/* Left: Code Editor & Test Cases */}
        <section className="panel dbg-editor-pane">
          <div className="dbg-pane-head row between">
            <div className="row">
              <strong>
                {language === 'c' ? 'C (C99)' : language === 'python' ? 'Python 3' : 'TypeScript / JS'}
              </strong>
              <small>{t('点击行号左侧设断点 · Ctrl+Enter 运行|Click gutter for breakpoints · Ctrl+Enter to run')}</small>
            </div>
            {breakpoints.length > 0 && (
              <button type="button" className="dbg-clear-bp" onClick={() => setBreakpoints([])}>
                {t('清除断点|Clear')} ({breakpoints.length})
              </button>
            )}
          </div>

          {language === 'python' && pythonStatus === 'loading' && (
            <div className="dbg-status-banner" role="status">
              {t(
                '正在首次加载 Python (Pyodide) 浏览器运行时，请稍候（加载完成后将常驻内存，后续执行毫秒级响应）…|Loading Python (Pyodide) runtime for the first time (cached in worker afterwards for instant runs)…',
              )}
            </div>
          )}

          <div className="dbg-editor-wrap">
            <CodeEditor
              value={code}
              onChange={setCode}
              language={language}
              activeLine={activeLine}
              errorLine={errorLine}
              breakpoints={breakpoints}
              onToggleBreakpoint={toggleBreakpoint}
              onRun={() => void execute(code, inputCode, maxSteps, language)}
              dark={learning.dark}
            />
          </div>

          {result?.error && (
            <div className="dbg-error-box" role="alert">
              <AlertTriangle />
              <div>
                <strong>
                  {result.error.phase === 'compile'
                    ? t('语法错误|Syntax error')
                    : result.error.phase === 'limit'
                      ? t('触发步数上限|Step limit reached')
                      : result.error.phase === 'timeout'
                        ? t('执行超时|Execution timed out')
                        : t('运行时错误|Runtime error')}
                  {result.error.line ? ` · L${result.error.line}` : ''}
                </strong>
                <p>{result.error.message}</p>
              </div>
            </div>
          )}

          <div className="dbg-cases">
            <div className="row between wrap">
              <div className="dbg-case-tabs">
                {cases.map(tc => (
                  <button
                    key={tc.id}
                    type="button"
                    aria-pressed={tc.id === activeCaseId}
                    onClick={() => selectCase(tc)}
                  >
                    {t(tc.name)}
                  </button>
                ))}
                <button
                  type="button"
                  className="icon-xs"
                  title={t('保存为新用例|Save as new case')}
                  aria-label={t('保存为新用例|Save as new case')}
                  onClick={addCustomCase}
                >
                  <Plus />
                </button>
              </div>
              <small>{t('调用入口（可留空）|Entry call (optional)')}</small>
            </div>
            <div className="dbg-input-row">
              <input
                aria-label={t('测试入口调用|Test invocation')}
                value={inputCode}
                onChange={e => {
                  const val = e.target.value
                  setInputCode(val)
                  setCases(prev => prev.map(c => (c.id === activeCaseId ? { ...c, inputCode: val } : c)))
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') void execute(code, inputCode, maxSteps, language)
                }}
                placeholder={
                  language === 'c'
                    ? t('例如：int a[] = {1, 3, 5, 7}; binarySearch(a, 4, 5);（留空则运行 main()）|e.g. int a[] = {1, 3, 5, 7}; binarySearch(a, 4, 5); (leave empty for main())')
                    : language === 'python'
                      ? t('例如：binary_search([1, 3, 5, 7], 5)（留空则直接执行顶层代码）|e.g. binary_search([1, 3, 5, 7], 5) (leave empty to run top-level)')
                      : t('例如：binarySearch([1, 3, 5, 7], 5)|e.g. binarySearch([1, 3, 5, 7], 5)')
                }
              />
              <button
                type="button"
                className="outline"
                disabled={running}
                onClick={() => void execute(code, inputCode, maxSteps, language)}
              >
                <Play />
              </button>
            </div>
          </div>
        </section>

        {/* Center: Visual Stage & Time-Travel Player */}
        <section className="panel dbg-stage-pane">
          <div className="dbg-pane-head row between wrap">
            <div className="row wrap">
              <strong>{t('可视化舞台|Visual stage')}</strong>
              {currentStep && (
                <span className="tag">
                  L{currentStep.line} · {currentStep.kind}
                </span>
              )}
              {result && (
                <small>
                  {result.totalSteps} {t('步|steps')} · {result.elapsedMs.toFixed(1)} ms
                </small>
              )}
            </div>
            {result?.truncated && (
              <span className="tag danger">{t('已截断|Truncated')}</span>
            )}
          </div>

          <VisualStage cards={view.cards} note={currentStep?.note} hasRun={result !== null} />

          <div className="player dbg-player">
            <div className="timeline">
              <input
                type="range"
                min={0}
                max={total}
                value={position}
                disabled={steps.length === 0}
                aria-label={t('执行时间轴|Execution timeline')}
                onChange={e => {
                  setSelectedFrame(undefined)
                  player.seek(Number(e.target.value))
                }}
              />
              <output>
                {steps.length ? position + 1 : 0} / {steps.length}
              </output>
            </div>
            <div className="row wrap">
              <button
                type="button"
                className="icon"
                disabled={position <= 0}
                title={t('上一步 (←)|Step back (←)')}
                aria-label={t('上一步|Step back')}
                onClick={() => {
                  setSelectedFrame(undefined)
                  player.seek(position - 1)
                }}
              >
                <SkipBack />
              </button>
              <button
                type="button"
                className="primary"
                disabled={total === 0}
                onClick={player.toggle}
              >
                <PrimaryIcon fill="currentColor" />
                {t(playLabel)}
              </button>
              <button
                type="button"
                className="icon"
                disabled={position >= total}
                title={t('单步前进 (→)|Step into (→)')}
                aria-label={t('单步前进|Step into')}
                onClick={() => {
                  setSelectedFrame(undefined)
                  player.seek(position + 1)
                }}
              >
                <SkipForward />
              </button>
              <button
                type="button"
                className="icon"
                disabled={position >= total}
                title={t('步过子调用 (F10)|Step over (F10)')}
                aria-label={t('步过子调用|Step over')}
                onClick={stepOver}
              >
                <CornerDownRight />
              </button>
              <button
                type="button"
                className="icon"
                disabled={position >= total}
                title={t('跳出当前函数|Step out')}
                aria-label={t('跳出当前函数|Step out')}
                onClick={stepOut}
              >
                <CornerUpLeft />
              </button>
              <button
                type="button"
                className="icon"
                disabled={steps.length === 0}
                title={t('回到第 1 步|Reset to start')}
                aria-label={t('回到第 1 步|Reset to start')}
                onClick={() => {
                  setSelectedFrame(undefined)
                  player.seek(0)
                }}
              >
                <RotateCcw />
              </button>
              <label className="speed">
                {t('速度|Speed')}
                <input
                  type="range"
                  min={1}
                  max={30}
                  value={speed}
                  aria-label={t('播放速度|Playback speed')}
                  onChange={e => setSpeed(Number(e.target.value))}
                />
                <output>{speed}/s</output>
              </label>
            </div>
          </div>
        </section>

        {/* Right: Call Stack, Variables & Console */}
        <DebugInspector
          step={currentStep}
          watches={view.watches}
          refs={view.refs}
          logs={result?.logs ?? []}
          selectedFrame={selectedFrame}
          onSelectFrame={setSelectedFrame}
          onSeekStep={idx => {
            setSelectedFrame(undefined)
            player.seek(Math.min(total, Math.max(0, idx)))
          }}
          returnValue={result?.returnValue}
        />
      </div>

      {modal && (
        <Dialog
          title={t(
            modal === 'save'
              ? '保存代码片段|Save snippet'
              : modal === 'share'
                ? '分享与导出代码|Share & export code'
                : modal === 'import'
                  ? '导入代码片段|Import snippet'
                  : '调试器与 viz SDK 指南|Debugger & viz SDK guide',
          )}
          wide={modal === 'help'}
          onClose={() => setModal(undefined)}
        >
          {modal === 'save' && (
            <form
              onSubmit={e => {
                e.preventDefault()
                if (!saveName.trim()) return
                const item = {
                  id: 'snip-' + Date.now(),
                  name: saveName.trim(),
                  time: Date.now(),
                  code,
                  inputCode,
                  language,
                }
                setLearning({ ...learning, snippets: [item, ...learning.snippets] })
                message(t('已保存到学习中心的代码片段。|Saved to My learning snippets.'))
                setModal(undefined)
              }}
            >
              <label>
                {t('片段名称|Snippet name')}
                <input
                  required
                  autoFocus
                  maxLength={60}
                  value={saveName}
                  onChange={e => setSaveName(e.target.value)}
                  placeholder={t('例如，滑动窗口模板|e.g. Sliding window template')}
                />
              </label>
              <p>
                {t(
                  '代码与测试入口保存在本机浏览器，可在「学习中心 → 代码片段」重新打开。|Saved locally in this browser. Reopen anytime from My learning → Snippets.',
                )}
              </p>
              <button className="primary" disabled={!saveName.trim()}>
                <Save />
                {t('保存到本机|Save locally')}
              </button>
            </form>
          )}

          {modal === 'share' && (
            <>
              <p>
                {t(
                  '分享链接把代码和测试入口编码在 URL 片段中，不经服务器存储。|The share URL encodes code and test input in the hash fragment without any server.',
                )}
              </p>
              <input
                aria-label={t('分享链接|Share URL')}
                readOnly
                value={shareUrl}
                onFocus={e => e.target.select()}
              />
              <div className="row wrap">
                <button
                  type="button"
                  className="primary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(shareUrl)
                      setCopied(true)
                      setModalError('')
                    } catch {
                      setModalError(t('请选中上方链接手动复制。|Select the URL above and copy manually.'))
                    }
                  }}
                >
                  <Copy />
                  {t(copied ? '已复制|Copied' : '复制链接|Copy link')}
                </button>
                <button
                  type="button"
                  className="outline"
                  onClick={() => downloadJson('algorithm-snippet.json', serializeSnippet(code, inputCode, undefined, language))}
                >
                  <Download />
                  {t('导出 JSON|Export JSON')}
                </button>
              </div>
            </>
          )}

          {modal === 'import' && (
            <>
              <p>
                {t(
                  '选择之前导出的代码片段 JSON 文件，载入后将替换当前编辑器内容。|Choose an exported snippet JSON file to load into the editor.',
                )}
              </p>
              <label className="upload">
                <FileUp />
                {t('选择文件|Choose file')}
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={async e => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    e.target.value = ''
                    try {
                      if (file.size > 65536) throw Error('Too large')
                      const parsed = parseSnippet(JSON.parse(await file.text()))
                      const nextLang: SandboxLanguage =
                        parsed.language === 'c' ? 'c' : parsed.language === 'python' ? 'python' : 'typescript'
                      setLanguage(nextLang)
                      setCode(parsed.code)
                      setInputCode(parsed.inputCode)
                      setCases([{ id: 'imported', name: parsed.name || '导入用例|Imported', inputCode: parsed.inputCode }])
                      setActiveCaseId('imported')
                      setBreakpoints([])
                      setModal(undefined)
                      void execute(parsed.code, parsed.inputCode, maxSteps, nextLang)
                    } catch {
                      setModalError(t('文件格式无效或超出大小限制。|Invalid snippet JSON or file too large.'))
                    }
                  }}
                />
              </label>
            </>
          )}

          {modal === 'help' && (
            <div className="help dbg-help">
              <h3>{t('1. 零配置自动可视化（TS/JS、Python 3 与 C99）|1. Zero-config auto-visualization (TS/JS, Python 3 & C99)')}</h3>
              <p>
                {t(
                  '直接编写普通 JS/TS、Python 3 或 C99 算法，调试器会自动识别一维数组/列表（并绑定 i/j/left/right/mid/slow/fast 等整型索引指针）、二维数组（DP 矩阵 / 棋盘）、链表（ListNode，含环检测）、二叉树（TreeNode）、邻接表图以及 Map/dict/Set。|Write regular JS/TS, Python 3, or C99 algorithms. Arrays/lists (+ integer index pointers), 2D DP matrices/boards, linked lists (with cycle detection), binary trees, adjacency graphs, and Map/dict/Set are visualized automatically.',
                )}
              </p>
              <h3>{t('2. Python 3 与 C99 执行说明|2. Python 3 & C99 execution notes')}</h3>
              <p>
                {t(
                  'Python 3 模式在浏览器独立 Web Worker 中通过 Pyodide (CPython WASM) + sys.settrace 真实逐行执行，支持完整 Python 语法、print 输出与 viz.* SDK；首次切换会从 CDN 懒加载运行时，随后常驻内存秒级响应。C99 模式采用内置离线解释器（无需联网），支持数组、指针、typedef struct、malloc/free、printf 与 viz_note()。|Python 3 runs real CPython (Pyodide WASM) with sys.settrace in a Web Worker (lazy-loaded on first use, cached afterwards) with full viz.* SDK support. C99 runs 100% offline via the built-in AST interpreter supporting pointers, structs, malloc/free, printf, and viz_note().',
                )}
              </p>
              <h3>{t('3. 进阶显式标注（TS/JS 与 Python 均支持 viz SDK）|3. Explicit viz SDK (TS/JS & Python)')}</h3>
              <pre className="dbg-api-pre">{`viz.array(nums, { pointers: { l, r }, highlight: [mid], sorted: [0], label: 'nums' })
viz.matrix(dp, { active: [[i, j]], label: 'DP Table' })
viz.graph([{ id: 'A', state: 'active' }, 'B'], [['A', 'B', 5]], { directed: true })
viz.tree(root, { activeValues: [node.val], label: 'BST' })
viz.grid({ rows: 5, cols: 5, start: [0,0], goal: [4,4], visited: [[0,1]] })
viz.note('Explain current step...')`}</pre>
              <h3>{t('4. 沙盒安全限制|4. Sandbox safety')}</h3>
              <p>
                {t(
                  '所有语言均在独立 Web Worker 中隔离执行，受步数上限和超时保护，防止死循环卡死页面。|All languages execute in isolated Web Workers with step limits and timeouts to protect against infinite loops.',
                )}
              </p>
            </div>
          )}

          {modalError && <p role="alert">{modalError}</p>}
        </Dialog>
      )}
    </div>
  )
}
