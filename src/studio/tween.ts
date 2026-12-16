import { getStudioTheme, resolveTone, type StudioTheme } from './themes'
import type {
  AnimationDeck,
  ArrayLayer,
  CalloutLayer,
  GraphEdge,
  GraphLayer,
  GraphNode,
  MatrixLayer,
  SceneFrame,
  SceneLayer,
} from './types'

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t))
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace('#', '')
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b]
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b]
  }
  return null
}

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
}

export function lerpHexColor(fromHex: string, toHexColor: string, t: number): string | undefined {
  if (fromHex.toLowerCase() === toHexColor.toLowerCase()) return undefined
  const a = parseHexRgb(fromHex)
  const b = parseHexRgb(toHexColor)
  if (!a || !b) return undefined
  const r = lerp(a[0], b[0], t)
  const g = lerp(a[1], b[1], t)
  const bl = lerp(a[2], b[2], t)
  return `#${toHex(r)}${toHex(g)}${toHex(bl)}`
}

function interpolateGraphLayer(from: GraphLayer, to: GraphLayer, ease: number, theme: StudioTheme): GraphLayer {
  const fromNodes = new Map(from.nodes.map(n => [n.id, n]))
  const nodes: GraphNode[] = to.nodes.map(tn => {
    const fn = fromNodes.get(tn.id)
    if (!fn) {
      return {
        ...tn,
        radius: Math.max(8, (tn.radius ?? 28) * Math.max(0.25, ease)),
      }
    }
    const fromTone = resolveTone(theme, fn.tone ?? 'default', fn.color)
    const toTone = resolveTone(theme, tn.tone ?? 'default', tn.color)
    const blended = lerpHexColor(fromTone.fill, toTone.fill, ease)
    return {
      ...tn,
      x: lerp(fn.x, tn.x, ease),
      y: lerp(fn.y, tn.y, ease),
      radius: lerp(fn.radius ?? 28, tn.radius ?? 28, ease),
      ...(blended ? { color: blended } : {}),
    }
  })

  const fromEdges = new Map(from.edges.map(e => [e.id, e]))
  const edges: GraphEdge[] = to.edges.map(te => {
    const fe = fromEdges.get(te.id)
    if (!fe) return te
    const fromTone = resolveTone(theme, fe.tone ?? 'default', fe.color)
    const toTone = resolveTone(theme, te.tone ?? 'default', te.color)
    const fromColor = (fe.tone && fe.tone !== 'default') || fe.color ? fromTone.fill : theme.edgeDefault
    const toColor = (te.tone && te.tone !== 'default') || te.color ? toTone.fill : theme.edgeDefault
    const blended = lerpHexColor(fromColor, toColor, ease)
    return {
      ...te,
      curve: lerp(fe.curve ?? 0, te.curve ?? 0, ease),
      ...(blended ? { color: blended } : {}),
    }
  })

  return { ...to, nodes, edges }
}

function interpolateArrayLayer(from: ArrayLayer, to: ArrayLayer, ease: number, theme: StudioTheme): ArrayLayer {
  const fromById = new Map(from.items.map(item => [item.id, item]))
  const items = to.items.map((ti, idx) => {
    const fi = fromById.get(ti.id) ?? from.items[idx]
    if (!fi) return ti
    const fromTone = resolveTone(theme, fi.tone ?? 'default', fi.color)
    const toTone = resolveTone(theme, ti.tone ?? 'default', ti.color)
    const blended = lerpHexColor(fromTone.fill, toTone.fill, ease)

    let value = ti.value
    if (
      to.mode === 'bars' &&
      typeof fi.value === 'number' &&
      typeof ti.value === 'number' &&
      Number.isFinite(fi.value) &&
      Number.isFinite(ti.value) &&
      fi.value !== ti.value
    ) {
      value = Number.isInteger(fi.value) && Number.isInteger(ti.value)
        ? Math.round(lerp(fi.value, ti.value, ease))
        : Number(lerp(fi.value, ti.value, ease).toFixed(1))
    }

    return {
      ...ti,
      value,
      ...(blended ? { color: blended } : {}),
    }
  })

  return { ...to, items }
}

