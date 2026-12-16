import { unzipSync, strFromU8 } from 'fflate'
import { describe, expect, it } from 'vitest'
import { isGridTopic, topics } from '../src/algorithms'
import type { ExampleTopic } from '../src/core/examples'
import { weightedGrid } from '../src/core/grid'
import { executeSandboxCode } from '../src/sandbox/execute'
import {
  layoutGraphCircle,
  layoutGraphGrid,
  layoutGraphTree,
  snapNodePosition,
} from '../src/studio/autoLayout'
import { buildIframeSnippet, decodeDeckFragment, encodeDeckFragment } from '../src/studio/embed'
import { buildSvgZipBytes, formatBytes, safeFileSlug } from '../src/studio/export'
import { deckFromDebuggerTrace, deckFromDemo, deckFromGridSearch } from '../src/studio/importers'
import { computeFrameBoxes, wrapTextLines } from '../src/studio/layout'
import {
  addEdgeToFrame,
  addNodeToFrame,
  applyElementStyle,
  applyGraphLayoutInDeck,
  createBlankGraphDeck,
  createDeck,
  deleteFrameAt,
  deleteSelectedElement,
  duplicateFrameAt,
  moveFrame,
  moveNodeInDeck,
  validateDeck,
} from '../src/studio/model'
import { STUDIO_PRESETS } from '../src/studio/presets'
import { renderFrameToSvgString } from '../src/studio/renderSvg'
import { getStudioTheme, resolveTone, STUDIO_THEME_IDS } from '../src/studio/themes'
import { easeInOutCubic, expandTimelineFrames, interpolateFrames, lerpHexColor } from '../src/studio/tween'
import { ASPECT_IDS, ASPECTS, type SceneFrame } from '../src/studio/types'

function sampleFrame(): SceneFrame {
  return {
    id: 'f1',
    title: 'Step 1',
    caption: '松弛边 A -> B 后，更新 dist[B] = 4 (< 9) & 入队',
    durationMs: 1200,
    layers: [
      {
        kind: 'graph',
        id: 'g1',
        title: 'Weighted Graph',
        directed: true,
        nodes: [
          { id: 'A', label: 'A', sublabel: 'd=0', x: 250, y: 280, tone: 'visited' },
          { id: 'B', label: 'B', sublabel: 'd=4', x: 650, y: 280, tone: 'active' },
        ],
        edges: [{ id: 'e1', from: 'A', to: 'B', weight: 4, tone: 'path', curve: -24 }],
      },
      {
        kind: 'array',
        id: 'a1',
        title: 'Heap / Bars',
        mode: 'bars',
        items: [
          { id: 'c0', value: 7, tone: 'default' },
          { id: 'c1', value: 3, tone: 'active' },
          { id: 'c2', value: 9, tone: 'path' },
        ],
        pointers: [{ id: 'p1', name: 'pivot', index: 1 }],
      },
      {
        kind: 'matrix',
        id: 'm1',
        title: 'DP Table',
        variant: 'dp',
        rows: 2,
        cols: 3,
        rowLabels: ['i=0', 'i=1'],
        colLabels: ['0', '1', '2'],
        cells: [
          [{ value: 0 }, { value: 0 }, { value: 0 }],
          [{ value: 0 }, { value: 3, tone: 'visited' }, { value: 5, tone: 'active' }],
        ],
        arrows: [{ from: [0, 1], to: [1, 2] }],
      },
      {
        kind: 'callout',
        id: 'cal1',
        x: 740,
        y: 120,
        text: 'dist[B] updated!',
        tone: 'accent',
        target: { x: 650, y: 280 },
      },
    ],
    code: {
      language: 'TypeScript',
      lines: ['if (dist[u] + w < dist[v]) {', '  dist[v] = dist[u] + w;', '}'],
      activeLine: 2,
    },
  }
}

