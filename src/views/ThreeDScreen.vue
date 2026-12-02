<template>
  <div class="three-editor">
    <header class="editor-toolbar">
      <router-link to="/select-screen?type=3d" class="back-link"
        >← 模板库</router-link
      >
      <input v-model="project.name" aria-label="大屏名称" class="case-name" />
      <span class="canvas-size"
        >{{ project.canvas.width }} × {{ project.canvas.height }}</span
      >
      <div class="toolbar-actions">
        <HistoryControls
          v-if="isEditMode"
          :can-undo="canUndo"
          :can-redo="canRedo"
          @undo="undo"
          @redo="redo"
        />
        <button @click="showCanvasSettings = true">基础配置</button>
        <button :disabled="loading" @click="refreshAll">刷新数据</button>
        <button @click="isEditMode = !isEditMode">
          {{ isEditMode ? '预览' : '编辑组件' }}
        </button>
        <button @click="resetCamera">重置视角</button>
        <button @click="toggleFullscreen">全屏</button>
        <button v-if="isEditMode" @click="showImageTo3d = true">
          图片转3D
        </button>
        <button class="primary" :disabled="saving || loading" @click="saveCase">
          {{ saving ? '保存中…' : '保存案例' }}
        </button>
        <router-link v-if="caseId" :to="`/case/${caseId}/view`"
          >查看作品 ↗</router-link
        >
      </div>
    </header>
    <div
      v-if="saveMessage || dataErrorCount"
      class="editor-status"
      role="status"
      :class="{ error: saveFailed || dataErrorCount }"
    >
      <span>{{ saveMessage }}</span
      ><span v-if="dataErrorCount"
        >{{ dataErrorCount }} 个组件数据加载失败，可在组件数据面板重试。</span
      >
    </div>
    <main class="editor-body">
      <aside v-if="isEditMode" class="entity-list">
        <div class="list-heading">
          <h2>3D 模型</h2>
          <button @click="addElement('cube')">＋</button>
        </div>
        <div class="add-row">
          <select v-model="newElementType" aria-label="新增模型类型">
            <option value="cube">立方体 / 楼栋</option>
            <option value="sphere">球体</option>
            <option value="cylinder">圆柱体</option>
            <option value="pyramid">棱锥</option>
            <option value="custom">自定义模型</option></select
          ><button @click="addElement(newElementType)">添加</button>
        </div>
        <button
          v-for="element in project.elements"
          :key="element.id"
          class="entity-row"
          :class="{
            selected: selectedKind === 'element' && selectedId === element.id
          }"
          @click="selectElement(element.id)"
        >
          <span>{{ element.name }}</span
          ><small>{{
            element.visible === false
              ? '已隐藏'
              : element.dataSource?.type === 'api'
                ? 'API'
                : '静态'
          }}</small>
        </button>
        <p v-if="project.elements.length === 0" class="empty-list">
          添加模型，或从模板开始。
        </p>
        <div class="list-heading"><h2>页面组件</h2></div>
        <div class="add-row">
          <select v-model="newComponentType" aria-label="新增组件类型">
            <option
              v-for="item in componentTypes"
              :key="item.type"
              :value="item.type"
            >
              {{ item.label }}
            </option></select
          ><button @click="addComponent">添加</button>
        </div>
        <button
          v-for="component in project.components"
          :key="component.id"
          class="entity-row"
          :class="{
            selected:
              selectedKind === 'component' && selectedId === component.id
          }"
          @click="selectComponent(component.id)"
        >
          <span>{{ component.name || component.title }}</span
          ><small>{{
            component.visible === false
              ? '已隐藏'
              : component.dataSource?.type === 'api'
                ? 'API'
                : '静态'
          }}</small>
        </button>
      </aside>
      <div ref="hostRef" class="workspace-host">
        <div class="scene-stage" :style="stageStyle">
          <div ref="frameRef" class="scene-frame" :style="frameStyle">
            <HospitalCampus
              v-if="isHospital"
              ref="hospitalRef"
              :elements="displayElements"
              :components="project.components"
              :title="project.canvas.title"
              :subtitle="project.canvas.subtitle"
              :scene="displayScene"
              :selected-element-id="activeElementId"
              :selected-component-id="
                selectedKind === 'component'
                  ? selectedId || undefined
                  : undefined
              "
              :edit-mode="isEditMode"
              @element-selected="selectElement"
              @component-selected="selectComponent"
            />
            <template v-else>
              <ThreeDWorkspace
                ref="workspaceRef"
                :elements="displayElements"
                :readonly="!isEditMode"
                :background-color="
                  project.canvas.scene?.backgroundColor ||
                  project.canvas.backgroundColor
                "
                :scene="displayScene"
                @element-selected="selectElement"
                @element-created="onElementCreated"
                @update-element="onElementUpdated"
              />
              <ScreenComponentOverlay
                :components="project.components"
                :elements="displayElements"
                :active-element-id="activeElementId"
                :edit-mode="isEditMode"
                :selected-id="selectedKind === 'component' ? selectedId : null"
                @element-selected="selectElement"
                @component-selected="selectComponent"
                @action="handleAction"
              />
            </template>
          </div>
        </div>
        <div v-if="loading" class="loading-cover">正在加载案例…</div>
      </div>
      <aside v-if="isEditMode" class="properties-panel">
        <template v-if="selectedEntity">
          <div class="properties-heading">
            <h2>{{ selectedKind === 'element' ? '模型属性' : '组件属性' }}</h2>
            <button aria-label="取消选择" @click="selectedId = null">×</button>
          </div>
          <label
            >名称<input v-model="selectedEntity.name" aria-label="组件名称"
          /></label>
          <label class="check-field"
            ><input
              v-model="selectedEntity.visible"
              type="checkbox"
              aria-label="显示组件"
            />显示组件</label
          >
          <template v-if="selectedElement">
            <label
              >模型类型<select
                v-model="selectedElement.type"
                aria-label="模型类型"
              >
                <option value="cube">立方体 / 楼栋</option>
                <option value="sphere">球体</option>
                <option value="cylinder">圆柱体</option>
                <option value="pyramid">棱锥</option>
                <option value="custom">自定义模型</option>
              </select></label
            >
            <fieldset>
              <legend>位置坐标</legend>
              <div class="triple-fields">
                <label v-for="axis in axes" :key="axis"
                  >{{ axis.toUpperCase()
                  }}<input
                    v-model.number="selectedElement.position[axis]"
                    :aria-label="`位置 ${axis.toUpperCase()}`"
                    type="number"
                    step="0.1"
                /></label>
              </div>
            </fieldset>
            <fieldset v-if="selectedElement.rotation">
              <legend>旋转角度（度）</legend>
              <div class="triple-fields">
                <label v-for="axis in axes" :key="axis"
                  >{{ axis.toUpperCase()
                  }}<input
                    v-model.number="selectedElement.rotation[axis]"
                    :aria-label="`旋转 ${axis.toUpperCase()}`"
                    type="number"
                    step="1"
                /></label>
              </div>
            </fieldset>
            <fieldset>
              <legend>模型尺寸</legend>
              <div class="triple-fields">
                <label v-for="dimension in dimensions" :key="dimension.key"
                  >{{ dimension.label
                  }}<input
                    v-model.number="selectedElement.size[dimension.key]"
                    :aria-label="`模型${dimension.label}`"
                    type="number"
                    min="0.1"
                    step="0.5"
                /></label>
              </div>
            </fieldset>
            <label
              >材质颜色
              <div class="color-fields">
                <input
                  v-model="selectedElement.color"
                  aria-label="材质颜色"
                  type="color"
                /><input
                  v-model="selectedElement.color"
                  aria-label="颜色值"
                /></div
            ></label>
            <label
              >编号标签<input
                v-model="selectedElement.number"
                aria-label="编号标签"
            /></label>
            <p
              v-if="selectedElement.dataSource?.type === 'api'"
              class="source-help"
            >
              API 数据中的 color、number、position、rotation、size、visible
              字段可驱动模型显示。
            </p>
            <template v-if="selectedElement.type === 'custom'"
              ><label
                >模型地址<input
                  v-model="selectedElement.modelUrl"
                  aria-label="模型地址"
                  placeholder="https://…/model.glb" /></label
              ><button :disabled="modelUploading" @click="modelInput?.click()">
                {{ modelUploading ? '上传中…' : '上传模型' }}</button
              ><input
                ref="modelInput"
                class="hidden-input"
                type="file"
                accept=".glb,.gltf"
                @change="uploadModel"
              />
              <p v-if="modelError" class="field-error">
                {{ modelError }}
              </p></template
            >
          </template>
          <template v-if="selectedComponent">
            <label
              >标题<input
                v-model="selectedComponent.title"
                aria-label="组件标题"
            /></label>
            <div class="paired-fields">
              <label
                >强调色<input
                  v-model="selectedComponent.config!.color"
                  aria-label="组件强调色"
                  type="color" /></label
              ><label
                >字号<input
                  v-model.number="selectedComponent.config!.fontSize"
                  aria-label="组件字号"
                  type="number"
                  min="10"
                  max="72"
              /></label>
            </div>
            <label
              >数值单位<input
                v-model="selectedComponent.config!.unit"
                aria-label="数值单位"
            /></label>
            <label v-if="selectedComponent.type === 'resource'"
              >数据绑定<select
                v-model="selectedComponent.config!.binding"
                aria-label="数据绑定"
              >
                <option value="">组件自身数据</option>
                <option value="selected-element">当前选中模型数据</option>
              </select></label
            >
            <fieldset v-if="selectedComponent.position">
              <legend>画布位置与尺寸（%）</legend>
              <div class="paired-fields">
                <label
                  v-for="dimension in componentDimensions"
                  :key="dimension.key"
                  >{{ dimension.label
                  }}<input
                    v-model.number="selectedComponent.position[dimension.key]"
                    :aria-label="`组件${dimension.label}`"
                    type="number"
                    :min="
                      dimension.key === 'width' || dimension.key === 'height'
                        ? 1
                        : 0
                    "
                    max="100"
                /></label>
              </div>
              <button @click="delete selectedComponent.position">
                恢复模板布局
              </button>
            </fieldset>
            <button v-else @click="enablePosition">自定义位置与尺寸</button>
            <details>
              <summary>高级展示配置</summary>
              <textarea
                v-model="configText"
                aria-label="展示配置 JSON"
                rows="8"
                spellcheck="false"
              ></textarea
              ><button @click="applyComponentConfig">应用展示配置</button>
              <p v-if="configError" class="field-error">{{ configError }}</p>
            </details>
          </template>
          <section
            v-if="
              scalarFields.length && selectedEntity.dataSource?.type !== 'api'
            "
            class="scalar-fields"
          >
            <h3>业务数据</h3>
            <label v-for="field in scalarFields" :key="field.key"
              >{{ field.label
              }}<input
                :value="field.value"
                :aria-label="`业务数据 ${field.key}`"
                :type="typeof field.value === 'number' ? 'number' : 'text'"
                @input="updateDataField(field.key, $event)"
            /></label>
          </section>
          <DataSourceEditor
            :key="selectedEntity.id"
            :model-value="selectedEntity"
            :validate="validateEntityData"
            @update:model-value="updateBinding"
          />
          <p
            v-if="sourceErrors[selectedEntity.id]"
            role="alert"
            class="field-error"
          >
            {{ sourceErrors[selectedEntity.id] }}
          </p>
          <button
            v-if="selectedEntity.dataSource?.type === 'api'"
            @click="refreshBinding(selectedEntity)"
          >
            立即刷新此组件
          </button>
          <div class="entity-actions">
            <button @click="duplicateEntity">复制</button
            ><button class="danger" @click="deleteEntity">删除</button>
          </div>
        </template>
        <div v-else class="inspector-empty">
          <h2>选择一个组件</h2>
          <p>从左侧列表或画布中选择模型、指标或卡片，编辑属性和数据源。</p>
          <button @click="showCanvasSettings = true">打开基础配置</button>
        </div>
      </aside>
    </main>
    <CanvasSettings
      v-if="showCanvasSettings"
      :config="canvasSettingsConfig"
      show-scene
      @close="showCanvasSettings = false"
      @save="onCanvasSaved"
    />
    <ImageTo3dDialog v-model="showImageTo3d" @import="importImageTo3dModel" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { createDefaultCanvas, useCasesStore } from '../stores/cases'
