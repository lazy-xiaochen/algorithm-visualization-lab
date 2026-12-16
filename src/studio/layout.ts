import {
  ASPECTS,
  STAGE_LOGICAL_H,
  STAGE_LOGICAL_W,
  type AnimationDeck,
  type CalloutLayer,
  type SceneFrame,
  type SceneLayer,
} from './types'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface FrameBoxes {
  width: number
  height: number
  card: Rect
  header: Rect | null
  stage: Rect
  code: Rect | null
  caption: Rect | null
  watermark: { x: number; y: number }
}

export interface LogicalTransform {
  scale: number
  offsetX: number
  offsetY: number
  toX: (lx: number) => number
  toY: (ly: number) => number
}

export function computeFrameBoxes(deck: AnimationDeck, frame: SceneFrame): FrameBoxes {
  const { width, height } = ASPECTS[deck.aspect] ?? ASPECTS['16:9']
  const portrait = height > width
  const square = width === height
  const outerPad = portrait ? 44 : square ? 40 : 34
  const bottomPad = deck.watermark ? outerPad + 14 : outerPad

  const card: Rect = {
    x: outerPad,
    y: outerPad,
    w: width - outerPad * 2,
    h: height - outerPad - bottomPad,
  }

  const innerPad = portrait ? 28 : 24
  let cursorY = card.y

  let header: Rect | null = null
  if (deck.showHeader) {
    const h = portrait ? 86 : 68
    header = { x: card.x, y: cursorY, w: card.w, h }
    cursorY += h
  }

  let caption: Rect | null = null
  const hasCaption = deck.showCaption && frame.caption.trim().length > 0
  const captionH = hasCaption ? (portrait ? 116 : 78) : 0
  if (hasCaption) {
    caption = {
      x: card.x + innerPad,
      y: card.y + card.h - innerPad - captionH,
      w: card.w - innerPad * 2,
      h: captionH,
    }
  }

  const bodyTop = cursorY + (header ? 14 : innerPad)
  const bodyBottom = caption ? caption.y - 16 : card.y + card.h - innerPad
  const body: Rect = {
    x: card.x + innerPad,
    y: bodyTop,
    w: card.w - innerPad * 2,
    h: Math.max(120, bodyBottom - bodyTop),
  }

  const hasCode = deck.showCode && Boolean(frame.code && frame.code.lines.length > 0)
  let stage: Rect = body
  let code: Rect | null = null

  if (hasCode) {
    const gap = 18
    if (portrait || square) {
      const codeH = Math.min(portrait ? 420 : 250, Math.round(body.h * 0.32))
      stage = { x: body.x, y: body.y, w: body.w, h: Math.max(120, body.h - codeH - gap) }
      code = { x: body.x, y: stage.y + stage.h + gap, w: body.w, h: codeH }
    } else {
      const codeW = Math.min(420, Math.round(body.w * 0.34))
      stage = { x: body.x, y: body.y, w: Math.max(200, body.w - codeW - gap), h: body.h }
      code = { x: stage.x + stage.w + gap, y: body.y, w: codeW, h: body.h }
    }
  }

  return {
    width,
    height,
    card,
    header,
    stage,
    code,
    caption,
    watermark: { x: card.x + card.w - 4, y: card.y + card.h + 24 },
  }
}

export function createLogicalTransform(box: Rect): LogicalTransform {
  const padX = Math.min(20, box.w * 0.03)
  const padY = Math.min(18, box.h * 0.03)
  const availW = Math.max(40, box.w - padX * 2)
  const availH = Math.max(40, box.h - padY * 2)
  const scale = Math.min(availW / STAGE_LOGICAL_W, availH / STAGE_LOGICAL_H)
  const usedW = STAGE_LOGICAL_W * scale
  const usedH = STAGE_LOGICAL_H * scale
  const offsetX = box.x + (box.w - usedW) / 2
  const offsetY = box.y + (box.h - usedH) / 2
  return {
    scale,
    offsetX,
    offsetY,
    toX: lx => offsetX + lx * scale,
    toY: ly => offsetY + ly * scale,
  }
}

