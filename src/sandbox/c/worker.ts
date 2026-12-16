import type { RunOptions, RunResult } from '../types'
import { executeCCode } from './interpreter'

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
  const result = executeCCode(code, options)
  const payload: WorkerResponse = { id, result }
  self.postMessage(payload)
}