import type {
  CanvasConfig,
  ScreenComponent,
  ScreenDataBinding,
  ScreenElement
} from '../stores/cases'
import { useTemplatesStore } from '../stores/templates'
import ThreeDWorkspace from '../components/ThreeDWorkspace.vue'
import HospitalCampus from '../components/HospitalCampus.vue'
import ScreenComponentOverlay from '../components/ScreenComponentOverlay.vue'
import DataSourceEditor from '../components/DataSourceEditor.vue'
import CanvasSettings from '../components/CanvasSettings.vue'
import HistoryControls from '../components/HistoryControls.vue'
import ImageTo3dDialog from '../components/ImageTo3dDialog.vue'
import { useHistory, useHistoryShortcuts } from '../composables/useHistory'
import { useScreenDataSources } from '../composables/useScreenDataSources'
import { createHospitalComponents } from '../data/hospitalComponents'
import {
  componentTypes,
  createScreenComponent,
  normalizeScreenElement,
  resolveScreenElement,
  validateScreenBinding
} from '../data/screenComponents'
import { cloneData } from '../utils/screenDataSource'

interface ProjectState {
  name: string
  description: string
  elements: ScreenElement[]
  components: ScreenComponent[]
  canvas: CanvasConfig
}
const route = useRoute()
const router = useRouter()
const cases = useCasesStore()
const templates = useTemplatesStore()
const project = ref<ProjectState>({
  name: '未命名 3D 大屏',
  description: '',
  elements: [],
  components: [],
  canvas: createDefaultCanvas()
})
const {
  undo,
  redo,
  reset: resetHistory,
  track,
  canUndo,
  canRedo,
  withoutRecording
} = useHistory(project)
track()
useHistoryShortcuts(undo, redo)
const caseId = ref('')
const thumbnail = ref('')
const isEditMode = ref(true)
const loading = ref(false)
const ready = ref(false)
const saving = ref(false)
const saveMessage = ref('')
const saveFailed = ref(false)
const showCanvasSettings = ref(false)
const showImageTo3d = ref(false)
const selectedId = ref<string | null>(null)
const activeElementId = ref<string>()
const selectedKind = ref<'element' | 'component'>('element')
const newElementType = ref<ScreenElement['type']>('cube')
const newComponentType = ref<ScreenComponent['type']>('metric')
const workspaceRef = ref<InstanceType<typeof ThreeDWorkspace> | null>(null)
const hospitalRef = ref<InstanceType<typeof HospitalCampus> | null>(null)
const hostRef = ref<HTMLElement | null>(null)
const frameRef = ref<HTMLElement | null>(null)
const hostSize = ref({ width: 1, height: 1 })
const modelInput = ref<HTMLInputElement | null>(null)
const modelUploading = ref(false)
const modelError = ref('')
const configText = ref('{}')
const configError = ref('')
const axes = ['x', 'y', 'z'] as const
const dimensions = [
  { key: 'width', label: '宽' },
  { key: 'height', label: '高' },
  { key: 'depth', label: '深' },
  { key: 'radius', label: '半径' }
] as const
const componentDimensions = [
  { key: 'x', label: 'X' },
  { key: 'y', label: 'Y' },
  { key: 'width', label: '宽度' },
  { key: 'height', label: '高度' }
] as const
const displayScene = computed(() => ({
  ...project.value.canvas.scene,
  backgroundColor:
    project.value.canvas.scene?.backgroundColor ||
    project.value.canvas.backgroundColor
}))
const isHospital = computed(
  () => project.value.canvas.templateId === 'hospital-campus-3d'
)
const displayElements = computed(() =>
  project.value.elements.map(resolveScreenElement)
)
const selectedElement = computed(() =>
  selectedKind.value === 'element'
    ? project.value.elements.find((item) => item.id === selectedId.value)
    : undefined
)
const selectedComponent = computed(() =>
  selectedKind.value === 'component'
    ? project.value.components.find((item) => item.id === selectedId.value)
    : undefined
)
const selectedEntity = computed(
  () => selectedElement.value || selectedComponent.value
)
const labels: Record<string, string> = {
  waiting: '候诊人数',
  waitMinutes: '等候分钟',
  open: '开放服务点',
  total: '服务点总数',
  value: '数值',
  occupied: '留观占用',
  beds: '床位总数',
  text: '文本内容'
}
const scalarFields = computed(() =>
  Object.entries(selectedEntity.value?.data || {})
    .filter(([, value]) => ['string', 'number'].includes(typeof value))
    .map(([key, value]) => ({ key, value, label: labels[key] || key }))
)
const stageScale = computed(() => {
  const canvas = project.value.canvas
  if (canvas.fitMode === 'fill' || canvas.fitMode === 'none') return 1
  return Math.min(
    hostSize.value.width / canvas.width,
    hostSize.value.height / canvas.height
  )
})
const stageStyle = computed(() => ({
  width:
    project.value.canvas.fitMode === 'fill'
      ? '100%'
      : `${project.value.canvas.width * stageScale.value}px`,
  height:
    project.value.canvas.fitMode === 'fill'
      ? '100%'
      : `${project.value.canvas.height * stageScale.value}px`,
  flexShrink: 0
}))
const frameStyle = computed(() => ({
  width:
    project.value.canvas.fitMode === 'fill'
      ? '100%'
      : `${project.value.canvas.width}px`,
  height:
    project.value.canvas.fitMode === 'fill'
      ? '100%'
      : `${project.value.canvas.height}px`,
  transform: `scale(${stageScale.value})`,
  transformOrigin: 'top left',
  backgroundColor: project.value.canvas.backgroundColor
}))
const {
  refreshAll,
  refreshBinding,
  errors: sourceErrors
} = useScreenDataSources(
  () => [...project.value.elements, ...project.value.components],
  {
    enabled: () => ready.value && !loading.value,
    validate: validateScreenBinding,
    mutate: withoutRecording
  }
)
const canvasSettingsConfig = computed(() => {
  const title = project.value.components.find(
    (component) => component.config?.slot === 'title'
  )
  return {
    ...project.value.canvas,
    ...(title
      ? { title: title.title, subtitle: title.data?.subtitle || '' }
      : {})
  }
})
const dataErrorCount = computed(() => Object.keys(sourceErrors.value).length)

