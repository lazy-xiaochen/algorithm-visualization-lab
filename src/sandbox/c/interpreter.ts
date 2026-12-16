import type { CallFrame, LogEntry, RunOptions, RunResult, SerializedValue, TraceStep } from '../types'
import { CCompileError } from './lexer'
import {
  parseCProgram,
  type CExpr,
  type CFuncDef,
  type CProgram,
  type CStmt,
  type CStructDef,
  type CVarDeclItem,
} from './parser'

const DEFAULT_MAX_STEPS = 2000
const MAX_RECURSION_DEPTH = 128

class CRuntimeError extends Error {
  line: number
  phase: 'runtime' | 'limit'
  constructor(message: string, line: number, phase: 'runtime' | 'limit' = 'runtime') {
    super(message)
    this.name = 'CRuntimeError'
    this.line = line
    this.phase = phase
  }
}

class ReturnSignal {
  value: CVal
  line: number
  constructor(value: CVal, line: number) {
    this.value = value
    this.line = line
  }
}

class BreakSignal {}
class ContinueSignal {}

interface CArray {
  kind: 'array'
  id: number
  items: CVal[]
  baseType: string
}

interface CStruct {
  kind: 'struct'
  id: number
  typeName: string
  fields: Map<string, CVal>
}

interface CPtr {
  kind: 'ptr'
  get: () => CVal
  set: (v: CVal) => void
}

interface CAlloc {
  kind: 'alloc'
  count: number
  bytes?: number
  structType?: string
}

type CVal = number | string | null | CArray | CStruct | CPtr | CAlloc

interface Env {
  vars: Map<string, CVal>
  parent: Env | null
}

function createEnv(parent: Env | null): Env {
  return { vars: new Map(), parent }
}

function lookupEnv(env: Env, name: string): Env | null {
  let cur: Env | null = env
  while (cur) {
    if (cur.vars.has(name)) return cur
    cur = cur.parent
  }
  return null
}

function collectFrameVars(env: Env, stopAt: Env | null): Record<string, CVal> {
  const chain: Env[] = []
  let cur: Env | null = env
  while (cur && cur !== stopAt) {
    chain.push(cur)
    cur = cur.parent
  }
  const out: Record<string, CVal> = {}
  for (let i = chain.length - 1; i >= 0; i--) {
    for (const [k, v] of chain[i].vars.entries()) {
      if (!k.startsWith('__')) out[k] = v
    }
  }
  return out
}

interface SerCtx {
  seen: Map<number, number>
}

function serializeCVal(val: CVal, ctx: SerCtx, depth = 0): SerializedValue {
  if (val === null) return { kind: 'primitive', value: null }
  if (typeof val === 'number') {
    if (Number.isNaN(val)) return { kind: 'special', value: 'NaN' }
    if (!Number.isFinite(val)) return { kind: 'special', value: val > 0 ? 'Infinity' : '-Infinity' }
    return { kind: 'primitive', value: val }
  }
  if (typeof val === 'string') return { kind: 'primitive', value: val }
  if (val.kind === 'ptr') {
    return serializeCVal(val.get(), ctx, depth + 1)
  }
  if (val.kind === 'alloc') {
    return { kind: 'primitive', value: null }
  }
  if (ctx.seen.has(val.id)) {
    return { kind: 'ref', id: ctx.seen.get(val.id)! }
  }
  if (depth > 8) {
    return { kind: 'primitive', value: val.kind === 'array' ? '[...]' : '{...}' }
  }
  ctx.seen.set(val.id, val.id)

  if (val.kind === 'array') {
    const limit = 64
    const slice = val.items.slice(0, limit)
    const isCharArr = val.baseType === 'char'
    return {
      kind: 'array',
      id: val.id,
      length: val.items.length,
      items: slice.map(item =>
        isCharArr && typeof item === 'number' && item >= 32 && item <= 126
          ? { kind: 'primitive', value: String.fromCharCode(item) }
          : serializeCVal(item, ctx, depth + 1),
      ),
      ...(val.items.length > limit ? { truncated: true } : {}),
    }
  }

  // struct
  const entries: [string, SerializedValue][] = []
  for (const [k, v] of val.fields.entries()) {
    entries.push([k, serializeCVal(v, ctx, depth + 1)])
  }
  return {
    kind: 'object',
    id: val.id,
    tag: val.typeName,
    entries,
  }
}

