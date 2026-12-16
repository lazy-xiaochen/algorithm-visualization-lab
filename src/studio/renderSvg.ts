import {
  computeEdgeGeometry,
  computeFrameBoxes,
  computeLayerSlots,
  createLogicalTransform,
  wrapTextLines,
  type Rect,
} from './layout'
import { getStudioTheme, resolveTone, type StudioTheme } from './themes'
import type {
  AnimationDeck,
  ArrayLayer,
  CalloutLayer,
  CodeBlock,
  GraphLayer,
  MatrixLayer,
  SceneFrame,
} from './types'

function esc(value: string | number | undefined): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function fmt(n: number): string {
  return Number.isFinite(n) ? Number(n.toFixed(2)).toString() : '0'
}

function renderGraphLayer(layer: GraphLayer, box: Rect, theme: StudioTheme, idPrefix: string): string {
  const parts: string[] = []
  let inner = box
  if (layer.title) {
    parts.push(
      `<text x="${fmt(box.x + 4)}" y="${fmt(box.y + 18)}" fill="${theme.subtitleText}" font-family="${esc(theme.fontSans)}" font-size="14" font-weight="600">${esc(layer.title)}</text>`,
    )
    inner = { x: box.x, y: box.y + 26, w: box.w, h: Math.max(60, box.h - 26) }
  }

  const tf = createLogicalTransform(inner)
  const nodeMap = new Map(layer.nodes.map(n => [n.id, n]))

  // Edges first
  for (const edge of layer.edges) {
    const from = nodeMap.get(edge.from)
    const to = nodeMap.get(edge.to)
    if (!from || !to) continue
    const x1 = tf.toX(from.x)
    const y1 = tf.toY(from.y)
    const x2 = tf.toX(to.x)
    const y2 = tf.toY(to.y)
    const r1 = (from.radius ?? 28) * tf.scale
    const r2 = (to.radius ?? 28) * tf.scale
    const directed = edge.directed ?? layer.directed ?? false
    const geom = computeEdgeGeometry(x1, y1, r1, x2, y2, r2, (edge.curve ?? 0) * tf.scale, directed)

    const isHighlighted = Boolean((edge.tone && edge.tone !== 'default') || edge.color)
    const toneStyle = resolveTone(theme, edge.tone ?? 'default', edge.color)
    const stroke = isHighlighted ? toneStyle.fill : theme.edgeDefault
    const strokeWidth = isHighlighted ? Math.max(2.6, 3.6 * tf.scale) : Math.max(1.8, 2.3 * tf.scale)
    const markerId = directed ? `${idPrefix}-arrow-${isHighlighted ? edge.tone ?? 'custom' : 'default'}` : ''
    const dashAttr = edge.dashed ? ' stroke-dasharray="7 5"' : ''
    const markerAttr = directed && !edge.color ? ` marker-end="url(#${esc(markerId)})"` : ''

    parts.push(
      `<path d="${geom.path}" fill="none" stroke="${esc(stroke)}" stroke-width="${fmt(strokeWidth)}" stroke-linecap="round"${dashAttr}${markerAttr}/>`,
    )

    // For custom-color directed edges, draw crisp inline arrowhead at tip
    if (directed && edge.color) {
      const angle = Math.atan2(geom.ey - (edge.curve ? geom.cy : geom.sy), geom.ex - (edge.curve ? geom.cx : geom.sx))
      const size = Math.max(8, 10 * tf.scale)
      const ax1 = geom.ex - size * Math.cos(angle - 0.42)
      const ay1 = geom.ey - size * Math.sin(angle - 0.42)
      const ax2 = geom.ex - size * Math.cos(angle + 0.42)
      const ay2 = geom.ey - size * Math.sin(angle + 0.42)
      parts.push(
        `<polygon points="${fmt(geom.ex)},${fmt(geom.ey)} ${fmt(ax1)},${fmt(ay1)} ${fmt(ax2)},${fmt(ay2)}" fill="${esc(stroke)}"/>`,
      )
    }

    if (edge.weight !== undefined && edge.weight !== '') {
      const text = String(edge.weight)
      const fontSize = Math.max(11, Math.min(15, 13.5 * tf.scale))
      const pillW = Math.max(24, text.length * fontSize * 0.68 + 14)
      const pillH = fontSize + 10
      parts.push(
        `<rect x="${fmt(geom.labelX - pillW / 2)}" y="${fmt(geom.labelY - pillH / 2)}" width="${fmt(pillW)}" height="${fmt(pillH)}" rx="${fmt(pillH / 2)}" fill="${esc(theme.edgeLabelBg)}" stroke="${esc(isHighlighted ? stroke : theme.cardStroke)}" stroke-width="1.3"/>`,
      )
      parts.push(
        `<text x="${fmt(geom.labelX)}" y="${fmt(geom.labelY)}" text-anchor="middle" dominant-baseline="central" fill="${esc(isHighlighted ? stroke : theme.edgeLabelText)}" font-family="${esc(theme.fontMono)}" font-size="${fmt(fontSize)}" font-weight="700">${esc(text)}</text>`,
      )
    }
  }

  // Nodes on top
  for (const node of layer.nodes) {
    const cx = tf.toX(node.x)
    const cy = tf.toY(node.y)
    const r = Math.max(14, (node.radius ?? 28) * tf.scale)
    const toneStyle = resolveTone(theme, node.tone ?? 'default', node.color)
    const isStrong = node.tone === 'active' || node.tone === 'path' || Boolean(node.color)

    if (isStrong) {
      parts.push(
        `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r + 6)}" fill="${esc(toneStyle.softFill)}" opacity="0.85"/>`,
      )
    }
    parts.push(
      `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${esc(toneStyle.fill)}" stroke="${esc(toneStyle.stroke)}" stroke-width="${fmt(isStrong ? 2.6 : 2)}"/>`,
    )

    const labelStr = String(node.label)
    const fontSize = Math.max(11, Math.min(20, (labelStr.length > 3 ? 13 : 16) * tf.scale))
    parts.push(
      `<text x="${fmt(cx)}" y="${fmt(cy)}" text-anchor="middle" dominant-baseline="central" fill="${esc(toneStyle.text)}" font-family="${esc(theme.fontMono)}" font-size="${fmt(fontSize)}" font-weight="700">${esc(labelStr)}</text>`,
    )

    if (node.sublabel) {
      const subSize = Math.max(10, Math.min(13.5, 12 * tf.scale))
      const subW = Math.max(30, node.sublabel.length * subSize * 0.65 + 14)
      const subH = subSize + 8
      const subY = cy + r + 14
      parts.push(
        `<rect x="${fmt(cx - subW / 2)}" y="${fmt(subY - subH / 2)}" width="${fmt(subW)}" height="${fmt(subH)}" rx="7" fill="${esc(theme.edgeLabelBg)}" stroke="${esc(isStrong ? toneStyle.stroke : theme.cardStroke)}" stroke-width="1.2"/>`,
      )
      parts.push(
        `<text x="${fmt(cx)}" y="${fmt(subY)}" text-anchor="middle" dominant-baseline="central" fill="${esc(isStrong ? toneStyle.fill : theme.subtitleText)}" font-family="${esc(theme.fontMono)}" font-size="${fmt(subSize)}" font-weight="700">${esc(node.sublabel)}</text>`,
      )
    }
  }

  return parts.join('')
}

