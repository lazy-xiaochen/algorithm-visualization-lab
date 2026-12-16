import { CompileSyntaxError, instrumentCode } from './instrument'
import { createSerializeContext, formatSerialized, serializeRecord, serializeValue } from './serialize'
import type { CallFrame, LogEntry, RunOptions, RunResult, SerializedValue, TraceStep } from './types'
import { createVizCollector } from './viz'

const DEFAULT_MAX_STEPS = 2000

class StepLimitError extends Error {
  line: number
  constructor(limit: number, line: number) {
    super(`Step limit exceeded (${limit} steps). Check for infinite loops or raise the step limit.`)
    this.name = 'StepLimitError'
    this.line = line
  }
}

function filterWatchRecord(record: Record<string, unknown> | null): Record<string, unknown> {
  if (!record) return {}
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(record)) {
    if (typeof v === 'function') continue
    out[k] = v
  }
  return out
}

export function executeSandboxCode(userCode: string, options: RunOptions = {}): RunResult {
  const startedAt = performance.now()
  const maxSteps = Math.max(50, Math.min(10000, options.maxSteps ?? DEFAULT_MAX_STEPS))
  const inputCode = options.inputCode ?? ''

  let instrumented
  try {
    instrumented = instrumentCode(userCode, inputCode)
  } catch (err) {
    const e = err instanceof CompileSyntaxError ? err : new CompileSyntaxError(String(err))
    return {
      ok: false,
      steps: [],
      logs: [],
      error: {
        phase: 'compile',
        message: e.message,
        line: e.line,
        column: e.column,
      },
      elapsedMs: performance.now() - startedAt,
      totalSteps: 0,
    }
  }

  const steps: TraceStep[] = []
  const logs: LogEntry[] = []
  const callStack: { id: number; name: string; line: number; args: Record<string, unknown>; locals: Record<string, unknown> }[] = []
  let nextFrameId = 1
  let guards = 0
  let lastLine = 1
  let lastGlobals: Record<string, unknown> = {}
  let truncated = false

  function snapshotStack(
    ctx: ReturnType<typeof createSerializeContext>,
  ): CallFrame[] {
    return callStack.map(frame => ({
      id: frame.id,
      name: frame.name,
      line: frame.line,
      args: serializeRecord(frame.args, ctx),
      locals: serializeRecord(frame.locals, ctx),
    }))
  }

  function recordStep(
    line: number,
    kind: TraceStep['kind'],
    localGetter: (() => Record<string, unknown>) | null,
    globalGetter: (() => Record<string, unknown>) | null,
    returnVal?: unknown,
    hasReturn = false,
  ) {
    if (steps.length >= maxSteps) {
      truncated = true
      throw new StepLimitError(maxSteps, line)
    }
    lastLine = line
    const locals = filterWatchRecord(localGetter ? localGetter() : null)
    if (callStack.length > 0 && localGetter) {
      callStack[callStack.length - 1].locals = locals
      callStack[callStack.length - 1].line = line
    }
    const globals = globalGetter ? filterWatchRecord(globalGetter()) : lastGlobals
    lastGlobals = globals

    const ctx = createSerializeContext()
    // Serialize top frame first so shared object references get crisp IDs in current scope
    const stack = snapshotStack(ctx)
    const serializedGlobals = serializeRecord(globals, ctx)
    const serializedReturn = hasReturn ? serializeValue(returnVal, ctx) : undefined
    const flushed = vizCollector.flush()

    steps.push({
      index: steps.length,
      line,
      kind: flushed.items.length > 0 && kind === 'line' ? 'viz' : kind,
      stack,
      globals: serializedGlobals,
      ...(flushed.items.length > 0 ? { viz: flushed.items } : {}),
      ...(flushed.note ? { note: flushed.note } : {}),
      logCount: logs.length,
      ...(hasReturn ? { returnValue: serializedReturn } : {}),
    })
  }

  const vizCollector = createVizCollector(() => {
    recordStep(lastLine, 'viz', null, null)
  })

  const runtime = {
    inputMode: false,
    result: undefined as unknown,

    guard(line: number) {
      guards++
      if (guards > maxSteps * 6) {
        truncated = true
        throw new StepLimitError(maxSteps, line)
      }
    },

    step(line: number, localGetter: (() => Record<string, unknown>) | null, globalGetter: (() => Record<string, unknown>) | null) {
      if (this.inputMode && callStack.length === 0) return
      recordStep(line, 'line', localGetter, globalGetter)
    },

    enter(
      name: string,
      line: number,
      argGetter: (() => Record<string, unknown>) | null,
      globalGetter: (() => Record<string, unknown>) | null,
    ) {
      const args = filterWatchRecord(argGetter ? argGetter() : null)
      callStack.push({ id: nextFrameId++, name, line, args, locals: { ...args } })
      recordStep(line, 'call', null, globalGetter)
    },

    ret(
      line: number,
      value: unknown,
      localGetter: (() => Record<string, unknown>) | null,
      globalGetter: (() => Record<string, unknown>) | null,
    ) {
      recordStep(line, 'return', localGetter, globalGetter, value, true)
    },

    exit(_name: string, _line: number, _globalGetter: (() => Record<string, unknown>) | null) {
      callStack.pop()
    },
  }

  const sandboxConsole = {
    log(...args: unknown[]) {
      const text = args
        .map(arg => {
          if (typeof arg === 'string') return arg
          return formatSerialized(serializeValue(arg))
        })
        .join(' ')
      logs.push({ step: steps.length, line: lastLine, text })
    },
    warn(...args: unknown[]) {
      sandboxConsole.log(...args)
    },
    error(...args: unknown[]) {
      sandboxConsole.log(...args)
    },
  }

  // Shadow network & worker-escape globals inside the function scope
  const blockedNames = [
    'fetch',
    'XMLHttpRequest',
    'WebSocket',
    'EventSource',
    'importScripts',
    'navigator',
    'localStorage',
    'sessionStorage',
    'indexedDB',
    'caches',
    'postMessage',
    'close',
    'self',
    'window',
    'globalThis',
    'document',
  ]

  let compiledFn: (...args: unknown[]) => unknown
  try {
    compiledFn = new Function(
      '__rt',
      'viz',
      'console',
      ...blockedNames,
      `"use strict";\n${instrumented.code}`,
    ) as (...args: unknown[]) => unknown
  } catch (err) {
    const e = err as Error
    return {
      ok: false,
      steps,
      logs,
      error: {
        phase: 'compile',
        message: e.message || String(err),
      },
      elapsedMs: performance.now() - startedAt,
      totalSteps: steps.length,
    }
  }

  try {
    compiledFn(runtime, vizCollector.api, sandboxConsole, ...blockedNames.map(() => undefined))
    const finalReturn: SerializedValue | undefined =
      runtime.result !== undefined ? serializeValue(runtime.result) : undefined
    return {
      ok: true,
      steps,
      logs,
      returnValue: finalReturn,
      elapsedMs: performance.now() - startedAt,
      truncated,
      totalSteps: steps.length,
    }
  } catch (err) {
    if (err instanceof StepLimitError) {
      return {
        ok: false,
        steps,
        logs,
        error: {
          phase: 'limit',
          message: err.message,
          line: err.line,
        },
        elapsedMs: performance.now() - startedAt,
        truncated: true,
        totalSteps: steps.length,
      }
    }
    const e = err as Error
    return {
      ok: false,
      steps,
      logs,
      error: {
        phase: 'runtime',
        message: e?.message ? `${e.name || 'Error'}: ${e.message}` : String(err),
        line: lastLine,
      },
      elapsedMs: performance.now() - startedAt,
      totalSteps: steps.length,
    }
  }
}
