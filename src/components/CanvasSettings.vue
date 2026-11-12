<template>
  <div class="settings-overlay" @click.self="$emit('close')">
    <section
      class="settings-dialog"
      :class="{ 'scene-settings': showScene }"
      role="dialog"
      aria-modal="true"
      aria-labelledby="canvas-settings-title"
    >
      <header class="settings-header">
        <h2 id="canvas-settings-title">画布设置</h2>
        <button
          class="icon-button"
          aria-label="关闭画布设置"
          @click="$emit('close')"
        >
          ×
        </button>
      </header>
      <div class="settings-body" :class="{ 'scene-settings': showScene }">
        <div class="settings-column">
          <h3>基本信息</h3>
          <label class="field-label"
            >大屏标题
            <input
              v-model="draft.title"
              class="field"
              placeholder="输入大屏标题"
            />
          </label>
          <label class="field-label"
            >副标题
            <input
              v-model="draft.subtitle"
              class="field"
              placeholder="输入副标题"
            />
          </label>
          <label v-if="!showScene" class="field-label"
            >视觉主题
            <select v-model="draft.theme" class="field">
              <option value="">默认</option>
              <option value="government">政务蓝</option>
              <option value="hospital">医疗青绿</option>
              <option value="logistics">物流琥珀</option>
            </select>
          </label>
          <h3>尺寸与背景</h3>
          <div class="field-label">
            画布尺寸（px）
            <div class="field-row">
              <input
                v-model.number="draft.width"
                aria-label="画布宽度"
                type="number"
                min="320"
                max="7680"
                step="10"
                class="field"
              />
              <span>×</span>
              <input
                v-model.number="draft.height"
                aria-label="画布高度"
                type="number"
                min="240"
                max="4320"
                step="10"
                class="field"
              />
            </div>
            <div class="preset-row">
              <button
                v-for="preset in sizePresets"
                :key="preset.label"
                class="secondary-button small-button"
                @click="applyPreset(preset)"
              >
                {{ preset.label }}
              </button>
            </div>
          </div>
          <label class="field-label"
            >适配模式
            <select v-model="draft.fitMode" class="field">
              <option value="contain">等比缩放</option>
              <option value="fill">拉伸铺满</option>
              <option value="none">原始尺寸</option>
            </select>
          </label>
          <div class="field-label">
            背景色
            <div class="field-row">
              <input
                v-model="draft.backgroundColor"
                aria-label="背景色选择器"
                type="color"
                class="color-input"
              />
              <input
                v-model="draft.backgroundColor"
                aria-label="背景色"
                class="field"
              />
            </div>
          </div>
          <div class="field-label">
            背景图
            <div class="field-row">
              <input
                v-model="draft.backgroundImage"
                aria-label="背景图地址"
                class="field"
                placeholder="图片地址，或上传本地图片"
              />
              <button
                class="secondary-button"
                :disabled="uploading"
                @click="fileInput?.click()"
              >
                {{ uploading ? '上传中' : '上传' }}
              </button>
              <button
                v-if="draft.backgroundImage"
                class="secondary-button"
                @click="draft.backgroundImage = ''"
              >
                清除
              </button>
            </div>
            <input
              ref="fileInput"
              type="file"
              accept="image/*"
              class="hidden"
              @change="onBackgroundPicked"
            />
            <p v-if="uploadError" class="error-message">{{ uploadError }}</p>
            <div
              v-if="draft.backgroundImage"
              class="background-preview"
              :style="{
                backgroundImage: `url(${JSON.stringify(draft.backgroundImage)})`,
              }"
            ></div>
          </div>
          <label class="field-label"
            >编辑网格大小（px）
            <input
              v-model.number="draft.gridSize"
              class="field"
              type="number"
              min="0"
              max="100"
              step="1"
            />
          </label>
          <template v-if="showScene">
            <h3>3D 场景</h3>
            <label class="field-label"
              >场景背景色
              <input
                v-model="sceneDraft.backgroundColor"
                class="field"
                placeholder="留空时跟随画布背景色"
              />
            </label>
            <div class="field-row">
              <label class="field-label"
                >环境光强度
                <input
                  v-model.number="sceneDraft.ambientIntensity"
                  class="field"
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                />
              </label>
              <label class="field-label"
                >方向光强度
                <input
                  v-model.number="sceneDraft.directionalIntensity"
                  class="field"
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                />
              </label>
            </div>
            <div class="field-label">
              相机位置
              <div class="field-row">
                <label v-for="axis in axes" :key="axis" class="field-label"
                  >{{ axis.toUpperCase() }}
                  <input
                    v-model.number="sceneDraft.cameraPosition[axis]"
                    class="field"
                    type="number"
                    step="1"
                  />
                </label>
              </div>
            </div>
            <div class="field-label">
              相机目标
              <div class="field-row">
                <label v-for="axis in axes" :key="axis" class="field-label"
                  >{{ axis.toUpperCase() }}
                  <input
                    v-model.number="sceneDraft.target[axis]"
                    class="field"
                    type="number"
                    step="1"
                  />
                </label>
              </div>
            </div>
            <div class="field-row">
              <label class="checkbox-label"
                ><input
                  v-model="sceneDraft.autoRotate"
                  type="checkbox"
                />自动旋转</label
              >
              <label class="checkbox-label"
                ><input
                  v-model="sceneDraft.showGrid"
                  type="checkbox"
                />显示场景网格</label
              >
            </div>
          </template>
        </div>
        <div v-if="!showScene" class="settings-column">
          <div class="section-heading">
            <h3>顶部指标</h3>
            <button class="secondary-button small-button" @click="addMetric">
              添加指标
            </button>
          </div>
          <div v-if="!draft.metrics?.length" class="empty-metrics">
            暂无指标，可以添加指标或配置数据源。
          </div>
          <div
            v-for="(metric, index) in draft.metrics"
            :key="index"
            class="metric-editor"
          >
            <label class="field-label"
              >指标名称
              <input
                v-model="metric.label"
                class="field"
                @input="syncMetricStaticData"
              />
            </label>
            <div class="field-row">
              <label class="field-label"
                >数值<input
                  v-model="metric.value"
                  class="field"
                  @input="syncMetricStaticData"
              /></label>
              <label class="field-label"
                >单位<input
                  v-model="metric.unit"
                  class="field"
                  @input="syncMetricStaticData"
              /></label>
              <button
                class="remove-button"
                :aria-label="`删除指标${index + 1}`"
                @click="removeMetric(index)"
              >
                删除
              </button>
            </div>
          </div>
          <h3>指标数据源</h3>
          <p class="field-help">
            指标数据使用数组，每项包含 label、value，可选 unit。
          </p>
          <DataSourceEditor
            :model-value="metricsBinding"
            :validate="validateMetricData"
            @update:model-value="updateMetricsBinding"
            @refreshed="applyMetricData"
          />
          <p v-if="metricsError" class="error-message">{{ metricsError }}</p>
        </div>
      </div>
      <footer class="settings-footer">
        <p v-if="configError" class="error-message">{{ configError }}</p>
        <button class="secondary-button" @click="$emit('close')">取消</button>
        <button
          class="primary-button"
          :disabled="uploading"
          @click="applyConfig"
        >
          应用设置
        </button>
      </footer>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import {
  useCasesStore,
  createDefaultCanvas,
  type CanvasConfig,
  type SceneConfig,
  type ScreenDataBinding,
} from '../stores/cases'
import DataSourceEditor from './DataSourceEditor.vue'

