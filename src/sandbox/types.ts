export type SandboxLanguage = 'javascript' | 'typescript' | 'python' | 'c'

export type SerializedValue =
  | { kind: 'primitive'; value: string | number | boolean | null }
  | { kind: 'undefined' }
  | { kind: 'special'; value: 'NaN' | 'Infinity' | '-Infinity' }
  | { kind: 'function'; name: string }
  | { kind: 'ref'; id: number }
  | { kind: 'array'; id: number; items: SerializedValue[]; length: number; truncated?: boolean }
  | { kind: 'object'; id: number; tag?: string; entries: [string, SerializedValue][]; truncated?: boolean }
  | { kind: 'map'; id: number; entries: [SerializedValue, SerializedValue][]; truncated?: boolean }
  | { kind: 'set'; id: number; items: SerializedValue[]; truncated?: boolean }

export interface VizArray {
  type: 'array'
  label?: string
  values: (number | string | boolean | null)[]
  pointers?: Record<string, number>
  highlight?: number[]
  sorted?: number[]
  mode?: 'bars' | 'cells'
}

export interface VizMatrix {
  type: 'matrix'
  label?: string
  values: (number | string | boolean | null)[][]
  active?: [number, number][]
  highlight?: [number, number][]
  rowLabels?: string[]
  colLabels?: string[]
}

export interface VizGraphNode {
  id: string | number
  label?: string
  state?: 'default' | 'active' | 'visited' | 'path'
}

export interface VizGraphEdge {
  from: string | number
  to: string | number
  weight?: number | string
  active?: boolean
  path?: boolean
}

export interface VizGraph {
  type: 'graph'
  label?: string
  nodes: VizGraphNode[]
  edges: VizGraphEdge[]
  directed?: boolean
}

export interface VizTree {
  type: 'tree'
  label?: string
  root: SerializedValue
  activeIds?: number[]
  activeValues?: (string | number)[]
}

export interface VizGrid {
  type: 'grid'
  label?: string
  rows: number
  cols: number
  walls?: [number, number][]
  start?: [number, number]
  goal?: [number, number]
  visited?: [number, number][]
  frontier?: [number, number][]
  path?: [number, number][]
  current?: [number, number]
}

export type VizItem = VizArray | VizMatrix | VizGraph | VizTree | VizGrid

export interface CallFrame {
  id: number
  name: string
  line: number
  args: Record<string, SerializedValue>
  locals: Record<string, SerializedValue>
}

export type StepEventKind = 'line' | 'call' | 'return' | 'viz' | 'error'

export interface TraceStep {
  index: number
  line: number
  kind: StepEventKind
  stack: CallFrame[]
  globals: Record<string, SerializedValue>
  viz?: VizItem[]
  note?: string
  logCount: number
  returnValue?: SerializedValue
}

export interface LogEntry {
  step: number
  line: number
  text: string
}

export interface RunError {
  phase: 'compile' | 'runtime' | 'limit' | 'timeout'
  message: string
  line?: number
  column?: number
}

export interface RunOptions {
  maxSteps?: number
  timeoutMs?: number
  inputCode?: string
}

export interface RunResult {
  ok: boolean
  steps: TraceStep[]
  logs: LogEntry[]
  returnValue?: SerializedValue
  error?: RunError
  elapsedMs: number
  truncated?: boolean
  totalSteps: number
}

export interface TestCase {
  id: string
  name: string
  inputCode: string
}

export interface SavedSnippet {
  id: string
  name: string
  time: number
  code: string
  inputCode: string
  language?: SandboxLanguage
}

export interface RunnerAdapter {
  readonly language: SandboxLanguage
  run(code: string, options?: RunOptions): Promise<RunResult>
  dispose(): void
}
