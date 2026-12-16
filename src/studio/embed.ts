import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate'
import { validateDeck } from './model'
import type { AnimationDeck } from './types'

export const EMBED_RECOMMENDED_CHARS = 16000
export const EMBED_MAX_CHARS = 64000

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function base64UrlToBytes(encoded: string): Uint8Array {
  const normalized = encoded.replaceAll('-', '+').replaceAll('_', '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function encodeDeckFragment(deck: AnimationDeck): {
  fragment: string
  length: number
  tooLargeForUrl: boolean
} {
  const json = JSON.stringify(deck)
  const compressed = deflateSync(strToU8(json), { level: 9 })
  const payload = bytesToBase64Url(compressed)
  const fragment = `#embed/${payload}`
  return {
    fragment,
    length: fragment.length,
    tooLargeForUrl: fragment.length > EMBED_RECOMMENDED_CHARS,
  }
}

export function decodeDeckFragment(hash: string): AnimationDeck {
  const clean = hash.startsWith('#') ? hash : `#${hash}`
  if (!clean.startsWith('#embed/')) throw new Error('Invalid embed fragment prefix')
  const payload = clean.slice('#embed/'.length)
  if (!payload || payload.length > EMBED_MAX_CHARS || !/^[\w-]+$/.test(payload)) {
    throw new Error('Invalid embed payload')
  }
  const bytes = base64UrlToBytes(payload)
  const json = strFromU8(inflateSync(bytes))
  return validateDeck(JSON.parse(json))
}

export function buildIframeSnippet(embedUrl: string, deck: AnimationDeck): string {
  const height = deck.aspect === '9:16' ? 680 : deck.aspect === '1:1' ? 560 : 460
  const safeTitle = deck.title
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
  return `<iframe src="${embedUrl}" title="${safeTitle}" width="100%" height="${height}" style="border:0;border-radius:14px;overflow:hidden;" loading="lazy" allowfullscreen></iframe>`
}
