import { translate, type Locale } from '../locale'
import {
  ASPECTS,
  HIGHLIGHT_TONES,
  type AnimationDeck,
  type ArrayLayer,
  type AspectId,
  type CalloutLayer,
  type GraphEdge,
  type GraphLayer,
  type GraphNode,
  type HighlightTone,
  type MatrixLayer,
  type SceneFrame,
  type SceneLayer,
  type SelectedElement,
  type StudioThemeId,
} from './types'
import { STUDIO_THEMES } from './themes'

let uidCounter = 1
export function makeId(prefix = 'id'): string {
  uidCounter += 1
  return `${prefix}-${uidCounter}-${Math.random().toString(36).slice(2, 6)}`
}

export function cloneLayer(layer: SceneLayer): SceneLayer {
  return JSON.parse(JSON.stringify(layer)) as SceneLayer
}

export function cloneFrame(frame: SceneFrame, newId = false): SceneFrame {
  const copy = JSON.parse(JSON.stringify(frame)) as SceneFrame
  if (newId) copy.id = makeId('frame')
  return copy
}

export function cloneDeck(deck: AnimationDeck): AnimationDeck {
  return JSON.parse(JSON.stringify(deck)) as AnimationDeck
}

export function createDeck(
  partial: Partial<AnimationDeck> & { title: string; frames: SceneFrame[] },
): AnimationDeck {
  return {
    version: 1,
    id: partial.id ?? makeId('deck'),
    title: partial.title,
    subtitle: partial.subtitle ?? '',
    watermark: partial.watermark ?? 'AlgoLab Studio',
    aspect: partial.aspect ?? '16:9',
    theme: partial.theme ?? 'studio-mist',
    showHeader: partial.showHeader ?? true,
    showCaption: partial.showCaption ?? true,
    showCode: partial.showCode ?? false,
    fps: partial.fps ?? 15,
    transitionMs: partial.transitionMs ?? 260,
    frames: partial.frames.length
      ? partial.frames
      : [
          {
            id: makeId('frame'),
            title: 'Step 1',
            caption: '',
            durationMs: 1100,
            layers: [],
          },
        ],
  }
}

export function duplicateFrameAt(deck: AnimationDeck, index: number): { deck: AnimationDeck; nextIndex: number } {
  const safeIdx = Math.max(0, Math.min(deck.frames.length - 1, index))
  const source = deck.frames[safeIdx]
  const duplicated = cloneFrame(source, true)
  const frames = [...deck.frames]
  frames.splice(safeIdx + 1, 0, duplicated)
  return { deck: { ...deck, frames }, nextIndex: safeIdx + 1 }
}

export function deleteFrameAt(deck: AnimationDeck, index: number): { deck: AnimationDeck; nextIndex: number } {
  if (deck.frames.length <= 1) return { deck, nextIndex: 0 }
  const safeIdx = Math.max(0, Math.min(deck.frames.length - 1, index))
  const frames = deck.frames.filter((_, i) => i !== safeIdx)
  return { deck: { ...deck, frames }, nextIndex: Math.min(safeIdx, frames.length - 1) }
}

export function moveFrame(deck: AnimationDeck, fromIndex: number, toIndex: number): { deck: AnimationDeck; nextIndex: number } {
  const max = deck.frames.length - 1
  if (fromIndex < 0 || fromIndex > max || toIndex < 0 || toIndex > max || fromIndex === toIndex) {
    return { deck, nextIndex: fromIndex }
  }
  const frames = [...deck.frames]
  const [moved] = frames.splice(fromIndex, 1)
  frames.splice(toIndex, 0, moved)
  return { deck: { ...deck, frames }, nextIndex: toIndex }
}

export function updateFrameAt(
  deck: AnimationDeck,
  index: number,
  updater: (frame: SceneFrame) => SceneFrame,
): AnimationDeck {
  if (index < 0 || index >= deck.frames.length) return deck
  const frames = deck.frames.map((frame, i) => (i === index ? updater(frame) : frame))
  return { ...deck, frames }
}