function onCanvasSaved(canvas: CanvasConfig) {
  project.value.canvas = cloneData(canvas)
  const title = project.value.components.find(
    (component) => component.config?.slot === 'title'
  )
  if (title) {
    title.title = canvas.title || ''
    title.data = { ...(title.data || {}), subtitle: canvas.subtitle || '' }
    if (title.dataSource?.type !== 'api')
      title.dataSource = { type: 'static', staticData: cloneData(title.data) }
  }
  showCanvasSettings.value = false
}
function validateEntityData(data: any) {
  validateScreenBinding(selectedEntity.value || {}, data)
}
function selectElement(id: string) {
  selectedKind.value = 'element'
  selectedId.value = id
  activeElementId.value = id
}
function selectComponent(id: string) {
  selectedKind.value = 'component'
  selectedId.value = id
}
watch(
  () => [
    selectedComponent.value?.id,
    JSON.stringify(selectedComponent.value?.config)
  ],
  () => {
    configText.value = JSON.stringify(
      selectedComponent.value?.config || {},
      null,
      2
    )
    configError.value = ''
  }
)

function addElement(type: ScreenElement['type']) {
  const name =
    type === 'custom'
      ? '自定义模型'
      : type === 'cube' && isHospital.value
        ? '新楼栋'
        : '新模型'
  const element = normalizeScreenElement({
    id: `${isHospital.value ? 'hospital-building' : 'element'}-${crypto.randomUUID()}`,
    type,
    name,
    position: { x: 0, y: 0, z: 0 },
    size: { width: 8, height: 10, depth: 8, radius: 4 },
    color: '#73b9df',
    number: '',
    data: isHospital.value
      ? { waiting: 0, waitMinutes: 0, open: 0, total: 0 }
      : {}
  })
  project.value.elements.push(element)
  selectElement(element.id)
}
function addComponent() {
  const component = createScreenComponent(
    newComponentType.value,
    project.value.components.length
  )
  project.value.components.push(component)
  selectComponent(component.id)
}
// 图片转 3D 生成的 GLB 以自定义模型元素导入当前场景。
function importImageTo3dModel(payload: { name: string; url: string }) {
  if (!payload?.url) return
  const element = normalizeScreenElement({
    id: `element-${crypto.randomUUID()}`,
    type: 'custom',
    name: payload.name || '图片转3D模型',
    position: { x: 0, y: 0, z: 0 },
    size: { width: 8, height: 10, depth: 8, radius: 4 },
    color: '#73b9df',
    number: '',
    modelUrl: payload.url,
    data: {}
  })
  project.value.elements.push(element)
  selectElement(element.id)
  saveFailed.value = false
  saveMessage.value = '已导入 3D 模型，保存案例后生效'
}
function onElementCreated(element: ScreenElement) {
  project.value.elements.push(normalizeScreenElement(element))
  selectElement(element.id)
}
function onElementUpdated(element: ScreenElement) {
  const index = project.value.elements.findIndex(
    (item) => item.id === element.id
  )
  if (index !== -1)
    project.value.elements[index] = {
      ...project.value.elements[index],
      ...element
    }
}
function updateBinding(binding: ScreenDataBinding) {
  if (!selectedEntity.value) return
  selectedEntity.value.data = cloneData(binding.data)
  selectedEntity.value.dataSource = cloneData(binding.dataSource)
  selectedEntity.value.refreshInterval = binding.refreshInterval
  if (
    selectedComponent.value?.type === 'resource' &&
    binding.dataSource?.type === 'api'
  )
    selectedComponent.value.config!.binding = ''
}
function updateDataField(key: string, event: Event) {
  const entity = selectedEntity.value
  if (!entity) return
  const value = (event.target as HTMLInputElement).value
  entity.data[key] =
    typeof entity.data[key] === 'number' ? Number(value) : value
  entity.dataSource = { type: 'static', staticData: cloneData(entity.data) }
}
function duplicateEntity() {
  if (!selectedEntity.value) return
  if (selectedElement.value) {
    const element = cloneData(selectedElement.value)
    element.id = `${isHospital.value ? 'hospital-building' : 'element'}-${crypto.randomUUID()}`
    element.name += ' 副本'
    element.position.x += 5
    project.value.elements.push(element)
    selectElement(element.id)
  } else if (selectedComponent.value) {
    const component = cloneData(selectedComponent.value)
    component.id = `component-${crypto.randomUUID()}`
    component.name += ' 副本'
    const position =
      component.position || readComponentPosition(selectedComponent.value)
    component.position = {
      ...position,
      x: Math.min(95, position.x + 3),
      y: Math.min(95, position.y + 3)
    }
    project.value.components.push(component)
    selectComponent(component.id)
  }
}
function deleteEntity() {
  if (selectedKind.value === 'element')
    project.value.elements = project.value.elements.filter(
      (item) => item.id !== selectedId.value
    )
  else
    project.value.components = project.value.components.filter(
      (item) => item.id !== selectedId.value
    )
  selectedId.value = null
}
function enablePosition() {
  const component = selectedComponent.value
  if (!component) return
  component.position = readComponentPosition(component)
}
function readComponentPosition(component: ScreenComponent) {
  const frame = frameRef.value?.getBoundingClientRect()
  const element = frameRef.value
    ?.querySelector(`[data-component-id="${CSS.escape(component.id)}"]`)
    ?.getBoundingClientRect()
  return frame && element
    ? {
        x: ((element.x - frame.x) / frame.width) * 100,
        y: ((element.y - frame.y) / frame.height) * 100,
        width: (element.width / frame.width) * 100,
        height: (element.height / frame.height) * 100
      }
    : { x: 5, y: 10, width: 25, height: 20 }
}
function applyComponentConfig() {
  try {
    const value = JSON.parse(configText.value)
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error()
    if (selectedComponent.value) selectedComponent.value.config = value
    configError.value = ''
  } catch {
    configError.value = '展示配置需要填写有效的 JSON 对象'
  }
}
function resetCamera() {
  if (isHospital.value) hospitalRef.value?.resetCamera()
  else workspaceRef.value?.resetView()
}
function handleAction(id: string) {
  if (id === 'overview') resetCamera()
  if (id === 'rotate') {
    project.value.canvas.scene ||= {}
    project.value.canvas.scene.autoRotate =
      !project.value.canvas.scene.autoRotate
  }
}
function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen()
}
async function uploadModel(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  const element = selectedElement.value
  if (!file || !element) return
  modelUploading.value = true
  modelError.value = ''
  try {
    const asset = await cases.uploadAsset(file, 'model', file.name)
    const current = project.value.elements.find(
      (item) => item.id === element.id
    )
    if (current) current.modelUrl = asset.url
  } catch {
    modelError.value = '模型上传失败，请重试'
  } finally {
    modelUploading.value = false
    input.value = ''
  }
}