function renderArrayLayer(layer: ArrayLayer, box: Rect, theme: StudioTheme): string {
  const parts: string[] = []
  let inner = box
  if (layer.title) {
    parts.push(
      `<text x="${fmt(box.x + 4)}" y="${fmt(box.y + 18)}" fill="${theme.subtitleText}" font-family="${esc(theme.fontSans)}" font-size="14" font-weight="600">${esc(layer.title)}</text>`,
    )
    inner = { x: box.x, y: box.y + 26, w: box.w, h: Math.max(60, box.h - 26) }
  }

  const count = layer.items.length
  if (count === 0) return parts.join('')

  const pointersByIndex = new Map<number, { name: string; color: string }[]>()
  layer.pointers.forEach((ptr, idx) => {
    const color = ptr.color || theme.pointerPalette[idx % theme.pointerPalette.length]
    const list = pointersByIndex.get(ptr.index) ?? []
    list.push({ name: ptr.name, color })
    pointersByIndex.set(ptr.index, list)
  })
  const maxPointers = Math.max(0, ...[...pointersByIndex.values()].map(v => v.length))
  const pointerAreaH = maxPointers > 0 ? Math.min(64, maxPointers * 24 + 8) : 8
  const indexAreaH = 24

  const canBars =
    layer.mode === 'bars' &&
    count >= 2 &&
    layer.items.every(item => typeof item.value === 'number' && Number.isFinite(item.value))

  if (canBars) {
    const gap = Math.min(12, Math.max(4, inner.w / (count * 6)))
    const barW = Math.min(72, (inner.w - gap * (count - 1) - 16) / count)
    const totalW = barW * count + gap * (count - 1)
    const startX = inner.x + (inner.w - totalW) / 2
    const trackTop = inner.y + pointerAreaH + 14
    const trackH = Math.max(48, inner.h - pointerAreaH - indexAreaH - 22)
    const nums = layer.items.map(i => Number(i.value))
    const minVal = Math.min(0, ...nums)
    const maxVal = Math.max(1, ...nums)
    const span = Math.max(1, maxVal - minVal)

    layer.items.forEach((item, idx) => {
      const x = startX + idx * (barW + gap)
      const ratio = (Number(item.value) - minVal) / span
      const barH = Math.max(24, ratio * (trackH - 12) + 12)
      const y = trackTop + trackH - barH
      const toneStyle = resolveTone(theme, item.tone ?? 'default', item.color)
      const isStrong = (item.tone && item.tone !== 'default') || Boolean(item.color)

      parts.push(
        `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(barW)}" height="${fmt(barH)}" rx="${fmt(Math.min(10, barW / 4))}" fill="${esc(isStrong ? toneStyle.fill : theme.tones.default.softFill)}" stroke="${esc(toneStyle.stroke)}" stroke-width="${isStrong ? 2 : 1.5}"/>`,
      )
      const valFont = Math.max(11, Math.min(16, barW * 0.34))
      parts.push(
        `<text x="${fmt(x + barW / 2)}" y="${fmt(y - 8)}" text-anchor="middle" fill="${esc(isStrong ? toneStyle.fill : theme.titleText)}" font-family="${esc(theme.fontMono)}" font-size="${fmt(valFont)}" font-weight="700">${esc(item.value)}</text>`,
      )
      parts.push(
        `<text x="${fmt(x + barW / 2)}" y="${fmt(trackTop + trackH + 18)}" text-anchor="middle" fill="${esc(theme.subtitleText)}" font-family="${esc(theme.fontMono)}" font-size="12">${idx}</text>`,
      )

      const ptrs = pointersByIndex.get(idx) ?? []
      ptrs.forEach((ptr, pIdx) => {
        const py = inner.y + pointerAreaH - 12 - pIdx * 23
        const pw = Math.max(26, ptr.name.length * 7.8 + 14)
        parts.push(
          `<rect x="${fmt(x + barW / 2 - pw / 2)}" y="${fmt(py - 10)}" width="${fmt(pw)}" height="20" rx="10" fill="${esc(ptr.color)}"/>`,
        )
        parts.push(
          `<text x="${fmt(x + barW / 2)}" y="${fmt(py)}" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-family="${esc(theme.fontMono)}" font-size="11.5" font-weight="700">${esc(ptr.name)}</text>`,
        )
      })
    })
  } else {
    const gap = Math.min(12, Math.max(4, inner.w / (count * 8)))
    const cellW = Math.min(82, (inner.w - gap * (count - 1) - 16) / count)
    const cellH = Math.min(72, Math.max(42, inner.h - pointerAreaH - indexAreaH - 18))
    const totalW = cellW * count + gap * (count - 1)
    const startX = inner.x + (inner.w - totalW) / 2
    const cellY = inner.y + pointerAreaH + Math.max(4, (inner.h - pointerAreaH - indexAreaH - cellH) / 2)

    layer.items.forEach((item, idx) => {
      const x = startX + idx * (cellW + gap)
      const toneStyle = resolveTone(theme, item.tone ?? 'default', item.color)
      const isStrong = (item.tone && item.tone !== 'default') || Boolean(item.color)

      parts.push(
        `<rect x="${fmt(x)}" y="${fmt(cellY)}" width="${fmt(cellW)}" height="${fmt(cellH)}" rx="12" fill="${esc(toneStyle.fill)}" stroke="${esc(toneStyle.stroke)}" stroke-width="${isStrong ? 2.2 : 1.5}"/>`,
      )
      const valStr = String(item.value)
      const valFont = Math.max(12, Math.min(20, (valStr.length > 3 ? 13 : 18) * Math.min(1, cellW / 54)))
      parts.push(
        `<text x="${fmt(x + cellW / 2)}" y="${fmt(cellY + cellH / 2)}" text-anchor="middle" dominant-baseline="central" fill="${esc(toneStyle.text)}" font-family="${esc(theme.fontMono)}" font-size="${fmt(valFont)}" font-weight="700">${esc(valStr)}</text>`,
      )
      parts.push(
        `<text x="${fmt(x + cellW / 2)}" y="${fmt(cellY + cellH + 18)}" text-anchor="middle" fill="${esc(theme.subtitleText)}" font-family="${esc(theme.fontMono)}" font-size="12">${idx}</text>`,
      )

      const ptrs = pointersByIndex.get(idx) ?? []
      ptrs.forEach((ptr, pIdx) => {
        const py = cellY - 16 - pIdx * 24
        const pw = Math.max(28, ptr.name.length * 7.8 + 14)
        parts.push(
          `<rect x="${fmt(x + cellW / 2 - pw / 2)}" y="${fmt(py - 10)}" width="${fmt(pw)}" height="20" rx="10" fill="${esc(ptr.color)}"/>`,
        )
        parts.push(
          `<text x="${fmt(x + cellW / 2)}" y="${fmt(py)}" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-family="${esc(theme.fontMono)}" font-size="11.5" font-weight="700">${esc(ptr.name)}</text>`,
        )
      })
    })
  }

  return parts.join('')
}