export function applyElementStyle(
  frame: SceneFrame,
  target: SelectedElement,
  patch: { tone?: HighlightTone; color?: string; label?: string; text?: string },
): SceneFrame {
  const layers = frame.layers.map(layer => {
    if (layer.id !== target.layerId) return layer
    if (target.kind === 'graph-node' && layer.kind === 'graph') {
      return {
        ...layer,
        nodes: layer.nodes.map(node =>
          node.id === target.nodeId
            ? {
                ...node,
                ...(patch.tone !== undefined ? { tone: patch.tone } : {}),
                ...(patch.color !== undefined ? { color: patch.color || undefined } : {}),
                ...(patch.label !== undefined ? { label: patch.label } : {}),
              }
            : node,
        ),
      }
    }
    if (target.kind === 'graph-edge' && layer.kind === 'graph') {
      return {
        ...layer,
        edges: layer.edges.map(edge =>
          edge.id === target.edgeId
            ? {
                ...edge,
                ...(patch.tone !== undefined ? { tone: patch.tone } : {}),
                ...(patch.color !== undefined ? { color: patch.color || undefined } : {}),
                ...(patch.label !== undefined ? { weight: patch.label } : {}),
              }
            : edge,
        ),
      }
    }
    if (target.kind === 'array-cell' && layer.kind === 'array') {
      return {
        ...layer,
        items: layer.items.map((item, idx) =>
          idx === target.cellIndex
            ? {
                ...item,
                ...(patch.tone !== undefined ? { tone: patch.tone } : {}),
                ...(patch.color !== undefined ? { color: patch.color || undefined } : {}),
                ...(patch.label !== undefined ? { value: patch.label } : {}),
              }
            : item,
        ),
      }
    }
    if (target.kind === 'matrix-cell' && layer.kind === 'matrix') {
      return {
        ...layer,
        cells: layer.cells.map((row, r) =>
          r === target.row
            ? row.map((cell, c) =>
                c === target.col
                  ? {
                      ...cell,
                      ...(patch.tone !== undefined ? { tone: patch.tone } : {}),
                      ...(patch.color !== undefined ? { color: patch.color || undefined } : {}),
                      ...(patch.label !== undefined ? { value: patch.label } : {}),
                    }
                  : cell,
              )
            : row,
        ),
      }
    }
    if (target.kind === 'callout' && layer.kind === 'callout') {
      return {
        ...layer,
        ...(patch.tone !== undefined ? { tone: patch.tone } : {}),
        ...(patch.color !== undefined ? { color: patch.color || undefined } : {}),
        ...(patch.text !== undefined ? { text: patch.text } : {}),
      }
    }
    return layer
  })
  return { ...frame, layers }
}

function sanitizeLayers(rawLayers: unknown): SceneLayer[] {
  if (!Array.isArray(rawLayers)) return []
  const out: SceneLayer[] = []
  for (const item of rawLayers.slice(0, 32)) {
    if (!item || typeof item !== 'object') continue
    const l = item as Record<string, unknown>
    const id = typeof l.id === 'string' && l.id ? l.id : makeId('layer')
    if (l.kind === 'graph') {
      out.push({
        ...(l as unknown as GraphLayer),
        id,
        nodes: Array.isArray(l.nodes) ? l.nodes.filter(n => n && typeof n === 'object') : [],
        edges: Array.isArray(l.edges) ? l.edges.filter(e => e && typeof e === 'object') : [],
      })
    } else if (l.kind === 'array') {
      out.push({
        ...(l as unknown as ArrayLayer),
        id,
        mode: l.mode === 'bars' ? 'bars' : 'cells',
        items: Array.isArray(l.items) ? l.items.filter(it => it && typeof it === 'object') : [],
        pointers: Array.isArray(l.pointers) ? l.pointers.filter(p => p && typeof p === 'object') : [],
      })
    } else if (l.kind === 'matrix') {
      const cells = Array.isArray(l.cells)
        ? l.cells.map(row => (Array.isArray(row) ? row : []))
        : []
      const rows = typeof l.rows === 'number' && Number.isFinite(l.rows) ? Math.max(1, Math.min(48, Math.round(l.rows))) : Math.max(1, cells.length)
      const cols = typeof l.cols === 'number' && Number.isFinite(l.cols) ? Math.max(1, Math.min(48, Math.round(l.cols))) : Math.max(1, cells[0]?.length ?? 1)
      out.push({
        ...(l as unknown as MatrixLayer),
        id,
        variant: l.variant === 'grid' ? 'grid' : 'dp',
        rows,
        cols,
        cells,
      })
    } else if (l.kind === 'callout') {
      out.push({
        ...(l as unknown as CalloutLayer),
        id,
        text: typeof l.text === 'string' ? l.text.slice(0, 240) : '',
        x: typeof l.x === 'number' && Number.isFinite(l.x) ? l.x : 500,
        y: typeof l.y === 'number' && Number.isFinite(l.y) ? l.y : 120,
      })
    }
  }
  return out
}

