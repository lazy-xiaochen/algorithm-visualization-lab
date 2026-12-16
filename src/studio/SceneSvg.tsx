import { useId, useRef } from 'react'
import type React from 'react'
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
  SelectedElement,
} from './types'

export type CanvasTool = 'select' | 'add-node' | 'connect' | 'callout'

export type DragTarget =
  | { kind: 'node'; layerId: string; nodeId: string }
  | { kind: 'callout'; layerId: string }

export interface CanvasInteraction {
  tool: CanvasTool
  connectFrom?: { layerId: string; nodeId: string } | null
  snapGuide?: { layerId: string; x?: number; y?: number } | null
  onDragStart?: () => void
  onDragMove?: (target: DragTarget, lx: number, ly: number) => void
  onDragEnd?: () => void
  onAddNodeAt?: (lx: number, ly: number) => void
  onAddCalloutAt?: (lx: number, ly: number) => void
  onConnectNodeClick?: (layerId: string, nodeId: string) => void
  onDoubleClickElement?: (item: SelectedElement) => void
}

function clientToSvg(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } | null {
  const ctm = svg.getScreenCTM()
  if (!ctm) return null
  const pt = svg.createSVGPoint()
  pt.x = clientX
  pt.y = clientY
  const mapped = pt.matrixTransform(ctm.inverse())
  return { x: mapped.x, y: mapped.y }
}

function svgToLogical(box: Rect, sx: number, sy: number): { lx: number; ly: number } {
  const tf = createLogicalTransform(box)
  return {
    lx: (sx - tf.offsetX) / tf.scale,
    ly: (sy - tf.offsetY) / tf.scale,
  }
}

function isSelected(selected: SelectedElement | null | undefined, check: SelectedElement): boolean {
  if (!selected || selected.kind !== check.kind || selected.layerId !== check.layerId) return false
  if (selected.kind === 'graph-node' && check.kind === 'graph-node') return selected.nodeId === check.nodeId
  if (selected.kind === 'graph-edge' && check.kind === 'graph-edge') return selected.edgeId === check.edgeId
  if (selected.kind === 'array-cell' && check.kind === 'array-cell') return selected.cellIndex === check.cellIndex
  if (selected.kind === 'matrix-cell' && check.kind === 'matrix-cell') {
    return selected.row === check.row && selected.col === check.col
  }
  return selected.kind === 'callout'
}