function renderMatrixLayer(layer: MatrixLayer, box: Rect, theme: StudioTheme, idPrefix: string): string {
  const parts: string[] = []
  let inner = box
  if (layer.title) {
    parts.push(
      `<text x="${fmt(box.x + 4)}" y="${fmt(box.y + 18)}" fill="${theme.subtitleText}" font-family="${esc(theme.fontSans)}" font-size="14" font-weight="600">${esc(layer.title)}</text>`,
    )
    inner = { x: box.x, y: box.y + 26, w: box.w, h: Math.max(60, box.h - 26) }
  }

  const rows = Math.max(1, layer.rows)
  const cols = Math.max(1, layer.cols)
  const hasRowLabels = Boolean(layer.rowLabels && layer.rowLabels.length > 0)
  const hasColLabels = Boolean(layer.colLabels && layer.colLabels.length > 0)
  const rowHeaderW = hasRowLabels ? 56 : 0
  const colHeaderH = hasColLabels ? 26 : 0

  const availW = Math.max(40, inner.w - rowHeaderW - 8)
  const availH = Math.max(40, inner.h - colHeaderH - 8)

  const gap = layer.variant === 'grid' ? (cols > 24 ? 1.5 : 2.5) : 4
  const maxCell = layer.variant === 'grid' ? 32 : 68
  const cellSize = Math.min(
    maxCell,
    Math.floor((availW - gap * (cols - 1)) / cols),
    Math.floor((availH - gap * (rows - 1)) / rows),
  )
  const cellW = Math.max(6, layer.variant === 'dp' ? Math.min(78, Math.max(cellSize, Math.floor((availW - gap * (cols - 1)) / cols))) : cellSize)
  const cellH = Math.max(6, cellSize)

  const tableW = cols * cellW + (cols - 1) * gap
  const tableH = rows * cellH + (rows - 1) * gap
  const originX = inner.x + rowHeaderW + (availW - tableW) / 2
  const originY = inner.y + colHeaderH + (availH - tableH) / 2
  const radius = layer.variant === 'grid' ? Math.min(4, cellH * 0.2) : Math.min(8, cellH * 0.2)

  if (hasColLabels) {
    for (let c = 0; c < cols; c++) {
      const label = layer.colLabels?.[c] ?? String(c)
      const cx = originX + c * (cellW + gap) + cellW / 2
      parts.push(
        `<text x="${fmt(cx)}" y="${fmt(originY - 10)}" text-anchor="middle" fill="${esc(theme.subtitleText)}" font-family="${esc(theme.fontMono)}" font-size="12" font-weight="600">${esc(label)}</text>`,
      )
    }
  }

  if (hasRowLabels) {
    for (let r = 0; r < rows; r++) {
      const label = layer.rowLabels?.[r] ?? String(r)
      const cy = originY + r * (cellH + gap) + cellH / 2
      parts.push(
        `<text x="${fmt(originX - 10)}" y="${fmt(cy)}" text-anchor="end" dominant-baseline="central" fill="${esc(theme.subtitleText)}" font-family="${esc(theme.fontMono)}" font-size="12" font-weight="600">${esc(label)}</text>`,
      )
    }
  }

  const showCellText = cellH >= 18 && cellW >= 18
  for (let r = 0; r < rows; r++) {
    const row = layer.cells[r] ?? []
    for (let c = 0; c < cols; c++) {
      const cell = row[c] ?? { value: '' }
      const x = originX + c * (cellW + gap)
      const y = originY + r * (cellH + gap)
      const toneStyle = resolveTone(theme, cell.tone ?? 'default', cell.color)
      const isStrong = (cell.tone && cell.tone !== 'default') || Boolean(cell.color)
      const fill = isStrong ? toneStyle.fill : theme.tones.default.fill
      const stroke = isStrong ? toneStyle.stroke : theme.cardStroke

      parts.push(
        `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(cellW)}" height="${fmt(cellH)}" rx="${fmt(radius)}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="${layer.variant === 'grid' ? 0.8 : isStrong ? 2 : 1.2}"/>`,
      )
      if (showCellText && cell.value !== '' && cell.value !== undefined) {
        const text = String(cell.value)
        const fontSize = Math.max(10, Math.min(16, cellH * 0.42))
        parts.push(
          `<text x="${fmt(x + cellW / 2)}" y="${fmt(y + cellH / 2)}" text-anchor="middle" dominant-baseline="central" fill="${esc(toneStyle.text)}" font-family="${esc(theme.fontMono)}" font-size="${fmt(fontSize)}" font-weight="${isStrong ? 700 : 600}">${esc(text)}</text>`,
        )
      }
    }
  }

  // Optional dependency arrows (great for DP transitions)
  if (layer.arrows && layer.arrows.length > 0) {
    for (const arrow of layer.arrows) {
      const [fr, fc] = arrow.from
      const [tr, tc] = arrow.to
      const x1 = originX + fc * (cellW + gap) + cellW / 2
      const y1 = originY + fr * (cellH + gap) + cellH / 2
      const x2 = originX + tc * (cellW + gap) + cellW / 2
      const y2 = originY + tr * (cellH + gap) + cellH / 2
      const color = arrow.color || theme.tones.path.fill
      const dx = x2 - x1
      const dy = y2 - y1
      const dist = Math.hypot(dx, dy) || 1
      const sx = x1 + (dx / dist) * (cellW * 0.25)
      const sy = y1 + (dy / dist) * (cellH * 0.25)
      const ex = x2 - (dx / dist) * (cellW * 0.32)
      const ey = y2 - (dy / dist) * (cellH * 0.32)
      parts.push(
        `<line x1="${fmt(sx)}" y1="${fmt(sy)}" x2="${fmt(ex)}" y2="${fmt(ey)}" stroke="${esc(color)}" stroke-width="2.4" stroke-linecap="round" marker-end="url(#${esc(idPrefix)}-arrow-path)"/>`,
      )
    }
  }

  return parts.join('')
}