export interface SlottedLayer {
  layer: Exclude<SceneLayer, CalloutLayer>
  box: Rect
}

export function computeLayerSlots(stage: Rect, layers: SceneLayer[]): {
  primary: SlottedLayer[]
  callouts: CalloutLayer[]
} {
  const callouts: CalloutLayer[] = []
  const visuals: Exclude<SceneLayer, CalloutLayer>[] = []
  for (const layer of layers) {
    if (layer.kind === 'callout') callouts.push(layer)
    else visuals.push(layer)
  }

  if (visuals.length === 0) return { primary: [], callouts }
  if (visuals.length === 1) {
    return { primary: [{ layer: visuals[0], box: stage }], callouts }
  }

  // Weight each layer vertically (graphs & matrices take more room than 1D arrays)
  const weights = visuals.map(layer => {
    if (layer.kind === 'array') return layer.mode === 'bars' ? 1.0 : 0.72
    if (layer.kind === 'matrix') return 1.35
    return 1.45
  })
  const totalWeight = weights.reduce((a, b) => a + b, 0)
  const gap = 16
  const usableH = Math.max(80, stage.h - gap * (visuals.length - 1))

  const primary: SlottedLayer[] = []
  let y = stage.y
  for (let i = 0; i < visuals.length; i++) {
    const h = (usableH * weights[i]) / totalWeight
    primary.push({
      layer: visuals[i],
      box: { x: stage.x, y, w: stage.w, h },
    })
    y += h + gap
  }
  return { primary, callouts }
}

/**
 * Wraps mixed CJK + Latin text into lines that fit within maxWidthPx.
 * CJK glyphs are measured at ~1.0 * fontSize, Latin characters at ~0.58 * fontSize.
 */
export function wrapTextLines(
  text: string,
  maxWidthPx: number,
  fontSize: number,
  maxLines = 3,
): string[] {
  const clean = text.replace(/\r/g, '').trim()
  if (!clean) return []
  const charWidth = (ch: string) => {
    if (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(ch)) return fontSize * 1.02
    if (ch === ' ') return fontSize * 0.34
    if (/[A-ZWM@]/.test(ch)) return fontSize * 0.68
    return fontSize * 0.56
  }

  const out: string[] = []
  const paragraphs = clean.split('\n')

  for (const para of paragraphs) {
    let current = ''
    let width = 0
    for (let i = 0; i < para.length; i++) {
      const ch = para[i]
      const w = charWidth(ch)
      if (width + w > maxWidthPx && current.length > 0) {
        out.push(current.trimEnd())
        if (out.length >= maxLines) {
          out[maxLines - 1] = out[maxLines - 1].slice(0, -1) + '…'
          return out
        }
        current = ch === ' ' ? '' : ch
        width = ch === ' ' ? 0 : w
      } else {
        current += ch
        width += w
      }
    }
    if (current.trim().length > 0) {
      out.push(current.trimEnd())
      if (out.length >= maxLines) return out.slice(0, maxLines)
    }
  }
  return out
}

export function computeEdgeGeometry(
  x1: number,
  y1: number,
  r1: number,
  x2: number,
  y2: number,
  r2: number,
  curve = 0,
  directed = false,
) {
  const dx = x2 - x1
  const dy = y2 - y1
  const dist = Math.hypot(dx, dy) || 1
  const ux = dx / dist
  const uy = dy / dist

  const startPad = r1 + 3
  const endPad = r2 + (directed ? 11 : 3)
  const sx = x1 + ux * startPad
  const sy = y1 + uy * startPad
  const ex = x2 - ux * endPad
  const ey = y2 - uy * endPad

  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const nx = -uy
  const ny = ux
  const cx = mx + nx * curve
  const cy = my + ny * curve

  const labelX = curve === 0 ? mx : 0.25 * sx + 0.5 * cx + 0.25 * ex
  const labelY = curve === 0 ? my : 0.25 * sy + 0.5 * cy + 0.25 * ey

  const path =
    Math.abs(curve) < 0.5
      ? `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`
      : `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`

  return { sx, sy, ex, ey, cx, cy, labelX, labelY, path }
}
