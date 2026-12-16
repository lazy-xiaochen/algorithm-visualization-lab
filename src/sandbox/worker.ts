import { executeSandboxCode } from './execute'
import type { RunOptions, RunResult } from './types'

interface WorkerRequest {
  id: number
  code: string
  options?: RunOptions
}

interface WorkerResponse {
  id: number
  result: RunResult
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, code, options } = event.data
  const result = executeSandboxCode(code, options)
  const payload: WorkerResponse = { id, result }
  self.postMessage(payload)
}