function renderCalloutLayer(layer: CalloutLayer, stage: Rect, theme: StudioTheme): string {
  const tf = createLogicalTransform(stage)
  const x = tf.toX(layer.x)
  const y = tf.toY(layer.y)
  const toneStyle = resolveTone(theme, layer.tone ?? 'accent', layer.color)
  const fontSize = Math.max(12, Math.min(15, 13.5 * tf.scale))
  const lines = wrapTextLines(layer.text, 240, fontSize, 3)
  const maxLen = Math.max(4, ...lines.map(l => l.length))
  const boxW = Math.min(270, Math.max(90, maxLen * fontSize * 0.85 + 28))
  const boxH = Math.max(34, lines.length * (fontSize + 6) + 16)

  const parts: string[] = []
  if (layer.target) {
    const tx = tf.toX(layer.target.x)
    const ty = tf.toY(layer.target.y)
    parts.push(
      `<line x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(tx)}" y2="${fmt(ty)}" stroke="${esc(toneStyle.fill)}" stroke-width="2" stroke-dasharray="5 4"/>`,
    )
    parts.push(`<circle cx="${fmt(tx)}" cy="${fmt(ty)}" r="4.5" fill="${esc(toneStyle.fill)}"/>`)
  }

  parts.push(
    `<rect x="${fmt(x - boxW / 2)}" y="${fmt(y - boxH / 2)}" width="${fmt(boxW)}" height="${fmt(boxH)}" rx="12" fill="${esc(toneStyle.softFill)}" stroke="${esc(toneStyle.fill)}" stroke-width="1.8"/>`,
  )
  lines.forEach((line, idx) => {
    const ly = y - ((lines.length - 1) * (fontSize + 5)) / 2 + idx * (fontSize + 5)
    parts.push(
      `<text x="${fmt(x)}" y="${fmt(ly)}" text-anchor="middle" dominant-baseline="central" fill="${esc(theme.titleText)}" font-family="${esc(theme.fontSans)}" font-size="${fmt(fontSize)}" font-weight="600">${esc(line)}</text>`,
    )
  })
  return parts.join('')
}