function interpolateMatrixLayer(from: MatrixLayer, to: MatrixLayer, ease: number, theme: StudioTheme): MatrixLayer {
  if (from.rows !== to.rows || from.cols !== to.cols) return to
  const cells = to.cells.map((row, r) =>
    row.map((tc, c) => {
      const fc = from.cells[r]?.[c]
      if (!fc) return tc
      const fromTone = resolveTone(theme, fc.tone ?? 'default', fc.color)
      const toTone = resolveTone(theme, tc.tone ?? 'default', tc.color)
      const blended = lerpHexColor(fromTone.fill, toTone.fill, ease)
      return {
        ...tc,
        value: ease < 0.5 ? fc.value : tc.value,
        ...(blended ? { color: blended } : {}),
      }
    }),
  )
  return { ...to, cells }
}

function interpolateCalloutLayer(from: CalloutLayer, to: CalloutLayer, ease: number): CalloutLayer {
  return {
    ...to,
    x: lerp(from.x, to.x, ease),
    y: lerp(from.y, to.y, ease),
    ...(from.target && to.target
      ? {
          target: {
            x: lerp(from.target.x, to.target.x, ease),
            y: lerp(from.target.y, to.target.y, ease),
          },
        }
      : {}),
  }
}

/**
 * Produces a smoothly interpolated SceneFrame between `from` and `to` at progress `t` in [0, 1].
 */
export function interpolateFrames(
  from: SceneFrame,
  to: SceneFrame,
  t: number,
  themeId: AnimationDeck['theme'],
): SceneFrame {
  if (t <= 0) return from
  if (t >= 1) return to
  const ease = easeInOutCubic(t)
  const theme = getStudioTheme(themeId)
  const fromLayers = new Map(from.layers.map(l => [l.id, l]))

  const layers: SceneLayer[] = to.layers.map(targetLayer => {
    const sourceLayer = fromLayers.get(targetLayer.id)
    if (!sourceLayer || sourceLayer.kind !== targetLayer.kind) return targetLayer
    if (targetLayer.kind === 'graph' && sourceLayer.kind === 'graph') {
      return interpolateGraphLayer(sourceLayer, targetLayer, ease, theme)
    }
    if (targetLayer.kind === 'array' && sourceLayer.kind === 'array') {
      return interpolateArrayLayer(sourceLayer, targetLayer, ease, theme)
    }
    if (targetLayer.kind === 'matrix' && sourceLayer.kind === 'matrix') {
      return interpolateMatrixLayer(sourceLayer, targetLayer, ease, theme)
    }
    if (targetLayer.kind === 'callout' && sourceLayer.kind === 'callout') {
      return interpolateCalloutLayer(sourceLayer, targetLayer, ease)
    }
    return targetLayer
  })

  return {
    ...to,
    title: ease < 0.5 ? from.title : to.title,
    caption: ease < 0.5 ? from.caption : to.caption,
    layers,
  }
}

export interface TimelineRenderItem {
  frame: SceneFrame
  displayIndex: number
  delayMs: number
}

/**
 * Expands a deck's keyframes into a complete timeline of keyframes + smooth
 * tween subframes for GIF / WebM export.
 */
export function expandTimelineFrames(
  deck: AnimationDeck,
  options: { smooth?: boolean; tweenSteps?: number } = {},
): TimelineRenderItem[] {
  const smooth = options.smooth !== false && deck.transitionMs > 0 && deck.frames.length > 1
  const tweenSteps = Math.max(1, Math.min(12, options.tweenSteps ?? 4))
  const out: TimelineRenderItem[] = []

  for (let i = 0; i < deck.frames.length; i++) {
    const cur = deck.frames[i]
    const next = deck.frames[i + 1]
    if (!smooth || !next) {
      out.push({ frame: cur, displayIndex: i, delayMs: Math.max(120, cur.durationMs) })
      continue
    }

    const transMs = Math.min(deck.transitionMs, Math.round(cur.durationMs * 0.45))
    const holdMs = Math.max(120, cur.durationMs - transMs)
    out.push({ frame: cur, displayIndex: i, delayMs: holdMs })

    const stepMs = Math.max(40, Math.round(transMs / tweenSteps))
    for (let s = 1; s <= tweenSteps; s++) {
      const t = s / (tweenSteps + 1)
      out.push({
        frame: interpolateFrames(cur, next, t, deck.theme),
        displayIndex: t < 0.5 ? i : i + 1,
        delayMs: stepMs,
      })
    }
  }
  return out
}