function serializeCRecord(record: Record<string, CVal>, ctx: SerCtx): Record<string, SerializedValue> {
  const out: Record<string, SerializedValue> = {}
  for (const [k, v] of Object.entries(record)) {
    out[k] = serializeCVal(v, ctx)
  }
  return out
}

function formatPrintf(fmt: string, args: CVal[]): string {
  let argIdx = 0
  return fmt.replace(
    /%([-+ 0#]*)(\d*)(\.\d+)?(?:ll|hh|l|z|h)?([diufFxXcs%])/g,
    (match, flags: string, widthStr: string, prec: string | undefined, spec: string) => {
      if (spec === '%') return '%'
      const val = args[argIdx++]
      if (val === undefined) return match
      let text = ''
      if (spec === 's') {
        if (typeof val === 'string') {
          text = val
        } else if (val && typeof val === 'object' && val.kind === 'array') {
          for (const ch of val.items) {
            if (typeof ch === 'number' && ch === 0) break
            text += typeof ch === 'number' ? String.fromCharCode(ch) : String(ch ?? '')
          }
        } else {
          text = String(val ?? 'NULL')
        }
      } else if (spec === 'c') {
        text = typeof val === 'number' ? String.fromCharCode(val) : String(val ?? '')
      } else {
        const num = typeof val === 'number' ? val : 0
        if (spec === 'f' || spec === 'F') {
          const digits = prec ? Number(prec.slice(1)) : 6
          text = num.toFixed(Number.isFinite(digits) ? digits : 6)
        } else if (spec === 'x' || spec === 'X') {
          const hex = (Math.trunc(num) >>> 0).toString(16)
          text = spec === 'X' ? hex.toUpperCase() : hex
        } else {
          text = String(Math.trunc(num))
        }
      }
      const width = widthStr ? Number(widthStr) : 0
      if (width > text.length) {
        const pad = flags.includes('0') && !flags.includes('-') && spec !== 's' && spec !== 'c' ? '0' : ' '
        if (flags.includes('-')) {
          text = text.padEnd(width, ' ')
        } else if (pad === '0' && text.startsWith('-')) {
          text = '-' + text.slice(1).padStart(width - 1, '0')
        } else {
          text = text.padStart(width, pad)
        }
      }
      return text
    },
  )
}

function isTruthy(val: CVal): boolean {
  if (val === null) return false
  if (typeof val === 'number') return val !== 0
  if (typeof val === 'string') return val.length > 0
  return true
}

function toNum(val: CVal, line: number): number {
  if (typeof val === 'number') return val
  if (val === null) return 0
  if (typeof val === 'string' && val.length > 0) return val.charCodeAt(0)
  throw new CRuntimeError('Expected numeric value in C expression', line)
}

function splitTopLevelStatements(src: string): string[] {
  const out: string[] = []
  let cur = ''
  let brace = 0
  let paren = 0
  let quote: string | null = null
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quote) {
      cur += ch
      if (ch === '\\' && i + 1 < src.length) {
        cur += src[++i]
      } else if (ch === quote) {
        quote = null
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      cur += ch
      continue
    }
    if (ch === '{') brace++
    else if (ch === '}') brace = Math.max(0, brace - 1)
    else if (ch === '(') paren++
    else if (ch === ')') paren = Math.max(0, paren - 1)
    else if (ch === ';' && brace === 0 && paren === 0) {
      if (cur.trim()) out.push(cur.trim())
      cur = ''
      continue
    }
    cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

function buildDriverWrappedSource(userCode: string, inputCode: string): {
  combined: string
  userLineCount: number
  hasDriver: boolean
} {
  const userLineCount = userCode.split(/\r?\n/).length
  const trimmed = inputCode.trim()
  if (!trimmed) {
    return { combined: userCode, userLineCount, hasDriver: false }
  }
  // Wrap test case statements into __driver__; capture last expression if it isn't a declaration/control stmt
  const stmts = splitTopLevelStatements(trimmed)
  const last = stmts[stmts.length - 1] ?? ''
  const isBlockStmt = (s: string) =>
    s.endsWith('}') && /^(for|while|if|else|switch|do|\{)\b/.test(s)
  const isControlOrDecl =
    /^(int|long|short|char|float|double|bool|void|struct|const|unsigned|signed|for|while|if|switch|do|return|printf|viz_note)\b/.test(
      last,
    ) || isBlockStmt(last)
  const prefix = stmts
    .slice(0, -1)
    .map(s => (isBlockStmt(s) ? s : `${s};`))
    .join('\n')
  const body = isControlOrDecl
    ? `${prefix}\n${isBlockStmt(last) ? last : `${last};`}`
    : `${prefix}\nreturn ${last};`
  const combined = `${userCode}\nint __driver__(void) {\n${body}\nreturn 0;\n}`
  return { combined, userLineCount, hasDriver: true }
}

export function executeCCode(userCode: string, options: RunOptions = {}): RunResult {
  const startedAt = performance.now()
  const maxSteps = Math.max(50, Math.min(10000, options.maxSteps ?? DEFAULT_MAX_STEPS))
  const { combined, userLineCount, hasDriver } = buildDriverWrappedSource(userCode, options.inputCode ?? '')

  let program: CProgram
  try {
    program = parseCProgram(combined)
  } catch (err) {
    const e = err instanceof CCompileError ? err : new CCompileError(String(err), 1, 1)
    return {
      ok: false,
      steps: [],
      logs: [],
      error: {
        phase: 'compile',
        message: e.message,
        line: Math.min(userLineCount, Math.max(1, e.line)),
        column: e.column,
      },
      elapsedMs: performance.now() - startedAt,
      totalSteps: 0,
    }
  }

  const steps: TraceStep[] = []
  const logs: LogEntry[] = []
  let nextObjId = 1
  let nextFrameId = 1
  let guards = 0
  let lastLine = 1
  let pendingNote: string | undefined
  let truncated = false

  const builtinEnv = createEnv(null)
  builtinEnv.vars.set('INT_MAX', 2147483647)
  builtinEnv.vars.set('INT_MIN', -2147483648)
  const globalEnv = createEnv(builtinEnv)
  const callStack: { id: number; name: string; line: number; args: Record<string, CVal>; env: Env; rootEnv: Env }[] = []

  function allocStruct(typeName: string): CStruct {
    const def: CStructDef | undefined = program.structs.get(typeName)
    const fields = new Map<string, CVal>()
    if (def) {
      for (const f of def.fields) {
        if (f.dims.length > 0) {
          fields.set(f.name, makeArray(f.dims[0], f.type.base, f.type.pointerDepth > 0 ? null : 0))
        } else {
          fields.set(f.name, f.type.pointerDepth > 0 ? null : 0)
        }
      }
    }
    return { kind: 'struct', id: nextObjId++, typeName, fields }
  }

  function makeArray(size: number, baseType: string, defaultVal: CVal = 0): CArray {
    const safe = Math.max(0, Math.min(4096, Math.floor(size)))
    return {
      kind: 'array',
      id: nextObjId++,
      baseType,
      items: Array.from({ length: safe }, () => defaultVal),
    }
  }

  function make2DArray(rows: number, cols: number, baseType: string, defaultVal: CVal = 0): CArray {
    const r = Math.max(0, Math.min(128, Math.floor(rows)))
    const c = Math.max(0, Math.min(128, Math.floor(cols)))
    return {
      kind: 'array',
      id: nextObjId++,
      baseType,
      items: Array.from({ length: r }, () => makeArray(c, baseType, defaultVal)),
    }
  }

  function isUserLine(line: number): boolean {
    return line >= 1 && line <= userLineCount
  }

  function recordStep(
    line: number,
    kind: TraceStep['kind'],
    returnVal?: CVal,
    hasReturn = false,
  ) {
    if (!isUserLine(line)) return
    if (steps.length >= maxSteps) {
      truncated = true
      throw new CRuntimeError(
        `Step limit exceeded (${maxSteps} steps). Check for infinite loops or raise the step limit.`,
        line,
        'limit',
      )
    }
    lastLine = line

    const ctx: SerCtx = { seen: new Map() }
    const userFrames = callStack.filter(f => f.name !== '__driver__')
    const stack: CallFrame[] = userFrames.map(frame => ({
      id: frame.id,
      name: frame.name,
      line: frame.line,
      args: serializeCRecord(frame.args, ctx),
      locals: serializeCRecord(collectFrameVars(frame.env, frame.rootEnv), ctx),
    }))
    const globalsRecord = collectFrameVars(globalEnv, builtinEnv)
    const globals = serializeCRecord(globalsRecord, ctx)
    const serializedReturn = hasReturn ? serializeCVal(returnVal ?? null, ctx) : undefined

    const note = pendingNote
    pendingNote = undefined

    steps.push({
      index: steps.length,
      line,
      kind,
      stack,
      globals,
      ...(note ? { note } : {}),
      logCount: logs.length,
      ...(hasReturn ? { returnValue: serializedReturn } : {}),
    })
  }

  function checkGuard(line: number) {
    guards++
    if (guards > maxSteps * 10) {
      truncated = true
      throw new CRuntimeError(
        `Step limit exceeded (${maxSteps} steps). Check for infinite loops or raise the step limit.`,
        Math.min(userLineCount, line),
        'limit',
      )
    }
  }

  function evalLValue(expr: CExpr, env: Env): { get: () => CVal; set: (v: CVal) => void } {
    if (expr.kind === 'ident') {
      const target = lookupEnv(env, expr.name)
      if (!target) throw new CRuntimeError(`Undeclared identifier '${expr.name}'`, expr.line)
      return {
        get: () => {
          const v = target.vars.get(expr.name)
          return v !== undefined ? v : 0
        },
        set: v => target.vars.set(expr.name, v),
      }
    }
    if (expr.kind === 'unary' && expr.op === '*') {
      const ptr = evalExpr(expr.expr, env)
      if (ptr === null) throw new CRuntimeError('Null pointer dereference', expr.line)
      if (typeof ptr === 'object' && ptr.kind === 'ptr') return ptr
      if (typeof ptr === 'object' && ptr.kind === 'array') {
        return {
          get: () => ptr.items[0] ?? 0,
          set: v => {
            if (ptr.items.length === 0) throw new CRuntimeError('Array out of bounds', expr.line)
            ptr.items[0] = v
          },
        }
      }
      throw new CRuntimeError('Cannot dereference non-pointer value', expr.line)
    }
    if (expr.kind === 'index') {
      const arr = evalExpr(expr.target, env)
      const idx = Math.trunc(toNum(evalExpr(expr.index, env), expr.line))
      if (typeof arr === 'string') {
        if (idx < 0 || idx > arr.length) {
          throw new CRuntimeError(`String index ${idx} out of bounds (len ${arr.length})`, expr.line)
        }
        return {
          get: () => (idx === arr.length ? 0 : arr.charCodeAt(idx)),
          set: () => {
            throw new CRuntimeError('Cannot mutate string literal', expr.line)
          },
        }
      }
      if (!arr || typeof arr !== 'object' || arr.kind !== 'array') {
        throw new CRuntimeError('Subscripted value is not an array', expr.line)
      }
      if (idx < 0 || idx >= arr.items.length) {
        throw new CRuntimeError(`Array index ${idx} out of bounds (length ${arr.items.length})`, expr.line)
      }
      return {
        get: () => arr.items[idx],
        set: v => {
          arr.items[idx] = v
        },
      }
    }
    if (expr.kind === 'member') {
      const base = evalExpr(expr.target, env)
      if (base === null) throw new CRuntimeError(`Null pointer member access '->${expr.prop}'`, expr.line)
      if (typeof base !== 'object' || base.kind !== 'struct') {
        throw new CRuntimeError(`Member access '${expr.prop}' on non-struct value`, expr.line)
      }
      return {
        get: () => {
          const v = base.fields.get(expr.prop)
          return v !== undefined ? v : 0
        },
        set: v => {
          base.fields.set(expr.prop, v)
        },
      }
    }
    throw new CRuntimeError('Invalid assignment target', expr.line)
  }

  function applyBinary(op: string, a: CVal, b: CVal, line: number): CVal {
    if (op === '==') return a === b ? 1 : 0
    if (op === '!=') return a !== b ? 1 : 0
    const na = toNum(a, line)
    const nb = toNum(b, line)
    switch (op) {
      case '+': return na + nb
      case '-': return na - nb
      case '*': return na * nb
      case '/': {
        if (nb === 0) throw new CRuntimeError('Division by zero', line)
        return Number.isInteger(na) && Number.isInteger(nb) ? Math.trunc(na / nb) : na / nb
      }
      case '%': {
        if (nb === 0) throw new CRuntimeError('Modulo by zero', line)
        return Math.trunc(na) % Math.trunc(nb)
      }
      case '<': return na < nb ? 1 : 0
      case '<=': return na <= nb ? 1 : 0
      case '>': return na > nb ? 1 : 0
      case '>=': return na >= nb ? 1 : 0
      case '<<': return Math.trunc(na) << Math.trunc(nb)
      case '>>': return Math.trunc(na) >> Math.trunc(nb)
      case '&': return Math.trunc(na) & Math.trunc(nb)
      case '|': return Math.trunc(na) | Math.trunc(nb)
      case '^': return Math.trunc(na) ^ Math.trunc(nb)
      default:
        throw new CRuntimeError(`Unsupported operator '${op}'`, line)
    }
  }

  function evalExpr(expr: CExpr, env: Env): CVal {
    switch (expr.kind) {
      case 'number':
        return expr.value
      case 'char':
        return expr.value
      case 'string':
        return expr.value
      case 'null':
        return null
      case 'ident': {
        const found = lookupEnv(env, expr.name)
        if (!found) throw new CRuntimeError(`Undeclared identifier '${expr.name}'`, expr.line)
        const v = found.vars.get(expr.name)
        return v !== undefined ? v : 0
      }
      case 'sizeof': {
        if (expr.targetType !== undefined) {
          if (program.structs.has(expr.targetType)) {
            return { kind: 'alloc', count: 1, structType: expr.targetType }
          }
          return expr.targetType === 'char' || expr.targetType === 'bool' ? 1 : 4
        }
        if (expr.expr) {
          const byteSizeOf = (v: CVal, baseHint?: string): number => {
            if (typeof v === 'string') return v.length + 1
            if (v && typeof v === 'object' && v.kind === 'array') {
              if (v.items.length === 0) return 0
              const first = v.items[0]
              if (first && typeof first === 'object' && first.kind === 'array') {
                return v.items.length * byteSizeOf(first)
              }
              return v.items.length * (v.baseType === 'char' || v.baseType === 'bool' ? 1 : 4)
            }
            if (v && typeof v === 'object' && v.kind === 'struct') {
              return Math.max(4, v.fields.size * 4)
            }
            return baseHint === 'char' || baseHint === 'bool' ? 1 : 4
          }
          let baseHint: string | undefined
          if (expr.expr.kind === 'index') {
            const targetVal = evalExpr(expr.expr.target, env)
            if (typeof targetVal === 'string') baseHint = 'char'
            else if (targetVal && typeof targetVal === 'object' && targetVal.kind === 'array') {
              baseHint = targetVal.baseType
            }
          }
          const val = evalExpr(expr.expr, env)
          return byteSizeOf(val, baseHint)
        }
        return 4
      }
      case 'cast': {
        const val = evalExpr(expr.expr, env)
        if (val && typeof val === 'object' && val.kind === 'alloc') {
          if (program.structs.has(expr.targetType.base)) {
            return allocStruct(expr.targetType.base)
          }
          const elemCount =
            expr.targetType.base === 'char' && val.bytes !== undefined
              ? Math.max(1, val.bytes)
              : Math.max(1, val.count)
          return makeArray(elemCount, expr.targetType.base)
        }
        if (expr.targetType.base === 'int' && typeof val === 'number') {
          return Math.trunc(val)
        }
        return val
      }
      case 'unary': {
        if (expr.op === '&') {
          const lv = evalLValue(expr.expr, env)
          return { kind: 'ptr', get: lv.get, set: lv.set }
        }
        if (expr.op === '*') {
          return evalLValue(expr, env).get()
        }
        if (expr.op === '++' || expr.op === '--') {
          const lv = evalLValue(expr.expr, env)
          const cur = toNum(lv.get(), expr.line)
          const next = expr.op === '++' ? cur + 1 : cur - 1
          lv.set(next)
          return next
        }
        const v = evalExpr(expr.expr, env)
        if (expr.op === '!') return isTruthy(v) ? 0 : 1
        const n = toNum(v, expr.line)
        if (expr.op === '-') return -n
        if (expr.op === '+') return +n
        if (expr.op === '~') return ~Math.trunc(n)
        return n
      }
      case 'postfix': {
        const lv = evalLValue(expr.expr, env)
        const cur = toNum(lv.get(), expr.line)
        lv.set(expr.op === '++' ? cur + 1 : cur - 1)
        return cur
      }
      case 'binary': {
        if (expr.op === ',') {
          evalExpr(expr.left, env)
          return evalExpr(expr.right, env)
        }
        if (expr.op === '&&') {
          return isTruthy(evalExpr(expr.left, env)) && isTruthy(evalExpr(expr.right, env)) ? 1 : 0
        }
        if (expr.op === '||') {
          return isTruthy(evalExpr(expr.left, env)) || isTruthy(evalExpr(expr.right, env)) ? 1 : 0
        }
        const a = evalExpr(expr.left, env)
        const b = evalExpr(expr.right, env)
        return applyBinary(expr.op, a, b, expr.line)
      }
      case 'ternary':
        return isTruthy(evalExpr(expr.test, env))
          ? evalExpr(expr.consequent, env)
          : evalExpr(expr.alternate, env)
      case 'assign': {
        const lv = evalLValue(expr.left, env)
        const rhs = evalExpr(expr.right, env)
        if (expr.op === '=') {
          lv.set(rhs)
          return rhs
        }
        const op = expr.op.slice(0, -1)
        const next = applyBinary(op, lv.get(), rhs, expr.line)
        lv.set(next)
        return next
      }
      case 'index':
      case 'member':
        return evalLValue(expr, env).get()
      case 'call':
        return evalCall(expr.callee, expr.args, env, expr.line)
      case 'init-list': {
        const arr = makeArray(expr.items.length, 'int')
        arr.items = expr.items.map(it => evalExpr(it, env))
        return arr
      }
    }
  }

  function evalCall(name: string, argExprs: CExpr[], env: Env, line: number): CVal {
    const args = argExprs.map(a => evalExpr(a, env))

    // Built-in standard C library helpers
    if (name === 'printf') {
      const fmt = typeof args[0] === 'string' ? args[0] : String(args[0] ?? '')
      const text = formatPrintf(fmt, args.slice(1)).replace(/\n$/, '')
      logs.push({ step: steps.length, line: Math.min(userLineCount, line), text })
      return text.length
    }
    if (name === 'malloc') {
      const first = args[0]
      if (first && typeof first === 'object' && first.kind === 'alloc' && first.structType) {
        return allocStruct(first.structType)
      }
      const bytes = typeof first === 'number' ? Math.max(1, Math.floor(first)) : 4
      return { kind: 'alloc', bytes, count: Math.max(1, Math.floor(bytes / 4)) }
    }
    if (name === 'calloc') {
      const n = Math.max(1, Math.floor(toNum(args[0] ?? 1, line)))
      const second = args[1]
      if (second && typeof second === 'object' && second.kind === 'alloc' && second.structType && n === 1) {
        return allocStruct(second.structType)
      }
      return makeArray(n, 'int')
    }
    if (name === 'free') return 0
    if (name === 'abs' || name === 'fabs') return Math.abs(toNum(args[0] ?? 0, line))
    if (name === 'sqrt') return Math.sqrt(toNum(args[0] ?? 0, line))
    if (name === 'min') return Math.min(toNum(args[0] ?? 0, line), toNum(args[1] ?? 0, line))
    if (name === 'max') return Math.max(toNum(args[0] ?? 0, line), toNum(args[1] ?? 0, line))
    if (name === 'strlen') {
      const s = args[0]
      if (typeof s === 'string') return s.length
      if (s && typeof s === 'object' && s.kind === 'array') {
        const zeroIdx = s.items.findIndex(v => v === 0)
        return zeroIdx >= 0 ? zeroIdx : s.items.length
      }
      return 0
    }
    if (name === 'viz_note') {
      pendingNote = typeof args[0] === 'string' ? args[0] : String(args[0] ?? '')
      return 0
    }

    const fn: CFuncDef | undefined = program.functions.get(name)
    if (!fn) throw new CRuntimeError(`Undefined function '${name}'`, line)
    return invokeFunction(fn, args)
  }

  function invokeFunction(fn: CFuncDef, args: CVal[]): CVal {
    if (callStack.length >= MAX_RECURSION_DEPTH) {
      throw new CRuntimeError(`Maximum call stack depth (${MAX_RECURSION_DEPTH}) exceeded`, fn.line)
    }
    const fnEnv = createEnv(globalEnv)
    const argRecord: Record<string, CVal> = {}
    fn.params.forEach((p, idx) => {
      const val = idx < args.length ? args[idx] : 0
      fnEnv.vars.set(p.name, val)
      argRecord[p.name] = val
    })

    const frameEntry = {
      id: nextFrameId++,
      name: fn.name,
      line: fn.line,
      args: argRecord,
      env: fnEnv,
      rootEnv: globalEnv,
    }
    callStack.push(frameEntry)
    if (fn.name !== '__driver__') {
      recordStep(fn.line, 'call')
    }

    try {
      execBlock(fn.body, fnEnv, false)
      return 0
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        if (fn.name !== '__driver__') {
          frameEntry.line = sig.line
          recordStep(sig.line, 'return', sig.value, true)
        }
        return sig.value
      }
      throw sig
    } finally {
      callStack.pop()
    }
  }

  function initVariable(item: CVarDeclItem, env: Env, line: number) {
    const defaultElem: CVal = item.type.pointerDepth > 0 ? null : 0
    if (item.dims.length === 1) {
      let size = item.dims[0] ? Math.trunc(toNum(evalExpr(item.dims[0], env), line)) : 0
      if (item.init?.kind === 'init-list') {
        const vals = item.init.items.map(it => evalExpr(it, env))
        if (size <= 0) size = vals.length
        const arr = makeArray(size, item.type.base, defaultElem)
        for (let i = 0; i < Math.min(size, vals.length); i++) arr.items[i] = vals[i]
        env.vars.set(item.name, arr)
        return
      }
      if (item.init?.kind === 'string') {
        const str = item.init.value
        const arr = makeArray(Math.max(size, str.length + 1), 'char')
        for (let i = 0; i < str.length; i++) arr.items[i] = str.charCodeAt(i)
        arr.items[str.length] = 0
        env.vars.set(item.name, arr)
        return
      }
      env.vars.set(item.name, makeArray(size, item.type.base, defaultElem))
      return
    }

    if (item.dims.length === 2) {
      const r = item.dims[0] ? Math.trunc(toNum(evalExpr(item.dims[0], env), line)) : 0
      const c = item.dims[1] ? Math.trunc(toNum(evalExpr(item.dims[1], env), line)) : 0
      const mat = make2DArray(r, c, item.type.base, defaultElem)
      if (item.init?.kind === 'init-list') {
        item.init.items.forEach((rowExpr, ri) => {
          if (ri >= mat.items.length) return
          const rowArr = mat.items[ri]
          if (rowExpr.kind === 'init-list' && rowArr && typeof rowArr === 'object' && rowArr.kind === 'array') {
            rowExpr.items.forEach((cellExpr, ci) => {
              if (ci < rowArr.items.length) rowArr.items[ci] = evalExpr(cellExpr, env)
            })
          }
        })
      }
      env.vars.set(item.name, mat)
      return
    }

    if (item.type.isStruct && item.type.pointerDepth === 0) {
      const s = allocStruct(item.type.base)
      const init = item.init
      if (init && init.kind === 'init-list') {
        const def = program.structs.get(item.type.base)
        def?.fields.forEach((f, idx) => {
          if (idx < init.items.length) {
            s.fields.set(f.name, evalExpr(init.items[idx], env))
          }
        })
      }
      env.vars.set(item.name, s)
      return
    }

    let val: CVal = item.type.pointerDepth > 0 ? null : 0
    if (item.init) {
      val = evalExpr(item.init, env)
      if (val && typeof val === 'object' && val.kind === 'alloc') {
        if (item.type.isStruct || program.structs.has(item.type.base)) {
          val = allocStruct(item.type.base)
        } else {
          val = makeArray(val.count, item.type.base)
        }
      }
    }
    env.vars.set(item.name, val)
  }

  function updateTopFrameEnv(env: Env, line: number) {
    if (callStack.length > 0) {
      const top = callStack[callStack.length - 1]
      top.env = env
      if (isUserLine(line)) top.line = line
    }
  }

  function execBlock(block: { stmts: CStmt[] }, parentEnv: Env, createNewScope = true) {
    const scope = createNewScope ? createEnv(parentEnv) : parentEnv
    const prevEnv = callStack.length > 0 ? callStack[callStack.length - 1].env : null
    for (const stmt of block.stmts) {
      updateTopFrameEnv(scope, stmt.line)
      execStmt(stmt, scope)
    }
    if (prevEnv && callStack.length > 0) {
      callStack[callStack.length - 1].env = prevEnv
    }
  }

  function execStmt(stmt: CStmt, env: Env) {
    checkGuard(stmt.line)
    switch (stmt.kind) {
      case 'empty':
        return
      case 'block':
        execBlock(stmt, env, true)
        return
      case 'var-decl':
        for (const item of stmt.items) initVariable(item, env, stmt.line)
        updateTopFrameEnv(env, stmt.line)
        recordStep(stmt.line, 'line')
        return
      case 'expr':
        evalExpr(stmt.expr, env)
        updateTopFrameEnv(env, stmt.line)
        recordStep(stmt.line, 'line')
        return
      case 'if':
        updateTopFrameEnv(env, stmt.line)
        recordStep(stmt.line, 'line')
        if (isTruthy(evalExpr(stmt.test, env))) execStmt(stmt.consequent, env)
        else if (stmt.alternate) execStmt(stmt.alternate, env)
        return
      case 'while':
        while (true) {
          checkGuard(stmt.line)
          updateTopFrameEnv(env, stmt.line)
          recordStep(stmt.line, 'line')
          if (!isTruthy(evalExpr(stmt.test, env))) break
          try {
            execStmt(stmt.body, env)
          } catch (sig) {
            if (sig instanceof BreakSignal) break
            if (sig instanceof ContinueSignal) continue
            throw sig
          }
        }
        return
      case 'do-while':
        do {
          checkGuard(stmt.line)
          try {
            execStmt(stmt.body, env)
          } catch (sig) {
            if (sig instanceof BreakSignal) break
            if (sig instanceof ContinueSignal) {
              // proceed to test
            } else {
              throw sig
            }
          }
          updateTopFrameEnv(env, stmt.line)
          recordStep(stmt.line, 'line')
        } while (isTruthy(evalExpr(stmt.test, env)))
        return
      case 'for': {
        const loopEnv = createEnv(env)
        const prevEnv = callStack.length > 0 ? callStack[callStack.length - 1].env : null
        if (stmt.init) {
          if (stmt.init.kind === 'var-decl') {
            for (const item of stmt.init.items) initVariable(item, loopEnv, stmt.line)
          } else {
            evalExpr(stmt.init, loopEnv)
          }
        }
        try {
          while (true) {
            checkGuard(stmt.line)
            updateTopFrameEnv(loopEnv, stmt.line)
            recordStep(stmt.line, 'line')
            if (stmt.test && !isTruthy(evalExpr(stmt.test, loopEnv))) break
            try {
              execStmt(stmt.body, loopEnv)
            } catch (sig) {
              if (sig instanceof BreakSignal) break
              if (!(sig instanceof ContinueSignal)) throw sig
            }
            if (stmt.update) evalExpr(stmt.update, loopEnv)
          }
        } finally {
          if (prevEnv && callStack.length > 0) callStack[callStack.length - 1].env = prevEnv
        }
        return
      }
      case 'switch': {
        updateTopFrameEnv(env, stmt.line)
        recordStep(stmt.line, 'line')
        const target = evalExpr(stmt.discriminant, env)
        let matched = false
        let defaultIdx = -1
        try {
          for (let i = 0; i < stmt.cases.length; i++) {
            const c = stmt.cases[i]
            if (!c.test) {
              defaultIdx = i
              continue
            }
            if (!matched && evalExpr(c.test, env) === target) matched = true
            if (matched) {
              for (const s of c.stmts) execStmt(s, env)
            }
          }
          if (!matched && defaultIdx >= 0) {
            for (const s of stmt.cases[defaultIdx].stmts) execStmt(s, env)
          }
        } catch (sig) {
          if (!(sig instanceof BreakSignal)) throw sig
        }
        return
      }
      case 'return': {
        const val = stmt.value ? evalExpr(stmt.value, env) : 0
        throw new ReturnSignal(val, stmt.line)
      }
      case 'break':
        throw new BreakSignal()
      case 'continue':
        throw new ContinueSignal()
    }
  }

  try {
    // Initialize global variables
    for (const g of program.globals) {
      for (const item of g.items) initVariable(item, globalEnv, g.line)
    }

    let finalVal: CVal = 0
    if (hasDriver) {
      const driver = program.functions.get('__driver__')
      if (driver) finalVal = invokeFunction(driver, [])
    } else if (program.functions.has('main')) {
      finalVal = invokeFunction(program.functions.get('main')!, [])
    } else {
      throw new CRuntimeError('Define a main() function or provide a test case call in the Input box.', 1)
    }

    const retCtx: SerCtx = { seen: new Map() }
    return {
      ok: true,
      steps,
      logs,
      returnValue: serializeCVal(finalVal, retCtx),
      elapsedMs: performance.now() - startedAt,
      truncated,
      totalSteps: steps.length,
    }
  } catch (err) {
    if (err instanceof CRuntimeError) {
      return {
        ok: false,
        steps,
        logs,
        error: {
          phase: err.phase,
          message: err.message,
          line: Math.min(userLineCount, Math.max(1, err.line)),
        },
        elapsedMs: performance.now() - startedAt,
        truncated: truncated || err.phase === 'limit',
        totalSteps: steps.length,
      }
    }
    return {
      ok: false,
      steps,
      logs,
      error: {
        phase: 'runtime',
        message: err instanceof Error ? err.message : String(err),
        line: lastLine,
      },
      elapsedMs: performance.now() - startedAt,
      totalSteps: steps.length,
    }
  }
}