function resolveCodeBlock(code: CodeBlock, preferred?: AnimationDeck['codeLanguage']): CodeBlock {
  if (preferred && code.variants?.[preferred]) {
    return { ...code, language: preferred, lines: code.variants[preferred]! }
  }
  return code
}

function renderCodePanel(code: CodeBlock, box: Rect, theme: StudioTheme): string {
  const parts: string[] = []
  parts.push(
    `<rect x="${fmt(box.x)}" y="${fmt(box.y)}" width="${fmt(box.w)}" height="${fmt(box.h)}" rx="14" fill="${esc(theme.codeBg)}" stroke="${esc(theme.codeStroke)}" stroke-width="1.2"/>`,
  )
  // Window dots + language badge
  parts.push(
    `<circle cx="${fmt(box.x + 18)}" cy="${fmt(box.y + 18)}" r="4.5" fill="#f43f5e" opacity="0.85"/>` +
      `<circle cx="${fmt(box.x + 33)}" cy="${fmt(box.y + 18)}" r="4.5" fill="#f59e0b" opacity="0.85"/>` +
      `<circle cx="${fmt(box.x + 48)}" cy="${fmt(box.y + 18)}" r="4.5" fill="#10b981" opacity="0.85"/>`,
  )
  if (code.language) {
    parts.push(
      `<text x="${fmt(box.x + box.w - 14)}" y="${fmt(box.y + 22)}" text-anchor="end" fill="${esc(theme.codeMuted)}" font-family="${esc(theme.fontMono)}" font-size="11.5" font-weight="600">${esc(code.language)}</text>`,
    )
  }

  const lineH = 22
  const startY = box.y + 42
  const maxLines = Math.max(1, Math.floor((box.h - 52) / lineH))
  const total = code.lines.length
  let startIdx = 0
  if (code.activeLine && total > maxLines) {
    startIdx = Math.max(0, Math.min(total - maxLines, code.activeLine - 1 - Math.floor(maxLines / 2)))
  }
  const visible = code.lines.slice(startIdx, startIdx + maxLines)
  const maxChars = Math.max(16, Math.floor((box.w - 58) / 7.6))

  visible.forEach((rawLine, i) => {
    const lineNo = startIdx + i + 1
    const y = startY + i * lineH
    const isActive = code.activeLine === lineNo
    if (isActive) {
      parts.push(
        `<rect x="${fmt(box.x + 6)}" y="${fmt(y - 14)}" width="${fmt(box.w - 12)}" height="${lineH}" rx="6" fill="${esc(theme.codeActiveBg)}"/>`,
      )
      parts.push(
        `<rect x="${fmt(box.x + 6)}" y="${fmt(y - 14)}" width="3.5" height="${lineH}" rx="2" fill="${esc(theme.codeActiveAccent)}"/>`,
      )
    }
    const text = rawLine.length > maxChars ? rawLine.slice(0, maxChars - 1) + '…' : rawLine
    parts.push(
      `<text x="${fmt(box.x + 34)}" y="${fmt(y)}" text-anchor="end" fill="${esc(theme.codeMuted)}" font-family="${esc(theme.fontMono)}" font-size="12">${lineNo}</text>`,
    )
    parts.push(
      `<text x="${fmt(box.x + 44)}" y="${fmt(y)}" fill="${esc(theme.codeText)}" font-family="${esc(theme.fontMono)}" font-size="12.5" xml:space="preserve">${esc(text)}</text>`,
    )
  })
  return parts.join('')
}