function GraphSvg({
  layer,
  box,
  theme,
  idPrefix,
  selected,
  onSelect,
  interaction,
  onStartDrag,
}: {
  layer: GraphLayer
  box: Rect
  theme: StudioTheme
  idPrefix: string
  selected?: SelectedElement | null
  onSelect?: (item: SelectedElement | null) => void
  interaction?: CanvasInteraction
  onStartDrag?: (target: DragTarget, dragBox: Rect, e: React.PointerEvent) => void
}) {
  const inner = layer.title
    ? { x: box.x, y: box.y + 26, w: box.w, h: Math.max(60, box.h - 26) }
    : box
  const tf = createLogicalTransform(inner)
  const nodeMap = new Map(layer.nodes.map(n => [n.id, n]))
  const tool = interaction?.tool ?? 'select'
  const guide = interaction?.snapGuide?.layerId === layer.id ? interaction.snapGuide : null

  return (
    <g>
      {layer.title && (
        <text
          x={box.x + 4}
          y={box.y + 18}
          fill={theme.subtitleText}
          fontFamily={theme.fontSans}
          fontSize={14}
          fontWeight={600}
        >
          {layer.title}
        </text>
      )}

      {/* Figma-like alignment snap guide lines while dragging */}
      {guide?.x !== undefined && (
        <line
          x1={tf.toX(guide.x)}
          y1={inner.y}
          x2={tf.toX(guide.x)}
          y2={inner.y + inner.h}
          stroke={theme.tones.active.fill}
          strokeWidth={1.3}
          strokeDasharray="5 4"
          opacity={0.75}
        />
      )}
      {guide?.y !== undefined && (
        <line
          x1={inner.x}
          y1={tf.toY(guide.y)}
          x2={inner.x + inner.w}
          y2={tf.toY(guide.y)}
          stroke={theme.tones.active.fill}
          strokeWidth={1.3}
          strokeDasharray="5 4"
          opacity={0.75}
        />
      )}

      {layer.edges.map(edge => {
        const from = nodeMap.get(edge.from)
        const to = nodeMap.get(edge.to)
        if (!from || !to) return null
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
        const selObj: SelectedElement = { kind: 'graph-edge', layerId: layer.id, edgeId: edge.id }
        const activeSel = isSelected(selected, selObj)

        const angle = Math.atan2(
          geom.ey - (edge.curve ? geom.cy : geom.sy),
          geom.ex - (edge.curve ? geom.cx : geom.sx),
        )
        const arrowSize = Math.max(8, 10 * tf.scale)
        const arrowPoints = `${geom.ex},${geom.ey} ${geom.ex - arrowSize * Math.cos(angle - 0.42)},${geom.ey - arrowSize * Math.sin(angle - 0.42)} ${geom.ex - arrowSize * Math.cos(angle + 0.42)},${geom.ey - arrowSize * Math.sin(angle + 0.42)}`

        const weightStr = edge.weight !== undefined && edge.weight !== '' ? String(edge.weight) : ''
        const fontSize = Math.max(11, Math.min(15, 13.5 * tf.scale))
        const pillW = Math.max(24, weightStr.length * fontSize * 0.68 + 14)
        const pillH = fontSize + 10

        return (
          <g
            key={edge.id}
            style={onSelect ? { cursor: tool === 'select' ? 'pointer' : 'crosshair' } : undefined}
            onClick={e => {
              if (!onSelect || tool !== 'select') return
              e.stopPropagation()
              onSelect(selObj)
            }}
            onDoubleClick={e => {
              if (!interaction?.onDoubleClickElement) return
              e.stopPropagation()
              onSelect?.(selObj)
              interaction.onDoubleClickElement(selObj)
            }}
          >
            {onSelect && <path d={geom.path} fill="none" stroke="transparent" strokeWidth={18} />}
            {activeSel && (
              <path
                d={geom.path}
                fill="none"
                stroke={theme.tones.active.fill}
                strokeWidth={strokeWidth + 6}
                strokeLinecap="round"
                opacity={0.3}
              />
            )}
            <path
              d={geom.path}
              fill="none"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={edge.dashed ? '7 5' : undefined}
              markerEnd={
                directed && !edge.color
                  ? `url(#${idPrefix}-arrow-${isHighlighted ? edge.tone ?? 'active' : 'default'})`
                  : undefined
              }
            />
            {directed && edge.color && <polygon points={arrowPoints} fill={stroke} />}
            {weightStr && (
              <>
                <rect
                  x={geom.labelX - pillW / 2}
                  y={geom.labelY - pillH / 2}
                  width={pillW}
                  height={pillH}
                  rx={pillH / 2}
                  fill={theme.edgeLabelBg}
                  stroke={isHighlighted ? stroke : theme.cardStroke}
                  strokeWidth={1.3}
                />
                <text
                  x={geom.labelX}
                  y={geom.labelY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isHighlighted ? stroke : theme.edgeLabelText}
                  fontFamily={theme.fontMono}
                  fontSize={fontSize}
                  fontWeight={700}
                >
                  {weightStr}
                </text>
              </>
            )}
          </g>
        )
      })}

      {layer.nodes.map(node => {
        const cx = tf.toX(node.x)
        const cy = tf.toY(node.y)
        const r = Math.max(14, (node.radius ?? 28) * tf.scale)
        const toneStyle = resolveTone(theme, node.tone ?? 'default', node.color)
        const isStrong = node.tone === 'active' || node.tone === 'path' || Boolean(node.color)
        const selObj: SelectedElement = { kind: 'graph-node', layerId: layer.id, nodeId: node.id }
        const activeSel = isSelected(selected, selObj)
        const isConnectSource =
          interaction?.connectFrom?.layerId === layer.id &&
          interaction?.connectFrom?.nodeId === node.id
        const labelStr = String(node.label)
        const fontSize = Math.max(11, Math.min(20, (labelStr.length > 3 ? 13 : 16) * tf.scale))
        const subSize = Math.max(10, Math.min(13.5, 12 * tf.scale))
        const subW = node.sublabel ? Math.max(30, node.sublabel.length * subSize * 0.65 + 14) : 0
        const subH = subSize + 8
        const subY = cy + r + 14

        return (
          <g
            key={node.id}
            style={
              onSelect || interaction
                ? { cursor: tool === 'select' ? 'grab' : tool === 'connect' ? 'pointer' : 'crosshair' }
                : undefined
            }
            onPointerDown={e => {
              if (e.button !== 0 || !interaction) return
              if (tool === 'select') {
                e.stopPropagation()
                onSelect?.(selObj)
                onStartDrag?.({ kind: 'node', layerId: layer.id, nodeId: node.id }, inner, e)
              }
            }}
            onClick={e => {
              e.stopPropagation()
              if (tool === 'connect' && interaction?.onConnectNodeClick) {
                interaction.onConnectNodeClick(layer.id, node.id)
                return
              }
              if (tool === 'select') onSelect?.(selObj)
            }}
            onDoubleClick={e => {
              if (!interaction?.onDoubleClickElement) return
              e.stopPropagation()
              onSelect?.(selObj)
              interaction.onDoubleClickElement(selObj)
            }}
          >
            {isStrong && <circle cx={cx} cy={cy} r={r + 6} fill={toneStyle.softFill} opacity={0.85} />}
            {isConnectSource && (
              <circle
                cx={cx}
                cy={cy}
                r={r + 10}
                fill="none"
                stroke={theme.tones.path.fill}
                strokeWidth={3}
              />
            )}
            {activeSel && (
              <circle
                cx={cx}
                cy={cy}
                r={r + 8}
                fill="none"
                stroke={theme.tones.active.fill}
                strokeWidth={2.5}
                strokeDasharray="5 3"
              />
            )}
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill={toneStyle.fill}
              stroke={toneStyle.stroke}
              strokeWidth={isStrong ? 2.6 : 2}
            />
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="central"
              fill={toneStyle.text}
              fontFamily={theme.fontMono}
              fontSize={fontSize}
              fontWeight={700}
            >
              {labelStr}
            </text>
            {node.sublabel && (
              <>
                <rect
                  x={cx - subW / 2}
                  y={subY - subH / 2}
                  width={subW}
                  height={subH}
                  rx={7}
                  fill={theme.edgeLabelBg}
                  stroke={isStrong ? toneStyle.stroke : theme.cardStroke}
                  strokeWidth={1.2}
                />
                <text
                  x={cx}
                  y={subY}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isStrong ? toneStyle.fill : theme.subtitleText}
                  fontFamily={theme.fontMono}
                  fontSize={subSize}
                  fontWeight={700}
                >
                  {node.sublabel}
                </text>
              </>
            )}
          </g>
        )
      })}
    </g>
  )
}