let loadGeneration = 0
watch(
  () => [route.params.templateId, route.query.caseId],
  async () => {
    const generation = ++loadGeneration
    loading.value = true
    ready.value = false
    selectedId.value = null
    saveMessage.value = ''
    const id = typeof route.query.caseId === 'string' ? route.query.caseId : ''
    try {
      const template = templates.getTemplateById(
        '3d',
        String(route.params.templateId || '')
      )
      const detail = id ? await cases.fetchCaseDetail(id) : null
      if (generation !== loadGeneration) return
      if (id && (!detail || detail.type !== '3d'))
        throw new Error('案例加载失败，请重试')
      const canvas = {
        ...createDefaultCanvas(),
        ...cloneData(detail?.canvas || template?.data?.canvas || {})
      }
      const elements = (detail?.elements || template?.data?.elements || []).map(
        normalizeScreenElement
      )
      const savedComponents = detail
        ? detail.components
        : template?.data?.components
      const components =
        savedComponents === undefined &&
        canvas.templateId === 'hospital-campus-3d'
          ? createHospitalComponents(elements)
          : cloneData(savedComponents || [])
      components.forEach((component) => {
        component.config ||= {}
        component.visible = component.visible !== false
      })
      withoutRecording(() => {
        project.value = {
          name: detail?.name || template?.name || '未命名 3D 大屏',
          description: detail?.description || template?.description || '',
          elements,
          components,
          canvas
        }
      })
      caseId.value = id
      thumbnail.value = detail?.thumbnail || template?.thumbnail || ''
      resetHistory()
      ready.value = true
    } catch (error: any) {
      saveFailed.value = true
      saveMessage.value = error.message || '案例加载失败，请重试'
    } finally {
      if (generation === loadGeneration) loading.value = false
    }
  },
  { immediate: true }
)

