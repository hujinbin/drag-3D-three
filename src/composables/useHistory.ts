import { computed, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'

/**
 * 编辑历史（撤销 / 重做）
 *
 * 两种方式：
 * 1. 手动：在修改状态前调用 commit() 记录快照；
 * 2. 自动：调用 track() 深度监听状态变化，自动记录变更前快照（适合 v-model 直接改动的场景）。
 */
export function useHistory<T>(state: Ref<T>, options?: { limit?: number }) {
  const limit = options?.limit ?? 50
  const past = ref<string[]>([])
  const future = ref<string[]>([])

  // 撤销/重做自身引发的状态变化不再记录
  let muted = false
  let lastSnapshot = JSON.stringify(state.value ?? null)

  const snapshot = () => JSON.stringify(state.value ?? null)

  function pushPast(value: string) {
    if (past.value.length && past.value[past.value.length - 1] === value) return
    past.value.push(value)
    if (past.value.length > limit) past.value.shift()
    future.value = []
  }

  /** 记录当前状态，应在修改之前调用 */
  function commit() {
    if (muted) return
    pushPast(snapshot())
    lastSnapshot = snapshot()
  }

  /** 深度监听状态变化，自动记录变更前快照 */
  function track() {
    lastSnapshot = snapshot()
    watch(
      state,
      () => {
        const next = snapshot()
        if (muted) {
          lastSnapshot = next
          return
        }
        if (next === lastSnapshot) return
        pushPast(lastSnapshot)
        lastSnapshot = next
      },
      { deep: true, flush: 'sync' }
    )
  }

  /** 撤销：回到上一个快照 */
  function undo(): boolean {
    const previous = past.value.pop()
    if (previous === undefined) return false
    muted = true
    future.value.push(snapshot())
    state.value = JSON.parse(previous)
    lastSnapshot = previous
    muted = false
    return true
  }

  /** 重做：前进到下一个快照 */
  function redo(): boolean {
    const next = future.value.pop()
    if (next === undefined) return false
    muted = true
    past.value.push(snapshot())
    state.value = JSON.parse(next)
    lastSnapshot = next
    muted = false
    return true
  }

  /** 清空历史（加载新数据后调用） */
  function reset() {
    past.value = []
    future.value = []
    lastSnapshot = snapshot()
  }

  /** 接口刷新只更新显示数据，避免把轮询结果加入用户编辑历史。 */
  function withoutRecording(action: () => void) {
    const previous = muted
    muted = true
    try {
      action()
      lastSnapshot = snapshot()
    } finally {
      muted = previous
    }
  }

  const canUndo = computed(() => past.value.length > 0)
  const canRedo = computed(() => future.value.length > 0)

  return { commit, track, undo, redo, reset, withoutRecording, canUndo, canRedo }
}

/**
 * 绑定撤销 / 重做快捷键：Ctrl(Cmd)+Z 撤销，Ctrl(Cmd)+Shift+Z 重做。
 * 在输入框内不拦截，避免影响文本编辑。
 */
export function useHistoryShortcuts(undo: () => void, redo: () => void) {
  const handler = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null
    const tag = target?.tagName || ''
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return
    if (!(event.ctrlKey || event.metaKey)) return

    const key = event.key.toLowerCase()
    if (key === 'z' && !event.shiftKey) {
      event.preventDefault()
      undo()
    } else if ((key === 'z' && event.shiftKey) || key === 'y') {
      event.preventDefault()
      redo()
    }
  }

  onMounted(() => window.addEventListener('keydown', handler))
  onUnmounted(() => window.removeEventListener('keydown', handler))
}