const props = defineProps<{
  config?: CanvasConfig
  defaultBackgroundColor?: string
  showScene?: boolean
}>()
const emits = defineEmits<{
  (event: 'close'): void
  (event: 'save', config: CanvasConfig): void
}>()
const casesStore = useCasesStore()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const uploadError = ref('')
const configError = ref('')
const metricsError = ref('')
const draft = ref<CanvasConfig>(createDefaultCanvas())
const axes = ['x', 'y', 'z'] as const
const sceneDraft = computed(() => draft.value.scene as Required<SceneConfig>)
const sizePresets = [
  { label: '1920×1080', width: 1920, height: 1080 },
  { label: '2560×1440', width: 2560, height: 1440 },
  { label: '3840×2160', width: 3840, height: 2160 },
  { label: '1080×1920', width: 1080, height: 1920 },
]

watch(
  () => props.config,
  (next) => {
    // 深拷贝嵌套指标和数据源，取消设置时保留外部画布配置。
    draft.value = {
      ...createDefaultCanvas(),
      ...JSON.parse(JSON.stringify(next || {})),
    }
    draft.value.theme ||= ''
    if (props.defaultBackgroundColor && !next?.backgroundColor) {
      draft.value.backgroundColor = props.defaultBackgroundColor
    }
    if (props.showScene) {
      const scene = draft.value.scene || {}
      draft.value.scene = {
        backgroundColor: '',
        ambientIntensity: 0.6,
        directionalIntensity: 0.8,
        autoRotate: false,
        showGrid: true,
        ...scene,
        cameraPosition: { x: 50, y: 40, z: 50, ...scene.cameraPosition },
        target: { x: 0, y: 0, z: 0, ...scene.target },
      }
    }
  },
  { immediate: true },
)

