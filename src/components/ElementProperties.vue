<template>
  <div class="w-80 bg-white p-4 shadow-lg h-full overflow-y-auto">
    <h3 class="text-lg font-semibold mb-4">元素属性</h3>

    <div v-if="!element" class="text-gray-500 italic">
      请选择一个元素以编辑其属性
    </div>

    <div v-else class="space-y-4">
      <!-- 基本信息 -->
      <div class="space-y-2">
        <label class="block text-sm font-medium text-gray-700">名称</label>
        <input
          type="text"
          v-model="localElement.name"
          class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        >
      </div>

      <!-- 位置控制 -->
      <div class="space-y-2">
        <h4 class="text-sm font-medium text-gray-700">位置</h4>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="block text-xs text-gray-500">X</label>
            <input
              type="number"
              v-model.number="localElement.position.x"
              step="0.1"
              class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
            >
          </div>
          <div>
            <label class="block text-xs text-gray-500">Y</label>
            <input
              type="number"
              v-model.number="localElement.position.y"
              step="0.1"
              class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
            >
          </div>
          <div>
            <label class="block text-xs text-gray-500">Z</label>
            <input
              type="number"
              v-model.number="localElement.position.z"
              step="0.1"
              class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
            >
          </div>
        </div>
      </div>

      <!-- 尺寸控制 - 根据形状动态显示 -->
      <div class="space-y-2">
        <h4 class="text-sm font-medium text-gray-700">尺寸</h4>

        <!-- 立方体: 宽/高/深 -->
        <template v-if="element.type === 'cube'">
          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="block text-xs text-gray-500">宽度</label>
              <input type="number" v-model.number="localElement.size.width" min="0.1" step="0.1" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
            <div>
              <label class="block text-xs text-gray-500">高度</label>
              <input type="number" v-model.number="localElement.size.height" min="0.1" step="0.1" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
            <div>
              <label class="block text-xs text-gray-500">深度</label>
              <input type="number" v-model.number="localElement.size.depth" min="0.1" step="0.1" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
          </div>
        </template>

        <!-- 球体: 半径 -->
        <div v-if="element.type === 'sphere'" class="space-y-1">
          <label class="block text-xs text-gray-500">半径</label>
          <input type="number" v-model.number="localElement.size.radius" min="0.1" step="0.1" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
        </div>

        <!-- 圆柱体: 高度 + 半径 -->
        <template v-if="element.type === 'cylinder'">
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="block text-xs text-gray-500">高度</label>
              <input type="number" v-model.number="localElement.size.height" min="0.1" step="0.1" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
            <div>
              <label class="block text-xs text-gray-500">半径</label>
              <input type="number" v-model.number="localElement.size.radius" min="0.1" step="0.1" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
          </div>
        </template>

        <!-- 金字塔: 高度 + 半径 -->
        <template v-if="element.type === 'pyramid'">
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="block text-xs text-gray-500">高度</label>
              <input type="number" v-model.number="localElement.size.height" min="0.1" step="0.1" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
            <div>
              <label class="block text-xs text-gray-500">半径</label>
              <input type="number" v-model.number="localElement.size.radius" min="0.1" step="0.1" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
          </div>
        </template>

        <!-- 自定义模型: 宽/高/深 -->
        <template v-if="element.type === 'custom'">
          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="block text-xs text-gray-500">宽度</label>
              <input type="number" v-model.number="localElement.size.width" min="0.1" step="0.5" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
            <div>
              <label class="block text-xs text-gray-500">高度</label>
              <input type="number" v-model.number="localElement.size.height" min="0.1" step="0.5" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
            <div>
              <label class="block text-xs text-gray-500">深度</label>
              <input type="number" v-model.number="localElement.size.depth" min="0.1" step="0.5" class="w-full px-2 py-1 text-sm border border-gray-300 rounded-md" />
            </div>
          </div>
        </template>
      </div>

      <!-- 颜色选择（非自定义模型时显示） -->
      <div v-if="element.type !== 'custom'" class="space-y-2">
        <label class="block text-sm font-medium text-gray-700">颜色</label>
        <div class="flex items-center">
          <input
            type="color"
            v-model="localElement.color"
            class="w-10 h-10 rounded border border-gray-300 cursor-pointer"
          >
          <input
            type="text"
            v-model="localElement.color"
            class="ml-2 flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
        </div>
      </div>

      <!-- 自定义模型上传 -->
      <div v-if="element.type === 'custom'" class="space-y-2">
        <label class="block text-sm font-medium text-gray-700">自定义模型</label>
        <div class="flex items-center gap-2">
          <button
            @click="pickModel"
            :disabled="uploading"
            class="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm rounded-md transition-colors"
          >
            {{ uploading ? '上传中...' : '上传模型' }}
          </button>
          <span class="text-xs text-gray-500">支持 glb / gltf，≤50MB</span>
        </div>
        <input ref="modelInput" type="file" accept=".glb,.gltf" class="hidden" @change="onModelPicked" />
        <input
          type="text"
          v-model="localElement.modelUrl"
          placeholder="模型地址 modelUrl"
          class="w-full px-2 py-1 text-xs border border-gray-300 rounded-md"
        />
        <p v-if="uploadError" class="text-xs text-red-500">{{ uploadError }}</p>
      </div>

      <!-- 数字标签 -->
      <div class="space-y-2">
        <label class="block text-sm font-medium text-gray-700">显示数字标签</label>
        <input
          type="text"
          v-model="localElement.number"
          class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="输入要显示的编号文字（可选）"
        >
      </div>

      <!-- 操作按钮 -->
      <div class="flex space-x-2 pt-4 border-t border-gray-200">
        <button
          @click="resetElement"
          class="flex-1 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
        >
          重置
        </button>
        <button
          @click="deleteElement"
          class="flex-1 px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
        >
          删除
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { defineProps, defineEmits, reactive, ref, watch } from 'vue'
import { useCasesStore } from '../stores/cases'

interface Element {
  id: string
  name: string
  type: 'cube' | 'sphere' | 'cylinder' | 'pyramid' | 'custom'
  position: { x: number; y: number; z: number }
  size: { width: number; height: number; depth: number; radius: number }
  color: string
  number: string
  modelUrl?: string
}

const props = defineProps<{
  element: Element
}>()

const emits = defineEmits<{
  (event: 'update-element', element: Element): void
  (event: 'delete-element', elementId: string): void
}>()

// 自定义模型上传
const casesStore = useCasesStore()
const modelInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const uploadError = ref('')

function pickModel() {
  modelInput.value?.click()
}

async function onModelPicked(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  uploadError.value = ''
  try {
    const asset = await casesStore.uploadAsset(file, 'model', file.name)
    localElement.modelUrl = asset.url
  } catch (err: any) {
    uploadError.value = err?.message || '模型上传失败'
  } finally {
    uploading.value = false
    if (input) input.value = ''
  }
}

// 响应式副本用于双向绑定
const localElement = reactive<Element>({ ...props.element })

// 内容比较：避免父子双向 watch 互相触发形成死循环
const isSameContent = (a: any, b: any) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

watch(() => props.element, (newEl) => {
  if (isSameContent(localElement, newEl)) return
  Object.assign(localElement, newEl)
}, { deep: true })

watch(localElement, (updated) => {
  if (isSameContent(updated, props.element)) return
  emits('update-element', { ...updated } as Element)
}, { deep: true })

const resetElement = () => {
  Object.assign(localElement, props.element)
}

const deleteElement = () => {
  emits('delete-element', localElement.id)
}
</script>
