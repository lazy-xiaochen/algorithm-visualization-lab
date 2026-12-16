import type { RunOptions, RunResult, RunnerAdapter, SandboxLanguage } from './types'

const DEFAULT_TIMEOUT_MS = 3000

export class JsSandboxRunner implements RunnerAdapter {
  readonly language: SandboxLanguage = 'typescript'
  private worker: Worker | null = null
  private requestId = 0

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
  }

  run(code: string, options: RunOptions = {}): Promise<RunResult> {
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    const worker = this.ensureWorker()
    if (!worker) {
      return import('./execute').then(mod => mod.executeSandboxCode(code, options))
    }

    const id = ++this.requestId
    const startedAt = performance.now()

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
            message: `Execution timed out after ${timeoutMs} ms. Check for infinite loops or heavy recursion.`,
          },
          elapsedMs: performance.now() - startedAt,
          truncated: true,
          totalSteps: 0,
        })
      }, timeoutMs)

      const onMessage = (event: MessageEvent<{ id: number; result: RunResult }>) => {
        if (event.data.id !== id) return
        finish(event.data.result)
      }

      const onError = (event: ErrorEvent) => {
        this.resetWorker()
        finish({
          ok: false,
          steps: [],
          logs: [],
          error: {
            phase: 'runtime',
            message: event.message || 'Sandbox worker crashed.',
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