function renderDefs(theme: StudioTheme, idPrefix: string): string {
  const arrowColors: [string, string][] = [
    ['default', theme.edgeDefault],
    ['active', theme.tones.active.fill],
    ['visited', theme.tones.visited.fill],
    ['path', theme.tones.path.fill],
    ['accent', theme.tones.accent.fill],
    ['danger', theme.tones.danger.fill],
    ['muted', theme.tones.muted.fill],
  ]

  const markers = arrowColors
    .map(
      ([name, color]) =>
        `<marker id="${esc(idPrefix)}-arrow-${name}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M 0 1.2 L 9.2 5 L 0 8.8 z" fill="${esc(color)}"/></marker>`,
    )
    .join('')

  const dotPattern = theme.dotGrid
    ? `<pattern id="${esc(idPrefix)}-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.15" fill="${esc(theme.dotGrid)}"/></pattern>`
    : ''

  return `<defs>
    <linearGradient id="${esc(idPrefix)}-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${esc(theme.bgStart)}"/>
      <stop offset="52%" stop-color="${esc(theme.bgMid)}"/>
      <stop offset="100%" stop-color="${esc(theme.bgEnd)}"/>
    </linearGradient>
    <radialGradient id="${esc(idPrefix)}-glow1" cx="18%" cy="15%" r="55%">
      <stop offset="0%" stop-color="${esc(theme.glowPrimary)}"/>
      <stop offset="100%" stop-color="transparent"/>
    </radialGradient>
    <radialGradient id="${esc(idPrefix)}-glow2" cx="85%" cy="88%" r="55%">
      <stop offset="0%" stop-color="${esc(theme.glowSecondary)}"/>
      <stop offset="100%" stop-color="transparent"/>
    </radialGradient>
    <filter id="${esc(idPrefix)}-shadow" x="-6%" y="-6%" width="112%" height="116%">
      <feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="${esc(theme.cardShadow)}"/>
    </filter>
    ${dotPattern}
    ${markers}
  </defs>`
}

