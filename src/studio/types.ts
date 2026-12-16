export type AspectId = '16:9' | '4:3' | '1:1' | '9:16'

export type StudioThemeId = 'studio-mist' | 'midnight-neon' | 'paper-academic' | 'sketch-warm'

export type HighlightTone =
  | 'default'
  | 'active'
  | 'visited'
  | 'path'
  | 'accent'
  | 'danger'
  | 'muted'

export interface AspectSpec {
  id: AspectId
  label: string
  width: number
  height: number
}

export const ASPECTS: Record<AspectId, AspectSpec> = {
  '16:9': { id: '16:9', label: '16:9 · PPT / 视频|16:9 · Slides / Video', width: 1280, height: 720 },
  '4:3': { id: '4:3', label: '4:3 · 课件讲义|4:3 · Lecture', width: 1200, height: 900 },
  '1:1': { id: '1:1', label: '1:1 · 社交图文|1:1 · Social', width: 1080, height: 1080 },
  '9:16': { id: '9:16', label: '9:16 · 竖屏短视频|9:16 · Vertical', width: 1080, height: 1920 },
}

export const ASPECT_IDS: AspectId[] = ['16:9', '4:3', '1:1', '9:16']

export const HIGHLIGHT_TONES: HighlightTone[] = [
  'default',
  'active',
  'visited',
  'path',
  'accent',
  'danger',
  'muted',
]

/** Logical coordinate system for graph/tree/callout elements: 1000 x 600 */
export const STAGE_LOGICAL_W = 1000
export const STAGE_LOGICAL_H = 600

export interface GraphNode {
  id: string
  label: string
  sublabel?: string
  /** Logical X coordinate in [0, 1000] */
  x: number
  /** Logical Y coordinate in [0, 600] */
  y: number
  tone?: HighlightTone
  color?: string
  radius?: number
}

export interface GraphEdge {
  id: string
  from: string
  to: string
  weight?: string | number
  directed?: boolean
  tone?: HighlightTone
  color?: string
  curve?: number
  dashed?: boolean
}

export interface GraphLayer {
  kind: 'graph'
  id: string
  title?: string
  directed?: boolean
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface ArrayCell {
  id: string
  value: number | string
  tone?: HighlightTone
  color?: string
  badge?: string
}

export interface ArrayPointer {
  id: string
  name: string
  index: number
  color?: string
}

export interface ArrayLayer {
  kind: 'array'
  id: string
  title?: string
  mode: 'bars' | 'cells'
  items: ArrayCell[]
  pointers: ArrayPointer[]
}

export interface MatrixCell {
  value: number | string
  tone?: HighlightTone
  color?: string
}

export interface MatrixArrow {
  from: [number, number]
  to: [number, number]
  color?: string
}

export interface MatrixLayer {
  kind: 'matrix'
  id: string
  title?: string
  variant: 'dp' | 'grid'
  rows: number
  cols: number
  cells: MatrixCell[][]
  rowLabels?: string[]
  colLabels?: string[]
  arrows?: MatrixArrow[]
}

export interface CalloutLayer {
  kind: 'callout'
  id: string
  /** Logical X coordinate in [0, 1000] */
  x: number
  /** Logical Y coordinate in [0, 600] */
  y: number
  text: string
  tone?: HighlightTone
  color?: string
  target?: { x: number; y: number }
}

export type SceneLayer = GraphLayer | ArrayLayer | MatrixLayer | CalloutLayer

export type StudioCodeLang = 'Python' | 'C' | 'TypeScript'

export interface CodeBlock {
  language?: string
  lines: string[]
  activeLine?: number
  variants?: Partial<Record<StudioCodeLang, string[]>>
}

export interface SceneFrame {
  id: string
  title: string
  caption: string
  durationMs: number
  layers: SceneLayer[]
  code?: CodeBlock
}

export interface AnimationDeck {
  version: 1
  id: string
  title: string
  subtitle?: string
  watermark?: string
  aspect: AspectId
  theme: StudioThemeId
  codeLanguage?: StudioCodeLang
  showHeader: boolean
  showCaption: boolean
  showCode: boolean
  fps: number
  transitionMs: number
  frames: SceneFrame[]
}

export type SelectedElement =
  | { kind: 'graph-node'; layerId: string; nodeId: string }
  | { kind: 'graph-edge'; layerId: string; edgeId: string }
  | { kind: 'array-cell'; layerId: string; cellIndex: number }
  | { kind: 'matrix-cell'; layerId: string; row: number; col: number }
  | { kind: 'callout'; layerId: string }
