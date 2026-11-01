<template>
  <div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50" @click.self="$emit('close')">
    <div class="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl w-[420px] max-w-[92vw] p-6">
      <div class="flex items-center justify-between mb-5">
        <h3 class="text-lg font-bold text-white">画布设置</h3>
        <button @click="$emit('close')" class="text-gray-400 hover:text-white p-1">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="space-y-4">
        <!-- 画布尺寸 -->
        <div>
          <label class="block text-sm font-medium text-gray-400 mb-2">画布尺寸（px）</label>
          <div class="flex items-center gap-2">
            <input v-model.number="draft.width" type="number" min="320" max="7680" step="10"
              class="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
            <span class="text-gray-500">×</span>
            <input v-model.number="draft.height" type="number" min="240" max="4320" step="10"
              class="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div class="flex gap-2 mt-2">
            <button v-for="preset in sizePresets" :key="preset.label" @click="applyPreset(preset)"
              class="px-2 py-1 text-xs rounded border border-gray-600 text-gray-300 hover:text-white hover:border-gray-500 transition-colors">
              {{ preset.label }}
            </button>
          </div>
        </div>

        <!-- 适配模式 -->
        <div>
          <label class="block text-sm font-medium text-gray-400 mb-1">适配模式</label>
          <select v-model="draft.fitMode"
            class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500">
            <option value="contain">等比缩放（contain）</option>
            <option value="fill">拉伸铺满（fill）</option>
            <option value="none">原始尺寸（none）</option>
          </select>
        </div>

        <!-- 背景色 -->
        <div>
          <label class="block text-sm font-medium text-gray-400 mb-1">背景色</label>
          <div class="flex items-center gap-2">
            <input v-model="draft.backgroundColor" type="color" class="w-10 h-10 rounded cursor-pointer border-0 bg-transparent" />
            <input v-model="draft.backgroundColor" type="text"
              class="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
          </div>
        </div>

        <!-- 背景图 -->
        <div>
          <label class="block text-sm font-medium text-gray-400 mb-1">背景图</label>
          <div class="flex items-center gap-2">
            <input v-model="draft.backgroundImage" type="text" placeholder="图片地址，或上传本地图片"
              class="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
            <button @click="pickBackground" :disabled="uploading"
              class="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm transition-colors">
              {{ uploading ? '上传中' : '上传' }}
            </button>
            <button v-if="draft.backgroundImage" @click="draft.backgroundImage = ''"
              class="px-2 py-2 border border-gray-600 rounded-lg text-gray-300 hover:text-white transition-colors text-sm">
              清除
            </button>
          </div>
          <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onBackgroundPicked" />
          <p v-if="uploadError" class="text-xs text-red-400 mt-1">{{ uploadError }}</p>
          <div v-if="draft.backgroundImage" class="mt-2 h-20 rounded-lg border border-gray-700 bg-gray-900 bg-center bg-no-repeat bg-contain"
            :style="{ backgroundImage: `url(${draft.backgroundImage})` }" />
        </div>

        <!-- 网格 -->
        <div>
          <label class="block text-sm font-medium text-gray-400 mb-1">编辑网格大小（px）</label>
          <input v-model.number="draft.gridSize" type="number" min="0" max="100" step="1"
            class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
        </div>
      </div>

      <div class="mt-6 flex gap-3">
        <button @click="applyConfig"
          class="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition-colors">
          应用
        </button>
        <button @click="$emit('close')"
          class="px-4 py-2 border border-gray-600 rounded-lg text-gray-300 hover:text-white hover:border-gray-500 transition-colors">
          取消
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'
import { useCasesStore, createDefaultCanvas, type CanvasConfig } from '../stores/cases'

const props = defineProps<{
  /** 当前画布配置 */
  config?: CanvasConfig
  /** 背景色默认值（3D 与 2D 默认色不同） */
  defaultBackgroundColor?: string
}>()

const emits = defineEmits<{
  (event: 'close'): void
  (event: 'save', config: CanvasConfig): void
}>()

const casesStore = useCasesStore()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const uploadError = ref('')

const sizePresets = [
  { label: '1920×1080', width: 1920, height: 1080 },
  { label: '2560×1440', width: 2560, height: 1440 },
  { label: '3840×2160', width: 3840, height: 2160 },
  { label: '1080×1920', width: 1080, height: 1920 },
]

const draft = ref<CanvasConfig>({ ...createDefaultCanvas(), ...(props.config || {}) })

watch(() => props.config, (next) => {
  draft.value = { ...createDefaultCanvas(), ...(next || {}) }
  if (props.defaultBackgroundColor && !next?.backgroundColor) {
    draft.value.backgroundColor = props.defaultBackgroundColor
  }
}, { deep: true, immediate: true })

function applyPreset(preset: { width: number; height: number }) {
  draft.value.width = preset.width
  draft.value.height = preset.height
}

function pickBackground() {
  fileInput.value?.click()
}

async function onBackgroundPicked(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  uploadError.value = ''
  try {
    const asset = await casesStore.uploadAsset(file, 'background', file.name)
    draft.value.backgroundImage = asset.url
  } catch (err: any) {
    uploadError.value = err?.message || '背景图上传失败'
  } finally {
    uploading.value = false
    if (input) input.value = ''
  }
}

function applyConfig() {
  const config: CanvasConfig = {
    width: Number(draft.value.width) || 1920,
    height: Number(draft.value.height) || 1080,
    backgroundColor: draft.value.backgroundColor || '#0f172a',
    backgroundImage: draft.value.backgroundImage || '',
    fitMode: draft.value.fitMode || 'contain',
    gridSize: Number(draft.value.gridSize) || 0,
  }
  emits('save', config)
  emits('close')
}
</script>