export function renderFrameToSvgString(
  deck: AnimationDeck,
  frameIndex: number,
  options: { idPrefix?: string; frameOverride?: SceneFrame } = {},
): string {
  const safeIdx = Math.max(0, Math.min(deck.frames.length - 1, frameIndex))
  const frame: SceneFrame = options.frameOverride ?? deck.frames[safeIdx]
  const theme = getStudioTheme(deck.theme)
  const boxes = computeFrameBoxes(deck, frame)
  const idPrefix = options.idPrefix ?? `s${safeIdx}`

  const parts: string[] = []
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${boxes.width} ${boxes.height}" width="${boxes.width}" height="${boxes.height}">`,
  )
  parts.push(renderDefs(theme, idPrefix))

  // Backdrop
  parts.push(`<rect width="${boxes.width}" height="${boxes.height}" fill="url(#${esc(idPrefix)}-bg)"/>`)
  parts.push(`<rect width="${boxes.width}" height="${boxes.height}" fill="url(#${esc(idPrefix)}-glow1)"/>`)
  parts.push(`<rect width="${boxes.width}" height="${boxes.height}" fill="url(#${esc(idPrefix)}-glow2)"/>`)
  if (theme.dotGrid) {
    parts.push(`<rect width="${boxes.width}" height="${boxes.height}" fill="url(#${esc(idPrefix)}-dots)" opacity="0.7"/>`)
  }

  // Main rounded card
  parts.push(
    `<rect x="${fmt(boxes.card.x)}" y="${fmt(boxes.card.y)}" width="${fmt(boxes.card.w)}" height="${fmt(boxes.card.h)}" rx="24" fill="${esc(theme.cardFill)}" stroke="${esc(theme.cardStroke)}" stroke-width="1.5" filter="url(#${esc(idPrefix)}-shadow)"/>`,
  )

  // Header
  if (boxes.header) {
    const h = boxes.header
    parts.push(
      `<line x1="${fmt(h.x + 24)}" y1="${fmt(h.y + h.h)}" x2="${fmt(h.x + h.w - 24)}" y2="${fmt(h.y + h.h)}" stroke="${esc(theme.headerBorder)}" stroke-width="1.2"/>`,
    )
    const titleY = deck.subtitle ? h.y + h.h * 0.43 : h.y + h.h * 0.54
    parts.push(
      `<text x="${fmt(h.x + 28)}" y="${fmt(titleY)}" dominant-baseline="central" fill="${esc(theme.titleText)}" font-family="${esc(theme.fontSans)}" font-size="22" font-weight="700">${esc(deck.title)}</text>`,
    )
    if (deck.subtitle) {
      parts.push(
        `<text x="${fmt(h.x + 28)}" y="${fmt(h.y + h.h * 0.74)}" dominant-baseline="central" fill="${esc(theme.subtitleText)}" font-family="${esc(theme.fontSans)}" font-size="13.5">${esc(deck.subtitle)}</text>`,
      )
    }

    const badgeText = frame.title
      ? `${frame.title}  ·  ${safeIdx + 1}/${deck.frames.length}`
      : `${safeIdx + 1} / ${deck.frames.length}`
    const badgeW = Math.min(340, Math.max(92, badgeText.length * 10.5 + 26))
    const badgeH = 30
    const badgeX = h.x + h.w - 26 - badgeW
    const badgeY = h.y + (h.h - badgeH) / 2
    parts.push(
      `<rect x="${fmt(badgeX)}" y="${fmt(badgeY)}" width="${fmt(badgeW)}" height="${badgeH}" rx="15" fill="${esc(theme.badgeBg)}"/>`,
    )
    parts.push(
      `<text x="${fmt(badgeX + badgeW / 2)}" y="${fmt(badgeY + badgeH / 2)}" text-anchor="middle" dominant-baseline="central" fill="${esc(theme.badgeText)}" font-family="${esc(theme.fontMono)}" font-size="13" font-weight="700">${esc(badgeText)}</text>`,
    )
  }

  // Primary stage layers
  const { primary, callouts } = computeLayerSlots(boxes.stage, frame.layers)
  for (const slot of primary) {
    if (slot.layer.kind === 'graph') {
      parts.push(renderGraphLayer(slot.layer, slot.box, theme, idPrefix))
    } else if (slot.layer.kind === 'array') {
      parts.push(renderArrayLayer(slot.layer, slot.box, theme))
    } else if (slot.layer.kind === 'matrix') {
      parts.push(renderMatrixLayer(slot.layer, slot.box, theme, idPrefix))
    }
  }
  for (const callout of callouts) {
    parts.push(renderCalloutLayer(callout, boxes.stage, theme))
  }

  // Code panel
  if (boxes.code && frame.code) {
    parts.push(renderCodePanel(resolveCodeBlock(frame.code, deck.codeLanguage), boxes.code, theme))
  }

  // Caption bar
  if (boxes.caption) {
    const c = boxes.caption
    parts.push(
      `<rect x="${fmt(c.x)}" y="${fmt(c.y)}" width="${fmt(c.w)}" height="${fmt(c.h)}" rx="14" fill="${esc(theme.captionBg)}" stroke="${esc(theme.captionStroke)}" stroke-width="1.2"/>`,
    )
    const fontSize = boxes.height > boxes.width ? 19 : 16.5
    const lines = wrapTextLines(frame.caption, c.w - 44, fontSize, boxes.height > boxes.width ? 3 : 2)
    const lineStep = fontSize + 7
    lines.forEach((line, idx) => {
      const ly = c.y + c.h / 2 - ((lines.length - 1) * lineStep) / 2 + idx * lineStep
      parts.push(
        `<text x="${fmt(c.x + 22)}" y="${fmt(ly)}" dominant-baseline="central" fill="${esc(theme.captionText)}" font-family="${esc(theme.fontSans)}" font-size="${fontSize}" font-weight="600">${esc(line)}</text>`,
      )
    })
  }

  // Watermark
  if (deck.watermark) {
    parts.push(
      `<text x="${fmt(boxes.watermark.x)}" y="${fmt(boxes.watermark.y)}" text-anchor="end" fill="${esc(theme.watermarkText)}" font-family="${esc(theme.fontMono)}" font-size="12" font-weight="600" opacity="0.82">${esc(deck.watermark)}</text>`,
    )
  }

  parts.push('</svg>')
  return parts.join('')
}
