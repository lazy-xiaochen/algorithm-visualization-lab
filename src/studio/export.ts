import { strToU8, zipSync } from 'fflate'
import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import { renderFrameToSvgString } from './renderSvg'
import { expandTimelineFrames } from './tween'
import { ASPECTS, type AnimationDeck } from './types'

export function safeFileSlug(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 48)
  return cleaned || 'algolab-animation'
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadDeckJson(deck: AnimationDeck) {
  const blob = new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json;charset=utf-8' })
  downloadBlob(blob, `${safeFileSlug(deck.title)}.algodeck.json`)
}

export function buildSvgZipBytes(deck: AnimationDeck): Uint8Array {
  const entries: Record<string, Uint8Array> = {}
  const digits = Math.max(2, String(deck.frames.length).length)
  for (let i = 0; i < deck.frames.length; i++) {
    const num = String(i + 1).padStart(digits, '0')
    const svg = renderFrameToSvgString(deck, i, { idPrefix: `f${num}` })
    entries[`frame-${num}.svg`] = strToU8(svg)
  }
  entries['deck.json'] = strToU8(JSON.stringify(deck, null, 2))
  return zipSync(entries, { level: 6 })
}

export function downloadSingleSvg(deck: AnimationDeck, frameIndex: number) {
  const svg = renderFrameToSvgString(deck, frameIndex)
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const slug = safeFileSlug(deck.title)
  downloadBlob(blob, `${slug}-frame-${String(frameIndex + 1).padStart(2, '0')}.svg`)
}

export function downloadSvgZip(deck: AnimationDeck): { bytes: number } {
  const zipped = buildSvgZipBytes(deck)
  const blob = new Blob([new Uint8Array(zipped)], { type: 'application/zip' })
  downloadBlob(blob, `${safeFileSlug(deck.title)}-svg-frames.zip`)
  return { bytes: zipped.byteLength }
}

function loadSvgImage(svgString: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to rasterize SVG frame'))
    }
    img.src = url
  })
}

export async function renderFrameToCanvas(
  deck: AnimationDeck,
  frameIndex: number,
  targetWidth: number,
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const spec = ASPECTS[deck.aspect] ?? ASPECTS['16:9']
  const width = Math.max(320, Math.round(targetWidth))
  const height = Math.max(240, Math.round((width * spec.height) / spec.width))
  const svg = renderFrameToSvgString(deck, frameIndex, { idPrefix: `r${frameIndex}` })
  const img = await loadSvgImage(svg)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  ctx.drawImage(img, 0, 0, width, height)
  return { canvas, width, height }
}

export async function downloadSinglePng(deck: AnimationDeck, frameIndex: number, targetWidth = 1280) {
  const { canvas } = await renderFrameToCanvas(deck, frameIndex, targetWidth)
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png')
  })
  const slug = safeFileSlug(deck.title)
  downloadBlob(blob, `${slug}-frame-${String(frameIndex + 1).padStart(2, '0')}.png`)
}

export interface GifExportOptions {
  width?: number
  loop?: boolean
  maxColors?: number
  smooth?: boolean
}

export async function exportGifBlob(
  deck: AnimationDeck,
  options: GifExportOptions = {},
  onProgress?: (current: number, total: number) => void,
): Promise<{ blob: Blob; bytes: number; width: number; height: number }> {
  const spec = ASPECTS[deck.aspect] ?? ASPECTS['16:9']
  const width = Math.max(360, Math.min(1280, Math.round(options.width ?? 860)))
  const height = Math.max(240, Math.round((width * spec.height) / spec.width))
  const maxColors = options.maxColors ?? 256
  const repeat = options.loop === false ? -1 : 0

  const timeline = expandTimelineFrames(deck, {
    smooth: options.smooth !== false,
    tweenSteps: 3,
  })

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  const gif = GIFEncoder()
  const total = timeline.length

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total)
    const item = timeline[i]
    const svg = renderFrameToSvgString(deck, item.displayIndex, {
      idPrefix: `g${i}`,
      frameOverride: item.frame,
    })
    const img = await loadSvgImage(svg)
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(img, 0, 0, width, height)
    const rgba = ctx.getImageData(0, 0, width, height).data
    const palette = quantize(rgba, maxColors, { format: 'rgb565' })
    const indexed = applyPalette(rgba, palette, 'rgb565')
    gif.writeFrame(indexed, width, height, {
      palette,
      delay: Math.max(40, item.delayMs),
      repeat,
    })
    await new Promise(resolve => setTimeout(resolve, 0))
  }

  gif.finish()
  const bytes = gif.bytes()
  const blob = new Blob([new Uint8Array(bytes)], { type: 'image/gif' })
  return { blob, bytes: bytes.byteLength, width, height }
}

export interface WebmExportOptions {
  width?: number
  fps?: number
  smooth?: boolean
}

export function pickWebmMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ]
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime
  }
  return null
}

export async function exportWebmBlob(
  deck: AnimationDeck,
  options: WebmExportOptions = {},
  onProgress?: (current: number, total: number, phase: 'prepare' | 'record') => void,
): Promise<{ blob: Blob; bytes: number; width: number; height: number; mimeType: string }> {
  const mimeType = pickWebmMimeType()
  if (!mimeType) {
    throw new Error('Your browser does not support WebM video recording (MediaRecorder).')
  }

  const spec = ASPECTS[deck.aspect] ?? ASPECTS['16:9']
  // Keep even pixel dimensions for VP8/VP9 encoders
  const width = Math.max(480, Math.min(1920, Math.round((options.width ?? 1280) / 2) * 2))
  const height = Math.max(360, Math.round(((width * spec.height) / spec.width) / 2) * 2)
  const fps = Math.max(15, Math.min(60, options.fps ?? 30))

  const timeline = expandTimelineFrames(deck, {
    smooth: options.smooth !== false,
    tweenSteps: 8,
  })

  // Phase 1: pre-rasterize every timeline frame so recording stays completely stutter-free
  const images: { img: HTMLImageElement; delayMs: number }[] = []
  for (let i = 0; i < timeline.length; i++) {
    onProgress?.(i + 1, timeline.length, 'prepare')
    const item = timeline[i]
    const svg = renderFrameToSvgString(deck, item.displayIndex, {
      idPrefix: `w${i}`,
      frameOverride: item.frame,
    })
    const img = await loadSvgImage(svg)
    images.push({ img, delayMs: item.delayMs })
  }

  // Phase 2: stream frames into offscreen Canvas + MediaRecorder
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  const stream = canvas.captureStream(fps)
  const chunks: BlobPart[] = []
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: width >= 1280 ? 5_000_000 : 2_500_000,
  })
  recorder.ondataavailable = e => {
    if (e.data && e.data.size > 0) chunks.push(e.data)
  }

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }))
    recorder.onerror = () => reject(new Error('WebM recording failed'))
  })

  recorder.start(100)
  for (let i = 0; i < images.length; i++) {
    onProgress?.(i + 1, images.length, 'record')
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(images[i].img, 0, 0, width, height)
    await new Promise(resolve => setTimeout(resolve, images[i].delayMs))
  }
  recorder.stop()

  const blob = await stopped
  stream.getTracks().forEach(track => track.stop())
  return { blob, bytes: blob.size, width, height, mimeType }
}