function ArraySvg({
  layer,
  box,
  theme,
  selected,
  onSelect,
  interaction,
}: {
  layer: ArrayLayer
  box: Rect
  theme: StudioTheme
  selected?: SelectedElement | null
  onSelect?: (item: SelectedElement | null) => void
  interaction?: CanvasInteraction
}) {
  const inner = layer.title
    ? { x: box.x, y: box.y + 26, w: box.w, h: Math.max(60, box.h - 26) }
    : box
  const count = layer.items.length
  if (count === 0) return null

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

    return (
      <g>
        {layer.title && (
          <text
            x={box.x + 4}
            y={box.y + 18}
            fill={theme.subtitleText}
            fontFamily={theme.fontSans}
            fontSize={14}
            fontWeight={600}
          >
            {layer.title}
          </text>
        )}
        {layer.items.map((item, idx) => {
          const x = startX + idx * (barW + gap)
          const ratio = (Number(item.value) - minVal) / span
          const barH = Math.max(24, ratio * (trackH - 12) + 12)
          const y = trackTop + trackH - barH
          const toneStyle = resolveTone(theme, item.tone ?? 'default', item.color)
          const isStrong = (item.tone && item.tone !== 'default') || Boolean(item.color)
          const selObj: SelectedElement = { kind: 'array-cell', layerId: layer.id, cellIndex: idx }
          const activeSel = isSelected(selected, selObj)
          const valFont = Math.max(11, Math.min(16, barW * 0.34))
          const ptrs = pointersByIndex.get(idx) ?? []

          return (
            <g
              key={item.id}
              style={onSelect ? { cursor: 'pointer' } : undefined}
              onClick={e => {
                if (!onSelect) return
                e.stopPropagation()
                onSelect(selObj)
              }}
              onDoubleClick={e => {
                if (!interaction?.onDoubleClickElement) return
                e.stopPropagation()
                onSelect?.(selObj)
                interaction.onDoubleClickElement(selObj)
              }}
            >
              {activeSel && (
                <rect
                  x={x - 4}
                  y={y - 4}
                  width={barW + 8}
                  height={barH + 8}
                  rx={Math.min(12, barW / 4 + 2)}
                  fill="none"
                  stroke={theme.tones.active.fill}
                  strokeWidth={2.2}
                  strokeDasharray="5 3"
                />
              )}
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={Math.min(10, barW / 4)}
                fill={isStrong ? toneStyle.fill : theme.tones.default.softFill}
                stroke={toneStyle.stroke}
                strokeWidth={isStrong ? 2 : 1.5}
              />
              <text
                x={x + barW / 2}
                y={y - 8}
                textAnchor="middle"
                fill={isStrong ? toneStyle.fill : theme.titleText}
                fontFamily={theme.fontMono}
                fontSize={valFont}
                fontWeight={700}
              >
                {item.value}
              </text>
              <text
                x={x + barW / 2}
                y={trackTop + trackH + 18}
                textAnchor="middle"
                fill={theme.subtitleText}
                fontFamily={theme.fontMono}
                fontSize={12}
              >
                {idx}
              </text>
              {ptrs.map((ptr, pIdx) => {
                const py = inner.y + pointerAreaH - 12 - pIdx * 23
                const pw = Math.max(26, ptr.name.length * 7.8 + 14)
                return (
                  <g key={ptr.name + pIdx}>
                    <rect x={x + barW / 2 - pw / 2} y={py - 10} width={pw} height={20} rx={10} fill={ptr.color} />
                    <text
                      x={x + barW / 2}
                      y={py}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#ffffff"
                      fontFamily={theme.fontMono}
                      fontSize={11.5}
                      fontWeight={700}
                    >
                      {ptr.name}
                    </text>
                  </g>
                )
              })}
            </g>
          )
        })}
      </g>
    )
  }

  const gap = Math.min(12, Math.max(4, inner.w / (count * 8)))
  const cellW = Math.min(82, (inner.w - gap * (count - 1) - 16) / count)
  const cellH = Math.min(72, Math.max(42, inner.h - pointerAreaH - indexAreaH - 18))
  const totalW = cellW * count + gap * (count - 1)
  const startX = inner.x + (inner.w - totalW) / 2
  const cellY = inner.y + pointerAreaH + Math.max(4, (inner.h - pointerAreaH - indexAreaH - cellH) / 2)

  return (
    <g>
      {layer.title && (
        <text
          x={box.x + 4}
          y={box.y + 18}
          fill={theme.subtitleText}
          fontFamily={theme.fontSans}
          fontSize={14}
          fontWeight={600}
        >
          {layer.title}
        </text>
      )}
      {layer.items.map((item, idx) => {
        const x = startX + idx * (cellW + gap)
        const toneStyle = resolveTone(theme, item.tone ?? 'default', item.color)
        const isStrong = (item.tone && item.tone !== 'default') || Boolean(item.color)
        const selObj: SelectedElement = { kind: 'array-cell', layerId: layer.id, cellIndex: idx }
        const activeSel = isSelected(selected, selObj)
        const valStr = String(item.value)
        const valFont = Math.max(12, Math.min(20, (valStr.length > 3 ? 13 : 18) * Math.min(1, cellW / 54)))
        const ptrs = pointersByIndex.get(idx) ?? []

        return (
          <g
            key={item.id}
            style={onSelect ? { cursor: 'pointer' } : undefined}
            onClick={e => {
              if (!onSelect) return
              e.stopPropagation()
              onSelect(selObj)
            }}
            onDoubleClick={e => {
              if (!interaction?.onDoubleClickElement) return
              e.stopPropagation()
              onSelect?.(selObj)
              interaction.onDoubleClickElement(selObj)
            }}
          >
            {activeSel && (
              <rect
                x={x - 4}
                y={cellY - 4}
                width={cellW + 8}
                height={cellH + 8}
                rx={14}
                fill="none"
                stroke={theme.tones.active.fill}
                strokeWidth={2.2}
                strokeDasharray="5 3"
              />
            )}
            <rect
              x={x}
              y={cellY}
              width={cellW}
              height={cellH}
              rx={12}
              fill={toneStyle.fill}
              stroke={toneStyle.stroke}
              strokeWidth={isStrong ? 2.2 : 1.5}
            />
            <text
              x={x + cellW / 2}
              y={cellY + cellH / 2}
              textAnchor="middle"
              dominantBaseline="central"
              fill={toneStyle.text}
              fontFamily={theme.fontMono}
              fontSize={valFont}
              fontWeight={700}
            >
              {valStr}
            </text>
            <text
              x={x + cellW / 2}
              y={cellY + cellH + 18}
              textAnchor="middle"
              fill={theme.subtitleText}
              fontFamily={theme.fontMono}
              fontSize={12}
            >
              {idx}
            </text>
            {ptrs.map((ptr, pIdx) => {
              const py = cellY - 16 - pIdx * 24
              const pw = Math.max(28, ptr.name.length * 7.8 + 14)
              return (
                <g key={ptr.name + pIdx}>
                  <rect x={x + cellW / 2 - pw / 2} y={py - 10} width={pw} height={20} rx={10} fill={ptr.color} />
                  <text
                    x={x + cellW / 2}
                    y={py}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#ffffff"
                    fontFamily={theme.fontMono}
                    fontSize={11.5}
                    fontWeight={700}
                  >
                    {ptr.name}
                  </text>
                </g>
              )
            })}
          </g>
        )
      })}
    </g>
  )
}