async function saveCase() {
  if (saving.value || loading.value || !ready.value) return
  if (!project.value.name.trim()) {
    saveFailed.value = true
    saveMessage.value = '请输入大屏名称'
    return
  }
  saving.value = true
  saveFailed.value = false
  saveMessage.value = ''
  try {
    const workspace = isHospital.value ? hospitalRef.value : workspaceRef.value
    const snapshot = (workspace as any)?.captureThumbnail?.() || ''
    const nextThumbnail = snapshot
      ? await cases.uploadThumbnail(snapshot)
      : thumbnail.value
    const payload = {
      name: project.value.name.trim(),
      description: project.value.description,
      elements: cloneData(project.value.elements),
      components: cloneData(project.value.components),
      canvas: cloneData(project.value.canvas),
      thumbnail: nextThumbnail
    }
    if (caseId.value) await cases.updateCase({ ...payload, id: caseId.value })
    else {
      const created = await cases.createCase({ ...payload, type: '3d' })
      if (!created?._id) throw new Error('保存失败，请重试')
      caseId.value = created._id
      await router.replace({
        name: '3d-screen',
        query: { caseId: created._id }
      })
    }
    thumbnail.value = nextThumbnail
    saveMessage.value = '保存成功'
  } catch {
    saveFailed.value = true
    saveMessage.value = '保存失败，请检查连接后重试'
  } finally {
    saving.value = false
  }
}
let observer: ResizeObserver | undefined
onMounted(async () => {
  await nextTick()
  observer = new ResizeObserver((entries) => {
    const bounds = entries[0]?.contentRect
    if (bounds) hostSize.value = { width: bounds.width, height: bounds.height }
  })
  if (hostRef.value) observer.observe(hostRef.value)
})
onBeforeUnmount(() => {
  loadGeneration++
  observer?.disconnect()
})
</script>

