import type { ChartApiConfig, ScreenDataBinding } from '../stores/cases'

export function cloneData<T>(value: T): T {
  return value === undefined ? value : JSON.parse(JSON.stringify(value))
}

/** 指标和文本也接受接口直接返回的单个值，响应路径可定位到具体字段。 */
export function normalizeScreenData(
  binding: ScreenDataBinding,
  data: any
): any {
  const type = (binding as ScreenDataBinding & { type?: string }).type
  const scalar =
    data !== null && ['string', 'number', 'boolean'].includes(typeof data)
  const current =
    binding.data &&
    typeof binding.data === 'object' &&
    !Array.isArray(binding.data)
      ? binding.data
      : {}
  if (scalar && (type === 'metric' || type === 'gauge'))
    return { ...current, value: data }
  if (scalar && type === 'text') return { ...current, text: String(data) }
  return data
}

/** 数据路径同时支持 data.items.0 和 data.items[0]，空路径读取完整响应。 */
export function extractScreenData(raw: any, path = ''): any {
  if (!path.trim()) return raw
  const keys = path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .filter(Boolean)
  let value = raw
  for (const key of keys) {
    if (
      value === null ||
      typeof value !== 'object' ||
      !Object.prototype.hasOwnProperty.call(value, key)
    ) {
      throw new Error('响应路径没有找到数据，请检查响应路径')
    }
    value = value[key]
  }
  if (value === undefined) throw new Error('接口返回的数据为空')
  return value
}

export async function requestScreenApi(
  api: ChartApiConfig,
  options: { signal?: AbortSignal } = {}
) {
  if (!api.url?.trim()) throw new Error('请填写接口地址')
  const url = new URL(api.url.trim(), window.location.origin)
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('接口地址需要使用 HTTP 或 HTTPS')
  for (const [key, value] of Object.entries(api.params || {})) {
    if (value === undefined || value === null) continue
    url.searchParams.set(
      key,
      typeof value === 'object' ? JSON.stringify(value) : String(value)
    )
  }
  const controller = new AbortController()
  const abort = () => controller.abort()
  options.signal?.addEventListener('abort', abort, { once: true })
  if (options.signal?.aborted) controller.abort()
  const timeout = window.setTimeout(abort, 15000)
  try {
    const headers = new Headers(api.headers || {})
    const token = localStorage.getItem('auth_token')
    if (
      token &&
      url.origin === window.location.origin &&
      url.pathname.startsWith('/api/') &&
      !headers.has('token')
    ) {
      headers.set('token', token)
    }
    const method = api.method === 'POST' ? 'POST' : 'GET'
    if (method === 'POST' && !headers.has('Content-Type'))
      headers.set('Content-Type', 'application/json')
    const response = await fetch(url, {
      method,
      headers,
      signal: controller.signal,
      ...(method === 'POST' ? { body: JSON.stringify(api.body ?? {}) } : {})
    })
    if (!response.ok) throw new Error('数据请求失败，请检查接口配置后重试')
    const raw = await response.json()
    return { raw, data: extractScreenData(raw, api.dataPath) }
  } catch (error) {
    if (controller.signal.aborted && !options.signal?.aborted)
      throw new Error('数据请求超时，请重试')
    throw error
  } finally {
    window.clearTimeout(timeout)
    options.signal?.removeEventListener('abort', abort)
  }
}
