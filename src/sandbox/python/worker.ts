import type { RunOptions, RunResult } from '../types'
import { PYTHON_TRACER_SOURCE } from './tracerSource'

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/'
const PYODIDE_MODULE_URL = `${PYODIDE_INDEX_URL}pyodide.mjs`

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>
  globals: {
    get: (name: string) => unknown
    set: (name: string, value: unknown) => void
  }
}

interface WorkerRequest {
  id: number
  code: string
  options: RunOptions
}

let pyodidePromise: Promise<PyodideInstance> | null = null

async function getPyodide(): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      self.postMessage({ type: 'status', status: 'loading' })
      // Use dynamic URL string so Vite does not attempt to bundle remote CDN Pyodide
      const modUrl = PYODIDE_MODULE_URL
      const mod = (await import(/* @vite-ignore */ modUrl)) as {
        loadPyodide: (config: { indexURL: string }) => Promise<PyodideInstance>
      }
      const pyodide = await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL })
      await pyodide.runPythonAsync(PYTHON_TRACER_SOURCE)
      self.postMessage({ type: 'status', status: 'ready' })
      return pyodide
    })().catch(err => {
      pyodidePromise = null
      throw err
    })
  }
  return pyodidePromise
}

self.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  const { id, code, options } = event.data
  const startedAt = performance.now()
  try {
    const pyodide = await getPyodide()
    pyodide.globals.set('__algolab_user_code__', code)
    pyodide.globals.set('__algolab_input_code__', options.inputCode ?? '')
    pyodide.globals.set('__algolab_max_steps__', options.maxSteps ?? 2000)
    const rawJson = (await pyodide.runPythonAsync(
      'run_traced_python(__algolab_user_code__, __algolab_input_code__, __algolab_max_steps__)',
    )) as string
    const result = JSON.parse(rawJson) as RunResult
    self.postMessage({ type: 'result', id, result })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const isNetwork = /fetch|network|import|load|failed/i.test(message)
    const result: RunResult = {
      ok: false,
      steps: [],
      logs: [],
      error: {
        phase: 'runtime',
        message: isNetwork
          ? `Failed to load Python (Pyodide) runtime. Check your network or switch to offline TypeScript / C mode. / 无法加载 Python (Pyodide) 运行时，请检查网络或切换至离线 TypeScript / C 模式。(${message})`
          : message,
      },
      elapsedMs: performance.now() - startedAt,
      totalSteps: 0,
    }
    self.postMessage({ type: 'result', id, result })
  }
})