describe('Studio M1: data model, themes, and pure SVG engine', () => {
  it('supports frame duplication, reordering, deletion, and deck validation', () => {
    const deck = createDeck({
      title: 'Dijkstra Demo',
      frames: [sampleFrame(), { ...sampleFrame(), id: 'f2', title: 'Step 2' }],
    })
    const dup = duplicateFrameAt(deck, 0)
    expect(dup.deck.frames).toHaveLength(3)
    expect(dup.nextIndex).toBe(1)
    expect(dup.deck.frames[1].id).not.toBe('f1')

    const moved = moveFrame(dup.deck, 0, 2)
    expect(moved.deck.frames[2].id).toBe('f1')

    const del = deleteFrameAt(moved.deck, 2)
    expect(del.deck.frames).toHaveLength(2)

    const single = deleteFrameAt(createDeck({ title: 'One', frames: [sampleFrame()] }), 0)
    expect(single.deck.frames).toHaveLength(1)

    const validated = validateDeck({
      version: 1,
      title: 'Restored',
      aspect: 'invalid',
      theme: 'unknown',
      frames: [{ id: 'x', durationMs: 999999, layers: [] }],
    })
    expect(validated.aspect).toBe('16:9')
    expect(validated.theme).toBe('studio-mist')
    expect(validated.frames[0].durationMs).toBe(10000)
  })

  it('applies element tone, custom hex color, and label patches immutably', () => {
    const frame = sampleFrame()
    const patchedNode = applyElementStyle(
      frame,
      { kind: 'graph-node', layerId: 'g1', nodeId: 'B' },
      { tone: 'danger', color: '#ff5500', label: 'B*' },
    )
    const g1 = patchedNode.layers[0]
    expect(g1.kind).toBe('graph')
    if (g1.kind === 'graph') {
      expect(g1.nodes[1].label).toBe('B*')
      expect(g1.nodes[1].tone).toBe('danger')
      expect(g1.nodes[1].color).toBe('#ff5500')
    }
    // Original frame remains untouched
    if (frame.layers[0].kind === 'graph') {
      expect(frame.layers[0].nodes[1].label).toBe('B')
    }

    const patchedCell = applyElementStyle(
      frame,
      { kind: 'matrix-cell', layerId: 'm1', row: 1, col: 2 },
      { tone: 'path', label: '8' },
    )
    const m1 = patchedCell.layers[2]
    if (m1.kind === 'matrix') {
      expect(m1.cells[1][2].value).toBe('8')
      expect(m1.cells[1][2].tone).toBe('path')
    }
  })

  it('resolves all 4 themes and computes readable text contrast for custom colors', () => {
    for (const id of STUDIO_THEME_IDS) {
      const theme = getStudioTheme(id)
      expect(theme.id).toBe(id)
      expect(theme.tones.active.fill).toMatch(/^#/)
    }
    const theme = getStudioTheme('studio-mist')
    expect(resolveTone(theme, 'default', '#ffffff').text).toBe('#0f172a')
    expect(resolveTone(theme, 'default', '#111827').text).toBe('#ffffff')
  })

  it('renders valid standalone SVG across all themes, aspects, layers, and escapes XML', () => {
    const base = createDeck({
      title: 'A < B & "Quotes"',
      subtitle: 'Weighted Shortest Path',
      showCode: true,
      frames: [sampleFrame()],
    })

    for (const aspect of ASPECT_IDS) {
      for (const theme of STUDIO_THEME_IDS) {
        const deck = { ...base, aspect, theme }
        const svg = renderFrameToSvgString(deck, 0)
        const spec = ASPECTS[aspect]
        expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
        expect(svg.endsWith('</svg>')).toBe(true)
        expect(svg).toContain(`viewBox="0 0 ${spec.width} ${spec.height}"`)
        expect(svg).toContain('A &lt; B &amp; &quot;Quotes&quot;')
        expect(svg).toContain('dist[B] updated!')
        expect(svg).toContain('pivot')
        expect(svg).toContain('TypeScript')
        const boxes = computeFrameBoxes(deck, deck.frames[0])
        expect(boxes.stage.w).toBeGreaterThan(100)
        expect(boxes.stage.h).toBeGreaterThan(100)
      }
    }
  })

  it('wraps mixed CJK and English captions cleanly within line limits', () => {
    const lines = wrapTextLines(
      '这是一段包含 English words 与算法状态 dist[v] = dist[u] + w 的较长解说文案，用于验证自动换行效果。',
      260,
      16,
      2,
    )
    expect(lines.length).toBe(2)
    expect(lines[1].endsWith('…')).toBe(true)
  })
})

describe('Studio M2: presets, upstream importers, and ZIP export', () => {
  it('builds all 11 flagship presets cleanly in zh and en and renders valid SVGs', () => {
    expect(STUDIO_PRESETS.length).toBe(11)
    for (const preset of STUDIO_PRESETS) {
      for (const locale of ['zh', 'en'] as const) {
        const deck = preset.build(locale)
        expect(deck.frames.length).toBeGreaterThanOrEqual(3)
        expect(deck.theme).toBe('studio-mist')
        for (let i = 0; i < deck.frames.length; i++) {
          const svg = renderFrameToSvgString(deck, i)
          expect(svg.startsWith('<svg ')).toBe(true)
          expect(svg.endsWith('</svg>')).toBe(true)
        }
      }
    }
  })

  it('converts live sandbox debugger traces into a synced-code AnimationDeck', () => {
    const code = `
function binarySearch(nums: number[], target: number): number {
  let left = 0, right = nums.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}
`
    const run = executeSandboxCode(code, { inputCode: 'binarySearch([1, 3, 5, 7, 9, 11], 7)' })
    expect(run.ok).toBe(true)
    const deck = deckFromDebuggerTrace('Binary Search', code, run.steps, { locale: 'zh' })
    expect(deck.frames.length).toBeGreaterThanOrEqual(2)
    expect(deck.showCode).toBe(true)
    expect(deck.frames[0].layers.length).toBeGreaterThan(0)
    expect(renderFrameToSvgString(deck, 0)).toContain('binarySearch')
  })

  it('converts GridLab weighted searches and interactive course demos into decks', () => {
    const gridDeck = deckFromGridSearch(weightedGrid(), 'astar', 'manhattan', 'zh', 8)
    expect(gridDeck.frames).toHaveLength(8)
    expect(renderFrameToSvgString(gridDeck, 7)).toContain('</svg>')

    const exampleTopics = topics.filter((id): id is ExampleTopic => !isGridTopic(id))
    expect(exampleTopics).toHaveLength(25)
    for (const topic of exampleTopics) {
      const demoDeck = deckFromDemo(topic, 'en')
      expect(demoDeck.frames.length).toBeGreaterThanOrEqual(2)
      expect(renderFrameToSvgString(demoDeck, 0)).toContain('<svg ')
    }
  })

  it('bundles all frames into a valid unzippable SVG ZIP archive with deck.json', () => {
    const deck = STUDIO_PRESETS[0].build('zh')
    const bytes = buildSvgZipBytes(deck)
    // ZIP magic header PK\x03\x04
    expect(bytes[0]).toBe(0x50)
    expect(bytes[1]).toBe(0x4b)

    const unpacked = unzipSync(bytes)
    expect(Object.keys(unpacked)).toContain('frame-01.svg')
    expect(Object.keys(unpacked)).toContain(`frame-0${deck.frames.length}.svg`)
    expect(Object.keys(unpacked)).toContain('deck.json')
    expect(strFromU8(unpacked['frame-01.svg'])).toContain('<svg ')
    expect(JSON.parse(strFromU8(unpacked['deck.json'])).title).toBe(deck.title)

    expect(safeFileSlug('Dijkstra: A/B*演示?')).toBe('Dijkstra-AB演示')
    expect(formatBytes(2048)).toBe('2.0 KB')
  })
})

describe('Studio M3: WYSIWYG graph editing, layout sync, and auto-layout', () => {
  it('adds nodes with unique labels, curves bidirectional edges, and deletes nodes with incident edges', () => {
    const deck = createBlankGraphDeck('zh')
    const f0 = deck.frames[0]
    const g0 = f0.layers[0]
    expect(g0.kind).toBe('graph')
    if (g0.kind !== 'graph') return

    const added = addNodeToFrame(f0, 500, 140)
    const g1 = added.frame.layers[0]
    expect(g1.kind === 'graph' && g1.nodes.map(n => n.label)).toEqual(['A', 'B', 'C'])

    // Reverse edge B -> A should curve both A->B and B->A so they don't overlap
    const rev = addEdgeToFrame(added.frame, g0.id, 'nB', 'nA', 5)
    expect(rev.edgeId).toBeTruthy()
    const g2 = rev.frame.layers[0]
    if (g2.kind === 'graph') {
      expect(g2.edges.every(e => (e.curve ?? 0) !== 0)).toBe(true)
    }

    // Self-loop ignored
    expect(addEdgeToFrame(rev.frame, g0.id, 'nA', 'nA').edgeId).toBeNull()

    // Deleting node A also removes all edges incident to A
    const afterDel = deleteSelectedElement(rev.frame, {
      kind: 'graph-node',
      layerId: g0.id,
      nodeId: 'nA',
    })
    const g3 = afterDel.layers[0]
    if (g3.kind === 'graph') {
      expect(g3.nodes.map(n => n.id)).not.toContain('nA')
      expect(g3.edges).toHaveLength(0)
    }
  })

  it('syncs moved node coordinates and auto-layout to following frames without altering earlier frames', () => {
    const base = createBlankGraphDeck('en')
    const dup1 = duplicateFrameAt(base, 0).deck
    const dup2 = duplicateFrameAt(dup1, 1).deck
    const layerId = dup2.frames[0].layers[0].id

    // Move node nA on frame 1 with syncFollowing = true
    const moved = moveNodeInDeck(dup2, 1, layerId, 'nA', 220, 180, true)
    const getPos = (frameIdx: number) => {
      const l = moved.frames[frameIdx].layers[0]
      return l.kind === 'graph' ? l.nodes.find(n => n.id === 'nA')! : null
    }
    expect(getPos(0)?.x).toBe(340) // frame 0 untouched
    expect(getPos(1)?.x).toBe(220) // frame 1 moved
    expect(getPos(2)?.x).toBe(220) // frame 2 synced

    // Apply circle layout on frame 0 synced across all frames
    const circled = applyGraphLayoutInDeck(moved, 0, layerId, layoutGraphCircle, true)
    const c0 = circled.frames[0].layers[0]
    const c2 = circled.frames[2].layers[0]
    if (c0.kind === 'graph' && c2.kind === 'graph') {
      expect(c0.nodes[0].x).toBe(c2.nodes[0].x)
      expect(c0.nodes[0].y).toBe(c2.nodes[0].y)
    }
  })

  it('computes tree, grid, circle layouts and axis snap guides cleanly', () => {
    const d = STUDIO_PRESETS[0].build('zh')
    const graph = d.frames[0].layers.find(l => l.kind === 'graph')
    expect(graph?.kind).toBe('graph')
    if (!graph || graph.kind !== 'graph') return

    for (const laid of [layoutGraphTree(graph), layoutGraphCircle(graph), layoutGraphGrid(graph)]) {
      expect(laid.nodes).toHaveLength(graph.nodes.length)
      for (const n of laid.nodes) {
        expect(n.x).toBeGreaterThanOrEqual(45)
        expect(n.x).toBeLessThanOrEqual(955)
        expect(n.y).toBeGreaterThanOrEqual(45)
        expect(n.y).toBeLessThanOrEqual(555)
      }
    }

    // Snap near node A's x (390) and node S's y (300)
    const snapped = snapNodePosition(graph.nodes, 'T', 396, 294, 14)
    expect(snapped.x).toBe(390)
    expect(snapped.y).toBe(300)
    expect(snapped.guideX).toBe(390)
    expect(snapped.guideY).toBe(300)
  })
})

describe('Studio M4: tweening engine and #embed/ compression codec', () => {
  it('interpolates node positions, hex colors, and expands smooth export timelines', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(0.5)).toBe(0.5)
    expect(easeInOutCubic(1)).toBe(1)
    expect(lerpHexColor('#000000', '#ffffff', 0.5)).toBe('#808080')

    const base = createBlankGraphDeck('en')
    const dup = duplicateFrameAt(base, 0).deck
    const layerId = dup.frames[0].layers[0].id
    const moved = moveNodeInDeck(dup, 1, layerId, 'nA', 540, 200, false)

    const mid = interpolateFrames(moved.frames[0], moved.frames[1], 0.5, moved.theme)
    const gMid = mid.layers[0]
    expect(gMid.kind).toBe('graph')
    if (gMid.kind === 'graph') {
      const nA = gMid.nodes.find(n => n.id === 'nA')!
      expect(nA.x).toBeCloseTo(440, 1)
      expect(nA.y).toBeCloseTo(250, 1)
    }

    const svg = renderFrameToSvgString(moved, 0, { frameOverride: mid })
    expect(svg.startsWith('<svg ')).toBe(true)
    expect(svg.endsWith('</svg>')).toBe(true)

    const expanded = expandTimelineFrames(moved, { smooth: true, tweenSteps: 3 })
    expect(expanded.length).toBe(2 + 3)
    const flat = expandTimelineFrames(moved, { smooth: false })
    expect(flat.length).toBe(2)
  })

  it('roundtrips decks through compressed #embed/ fragments and rejects tampered payloads', () => {
    const deck = STUDIO_PRESETS[0].build('zh')
    const encoded = encodeDeckFragment(deck)
    expect(encoded.fragment.startsWith('#embed/')).toBe(true)
    expect(encoded.tooLargeForUrl).toBe(false)

    const decoded = decodeDeckFragment(encoded.fragment)
    expect(decoded.title).toBe(deck.title)
    expect(decoded.frames).toHaveLength(deck.frames.length)
    expect(decoded.theme).toBe(deck.theme)

    const iframe = buildIframeSnippet('https://example.com/' + encoded.fragment, deck)
    expect(iframe).toContain('<iframe ')
    expect(iframe).toContain('loading="lazy"')

    expect(() => decodeDeckFragment('#wrong/abc')).toThrow()
    expect(() => decodeDeckFragment('#embed/!!!invalid!!!')).toThrow()
  })

  it('switches Studio synced code panels cleanly across Python, C, and TypeScript', () => {
    const dijkstra = STUDIO_PRESETS[0].build('zh')
    expect(renderFrameToSvgString({ ...dijkstra, codeLanguage: 'Python' }, 0)).toContain('heapq.heappop')
    expect(renderFrameToSvgString({ ...dijkstra, codeLanguage: 'C' }, 0)).toContain('heap_push')
    expect(renderFrameToSvgString({ ...dijkstra, codeLanguage: 'TypeScript' }, 0)).toContain('pq.popMin')
  })

  it('sanitizes malformed deck layers and fully escapes iframe snippet titles', () => {
    const cleaned = validateDeck({
      version: 1,
      title: 'A & <B> "Test"',
      frames: [
        {
          id: 'f1',
          layers: [
            null,
            { kind: 'unknown' },
            { kind: 'graph', id: 'g1' },
            { kind: 'array', id: 'a1' },
            { kind: 'matrix', id: 'm1' },
          ],
          code: { language: 'C' },
        },
      ],
    })
    expect(cleaned.frames[0].layers).toHaveLength(3)
    expect(cleaned.frames[0].code).toBeUndefined()
    const svg = renderFrameToSvgString(cleaned, 0)
    expect(svg.startsWith('<svg ')).toBe(true)
    const snippet = buildIframeSnippet('https://example.com/#embed/abc', cleaned)
    expect(snippet).toContain('title="A &amp; &lt;B&gt; &quot;Test&quot;"')
  })
})