export function validateDeck(input: unknown): AnimationDeck {
  if (!input || typeof input !== 'object') throw new Error('Invalid animation deck')
  const raw = input as Record<string, unknown>
  if (raw.version !== 1 || typeof raw.title !== 'string' || !Array.isArray(raw.frames) || raw.frames.length === 0) {
    throw new Error('Invalid animation deck format')
  }
  const aspect: AspectId = typeof raw.aspect === 'string' && Object.hasOwn(ASPECTS, raw.aspect)
    ? (raw.aspect as AspectId)
    : '16:9'
  const theme: StudioThemeId = typeof raw.theme === 'string' && Object.hasOwn(STUDIO_THEMES, raw.theme)
    ? (raw.theme as StudioThemeId)
    : 'studio-mist'

  const frames: SceneFrame[] = raw.frames.slice(0, 200).map((f, idx) => {
    const obj = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>
    const rawCode = obj.code && typeof obj.code === 'object' ? (obj.code as Record<string, unknown>) : null
    const validCode = rawCode && Array.isArray(rawCode.lines) ? (rawCode as unknown as SceneFrame['code']) : undefined
    return {
      id: typeof obj.id === 'string' ? obj.id : `frame-${idx + 1}`,
      title: typeof obj.title === 'string' ? obj.title.slice(0, 120) : `Step ${idx + 1}`,
      caption: typeof obj.caption === 'string' ? obj.caption.slice(0, 400) : '',
      durationMs:
        typeof obj.durationMs === 'number' && Number.isFinite(obj.durationMs)
          ? Math.max(150, Math.min(10000, Math.round(obj.durationMs)))
          : 1000,
      layers: sanitizeLayers(obj.layers),
      ...(validCode ? { code: validCode } : {}),
    }
  })

  return {
    version: 1,
    id: typeof raw.id === 'string' ? raw.id : makeId('deck'),
    title: raw.title.slice(0, 100),
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.slice(0, 160) : '',
    watermark: typeof raw.watermark === 'string' ? raw.watermark.slice(0, 60) : 'AlgoLab Studio',
    aspect,
    theme,
    ...(raw.codeLanguage === 'Python' || raw.codeLanguage === 'C' || raw.codeLanguage === 'TypeScript'
      ? { codeLanguage: raw.codeLanguage }
      : {}),
    showHeader: raw.showHeader !== false,
    showCaption: raw.showCaption !== false,
    showCode: raw.showCode === true,
    fps:
      typeof raw.fps === 'number' && Number.isFinite(raw.fps)
        ? Math.max(2, Math.min(60, Math.round(raw.fps)))
        : 15,
    transitionMs:
      typeof raw.transitionMs === 'number' && Number.isFinite(raw.transitionMs)
        ? Math.max(0, Math.min(1500, Math.round(raw.transitionMs)))
        : 260,
    frames,
  }
}

export function isHighlightTone(value: unknown): value is HighlightTone {
  return typeof value === 'string' && HIGHLIGHT_TONES.includes(value as HighlightTone)
}

function clampCoord(n: number, min: number, max: number): number {
  return Math.round(Math.max(min, Math.min(max, n)))
}

