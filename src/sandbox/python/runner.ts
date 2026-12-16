import type { RunOptions, RunResult, RunnerAdapter, SandboxLanguage } from '../types'

const FIRST_LOAD_TIMEOUT_MS = 45000
const EXEC_TIMEOUT_MS = 5000

export type PythonRuntimeStatus = 'idle' | 'loading' | 'ready'

type WorkerMessage =
  | { type: 'status'; status: 'loading' | 'ready' }
  | { type: 'result'; id: number; result: RunResult }

export class PythonSandboxRunner implements RunnerAdapter {
  readonly language: SandboxLanguage = 'python'
  private worker: Worker | null = null
  private requestId = 0
  private ready = false
  private onStatus?: (status: PythonRuntimeStatus) => void

  constructor(onStatus?: (status: PythonRuntimeStatus) => void) {
    this.onStatus = onStatus
  }

  private ensureWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null
    if (!this.worker) {
      this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    }
    return this.worker
  }

  private resetWorker() {
    if (this.worker) {
      this.worker.terminate()
      this.worker = null
    }
    this.ready = false
    this.onStatus?.('idle')
  }

  run(code: string, options: RunOptions = {}): Promise<RunResult> {
    const worker = this.ensureWorker()
    if (!worker) {
      return Promise.resolve({
        ok: false,
        steps: [],
        logs: [],
        error: {
          phase: 'runtime',
          message: 'Python (Pyodide) runner requires Web Worker support in a browser environment.',
        },
        elapsedMs: 0,
        totalSteps: 0,
      })
    }

    const id = ++this.requestId
    const startedAt = performance.now()
    const timeoutMs = options.timeoutMs ?? (this.ready ? EXEC_TIMEOUT_MS : FIRST_LOAD_TIMEOUT_MS)

    return new Promise<RunResult>(resolve => {
      let settled = false
      const finish = (result: RunResult) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        worker.removeEventListener('message', onMessage)
        worker.removeEventListener('error', onError)
        resolve(result)
      }

      const timer = setTimeout(() => {
        this.resetWorker()
        finish({
          ok: false,
          steps: [],
          logs: [],
          error: {
            phase: 'timeout',
            message: this.ready
              ? `Python execution timed out after ${timeoutMs} ms. Check for infinite loops.`
              : `Python (Pyodide) runtime took too long to load (${Math.round(timeoutMs / 1000)}s). Check your network or switch to offline TypeScript / C mode.`,
          },
          elapsedMs: performance.now() - startedAt,
          truncated: true,
          totalSteps: 0,
        })
      }, timeoutMs)

      const onMessage = (event: MessageEvent<WorkerMessage>) => {
        const data = event.data
        if (data.type === 'status') {
          this.ready = data.status === 'ready'
          this.onStatus?.(data.status)
          return
        }
        if (data.type === 'result' && data.id === id) {
          finish(data.result)
        }
      }

      const onError = (event: ErrorEvent) => {
        this.resetWorker()
        finish({
          ok: false,
          steps: [],
          logs: [],
          error: {
            phase: 'runtime',
            message: event.message || 'Python sandbox worker crashed.',
          },
          elapsedMs: performance.now() - startedAt,
          totalSteps: 0,
        })
      }

      worker.addEventListener('message', onMessage)
      worker.addEventListener('error', onError)
      worker.postMessage({ id, code, options })
    })
  }

  dispose() {
    this.resetWorker()
  }
}