const metricsBinding = computed<ScreenDataBinding>(() => ({
  id: 'canvas-metrics',
  data: draft.value.metrics || [],
  dataSource: draft.value.metricsDataSource || {
    type: 'static',
    staticData: draft.value.metrics || [],
  },
  refreshInterval: draft.value.metricsRefreshInterval || 0,
}))

function applyMetricData(data: unknown) {
  try {
    validateMetricData(data)
  } catch (error: any) {
    metricsError.value = error.message
    return false
  }
  draft.value.metrics = (data as NonNullable<CanvasConfig['metrics']>).map(
    (metric) => ({
      label: metric.label,
      value: String(metric.value),
      unit: typeof metric.unit === 'string' ? metric.unit : '',
    }),
  )
  metricsError.value = ''
  return true
}

function validateMetricData(data: unknown) {
  if (
    !Array.isArray(data) ||
    data.some(
      (metric) =>
        !metric ||
        typeof metric.label !== 'string' ||
        !['string', 'number'].includes(typeof metric.value),
    )
  ) {
    throw new Error('指标数据需要是包含 label 和 value 的数组')
  }
}

function updateMetricsBinding(binding: ScreenDataBinding) {
  if (!applyMetricData(binding.data)) return
  draft.value.metricsDataSource = JSON.parse(
    JSON.stringify(
      binding.dataSource || { type: 'static', staticData: draft.value.metrics },
    ),
  )
  draft.value.metricsRefreshInterval = binding.refreshInterval || 0
}

function syncMetricStaticData() {
  if (draft.value.metricsDataSource?.type === 'api') return
  draft.value.metricsDataSource = {
    type: 'static',
    staticData: JSON.parse(JSON.stringify(draft.value.metrics || [])),
  }
}

function addMetric() {
  draft.value.metrics ||= []
  draft.value.metrics.push({ label: '新增指标', value: '', unit: '' })
  syncMetricStaticData()
}

function removeMetric(index: number) {
  draft.value.metrics?.splice(index, 1)
  syncMetricStaticData()
}

function applyPreset(preset: { width: number; height: number }) {
  draft.value.width = preset.width
  draft.value.height = preset.height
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
  } catch (error) {
    console.error('背景图上传失败', error)
    uploadError.value = '背景图上传失败，请重试'
  } finally {
    uploading.value = false
    input.value = ''
  }
}

function applyConfig() {
  const width = Number(draft.value.width)
  const height = Number(draft.value.height)
  const gridSize = Number(draft.value.gridSize)
  if (
    !Number.isFinite(width) ||
    width < 320 ||
    width > 7680 ||
    !Number.isFinite(height) ||
    height < 240 ||
    height > 4320
  ) {
    configError.value = '宽度范围为320至7680，高度范围为240至4320'
    return
  }
  if (!Number.isFinite(gridSize) || gridSize < 0 || gridSize > 100) {
    configError.value = '网格大小范围为0至100'
    return
  }
  if (metricsError.value) return
  if (props.showScene) {
    const scene = sceneDraft.value
    const coordinates = [
      ...Object.values(scene.cameraPosition),
      ...Object.values(scene.target),
    ]
    if (coordinates.some((value) => !Number.isFinite(Number(value)))) {
      configError.value = '相机位置和目标需要填写有效数值'
      return
    }
    if (
      ![scene.ambientIntensity, scene.directionalIntensity].every(
        (value) => Number.isFinite(Number(value)) && value >= 0 && value <= 10,
      )
    ) {
      configError.value = '光照强度范围为0至10'
      return
    }
  }
  const config = JSON.parse(JSON.stringify(draft.value)) as CanvasConfig
  Object.assign(config, { width, height, gridSize })
  config.backgroundColor ||= props.defaultBackgroundColor || '#0f172a'
  config.backgroundImage ||= ''
  config.fitMode ||= 'contain'
  if (config.metricsDataSource?.type === 'static') {
    config.metricsDataSource.staticData = JSON.parse(
      JSON.stringify(config.metrics || []),
    )
  }
  emits('save', config)
  emits('close')
}
</script>

