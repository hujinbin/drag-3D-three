import { onBeforeUnmount, ref, watch } from 'vue'
import type { ScreenDataBinding } from '../stores/cases'
import {
  cloneData,
  normalizeScreenData,
  requestScreenApi
} from '../utils/screenDataSource'

interface SourceEntry {
  binding: ScreenDataBinding
  signature: string
  timer?: ReturnType<typeof setTimeout>
  controller?: AbortController
  requestId: number
}

interface SourceOptions {
  enabled?: () => boolean
  onData?: (binding: ScreenDataBinding, data: any) => void
  validate?: (binding: ScreenDataBinding, data: any) => void
  mutate?: (action: () => void) => void
}

/** 编辑器与分享页使用相同的数据源生命周期，切换配置时取消旧请求和轮询。 */
export function useScreenDataSources(
  getBindings: () => ScreenDataBinding[],
  options: SourceOptions = {}
) {
  const errors = ref<Record<string, string>>({})
  const loading = ref<Record<string, boolean>>({})
  const entries = new Map<string, SourceEntry>()
  let disposed = false

  function stop(key: string, entry: SourceEntry) {
    clearTimeout(entry.timer)
    entry.controller?.abort()
    entries.delete(key)
    delete loading.value[key]
    delete errors.value[key]
  }

  async function refreshEntry(key: string, entry: SourceEntry) {
    clearTimeout(entry.timer)
    entry.controller?.abort()
    const api = entry.binding.dataSource?.api
    if (!api || entry.binding.dataSource?.type !== 'api') return
    const controller = new AbortController()
    entry.controller = controller
    const requestId = ++entry.requestId
    loading.value[key] = true
    try {
      const response = await requestScreenApi(cloneData(api), {
        signal: controller.signal
      })
      const data = normalizeScreenData(entry.binding, response.data)
      if (
        disposed ||
        entries.get(key) !== entry ||
        requestId !== entry.requestId
      )
        return
      options.validate?.(entry.binding, data)
      const apply = () => {
        entry.binding.data = cloneData(data)
        options.onData?.(entry.binding, cloneData(data))
      }
      if (options.mutate) options.mutate(apply)
      else apply()
      delete errors.value[key]
    } catch (error: any) {
      if (
        disposed ||
        entries.get(key) !== entry ||
        requestId !== entry.requestId ||
        controller.signal.aborted
      )
        return
      errors.value[key] = error.message || '数据加载失败，请重试'
    } finally {
      if (
        !disposed &&
        entries.get(key) === entry &&
        requestId === entry.requestId
      ) {
        loading.value[key] = false
        const seconds = Number(entry.binding.refreshInterval)
        if (Number.isFinite(seconds) && seconds > 0) {
          entry.timer = setTimeout(
            () => {
              void refreshEntry(key, entry)
            },
            Math.max(1, seconds) * 1000
          )
        }
      }
    }
  }

  watch(
    () => {
      if (options.enabled && !options.enabled()) return []
      return getBindings().map((binding, index) => ({
        key: binding.id || `binding-${index}`,
        binding,
        signature: JSON.stringify([binding.dataSource, binding.refreshInterval])
      }))
    },
    (next) => {
      const nextKeys = new Set(next.map((item) => item.key))
      for (const [key, entry] of entries) {
        if (!nextKeys.has(key)) stop(key, entry)
      }
      for (const item of next) {
        const previous = entries.get(item.key)
        if (previous?.signature === item.signature) {
          previous.binding = item.binding
          continue
        }
        if (previous) stop(item.key, previous)
        const entry: SourceEntry = {
          binding: item.binding,
          signature: item.signature,
          requestId: 0
        }
        entries.set(item.key, entry)
        if (item.binding.dataSource?.type === 'api')
          void refreshEntry(item.key, entry)
      }
    },
    { immediate: true }
  )

  function refreshBinding(binding: ScreenDataBinding) {
    const item = [...entries].find(
      ([key, entry]) => entry.binding === binding || key === binding.id
    )
    return item ? refreshEntry(...item) : Promise.resolve()
  }

  function refreshAll() {
    return Promise.all(
      [...entries].map(([key, entry]) => refreshEntry(key, entry))
    )
  }

  onBeforeUnmount(() => {
    disposed = true
    for (const [key, entry] of entries) stop(key, entry)
  })

  return { refreshAll, refreshBinding, errors, loading }
}