function MatrixSvg({
  layer,
  box,
  theme,
  idPrefix,
  selected,
  onSelect,
  interaction,
}: {
  layer: MatrixLayer
  box: Rect
  theme: StudioTheme
  idPrefix: string
  selected?: SelectedElement | null
  onSelect?: (item: SelectedElement | null) => void
  interaction?: CanvasInteraction
}) {
  const inner = layer.title
    ? { x: box.x, y: box.y + 26, w: box.w, h: Math.max(60, box.h - 26) }
    : box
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
  const cellW = Math.max(
    6,
    layer.variant === 'dp' ? Math.min(78, Math.max(cellSize, Math.floor((availW - gap * (cols - 1)) / cols))) : cellSize,
  )
  const cellH = Math.max(6, cellSize)

  const tableW = cols * cellW + (cols - 1) * gap
  const tableH = rows * cellH + (rows - 1) * gap
  const originX = inner.x + rowHeaderW + (availW - tableW) / 2
  const originY = inner.y + colHeaderH + (availH - tableH) / 2
  const radius = layer.variant === 'grid' ? Math.min(4, cellH * 0.2) : Math.min(8, cellH * 0.2)
  const showCellText = cellH >= 18 && cellW >= 18

  return (
    <g>
      {layer.title && (
        <text
          x={box.x + 4}
          y={box.y + 18}
          fill={theme.subtitleText}
          fontFamily={theme.fontSans}
          fontSize={14}
          fontWeight={600}
        >
          {layer.title}
        </text>
      )}
      {hasColLabels &&
        Array.from({ length: cols }, (_, c) => (
          <text
            key={'c' + c}
            x={originX + c * (cellW + gap) + cellW / 2}
            y={originY - 10}
            textAnchor="middle"
            fill={theme.subtitleText}
            fontFamily={theme.fontMono}
            fontSize={12}
            fontWeight={600}
          >
            {layer.colLabels?.[c] ?? String(c)}
          </text>
        ))}
      {hasRowLabels &&
        Array.from({ length: rows }, (_, r) => (
          <text
            key={'r' + r}
            x={originX - 10}
            y={originY + r * (cellH + gap) + cellH / 2}
            textAnchor="end"
            dominantBaseline="central"
            fill={theme.subtitleText}
            fontFamily={theme.fontMono}
            fontSize={12}
            fontWeight={600}
          >
            {layer.rowLabels?.[r] ?? String(r)}
          </text>
        ))}
      {Array.from({ length: rows }, (_, r) => {
        const row = layer.cells[r] ?? []
        return Array.from({ length: cols }, (_, c) => {
          const cell = row[c] ?? { value: '' }
          const x = originX + c * (cellW + gap)
          const y = originY + r * (cellH + gap)
          const toneStyle = resolveTone(theme, cell.tone ?? 'default', cell.color)
          const isStrong = (cell.tone && cell.tone !== 'default') || Boolean(cell.color)
          const selObj: SelectedElement = { kind: 'matrix-cell', layerId: layer.id, row: r, col: c }
          const activeSel = isSelected(selected, selObj)
          const fontSize = Math.max(10, Math.min(16, cellH * 0.42))

          return (
            <g
              key={`${r}-${c}`}
              style={onSelect ? { cursor: 'pointer' } : undefined}
              onClick={e => {
                if (!onSelect) return
                e.stopPropagation()
                onSelect(selObj)
              }}
              onDoubleClick={e => {
                if (!interaction?.onDoubleClickElement) return
                e.stopPropagation()
                onSelect?.(selObj)
                interaction.onDoubleClickElement(selObj)
              }}
            >
              <rect
                x={x}
                y={y}
                width={cellW}
                height={cellH}
                rx={radius}
                fill={isStrong ? toneStyle.fill : theme.tones.default.fill}
                stroke={activeSel ? theme.tones.active.fill : isStrong ? toneStyle.stroke : theme.cardStroke}
                strokeWidth={activeSel ? 2.6 : layer.variant === 'grid' ? 0.8 : isStrong ? 2 : 1.2}
              />
              {showCellText && cell.value !== '' && cell.value !== undefined && (
                <text
                  x={x + cellW / 2}
                  y={y + cellH / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={toneStyle.text}
                  fontFamily={theme.fontMono}
                  fontSize={fontSize}
                  fontWeight={isStrong ? 700 : 600}
                >
                  {String(cell.value)}
                </text>
              )}
            </g>
          )
        })
      })}
      {layer.arrows?.map((arrow, idx) => {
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
        return (
          <line
            key={idx}
            x1={x1 + (dx / dist) * (cellW * 0.25)}
            y1={y1 + (dy / dist) * (cellH * 0.25)}
            x2={x2 - (dx / dist) * (cellW * 0.32)}
            y2={y2 - (dy / dist) * (cellH * 0.32)}
            stroke={color}
            strokeWidth={2.4}
            strokeLinecap="round"
            markerEnd={`url(#${idPrefix}-arrow-path)`}
          />
        )
      })}
    </g>
  )
}

function CalloutSvg({
  layer,
  stage,
  theme,
  selected,
  onSelect,
  interaction,
  onStartDrag,
}: {
  layer: CalloutLayer
  stage: Rect
  theme: StudioTheme
  selected?: SelectedElement | null
  onSelect?: (item: SelectedElement | null) => void
  interaction?: CanvasInteraction
  onStartDrag?: (target: DragTarget, dragBox: Rect, e: React.PointerEvent) => void
}) {
  const tf = createLogicalTransform(stage)
  const x = tf.toX(layer.x)
  const y = tf.toY(layer.y)
  const toneStyle = resolveTone(theme, layer.tone ?? 'accent', layer.color)
  const fontSize = Math.max(12, Math.min(15, 13.5 * tf.scale))
  const lines = wrapTextLines(layer.text, 240, fontSize, 3)
  const maxLen = Math.max(4, ...lines.map(l => l.length))
  const boxW = Math.min(270, Math.max(90, maxLen * fontSize * 0.85 + 28))
  const boxH = Math.max(34, lines.length * (fontSize + 6) + 16)
  const selObj: SelectedElement = { kind: 'callout', layerId: layer.id }
  const activeSel = isSelected(selected, selObj)
  const tool = interaction?.tool ?? 'select'

  return (
    <g
      style={onSelect ? { cursor: tool === 'select' ? 'grab' : 'pointer' } : undefined}
      onPointerDown={e => {
        if (e.button !== 0 || !interaction || tool !== 'select') return
        e.stopPropagation()
        onSelect?.(selObj)
        onStartDrag?.({ kind: 'callout', layerId: layer.id }, stage, e)
      }}
      onClick={e => {
        if (!onSelect) return
        e.stopPropagation()
        onSelect(selObj)
      }}
      onDoubleClick={e => {
        if (!interaction?.onDoubleClickElement) return
        e.stopPropagation()
        onSelect?.(selObj)
        interaction.onDoubleClickElement(selObj)
      }}
    >
      {layer.target && (
        <>
          <line
            x1={x}
            y1={y}
            x2={tf.toX(layer.target.x)}
            y2={tf.toY(layer.target.y)}
            stroke={toneStyle.fill}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
          <circle cx={tf.toX(layer.target.x)} cy={tf.toY(layer.target.y)} r={4.5} fill={toneStyle.fill} />
        </>
      )}
      {activeSel && (
        <rect
          x={x - boxW / 2 - 4}
          y={y - boxH / 2 - 4}
          width={boxW + 8}
          height={boxH + 8}
          rx={14}
          fill="none"
          stroke={theme.tones.active.fill}
          strokeWidth={2.2}
          strokeDasharray="5 3"
        />
      )}
      <rect
        x={x - boxW / 2}
        y={y - boxH / 2}
        width={boxW}
        height={boxH}
        rx={12}
        fill={toneStyle.softFill}
        stroke={toneStyle.fill}
        strokeWidth={1.8}
      />
      {lines.map((line, idx) => {
        const ly = y - ((lines.length - 1) * (fontSize + 5)) / 2 + idx * (fontSize + 5)
        return (
          <text
            key={idx}
            x={x}
            y={ly}
            textAnchor="middle"
            dominantBaseline="central"
            fill={theme.titleText}
            fontFamily={theme.fontSans}
            fontSize={fontSize}
            fontWeight={600}
          >
            {line}
          </text>
        )
      })}
    </g>
  )
}

function CodePanelSvg({
  code,
  preferredLang,
  box,
  theme,
}: {
  code: CodeBlock
  preferredLang?: AnimationDeck['codeLanguage']
  box: Rect
  theme: StudioTheme
}) {
  const effective =
    preferredLang && code.variants?.[preferredLang]
      ? { ...code, language: preferredLang, lines: code.variants[preferredLang]! }
      : code
  const lineH = 22
  const startY = box.y + 42
  const maxLines = Math.max(1, Math.floor((box.h - 52) / lineH))
  const total = effective.lines.length
  let startIdx = 0
  if (effective.activeLine && total > maxLines) {
    startIdx = Math.max(0, Math.min(total - maxLines, effective.activeLine - 1 - Math.floor(maxLines / 2)))
  }
  const visible = effective.lines.slice(startIdx, startIdx + maxLines)
  const maxChars = Math.max(16, Math.floor((box.w - 58) / 7.6))

  return (
    <g>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={14} fill={theme.codeBg} stroke={theme.codeStroke} strokeWidth={1.2} />
      <circle cx={box.x + 18} cy={box.y + 18} r={4.5} fill="#f43f5e" opacity={0.85} />
      <circle cx={box.x + 33} cy={box.y + 18} r={4.5} fill="#f59e0b" opacity={0.85} />
      <circle cx={box.x + 48} cy={box.y + 18} r={4.5} fill="#10b981" opacity={0.85} />
      {effective.language && (
        <text
          x={box.x + box.w - 14}
          y={box.y + 22}
          textAnchor="end"
          fill={theme.codeMuted}
          fontFamily={theme.fontMono}
          fontSize={11.5}
          fontWeight={600}
        >
          {effective.language}
        </text>
      )}
      {visible.map((rawLine, i) => {
        const lineNo = startIdx + i + 1
        const y = startY + i * lineH
        const isActive = effective.activeLine === lineNo
        const text = rawLine.length > maxChars ? rawLine.slice(0, maxChars - 1) + '…' : rawLine
        return (
          <g key={lineNo}>
            {isActive && (
              <>
                <rect x={box.x + 6} y={y - 14} width={box.w - 12} height={lineH} rx={6} fill={theme.codeActiveBg} />
                <rect x={box.x + 6} y={y - 14} width={3.5} height={lineH} rx={2} fill={theme.codeActiveAccent} />
              </>
            )}
            <text x={box.x + 34} y={y} textAnchor="end" fill={theme.codeMuted} fontFamily={theme.fontMono} fontSize={12}>
              {lineNo}
            </text>
            <text x={box.x + 44} y={y} fill={theme.codeText} fontFamily={theme.fontMono} fontSize={12.5} xmlSpace="preserve">
              {text}
            </text>
          </g>
        )
      })}
    </g>
  )
}

export function SceneSvg({
  deck,
  frameIndex,
  frameOverride,
  selected,
  onSelect,
  interaction,
  className,
}: {
  deck: AnimationDeck
  frameIndex: number
  frameOverride?: SceneFrame
  selected?: SelectedElement | null
  onSelect?: (item: SelectedElement | null) => void
  interaction?: CanvasInteraction
  className?: string
}) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const idPrefix = `st-${reactId}`
  const svgRef = useRef<SVGSVGElement | null>(null)
  const dragRef = useRef<{ target: DragTarget; box: Rect; startX: number; startY: number; moved: boolean } | null>(null)

  const safeIdx = Math.max(0, Math.min(deck.frames.length - 1, frameIndex))
  const frame = frameOverride ?? deck.frames[safeIdx]
  const theme = getStudioTheme(deck.theme)
  const boxes = computeFrameBoxes(deck, frame)
  const { primary, callouts } = computeLayerSlots(boxes.stage, frame.layers)

  const graphSlot = primary.find(s => s.layer.kind === 'graph')
  const graphInnerBox = graphSlot
    ? graphSlot.layer.title
      ? { x: graphSlot.box.x, y: graphSlot.box.y + 26, w: graphSlot.box.w, h: Math.max(60, graphSlot.box.h - 26) }
      : graphSlot.box
    : boxes.stage

  const arrowColors: [string, string][] = [
    ['default', theme.edgeDefault],
    ['active', theme.tones.active.fill],
    ['visited', theme.tones.visited.fill],
    ['path', theme.tones.path.fill],
    ['accent', theme.tones.accent.fill],
    ['danger', theme.tones.danger.fill],
    ['muted', theme.tones.muted.fill],
  ]

  const badgeText = frame.title
    ? `${frame.title}  ·  ${safeIdx + 1}/${deck.frames.length}`
    : `${safeIdx + 1} / ${deck.frames.length}`
  const badgeW = Math.min(340, Math.max(92, badgeText.length * 10.5 + 26))
  const badgeH = 30
  const captionFontSize = boxes.height > boxes.width ? 19 : 16.5
  const captionLines = boxes.caption
    ? wrapTextLines(frame.caption, boxes.caption.w - 44, captionFontSize, boxes.height > boxes.width ? 3 : 2)
    : []

  const tool = interaction?.tool ?? 'select'

  function handleStartDrag(target: DragTarget, dragBox: Rect, e: React.PointerEvent) {
    const svg = svgRef.current
    if (!svg) return
    dragRef.current = { target, box: dragBox, startX: e.clientX, startY: e.clientY, moved: false }
    try {
      svg.setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    interaction?.onDragStart?.()
  }

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const drag = dragRef.current
    const svg = svgRef.current
    if (!drag || !svg || !interaction?.onDragMove) return
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 3) {
      drag.moved = true
    }
    const pt = clientToSvg(svg, e.clientX, e.clientY)
    if (!pt) return
    const { lx, ly } = svgToLogical(drag.box, pt.x, pt.y)
    interaction.onDragMove(drag.target, lx, ly)
  }

  function handlePointerUp(e: React.PointerEvent<SVGSVGElement>) {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null
    try {
      svgRef.current?.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    interaction?.onDragEnd?.()
  }

  function handleSvgClick(e: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!interaction || !svg) {
      onSelect?.(null)
      return
    }
    if (tool === 'add-node' && interaction.onAddNodeAt) {
      const pt = clientToSvg(svg, e.clientX, e.clientY)
      if (!pt) return
      const { lx, ly } = svgToLogical(graphInnerBox, pt.x, pt.y)
      interaction.onAddNodeAt(lx, ly)
      return
    }
    if (tool === 'callout' && interaction.onAddCalloutAt) {
      const pt = clientToSvg(svg, e.clientX, e.clientY)
      if (!pt) return
      const { lx, ly } = svgToLogical(boxes.stage, pt.x, pt.y)
      interaction.onAddCalloutAt(lx, ly)
      return
    }
    onSelect?.(null)
  }

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${boxes.width} ${boxes.height}`}
      className={className}
      style={
        interaction
          ? {
              cursor: tool === 'add-node' || tool === 'callout' ? 'crosshair' : 'default',
              touchAction: 'none',
            }
          : undefined
      }
      onClick={handleSvgClick}
      onPointerMove={interaction ? handlePointerMove : undefined}
      onPointerUp={interaction ? handlePointerUp : undefined}
      onPointerCancel={interaction ? handlePointerUp : undefined}
    >
      <defs>
        <linearGradient id={`${idPrefix}-bg`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.bgStart} />
          <stop offset="52%" stopColor={theme.bgMid} />
          <stop offset="100%" stopColor={theme.bgEnd} />
        </linearGradient>
        <radialGradient id={`${idPrefix}-glow1`} cx="18%" cy="15%" r="55%">
          <stop offset="0%" stopColor={theme.glowPrimary} />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <radialGradient id={`${idPrefix}-glow2`} cx="85%" cy="88%" r="55%">
          <stop offset="0%" stopColor={theme.glowSecondary} />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <filter id={`${idPrefix}-shadow`} x="-6%" y="-6%" width="112%" height="116%">
          <feDropShadow dx="0" dy="14" stdDeviation="18" floodColor={theme.cardShadow} />
        </filter>
        {theme.dotGrid && (
          <pattern id={`${idPrefix}-dots`} width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.15" fill={theme.dotGrid} />
          </pattern>
        )}
        {arrowColors.map(([name, color]) => (
          <marker
            key={name}
            id={`${idPrefix}-arrow-${name}`}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 9.2 5 L 0 8.8 z" fill={color} />
          </marker>
        ))}
      </defs>

      <rect width={boxes.width} height={boxes.height} fill={`url(#${idPrefix}-bg)`} />
      <rect width={boxes.width} height={boxes.height} fill={`url(#${idPrefix}-glow1)`} />
      <rect width={boxes.width} height={boxes.height} fill={`url(#${idPrefix}-glow2)`} />
      {theme.dotGrid && <rect width={boxes.width} height={boxes.height} fill={`url(#${idPrefix}-dots)`} opacity={0.7} />}

      <rect
        x={boxes.card.x}
        y={boxes.card.y}
        width={boxes.card.w}
        height={boxes.card.h}
        rx={24}
        fill={theme.cardFill}
        stroke={theme.cardStroke}
        strokeWidth={1.5}
        filter={`url(#${idPrefix}-shadow)`}
      />

      {boxes.header && (
        <g>
          <line
            x1={boxes.header.x + 24}
            y1={boxes.header.y + boxes.header.h}
            x2={boxes.header.x + boxes.header.w - 24}
            y2={boxes.header.y + boxes.header.h}
            stroke={theme.headerBorder}
            strokeWidth={1.2}
          />
          <text
            x={boxes.header.x + 28}
            y={deck.subtitle ? boxes.header.y + boxes.header.h * 0.43 : boxes.header.y + boxes.header.h * 0.54}
            dominantBaseline="central"
            fill={theme.titleText}
            fontFamily={theme.fontSans}
            fontSize={22}
            fontWeight={700}
          >
            {deck.title}
          </text>
          {deck.subtitle && (
            <text
              x={boxes.header.x + 28}
              y={boxes.header.y + boxes.header.h * 0.74}
              dominantBaseline="central"
              fill={theme.subtitleText}
              fontFamily={theme.fontSans}
              fontSize={13.5}
            >
              {deck.subtitle}
            </text>
          )}
          <rect
            x={boxes.header.x + boxes.header.w - 26 - badgeW}
            y={boxes.header.y + (boxes.header.h - badgeH) / 2}
            width={badgeW}
            height={badgeH}
            rx={15}
            fill={theme.badgeBg}
          />
          <text
            x={boxes.header.x + boxes.header.w - 26 - badgeW / 2}
            y={boxes.header.y + boxes.header.h / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fill={theme.badgeText}
            fontFamily={theme.fontMono}
            fontSize={13}
            fontWeight={700}
          >
            {badgeText}
          </text>
        </g>
      )}

      {primary.map(slot => {
        if (slot.layer.kind === 'graph') {
          return (
            <GraphSvg
              key={slot.layer.id}
              layer={slot.layer}
              box={slot.box}
              theme={theme}
              idPrefix={idPrefix}
              selected={selected}
              onSelect={onSelect}
              interaction={interaction}
              onStartDrag={handleStartDrag}
            />
          )
        }
        if (slot.layer.kind === 'array') {
          return (
            <ArraySvg
              key={slot.layer.id}
              layer={slot.layer}
              box={slot.box}
              theme={theme}
              selected={selected}
              onSelect={onSelect}
              interaction={interaction}
            />
          )
        }
        return (
          <MatrixSvg
            key={slot.layer.id}
            layer={slot.layer}
            box={slot.box}
            theme={theme}
            idPrefix={idPrefix}
            selected={selected}
            onSelect={onSelect}
            interaction={interaction}
          />
        )
      })}

      {callouts.map(callout => (
        <CalloutSvg
          key={callout.id}
          layer={callout}
          stage={boxes.stage}
          theme={theme}
          selected={selected}
          onSelect={onSelect}
          interaction={interaction}
          onStartDrag={handleStartDrag}
        />
      ))}

      {boxes.code && frame.code && <CodePanelSvg code={frame.code} preferredLang={deck.codeLanguage} box={boxes.code} theme={theme} />}

      {boxes.caption && (
        <g>
          <rect
            x={boxes.caption.x}
            y={boxes.caption.y}
            width={boxes.caption.w}
            height={boxes.caption.h}
            rx={14}
            fill={theme.captionBg}
            stroke={theme.captionStroke}
            strokeWidth={1.2}
          />
          {captionLines.map((line, idx) => {
            const lineStep = captionFontSize + 7
            const ly =
              boxes.caption!.y +
              boxes.caption!.h / 2 -
              ((captionLines.length - 1) * lineStep) / 2 +
              idx * lineStep
            return (
              <text
                key={idx}
                x={boxes.caption!.x + 22}
                y={ly}
                dominantBaseline="central"
                fill={theme.captionText}
                fontFamily={theme.fontSans}
                fontSize={captionFontSize}
                fontWeight={600}
              >
                {line}
              </text>
            )
          })}
        </g>
      )}

      {deck.watermark && (
        <text
          x={boxes.watermark.x}
          y={boxes.watermark.y}
          textAnchor="end"
          fill={theme.watermarkText}
          fontFamily={theme.fontMono}
          fontSize={12}
          fontWeight={600}
          opacity={0.82}
        >
          {deck.watermark}
        </text>
      )}
    </svg>
  )
}