<style scoped>
.three-editor {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #dce6ef;
  color: #203a52;
}
.editor-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  background: #142c43;
  color: #ecf5ff;
  flex-shrink: 0;
}
.back-link {
  font-size: 12px;
  color: #b9cee2;
}
.case-name {
  width: 220px;
  background: #233f59;
  border: 1px solid #395a76;
  border-radius: 6px;
  color: #fff;
  padding: 7px 10px;
  font-size: 14px;
}
.canvas-size {
  font-size: 11px;
  color: #91abc1;
}
.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-left: auto;
  font-size: 12px;
}
.toolbar-actions button {
  background: #29465f;
  border: 1px solid #3a5b77;
  padding: 7px 11px;
  border-radius: 6px;
}
.toolbar-actions .primary {
  background: #0869ed;
  border-color: #0869ed;
}
button:disabled {
  opacity: 0.5;
  cursor: wait;
}
.editor-status {
  display: flex;
  gap: 20px;
  padding: 6px 18px;
  background: #e5f7ef;
  color: #187650;
  font-size: 12px;
}
.editor-status.error {
  color: #ad3b37;
  background: #fff0eb;
}
.editor-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.entity-list {
  width: 216px;
  flex-shrink: 0;
  padding: 18px 12px;
  background: #f7faff;
  overflow-y: auto;
  border-right: 1px solid #ccdae6;
}
.list-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 4px 12px;
}
.list-heading:not(:first-child) {
  margin-top: 24px;
}
h2 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
}
.add-row {
  display: flex;
  gap: 5px;
  margin-bottom: 10px;
}
.add-row select {
  width: 0;
  flex: 1;
  padding: 5px;
  font-size: 11px;
  border: 1px solid #ccdae6;
  border-radius: 5px;
  background: #fff;
}
.add-row button {
  padding: 5px 7px;
  font-size: 11px;
  color: #0869ed;
}
.entity-row {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 5px;
  padding: 11px 9px;
  margin: 4px 0;
  border-radius: 6px;
  text-align: left;
  font-size: 12px;
}
.entity-row small {
  margin-left: auto;
  white-space: nowrap;
  color: #8094a7;
  font-size: 9px;
}
.entity-row:hover {
  background: #e8f1fa;
}
.entity-row.selected {
  background: #0869ed;
  color: #fff;
}
.entity-row.selected small {
  color: #d4e8ff;
}
.empty-list {
  color: #8496a7;
  font-size: 11px;
  padding: 10px;
  line-height: 1.8;
}
.workspace-host {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}
.scene-stage {
  position: relative;
  margin: auto;
}
.scene-frame {
  position: relative;
  overflow: hidden;
}
.loading-cover {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: #eaf3fbda;
}
.properties-panel {
  width: 320px;
  flex-shrink: 0;
  padding: 20px;
  border-left: 1px solid #c5d6e5;
  background: #fff;
  overflow-y: auto;
  font-size: 12px;
}
.properties-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 15px;
  border-bottom: 1px solid #d8e4ef;
  margin-bottom: 16px;
}
.properties-heading button {
  font-size: 22px;
  color: #72869a;
}
.properties-panel > label,
.properties-panel > fieldset,
.properties-panel > details,
.properties-panel > button,
.properties-panel > section {
  margin-bottom: 15px;
}
.properties-panel label {
  display: grid;
  gap: 6px;
}
.properties-panel input,
.properties-panel select,
.properties-panel textarea {
  width: 100%;
  min-width: 0;
  padding: 8px 9px;
  border: 1px solid #c5d6e3;
  border-radius: 6px;
  background: #fff;
  color: #203a52;
}
.properties-panel input[type='color'] {
  padding: 2px;
  height: 34px;
}
.properties-panel input[type='checkbox'] {
  width: 16px;
}
.properties-panel label.check-field {
  display: flex;
  align-items: center;
  gap: 8px;
}
fieldset {
  border: 0;
  padding: 0;
}
legend {
  margin-bottom: 7px;
  font-size: 12px;
  color: #5f7b92;
}
.triple-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}
.paired-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 9px;
  margin-bottom: 15px;
}
.color-fields {
  display: grid;
  grid-template-columns: 45px 1fr;
  gap: 9px;
}
.properties-panel button {
  border: 1px solid #c5d6e3;
  border-radius: 6px;
  padding: 7px 10px;
  color: #24547b;
}
.properties-panel .hidden-input {
  display: none;
}
.scalar-fields {
  display: grid;
  gap: 10px;
}
h3 {
  font-size: 13px;
  font-weight: 650;
  margin-bottom: 8px;
}
.entity-actions {
  display: flex;
  gap: 10px;
  padding-top: 15px;
  border-top: 1px solid #d8e4ef;
}
.entity-actions .danger {
  color: #c04444;
}
.source-help {
  font-size: 11px;
  color: #66839c;
  line-height: 1.7;
  margin-bottom: 14px;
}
.field-error {
  color: #c04444;
  font-size: 11px;
  line-height: 1.7;
}
.inspector-empty p {
  color: #728a9e;
  line-height: 1.8;
  margin: 14px 0;
}
summary {
  cursor: pointer;
  color: #698196;
  margin-bottom: 8px;
}
@media (max-width: 1100px) {
  .entity-list {
    width: 180px;
  }
  .properties-panel {
    width: 280px;
    padding: 14px;
  }
  .canvas-size {
    display: none;
  }
  .case-name {
    width: 180px;
  }
}
</style>
