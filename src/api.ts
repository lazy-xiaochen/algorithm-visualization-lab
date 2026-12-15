import { useEffect, useState } from 'react'

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 0,
  ) {
    super(message)
  }
}

export async function request<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const r = await fetch('/api/' + path, {
      method,
      signal: controller.signal,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Lab-Request': '1' },
      body: JSON.stringify(data),
    })
    const json = await r.json().catch(() => null)
    if (r.status === 429) throw new ApiError('请求过多或已达到 Workers 免费额度，请稍后重试', 429)
    if (!r.ok || !json || !('data' in json))
      throw new ApiError(json?.error || '服务不可用，请检查连接和免费额度', r.status)
    return json.data
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw new ApiError('网络中断或响应超时，请检查连接后重试')
  } finally {
    clearTimeout(timer)
  }
}

const pending = new Map<string, Promise<unknown>>()
export function useRequest<T>(path: string | null) {
  const [attempt, retry] = useState(0)
  const [state, set] = useState<{ path: string; value?: T; error?: string }>()
  useEffect(() => {
    if (!path) return
    let active = true
    set({ path })
    const p = pending.get(path) ?? request<T>(path).finally(() => pending.delete(path))
    pending.set(path, p)
    p.then(
      (value) => {
        if (active) set({ path, value: value as T })
      },
      (err) => {
        if (active) set({ path, error: err.message })
      },
    )
    return () => {
      active = false
    }
  }, [path, attempt])
  return { ...(path && state?.path === path ? state : {}), reload: () => retry((x) => x + 1) }
}

export function useUnloadWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
}
