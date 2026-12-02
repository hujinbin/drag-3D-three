<template>
  <div v-if="modelValue" class="i3d-mask" @click.self="close">
    <div class="i3d-dialog">
      <header class="i3d-head">
        <h2>图片转 3D 模型</h2>
        <button class="i3d-close" aria-label="关闭" @click="close">×</button>
      </header>
      <p class="i3d-hint">
        上传单张图片，使用 Tripo / Meshy 免费额度生成可 3D 打印的模型。
      </p>

      <label class="i3d-uploader" :class="{ disabled: busy }">
        <input
          ref="fileInput"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          :disabled="busy"
          @change="onFileChange"
        />
        <img v-if="previewUrl" :src="previewUrl" alt="待生成图片" />
        <span v-else class="i3d-placeholder">点击选择图片</span>
      </label>

      <button class="i3d-primary i3d-start" :disabled="!file || busy" @click="start">
        {{ busy ? '生成中…' : '开始生成' }}
      </button>

      <p v-if="error" class="i3d-error">{{ error }}</p>

      <section v-if="task" class="i3d-task">
        <div class="i3d-task-head">
          <span>{{ providerName }}</span>
          <span :class="['i3d-status', task.status]">{{ statusText }}</span>
        </div>
        <div class="i3d-progress"><i :style="{ width: `${progress}%` }" /></div>
        <div class="i3d-meta">生成进度 {{ progress }}%</div>
        <img
          v-if="task.previewUrl"
          class="i3d-preview"
          :src="task.previewUrl"
          alt="生成预览"
        />
        <p v-if="task.error" class="i3d-error">{{ task.error }}</p>
        <p v-if="autoImported" class="i3d-ok">已自动导入 3D 场景</p>

        <div v-if="task.status === 'succeeded'" class="i3d-actions">
          <button
            class="i3d-primary"
            :disabled="!task.modelUrl"
            @click="importModel"
          >
            {{ task.modelUrl ? (autoImported ? '重新导入场景' : '导入 3D 场景') : '正在准备模型…' }}
          </button>
          <button :disabled="!!downloading" @click="download('stl')">
            {{ downloading === 'stl' ? '准备中…' : '下载 STL' }}
          </button>
          <button :disabled="!!downloading" @click="download('obj')">
            {{ downloading === 'obj' ? '准备中…' : '下载 OBJ' }}
          </button>
          <button :disabled="!!downloading" @click="download('glb')">
            {{ downloading === 'glb' ? '准备中…' : '下载 GLB' }}
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { ImageTo3dFormat, ImageTo3dTask } from '../stores/imageTo3d'
import { useImageTo3dStore } from '../stores/imageTo3d'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'import', payload: { name: string; url: string }): void
}>()

const store = useImageTo3dStore()
const fileInput = ref<HTMLInputElement | null>(null)
const file = ref<File | null>(null)
const previewUrl = ref('')
const task = ref<ImageTo3dTask | null>(null)
const busy = ref(false)
const downloading = ref<ImageTo3dFormat | ''>('')
const error = ref('')
const autoImported = ref(false)
let pollTimer: number | undefined
let mirrorAttempts = 0

const progress = computed(() =>
  Math.max(0, Math.min(100, Number(task.value?.progress) || 0))
)
const providerName = computed(() =>
  task.value?.provider === 'meshy' ? 'Meshy' : 'Tripo'
)
const statusText = computed(
  () =>
    ({
      queued: '排队中',
      processing: '生成中',
      succeeded: '已完成',
      failed: '生成失败'
    } as Record<string, string>)[task.value?.status || ''] || '处理中'
)

function stopPolling() {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = undefined
  }
}

function reset() {
  stopPolling()
  file.value = null
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
  task.value = null
  busy.value = false
  downloading.value = ''
  error.value = ''
  mirrorAttempts = 0
  autoImported.value = false
  if (fileInput.value) fileInput.value.value = ''
}

function close() {
  emit('update:modelValue', false)
}

watch(
  () => props.modelValue,
  visible => {
    if (!visible) reset()
  }
)

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const picked = input.files?.[0]
  if (!picked) return
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  file.value = picked
  previewUrl.value = URL.createObjectURL(picked)
  error.value = ''
}

async function start() {
  if (!file.value || busy.value) return
  busy.value = true
  error.value = ''
  task.value = null
  mirrorAttempts = 0
  autoImported.value = false
  try {
    task.value = await store.createTask(file.value)
    schedulePoll()
  } catch (err: any) {
    error.value = err?.message || '创建任务失败'
  } finally {
    busy.value = false
  }
}

