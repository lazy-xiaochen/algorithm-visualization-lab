import type { SandboxLanguage } from './types'

const MAX_CODE_LENGTH = 24000
const MAX_INPUT_LENGTH = 4000
const VALID_LANGUAGES: SandboxLanguage[] = ['javascript', 'typescript', 'python', 'c']

export interface SnippetPayload {
  version: 1
  code: string
  inputCode: string
  name?: string
  language?: SandboxLanguage
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function fromBase64Url(encoded: string): string {
  const normalized = encoded.replaceAll('-', '+').replaceAll('_', '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export function serializeSnippet(
  code: string,
  inputCode: string,
  name?: string,
  language?: SandboxLanguage,
): SnippetPayload {
  return {
    version: 1,
    code: code.slice(0, MAX_CODE_LENGTH),
    inputCode: inputCode.slice(0, MAX_INPUT_LENGTH),
    ...(name ? { name: name.slice(0, 80) } : {}),
    ...(language && language !== 'typescript' ? { language } : {}),
  }
}

export function parseSnippet(input: unknown): SnippetPayload {
  if (!input || typeof input !== 'object') throw Error('Invalid snippet')
  const data = input as Record<string, unknown>
  if (
    data.version !== 1 ||
    typeof data.code !== 'string' ||
    typeof data.inputCode !== 'string' ||
    data.code.length > MAX_CODE_LENGTH ||
    data.inputCode.length > MAX_INPUT_LENGTH
  ) {
    throw Error('Invalid snippet format')
  }
  const name = typeof data.name === 'string' ? data.name.slice(0, 80) : undefined
  const language =
    typeof data.language === 'string' && VALID_LANGUAGES.includes(data.language as SandboxLanguage)
      ? (data.language as SandboxLanguage)
      : undefined
  return {
    version: 1,
    code: data.code,
    inputCode: data.inputCode,
    ...(name ? { name } : {}),
    ...(language ? { language } : {}),
  }
}

export function snippetShareFragment(
  code: string,
  inputCode: string,
  language?: SandboxLanguage,
): string {
  const encoded = toBase64Url(JSON.stringify(serializeSnippet(code, inputCode, undefined, language)))
  return `#share-code/${encoded}`
}

export function parseSnippetFragment(hash: string): SnippetPayload {
  if (!hash.startsWith('#share-code/')) throw Error('Invalid fragment')
  const payload = hash.slice('#share-code/'.length)
  if (!payload || payload.length > 48000 || !/^[\w-]+$/.test(payload)) {
    throw Error('Invalid fragment payload')
  }
  return parseSnippet(JSON.parse(fromBase64Url(payload)))
}