<style scoped>
.settings-column :deep(.data-source-editor) {
  color: #d1d5db;
}
.settings-column :deep(.data-source-editor .help) {
  color: #94a3b8;
}
.settings-column :deep(.data-source-editor input),
.settings-column :deep(.data-source-editor select),
.settings-column :deep(.data-source-editor textarea) {
  background: #374151;
  color: #f9fafb;
  border-color: #4b5563;
}
.settings-column :deep(.data-source-editor button:not(.primary)) {
  color: #dbeafe;
  border-color: #4b5563;
}
.settings-column :deep(.data-source-editor pre) {
  color: #d1d5db;
  background: #111827;
}
.settings-overlay {
  position: fixed;
  inset: 0;
  background: #0009;
  display: grid;
  place-items: center;
  z-index: 70;
  padding: 24px;
}
.settings-dialog {
  width: 860px;
  max-width: 100%;
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  border: 1px solid #374151;
  border-radius: 12px;
  background: #1f2937;
  color: #e5e7eb;
  box-shadow: 0 24px 80px #0008;
}
.settings-dialog.scene-settings {
  width: 520px;
}
.settings-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 24px;
  border-bottom: 1px solid #374151;
}
.settings-header h2 {
  font-size: 18px;
  font-weight: 600;
}
.icon-button {
  color: #9ca3af;
  font-size: 26px;
  line-height: 1;
  padding: 4px;
}
.settings-body {
  overflow-y: auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 28px;
  padding: 24px;
  min-height: 0;
}
.settings-body.scene-settings {
  grid-template-columns: 1fr;
}
.settings-column {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.settings-column h3 {
  font-size: 14px;
  font-weight: 600;
  color: #e5e7eb;
}
.field-label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
  color: #9ca3af;
  flex: 1;
  min-width: 0;
}
.field {
  width: 100%;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid #4b5563;
  border-radius: 6px;
  background: #374151;
  color: #f9fafb;
  font-size: 13px;
  outline: none;
}
.field:focus {
  border-color: #818cf8;
}
.field-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.preset-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.secondary-button,
.primary-button {
  border: 1px solid #4b5563;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 12px;
  white-space: nowrap;
}
.secondary-button:hover {
  background: #374151;
}
.primary-button {
  background: #4f46e5;
  border-color: #4f46e5;
  color: white;
}
.primary-button:disabled,
.secondary-button:disabled {
  opacity: 0.5;
}
.small-button {
  padding: 5px 7px;
  font-size: 10px;
}
.color-input {
  width: 36px;
  height: 36px;
  background: transparent;
  padding: 0;
  border: 0;
}
.background-preview {
  height: 80px;
  border: 1px solid #374151;
  background-size: contain;
  background-position: center;
  background-repeat: no-repeat;
  background-color: #111827;
  border-radius: 6px;
}
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.metric-editor {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  border: 1px solid #374151;
  background: #11182766;
  border-radius: 8px;
}
.remove-button {
  color: #fb7185;
  font-size: 11px;
  align-self: flex-end;
  padding-bottom: 8px;
}
.field-help,
.empty-metrics {
  color: #9ca3af;
  font-size: 11px;
  line-height: 1.7;
}
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #d1d5db;
  font-size: 12px;
}
.empty-metrics {
  padding: 18px 12px;
  border: 1px dashed #4b5563;
  border-radius: 6px;
}
.settings-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid #374151;
}
.settings-footer .error-message {
  margin-right: auto;
}
.error-message {
  color: #fda4af;
  font-size: 12px;
}
@media (max-width: 680px) {
  .settings-overlay {
    padding: 12px;
  }
  .settings-body {
    grid-template-columns: 1fr;
    padding: 18px;
    gap: 22px;
  }
}
</style>