export function createBlankGraphDeck(locale: Locale): AnimationDeck {
  const t = (s: string) => translate(locale, s)
  const graphId = makeId('graph')
  return createDeck({
    title: t('未命名算法图解|Untitled Algorithm Diagram'),
    subtitle: t('拖拽节点、连边改权或点击添加新节点|Drag nodes, connect edges, or click to add nodes'),
    frames: [
      {
        id: makeId('frame'),
        title: t('步骤 1|Step 1'),
        caption: t('使用上方工具栏添加节点、连边或标注，复制帧即可制作动画。|Use the toolbar above to add nodes, edges or callouts; duplicate frames to animate.'),
        durationMs: 1100,
        layers: [
          {
            kind: 'graph',
            id: graphId,
            directed: true,
            nodes: [
              { id: 'nA', label: 'A', x: 340, y: 300, radius: 30, tone: 'active' },
              { id: 'nB', label: 'B', x: 660, y: 300, radius: 30, tone: 'default' },
            ],
            edges: [{ id: 'eAB', from: 'nA', to: 'nB', weight: 1, tone: 'default' }],
          },
        ],
      },
    ],
  })
}

export function moveNodeInDeck(
  deck: AnimationDeck,
  frameIndex: number,
  layerId: string,
  nodeId: string,
  x: number,
  y: number,
  syncFollowing: boolean,
): AnimationDeck {
  const cx = clampCoord(x, 45, 955)
  const cy = clampCoord(y, 45, 555)
  const frames = deck.frames.map((frame, idx) => {
    if (idx < frameIndex || (!syncFollowing && idx !== frameIndex)) return frame
    let touched = false
    const layers = frame.layers.map(layer => {
      if (layer.kind !== 'graph' || layer.id !== layerId) return layer
      const nodes = layer.nodes.map(node => {
        if (node.id !== nodeId) return node
        touched = true
        return { ...node, x: cx, y: cy }
      })
      return touched ? { ...layer, nodes } : layer
    })
    return touched ? { ...frame, layers } : frame
  })
  return { ...deck, frames }
}

export function moveCalloutInDeck(
  deck: AnimationDeck,
  frameIndex: number,
  layerId: string,
  x: number,
  y: number,
  syncFollowing: boolean,
): AnimationDeck {
  const cx = clampCoord(x, 60, 940)
  const cy = clampCoord(y, 40, 560)
  const frames = deck.frames.map((frame, idx) => {
    if (idx < frameIndex || (!syncFollowing && idx !== frameIndex)) return frame
    let touched = false
    const layers = frame.layers.map(layer => {
      if (layer.kind !== 'callout' || layer.id !== layerId) return layer
      touched = true
      return { ...layer, x: cx, y: cy }
    })
    return touched ? { ...frame, layers } : frame
  })
  return { ...deck, frames }
}

export function applyGraphLayoutInDeck(
  deck: AnimationDeck,
  frameIndex: number,
  layerId: string,
  layoutFn: (layer: GraphLayer) => GraphLayer,
  syncFollowing: boolean,
): AnimationDeck {
  const sourceFrame = deck.frames[frameIndex]
  const sourceLayer = sourceFrame?.layers.find(
    (l): l is GraphLayer => l.kind === 'graph' && l.id === layerId,
  )
  if (!sourceLayer) return deck
  const laidOut = layoutFn(sourceLayer)
  const posById = new Map(laidOut.nodes.map(n => [n.id, { x: n.x, y: n.y }]))

  const frames = deck.frames.map((frame, idx) => {
    if (idx < frameIndex || (!syncFollowing && idx !== frameIndex)) return frame
    const layers = frame.layers.map(layer => {
      if (layer.kind !== 'graph' || layer.id !== layerId) return layer
      return {
        ...layer,
        nodes: layer.nodes.map(node => {
          const pos = posById.get(node.id)
          return pos ? { ...node, x: pos.x, y: pos.y } : node
        }),
      }
    })
    return { ...frame, layers }
  })
  return { ...deck, frames }
}