function schedulePoll() {
  stopPolling()
  pollTimer = window.setTimeout(async () => {
    const current = task.value
    if (!current || ['succeeded', 'failed'].includes(current.status)) return
    try {
      const next = await store.fetchTask(current.id)
      task.value = next
      if (next.status === 'failed') {
        error.value = next.error || '生成失败'
        return
      }
      if (next.status === 'succeeded') {
        // GLB 需要镜像到本站 CDN 后才能被 Three.js 直接加载。
        if (!next.modelUrl && mirrorAttempts < 15) {
          mirrorAttempts += 1
          schedulePoll()
          return
        }
        // 生成完成后自动导入一次场景，仍保留手动重新导入与下载入口。
        if (next.modelUrl && !autoImported.value) {
          autoImported.value = true
          emit('import', { name: next.name, url: next.modelUrl })
        }
        return
      }
    } catch {
      // 网络波动时继续轮询
    }
    schedulePoll()
  }, 4000)
}

async function download(format: ImageTo3dFormat) {
  if (!task.value || downloading.value) return
  downloading.value = format
  error.value = ''
  try {
    await store.download(task.value.id, format, task.value)
  } catch (err: any) {
    error.value = err?.message || '下载失败'
  } finally {
    downloading.value = ''
  }
}

function importModel() {
  const current = task.value
  if (!current?.modelUrl) return
  emit('import', { name: current.name, url: current.modelUrl })
  close()
}

onBeforeUnmount(stopPolling)
</script>

<style scoped>
.i3d-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  background: rgba(9, 22, 35, 0.55);
  padding: 20px;
}
.i3d-dialog {
  width: min(460px, 100%);
  max-height: 90vh;
  overflow-y: auto;
  padding: 20px;
  border-radius: 14px;
  background: #fff;
  color: #203a52;
  box-shadow: 0 20px 60px rgba(6, 20, 34, 0.35);
  font-size: 13px;
}
.i3d-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.i3d-head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}
.i3d-close {
  border: 0;
  background: none;
  font-size: 24px;
  line-height: 1;
  color: #72869a;
}
.i3d-hint {
  margin: 0 0 14px;
  color: #6f869a;
  line-height: 1.7;
}
.i3d-uploader {
  position: relative;
  display: grid;
  place-items: center;
  height: 220px;
  border: 1px dashed #b9d3ef;
  border-radius: 12px;
  background: #f7fbff;
  overflow: hidden;
  cursor: pointer;
}
.i3d-uploader.disabled {
  cursor: wait;
  opacity: 0.7;
}
.i3d-uploader input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}
.i3d-uploader img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.i3d-placeholder {
  color: #7aa7d8;
}
.i3d-primary {
  background: #0869ed;
  color: #fff;
  border-color: #0869ed;
}
.i3d-start {
  width: 100%;
  margin-top: 14px;
}
.i3d-dialog button {
  border: 1px solid #c5d6e3;
  border-radius: 8px;
  padding: 8px 12px;
  background: #fff;
  color: #24547b;
  cursor: pointer;
}
.i3d-dialog button:disabled {
  opacity: 0.55;
  cursor: wait;
}
.i3d-error {
  margin: 10px 0 0;
  color: #c04444;
  line-height: 1.6;
}
.i3d-ok {
  margin: 8px 0 0;
  color: #1e9e63;
  font-size: 12px;
}
.i3d-task {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid #e6eef6;
}
.i3d-task-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.i3d-status {
  padding: 2px 10px;
  border-radius: 20px;
  background: #eef4fb;
  color: #5b93d8;
  font-size: 11px;
}
.i3d-status.succeeded {
  background: #e8f8ef;
  color: #1e9e63;
}
.i3d-status.failed {
  background: #fdeeee;
  color: #e74c3c;
}
.i3d-progress {
  height: 8px;
  border-radius: 6px;
  background: #edf2f8;
  overflow: hidden;
}
.i3d-progress i {
  display: block;
  height: 100%;
  border-radius: 6px;
  background: linear-gradient(90deg, #4a90d9, #6fb1f2);
  transition: width 0.4s ease;
}
.i3d-meta {
  margin-top: 6px;
  color: #8496a7;
  font-size: 11px;
}
.i3d-preview {
  width: 100%;
  height: 200px;
  margin-top: 12px;
  object-fit: contain;
  border-radius: 10px;
  background: #f5f7fa;
}
.i3d-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 16px;
}
.i3d-actions .i3d-primary {
  grid-column: span 2;
}
</style>