function nextNodeLabel(existing: GraphNode[]): string {
  const used = new Set(existing.map(n => n.label))
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (let i = 0; i < letters.length; i++) {
    if (!used.has(letters[i])) return letters[i]
  }
  let idx = existing.length + 1
  while (used.has(`N${idx}`)) idx++
  return `N${idx}`
}

export function addNodeToFrame(
  frame: SceneFrame,
  x: number,
  y: number,
  label?: string,
): { frame: SceneFrame; layerId: string; nodeId: string } {
  const cx = clampCoord(x, 55, 945)
  const cy = clampCoord(y, 55, 545)
  const nodeId = makeId('node')
  const existingGraph = frame.layers.find((l): l is GraphLayer => l.kind === 'graph')

  if (existingGraph) {
    const nextLabel = label ?? nextNodeLabel(existingGraph.nodes)
    const newNode: GraphNode = { id: nodeId, label: nextLabel, x: cx, y: cy, radius: 30, tone: 'default' }
    const layers = frame.layers.map(l =>
      l.id === existingGraph.id && l.kind === 'graph'
        ? { ...l, nodes: [...l.nodes, newNode] }
        : l,
    )
    return { frame: { ...frame, layers }, layerId: existingGraph.id, nodeId }
  }

  const layerId = makeId('graph')
  const newGraph: GraphLayer = {
    kind: 'graph',
    id: layerId,
    directed: true,
    nodes: [{ id: nodeId, label: label ?? 'A', x: cx, y: cy, radius: 30, tone: 'default' }],
    edges: [],
  }
  return { frame: { ...frame, layers: [newGraph, ...frame.layers] }, layerId, nodeId }
}

export function addEdgeToFrame(
  frame: SceneFrame,
  layerId: string,
  fromId: string,
  toId: string,
  weight?: string | number,
): { frame: SceneFrame; edgeId: string | null } {
  if (fromId === toId) return { frame, edgeId: null }
  const targetLayer = frame.layers.find((l): l is GraphLayer => l.kind === 'graph' && l.id === layerId)
  if (!targetLayer) return { frame, edgeId: null }

  const dup = targetLayer.edges.find(e => e.from === fromId && e.to === toId)
  if (dup) return { frame, edgeId: dup.id }

  const hasReverse = targetLayer.edges.some(e => e.from === toId && e.to === fromId)
  const edgeId = makeId('edge')
  const newEdge: GraphEdge = {
    id: edgeId,
    from: fromId,
    to: toId,
    ...(weight !== undefined ? { weight } : {}),
    ...(hasReverse ? { curve: 34 } : {}),
    tone: 'default',
  }

  const layers = frame.layers.map(l => {
    if (l.kind !== 'graph' || l.id !== layerId) return l
    const edges = hasReverse
      ? l.edges.map(e => (e.from === toId && e.to === fromId && !e.curve ? { ...e, curve: 34 } : e))
      : l.edges
    return { ...l, edges: [...edges, newEdge] }
  })
  return { frame: { ...frame, layers }, edgeId }
}

export function patchGraphNode(
  frame: SceneFrame,
  layerId: string,
  nodeId: string,
  patch: Partial<Pick<GraphNode, 'label' | 'sublabel' | 'radius' | 'tone' | 'color'>>,
): SceneFrame {
  return {
    ...frame,
    layers: frame.layers.map(layer => {
      if (layer.kind !== 'graph' || layer.id !== layerId) return layer
      return {
        ...layer,
        nodes: layer.nodes.map(node => (node.id === nodeId ? { ...node, ...patch } : node)),
      }
    }),
  }
}

export function patchGraphEdge(
  frame: SceneFrame,
  layerId: string,
  edgeId: string,
  patch: Partial<Pick<GraphEdge, 'weight' | 'directed' | 'dashed' | 'curve' | 'tone' | 'color'>>,
): SceneFrame {
  return {
    ...frame,
    layers: frame.layers.map(layer => {
      if (layer.kind !== 'graph' || layer.id !== layerId) return layer
      return {
        ...layer,
        edges: layer.edges.map(edge => (edge.id === edgeId ? { ...edge, ...patch } : edge)),
      }
    }),
  }
}

export function toggleGraphDirected(frame: SceneFrame, layerId: string): SceneFrame {
  return {
    ...frame,
    layers: frame.layers.map(layer =>
      layer.kind === 'graph' && layer.id === layerId
        ? { ...layer, directed: !layer.directed }
        : layer,
    ),
  }
}

export function deleteSelectedElement(frame: SceneFrame, selected: SelectedElement): SceneFrame {
  if (selected.kind === 'callout') {
    return { ...frame, layers: frame.layers.filter(l => l.id !== selected.layerId) }
  }
  if (selected.kind === 'graph-node') {
    return {
      ...frame,
      layers: frame.layers.map(layer => {
        if (layer.kind !== 'graph' || layer.id !== selected.layerId) return layer
        return {
          ...layer,
          nodes: layer.nodes.filter(n => n.id !== selected.nodeId),
          edges: layer.edges.filter(e => e.from !== selected.nodeId && e.to !== selected.nodeId),
        }
      }),
    }
  }
  if (selected.kind === 'graph-edge') {
    return {
      ...frame,
      layers: frame.layers.map(layer => {
        if (layer.kind !== 'graph' || layer.id !== selected.layerId) return layer
        return {
          ...layer,
          edges: layer.edges.filter(e => e.id !== selected.edgeId),
        }
      }),
    }
  }
  if (selected.kind === 'array-cell') {
    return {
      ...frame,
      layers: frame.layers.map(layer => {
        if (layer.kind !== 'array' || layer.id !== selected.layerId || layer.items.length <= 1) return layer
        return {
          ...layer,
          items: layer.items.filter((_, idx) => idx !== selected.cellIndex),
          pointers: layer.pointers
            .filter(p => p.index !== selected.cellIndex)
            .map(p => (p.index > selected.cellIndex ? { ...p, index: p.index - 1 } : p)),
        }
      }),
    }
  }
  return frame
}

export function addArrayItemToFrame(frame: SceneFrame, layerId: string, value: number | string = 5): SceneFrame {
  return {
    ...frame,
    layers: frame.layers.map(layer => {
      if (layer.kind !== 'array' || layer.id !== layerId || layer.items.length >= 24) return layer
      return {
        ...layer,
        items: [...layer.items, { id: makeId('cell'), value, tone: 'default' }],
      }
    }),
  }
}

export function toggleArrayMode(frame: SceneFrame, layerId: string): SceneFrame {
  return {
    ...frame,
    layers: frame.layers.map(layer =>
      layer.kind === 'array' && layer.id === layerId
        ? { ...layer, mode: layer.mode === 'bars' ? 'cells' : 'bars' }
        : layer,
    ),
  }
}

export function insertLayerToFrame(frame: SceneFrame, kind: 'graph' | 'array' | 'matrix'): SceneFrame {
  if (kind === 'graph') {
    const newLayer: GraphLayer = {
      kind: 'graph',
      id: makeId('graph'),
      directed: true,
      nodes: [
        { id: makeId('n'), label: 'A', x: 340, y: 300, radius: 30 },
        { id: makeId('n'), label: 'B', x: 660, y: 300, radius: 30 },
      ],
      edges: [],
    }
    return { ...frame, layers: [...frame.layers, newLayer] }
  }
  if (kind === 'array') {
    return {
      ...frame,
      layers: [
        ...frame.layers,
        {
          kind: 'array',
          id: makeId('arr'),
          title: 'Array',
          mode: 'bars',
          items: [4, 2, 7, 1, 5].map(v => ({ id: makeId('c'), value: v, tone: 'default' })),
          pointers: [{ id: makeId('p'), name: 'i', index: 0 }],
        },
      ],
    }
  }
  return {
    ...frame,
    layers: [
      ...frame.layers,
      {
        kind: 'matrix',
        id: makeId('mat'),
        title: 'DP Table',
        variant: 'dp',
        rows: 3,
        cols: 4,
        rowLabels: ['0', '1', '2'],
        colLabels: ['0', '1', '2', '3'],
        cells: Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => ({ value: 0, tone: 'default' }))),
      },
    ],
  }
}
