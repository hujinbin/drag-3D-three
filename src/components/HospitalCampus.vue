<template>
  <section class="hospital-campus" :class="{ 'is-night': isNight }">
    <div
      ref="viewport"
      class="campus-viewport"
      aria-label="可拖动旋转和滚轮缩放的医院三维场景"
    ></div>
    <div v-if="sceneError" class="scene-error">{{ sceneError }}</div>
    <div
      v-if="Object.keys(modelErrors).length"
      class="model-errors"
      role="status"
    >
      <p v-for="(message, id) in modelErrors" :key="id">{{ message }}</p>
    </div>
    <div
      v-if="hasHeader"
      class="campus-header glass-panel"
      aria-hidden="true"
    ></div>

    <section
      v-for="component in visibleComponents"
      :key="component.id"
      :data-component-id="component.id"
      :class="componentClasses(component)"
      :style="componentStyle(component)"
      :tabindex="editMode ? 0 : undefined"
      :aria-label="editMode ? `编辑${component.name}` : component.title"
      @click="selectComponent(component.id)"
      @keydown.enter.self="selectComponent(component.id)"
    >
      <span v-if="editMode" class="component-edit-label">
        {{ component.name }}
      </span>

      <template v-if="component.type === 'text'">
        <div v-if="component.config?.slot === 'title'" class="hospital-brand">
          <span class="brand-rule"></span>
          <div>
            <h1>{{ component.title }}</h1>
            <p>
              {{ componentData(component).subtitle }}
              <span>{{ componentData(component).caption }}</span>
            </p>
          </div>
        </div>
        <div
          v-else-if="component.config?.slot === 'clock'"
          class="hospital-clock"
        >
          <span>
            ◷
            {{ clockValue(component) }}
          </span>
          <small>{{ componentData(component).caption }}</small>
        </div>
        <div v-else class="component-text">
          <h2>{{ component.title }}</h2>
          <p>
            {{
              componentData(component).text ?? componentData(component).value
            }}
          </p>
          <small>{{ componentData(component).subtitle }}</small>
        </div>
      </template>

      <template v-else-if="component.type === 'metric'">
        <span v-if="component.config?.icon" class="metric-icon">
          {{ component.config.icon }}
        </span>
        <div>
          <small>{{ component.title }}</small>
          <strong>
            {{ displayValue(componentData(component).value) }}
            <em>
              {{ component.config?.unit ?? componentData(component).unit }}
            </em>
          </strong>
        </div>
      </template>

      <template v-else-if="component.type === 'navigation'">
        <h2>
          <span>{{ component.config?.icon ?? '⌖' }}</span>
          {{ component.title }}
        </h2>
        <p v-if="component.config?.caption" class="section-caption">
          {{ component.config.caption }}
        </p>
        <button
          v-for="(item, index) in navigationItems(component)"
          :key="item.elementId || index"
          class="building-row"
          :class="{ selected: selectedId === item.elementId }"
          @click="selectBuilding(item.elementId, true)"
        >
          <span class="building-number">{{ item.number }}</span>
          <span>{{ item.label }}</span>
          <span class="row-arrow">›</span>
        </button>
      </template>

      <template v-else-if="component.type === 'line'">
        <h2>
          <span>{{ component.config?.icon ?? '▥' }}</span>
          {{ component.title }}
        </h2>
        <div class="chart-legend">
          <span>{{ component.config?.subtitle }}</span>
          <template
            v-for="series in lineModel(component).series"
            :key="series.name"
          >
            <i :style="{ background: series.color }"></i>
            {{ series.name }}
          </template>
        </div>
        <svg
          class="arrivals-chart"
          viewBox="0 0 270 156"
          role="img"
          :aria-label="component.title"
        >
          <g class="chart-grid">
            <template v-for="tick in lineModel(component).ticks" :key="tick.y">
              <path :d="`M32 ${tick.y}H254`" />
              <text x="1" :y="tick.y + 4">{{ displayValue(tick.value) }}</text>
            </template>
          </g>
          <g
            v-for="series in lineModel(component).series"
            :key="series.name"
            :fill="series.color"
          >
            <polyline
              :points="polylinePoints(series.points)"
              fill="none"
              :stroke="series.color"
              stroke-width="2.2"
            />
            <g v-for="point in series.points" :key="point.index">
              <circle :cx="point.x" :cy="point.y" r="3.5" />
              <text :x="point.x - 8" :y="point.y - 9" font-size="10">
                {{ displayValue(point.value) }}
              </text>
            </g>
          </g>
          <g class="chart-ticks">
            <text
              v-for="(label, index) in lineModel(component).labels"
              :key="index"
              :x="lineX(index, lineModel(component).labels.length) - 14"
              y="151"
            >
              {{ label }}
            </text>
          </g>
        </svg>
      </template>

      <template v-else-if="component.type === 'resource'">
        <div class="service-heading">
          <h2>
            <span>{{ component.config?.icon ?? '♧' }}</span>
            {{ component.title }}
          </h2>
          <span
            v-if="component.config?.binding === 'selected-element'"
            class="status-badge"
          >
            {{ selectedBuilding?.name || '未选择楼栋' }}
          </span>
        </div>
        <div class="service-metric">
          <span>♧</span>
          <label>{{ component.config?.labels?.waiting ?? '候诊人数' }}</label>
          <strong>
            {{ displayValue(resourceData(component).waiting) }}
            <small>
              {{
                component.config?.waitingUnit ??
                component.config?.unit ??
                resourceData(component).waitingUnit
              }}
            </small>
          </strong>
        </div>
        <div class="service-metric">
          <span>◷</span>
          <label>
            {{ component.config?.labels?.waitMinutes ?? '等候中位数' }}
          </label>
          <strong>
            {{ displayValue(resourceData(component).waitMinutes) }}
            <small>
              {{
                component.config?.timeUnit ?? resourceData(component).timeUnit
              }}
            </small>
          </strong>
        </div>
        <p v-if="resourceData(component).note" class="service-note">
          {{ resourceData(component).note }}
        </p>
        <div class="service-metric service-open">
          <span>▦</span>
          <label>{{ component.config?.labels?.open ?? '开放服务点' }}</label>
          <strong>
            {{ displayValue(resourceData(component).open) }}
            <small>/ {{ displayValue(resourceData(component).total) }}</small>
          </strong>
        </div>
        <div class="resource-heading">
          <h3>
            {{ component.config?.labels?.distribution ?? '资源分布示意' }}
          </h3>
          <span>{{ resourceData(component).distributionNote }}</span>
        </div>
        <div class="resource-row">
          <i></i>
          {{ component.config?.labels?.open ?? '开放' }}
          <b>{{ displayValue(resourceData(component).open) }}</b>
          {{
            component.config?.resourceUnit ??
            component.config?.unit ??
            resourceData(component).resourceUnit
          }}
        </div>
        <div class="resource-row">
          <i class="muted"></i>
          {{ component.config?.labels?.closed ?? '未开放' }}
          <b>{{ closedCount(component) }}</b>
          {{
            component.config?.resourceUnit ??
            component.config?.unit ??
            resourceData(component).resourceUnit
          }}
        </div>
        <div class="resource-progress">
          <span :style="{ width: `${resourcePercent(component) ?? 0}%` }">
            {{
              resourcePercent(component) === undefined
                ? '—'
                : `${resourcePercent(component)}%`
            }}
          </span>
        </div>
        <div class="zone-buttons">
          <button
            :class="{ active: activeZone === 'waiting' }"
            @click="activeZone = 'waiting'"
          >
            ♧ {{ component.config?.labels?.waitingZone ?? '候诊区' }}
          </button>
          <button
            :class="{ active: activeZone === 'treatment' }"
            @click="activeZone = 'treatment'"
          >
            ⌖ {{ component.config?.labels?.treatmentZone ?? '接诊区' }}
          </button>
        </div>
        <p class="zone-note">
          {{
            activeZone === 'waiting'
              ? resourceData(component).waitingNote
              : resourceData(component).treatmentNote
          }}
        </p>
      </template>

      <template v-else-if="component.type === 'emergency'">
        <h2>
          <span>{{ component.config?.icon ?? '✚' }}</span>
          {{ component.title }}
        </h2>
        <div class="emergency-stats">
          <div>
            <small>{{ component.config?.labels?.waiting ?? '待接诊' }}</small>
            <b class="danger">
              {{ displayValue(componentData(component).waiting) }}
              <em>
                {{
                  component.config?.unit ?? componentData(component).waitingUnit
                }}
              </em>
            </b>
          </div>
          <div>
            <small>
              {{ component.config?.labels?.occupied ?? '留观占用' }}
            </small>
            <b>
              {{ displayValue(componentData(component).occupied) }}
              <em>/ {{ displayValue(componentData(component).beds) }}</em>
            </b>
          </div>
          <div>
            <small>{{ component.config?.labels?.open ?? '开放服务点' }}</small>
            <b>
              {{ displayValue(componentData(component).open) }}
              <em>/ {{ displayValue(componentData(component).total) }}</em>
            </b>
          </div>
        </div>
      </template>

      <template v-else-if="component.type === 'tabs'">
        <button
          v-for="item in componentItems(component)"
          :key="item.id"
          :class="{ active: activeTab === item.id }"
          @click="setTab(item)"
        >
          {{ item.label }}
        </button>
      </template>

      <template v-else-if="component.type === 'controls'">
        <button
          v-for="item in componentItems(component)"
          :key="item.action || item.id"
          :class="{ active: controlActive(item.action || item.id) }"
          @click="runControl(item.action || item.id)"
        >
          <span>{{ item.icon }}</span>
          {{
            controlActive(item.action || item.id) && item.activeLabel
              ? item.activeLabel
              : item.label
          }}
        </button>
      </template>

      <template v-else-if="component.type === 'timeline'">
        <strong>{{ component.title }}</strong>
        <button
          class="play-button"
          :aria-label="playing ? '暂停时段回放' : '播放时段回放'"
          @click="togglePlayback(component)"
        >
          {{ playing ? 'Ⅱ' : '▶' }}
        </button>
        <div class="time-stops">
          <button
            v-for="(time, index) in componentItems(component)"
            :key="index"
            :class="{
              current: timelineId === component.id && timeIndex === index,
            }"
            @click="selectTime(component, index)"
          >
            <i></i>
            <b>{{ time.time }}</b>
            <span>{{ time.label }}</span>
          </button>
        </div>
        <span v-if="componentData(component).caption" class="demo-label">
          {{ componentData(component).caption }}
        </span>
      </template>
    </section>

    <div class="building-labels">
      <button
        v-for="building in hospitalBuildings"
        :key="building.id"
        :ref="(element: unknown) => setLabelRef(building.id, element)"
        class="world-label"
        :class="{
          chosen: selectedId === building.id,
          emergency: building.number === '02',
        }"
        @click="selectBuilding(building.id, true)"
      >
        <span>{{ building.number }}</span>
        {{ building.name }}
        <i></i>
      </button>
    </div>
    <div
      v-if="controlsComponent?.config?.showZoom !== false && controlsComponent"
      class="map-compass"
      @click="selectComponent(controlsComponent.id)"
    >
      <b>{{ controlsComponent.config?.compassLabel }}</b>
      <span>◆</span>
      <div class="map-zoom">
        <button aria-label="放大场景" @click="zoomCamera(0.86)">+</button>
        <button aria-label="缩小场景" @click="zoomCamera(1.16)">−</button>
      </div>
    </div>
    <p
      v-if="controlsComponent?.config?.hint"
      class="scene-hint"
      @click="selectComponent(controlsComponent.id)"
    >
      {{ controlsComponent.config.hint }}
    </p>
  </section>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { CSSProperties } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type {
  SceneConfig,
  ScreenComponent,
  ScreenElement,
} from '../stores/cases'
import { createHospitalComponents } from '../data/hospitalComponents'
import { resolveScreenElement } from '../data/screenComponents'

const props = defineProps<{
  elements: ScreenElement[]
  components?: ScreenComponent[]
  scene?: SceneConfig
  editMode?: boolean
  selectedElementId?: string
  selectedComponentId?: string
  title?: string
  subtitle?: string
}>()
const emit = defineEmits<{
  'element-selected': [id: string]
  'component-selected': [id: string]
}>()
const viewport = ref<HTMLDivElement | null>(null)
const sceneError = ref('')
const selectedId = ref('hospital-building-outpatient')
const selectedPanelId = ref('')
const activeTab = ref('overview')
const activeZone = ref('waiting')
const showFloors = ref(false)
const isNight = ref(false)
const isTouring = ref(false)
const autoRotate = ref(false)
const playing = ref(false)
const timeIndex = ref(1)
const timelineId = ref('hospital-timeline')
const timeValues = ref<Record<string, any>>({})
const modelErrors = ref<Record<string, string>>({})
const defaultComponents = computed(() => {
  const components = createHospitalComponents(props.elements)
  const title = components.find(
    (component) => component.id === 'hospital-title',
  )!
  if (props.title !== undefined) title.title = props.title
  if (props.subtitle !== undefined) title.data.subtitle = props.subtitle
  return components
})
const visibleComponents = computed(() =>
  (props.components ?? defaultComponents.value).filter(
    (component) => component.visible !== false,
  ),
)
const hasHeader = computed(() =>
  visibleComponents.value.some((component) =>
    ['title', 'visits', 'waiting', 'services', 'clock'].includes(
      component.config?.slot,
    ),
  ),
)
const controlsComponent = computed(() =>
  visibleComponents.value.find((component) => component.type === 'controls'),
)
const activeTimeline = computed(() =>
  visibleComponents.value.find(
    (component) =>
      component.id === timelineId.value && component.type === 'timeline',
  ),
)
const activeTime = computed(() =>
  activeTimeline.value
    ? componentItems(activeTimeline.value)[timeIndex.value]
    : undefined,
)
const sceneElements = computed(() => props.elements.map(resolveScreenElement))
const hospitalBuildings = computed(() =>
  sceneElements.value.filter((element) => element.visible),
)
const selectedBuilding = computed(() =>
  hospitalBuildings.value.find((building) => building.id === selectedId.value),
)
const selectedIndex = computed(() =>
  Math.max(
    0,
    hospitalBuildings.value.findIndex(
      (building) => building.id === selectedId.value,
    ),
  ),
)

let renderer: THREE.WebGLRenderer | undefined
let scene: THREE.Scene | undefined
let camera: THREE.PerspectiveCamera | undefined
let controls: OrbitControls | undefined
let buildingGroup: THREE.Group | undefined
let ambient: THREE.HemisphereLight | undefined
let sunlight: THREE.DirectionalLight | undefined
let grid: THREE.GridHelper | undefined
let resizeObserver: ResizeObserver | undefined
let animationFrame = 0
let playbackTimer: ReturnType<typeof setInterval> | undefined
let tourTimer: ReturnType<typeof setInterval> | undefined
let selectionRing: THREE.Mesh | undefined
const pickableBuildings: THREE.Object3D[] = []
const labelElements = new Map<string, HTMLElement>()
const labelPositions = new Map<string, THREE.Vector3>()
const pointerStart = new THREE.Vector2()
const focusTarget = new THREE.Vector3(0, 3, 0)
const focusCamera = new THREE.Vector3(85, 78, 110)
let focusing = false
let lastFrame = 0
let renderRequested = true
let buildVersion = 0

function componentData(component: ScreenComponent): Record<string, any> {
  const source = component.data
  const data = source && typeof source === 'object' ? source : { value: source }
  if (component.dataSource?.type === 'api') return data
  const override = timeValues.value[component.id]
  if (override === undefined) return data
  return {
    ...data,
    ...(override && typeof override === 'object'
      ? override
      : { value: override }),
  }
}

function componentItems(component: ScreenComponent): any[] {
  const data = componentData(component)
  return Array.isArray(data.items)
    ? data.items
    : Array.isArray(component.data)
      ? component.data
      : []
}

function clockValue(component: ScreenComponent) {
  const data = componentData(component)
  const timelineTime =
    component.dataSource?.type !== 'api' &&
    component.config?.binding === 'timeline'
      ? activeTime.value?.time
      : undefined
  return displayValue(timelineTime ?? data.text ?? data.time ?? data.value)
}

function componentClasses(component: ScreenComponent) {
  const typeClasses = {
    metric: 'header-metric',
    line: 'arrivals-panel',
    resource: 'service-panel',
    navigation: 'directory-panel',
    timeline: 'campus-timeline',
    emergency: 'emergency-panel',
    tabs: 'campus-tabs',
    controls: 'campus-controls',
    text: '',
  }
  const slot = component.config?.slot || component.type
  return [
    'component-shell',
    `slot-${slot}`,
    typeClasses[component.type],
    {
      'glass-panel': ![
        'title',
        'visits',
        'waiting',
        'services',
        'clock',
      ].includes(slot),
      'is-editable': props.editMode,
      'has-font-size': numberValue(component.config?.fontSize) !== undefined,
      'component-is-selected':
        props.editMode && selectedPanelId.value === component.id,
    },
  ]
}

function componentStyle(component: ScreenComponent): CSSProperties {
  const style: CSSProperties = {
    color: component.config?.color,
    background: component.config?.backgroundColor,
    '--ink': component.config?.color,
    '--component-accent':
      component.config?.accentColor || component.config?.color,
    '--component-font-size':
      numberValue(component.config?.fontSize) === undefined
        ? undefined
        : `${component.config?.fontSize}px`,
  }
  if (component.position) {
    Object.assign(style, {
      left: `${component.position.x}%`,
      top: `${component.position.y}%`,
      width: `${component.position.width}%`,
      height: `${component.position.height}%`,
      right: 'auto',
      bottom: 'auto',
      transform: 'none',
      minWidth: 0,
      maxWidth: 'none',
    })
  }
  return style
}

function selectComponent(id: string) {
  if (!props.editMode) return
  selectedPanelId.value = id
  emit('component-selected', id)
}

function numberValue(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  return typeof value === 'number'
    ? value.toLocaleString('zh-CN')
    : String(value)
}

function navigationItems(component: ScreenComponent) {
  const configured = componentItems(component)
  const items =
    component.config?.binding === 'elements' &&
    component.dataSource?.type !== 'api'
      ? hospitalBuildings.value
          .filter((element) => element.type === 'cube')
          .map((element) => ({
            elementId: element.id,
            ...configured.find((item) => item.elementId === element.id),
          }))
      : configured
  return items
    .map((item, index) => {
      const building = hospitalBuildings.value.find(
        (element) => element.id === item.elementId,
      )
      return {
        ...item,
        label: item.label ?? building?.name ?? item.name ?? '',
        number:
          item.number ?? building?.number ?? String(index + 1).padStart(2, '0'),
      }
    })
    .filter(
      (item) =>
        !item.elementId ||
        hospitalBuildings.value.some(
          (building) => building.id === item.elementId,
        ),
    )
}

function resourceData(component: ScreenComponent): Record<string, any> {
  const data = componentData(component)
  if (component.config?.binding !== 'selected-element') return data
  const building = selectedBuilding.value
  const selectedData = building?.data || {}
  // 接口缺失的指标显示空值，避免被模板演示数值补成一次成功响应。
  const metrics =
    !building || building.dataSource?.type === 'api'
      ? {
          waiting: selectedData.waiting,
          waitMinutes: selectedData.waitMinutes,
          open: selectedData.open,
          total: selectedData.total,
        }
      : {}
  return { ...data, ...selectedData, ...metrics }
}

function closedCount(component: ScreenComponent) {
  const data = resourceData(component)
  const total = numberValue(data.total)
  const open = numberValue(data.open)
  return total === undefined || open === undefined
    ? '—'
    : displayValue(Math.max(0, total - open))
}

function resourcePercent(component: ScreenComponent) {
  const data = resourceData(component)
  const total = numberValue(data.total)
  const open = numberValue(data.open)
  if (total === undefined || total <= 0 || open === undefined) return undefined
  return Math.round(THREE.MathUtils.clamp((open / total) * 100, 0, 100))
}

function polylinePoints(points: { x: number; y: number }[]) {
  return points.map((point) => `${point.x},${point.y}`).join(' ')
}

function lineX(index: number, count: number) {
  return count > 1 ? 40 + (index / (count - 1)) * 206 : 143
}

function lineModel(component: ScreenComponent) {
  const data = componentData(component)
  const labels: string[] = Array.isArray(data.xAxis)
    ? data.xAxis.map(String)
    : []
  const source: any[] = Array.isArray(data.series) ? data.series : []
  const sets =
    source.length && typeof source[0] !== 'object'
      ? [{ name: component.title, data: source }]
      : source
  const values = sets.flatMap((series) =>
    Array.isArray(series.data)
      ? series.data
          .map(numberValue)
          .filter((value: number | undefined) => value !== undefined)
      : [],
  )
  const maximum =
    numberValue(component.config?.max) ||
    Math.max(1, Math.ceil(Math.max(0, ...values) / 30) * 30)
  const colors = component.config?.colors || ['#0877e8', '#e6932d']
  return {
    labels,
    ticks: Array.from({ length: 4 }, (_, index) => ({
      y: 24 + (index * 106) / 3,
      value: Number(((maximum * (3 - index)) / 3).toFixed(1)),
    })),
    series: sets.map((series, index) => ({
      name: String(series.name ?? component.title),
      color: series.color || colors[index % colors.length] || '#0877e8',
      points: (Array.isArray(series.data) ? series.data : []).flatMap(
        (value: unknown, pointIndex: number, all: unknown[]) => {
          const number = numberValue(value)
          return number === undefined
            ? []
            : [
                {
                  x: lineX(pointIndex, labels.length || all.length),
                  y: 130 - THREE.MathUtils.clamp(number / maximum, 0, 1) * 106,
                  value: number,
                  index: pointIndex,
                },
              ]
        },
      ),
    })),
  }
}

function selectTime(component: ScreenComponent, index: number) {
  const item = componentItems(component)[index]
  if (!item) return
  timelineId.value = component.id
  timeIndex.value = index
  timeValues.value =
    item.values && typeof item.values === 'object' ? { ...item.values } : {}
}

function togglePlayback(component: ScreenComponent) {
  playing.value = !playing.value
  clearInterval(playbackTimer)
  if (!playing.value) return
  timelineId.value = component.id
  playbackTimer = setInterval(
    () => {
      const current = visibleComponents.value.find(
        (item) => item.id === timelineId.value,
      )
      if (!current) {
        clearInterval(playbackTimer)
        playing.value = false
        return
      }
      const items = componentItems(current)
      if (items.length)
        selectTime(current, (timeIndex.value + 1) % items.length)
    },
    Math.max(500, numberValue(component.config?.interval) ?? 3500),
  )
}

function controlActive(action: string) {
  return (
    (
      {
        overview: !isTouring.value && !showFloors.value && !autoRotate.value,
        tour: isTouring.value,
        floors: showFloors.value,
        rotate: autoRotate.value,
        night: isNight.value,
      } as Record<string, boolean>
    )[action] || false
  )
}

function runControl(action: string) {
  const actions: Record<string, () => void> = {
    overview: resetCamera,
    tour: toggleTour,
    floors: () => {
      showFloors.value = !showFloors.value
    },
    rotate: toggleRotate,
    night: () => {
      isNight.value = !isNight.value
    },
    'zoom-in': () => zoomCamera(0.86),
    'zoom-out': () => zoomCamera(1.16),
  }
  actions[action]?.()
}

function setLabelRef(id: string, element: unknown) {
  if (element instanceof HTMLElement) labelElements.set(id, element)
  else labelElements.delete(id)
}

function material(
  color: THREE.ColorRepresentation,
  options: THREE.MeshStandardMaterialParameters = {},
) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...options })
}

function box(
  parent: THREE.Object3D,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  surface: THREE.Material,
) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    surface,
  )
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function disposeObject(object: THREE.Object3D) {
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()
  object.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
      child.geometry.dispose()
      const surfaces = Array.isArray(child.material)
        ? child.material
        : [child.material]
      surfaces.forEach((surface) => materials.add(surface))
    }
  })
  materials.forEach((surface) => {
    Object.values(surface).forEach((value) => {
      if (value instanceof THREE.Texture) textures.add(value)
    })
  })
  textures.forEach((texture) => texture.dispose())
  materials.forEach((surface) => surface.dispose())
}

function createBasicGeometry(element: ScreenElement) {
  const radius = Math.max(0.1, numberValue(element.size.radius) ?? 2)
  const height = Math.max(0.1, numberValue(element.size.height) ?? 4)
  if (element.type === 'sphere') return new THREE.SphereGeometry(radius, 24, 16)
  if (element.type === 'cylinder')
    return new THREE.CylinderGeometry(radius, radius, height, 24)
  return new THREE.ConeGeometry(radius, height, 4)
}

function loadCustomModel(
  element: ScreenElement,
  group: THREE.Group,
  version: number,
) {
  if (!element.modelUrl) {
    modelErrors.value[element.id] = `${element.name}尚未设置模型文件`
    return
  }
  new GLTFLoader().load(
    element.modelUrl,
    (result) => {
      const model = result.scene
      // 已删除、切换地址或卸载时立即释放异步返回的模型，防止旧结果覆盖当前场景。
      if (version !== buildVersion || !scene || !group.parent) {
        disposeObject(model)
        return
      }
      const bounds = new THREE.Box3().setFromObject(model)
      const dimensions = bounds.getSize(new THREE.Vector3())
      const center = bounds.getCenter(new THREE.Vector3())
      const normalized = new THREE.Group()
      model.position.sub(center)
      normalized.add(model)
      normalized.scale.set(
        Math.max(0.1, element.size.width) / Math.max(0.001, dimensions.x),
        Math.max(0.1, element.size.height) / Math.max(0.001, dimensions.y),
        Math.max(0.1, element.size.depth) / Math.max(0.001, dimensions.z),
      )
      normalized.position.y = Math.max(0.1, element.size.height) / 2
      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.userData.elementId = element.id
          child.castShadow = true
          child.receiveShadow = true
          const surfaces = Array.isArray(child.material)
            ? child.material
            : [child.material]
          surfaces.forEach((surface) => {
            if (surface instanceof THREE.MeshStandardMaterial && element.color)
              surface.color.set(element.color)
          })
          pickableBuildings.push(child)
        }
      })
      group.add(normalized)
      delete modelErrors.value[element.id]
      renderRequested = true
      if (renderer) renderer.shadowMap.needsUpdate = true
    },
    undefined,
    () => {
      if (version === buildVersion)
        modelErrors.value[element.id] =
          `${element.name}加载失败，请检查模型文件后重试`
    },
  )
}

function buildLandscape() {
  if (!scene) return
  const landscape = new THREE.Group()
  scene.add(landscape)
  const grass = material('#6d9b74')
  const walkway = material('#dfdfce')
  const asphalt = material('#6b7d83')
  box(landscape, 520, 0.7, 520, 0, -1.7, 0, grass)
  box(landscape, 104, 0.8, 91, 0, -0.9, 0, walkway)
  box(landscape, 100, 0.12, 87, 0, -0.43, 0, asphalt)
  box(landscape, 87, 0.22, 74, 0, -0.26, 0, walkway)
  box(landscape, 79, 0.25, 66, 0, -0.1, 0, grass)
  box(landscape, 4, 0.15, 69, 12, 0.09, 0, walkway)
  box(landscape, 79, 0.15, 4, 0, 0.09, -13, walkway)
  box(landscape, 45, 0.15, 13, 0, 0.1, 25, walkway)
  box(landscape, 15, 0.2, 16, 0, -0.25, 46, asphalt)
  const roadMark = material('#e8f3df')
  for (let n = -45; n <= 45; n += 7) {
    box(landscape, 3, 0.03, 0.25, n, -0.34, 40, roadMark)
    box(landscape, 3, 0.03, 0.25, n, -0.34, -40, roadMark)
  }
  for (let n = -31; n <= 31; n += 7) {
    box(landscape, 0.25, 0.03, 3, -47, -0.34, n, roadMark)
    box(landscape, 0.25, 0.03, 3, 47, -0.34, n, roadMark)
  }
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(13, 13, 0.22, 72),
    walkway,
  )
  plaza.position.set(0, 0.15, 34)
  landscape.add(plaza)
  const garden = new THREE.Mesh(
    new THREE.CylinderGeometry(9.5, 9.5, 0.35, 72),
    grass,
  )
  garden.position.set(0, 0.3, 34)
  landscape.add(garden)
  const fountain = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.3, 0.4, 48),
    material('#98d5df', { metalness: 0.45, roughness: 0.15 }),
  )
  fountain.position.set(0, 0.6, 34)
  landscape.add(fountain)

  // 树木使用实例化网格，保持园区绿化密度并减少绘制调用。
  const treePositions: [number, number][] = []
  for (let index = 0; index < 36; index++) {
    const offset = -43 + index * 2.5
    treePositions.push([offset, -35], [offset, 35])
  }
  for (let index = 0; index < 26; index++) {
    const offset = -31 + index * 2.5
    treePositions.push([-41, offset], [41, offset])
  }
  for (let index = 0; index < 130; index++) {
    const angle = index * 2.39996
    const radius = 62 + (index % 10) * 6
    treePositions.push([Math.cos(angle) * radius, Math.sin(angle) * radius])
  }
  const trunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.2, 0.32, 2.2, 5),
    material('#7b7257'),
    treePositions.length,
  )
  const leaves = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1.8, 1),
    material('#3d805a'),
    treePositions.length,
  )
  const transform = new THREE.Object3D()
  treePositions.forEach(([x, z], index) => {
    const scale = 0.7 + (index % 7) * 0.09
    transform.position.set(x, 1, z)
    transform.scale.setScalar(scale)
    transform.updateMatrix()
    trunk.setMatrixAt(index, transform.matrix)
    transform.position.y = 3 * scale
    transform.scale.set(scale, scale * 1.15, scale)
    transform.updateMatrix()
    leaves.setMatrixAt(index, transform.matrix)
    leaves.setColorAt(
      index,
      new THREE.Color().setHSL(
        0.31 + (index % 5) * 0.012,
        0.3,
        0.28 + (index % 4) * 0.03,
      ),
    )
  })
  leaves.castShadow = true
  landscape.add(trunk, leaves)

  const carColors = ['#edf2f5', '#557e9a', '#d2dbe0', '#cfb580']
  for (let index = 0; index < 12; index++) {
    const x = -38 + index * 6.5
    box(landscape, 2.2, 0.75, 1.2, x, 0.3, -40, material(carColors[index % 4]!))
    box(
      landscape,
      1.1,
      0.45,
      1,
      x,
      0.9,
      -40,
      material('#769baa', { metalness: 0.3 }),
    )
  }
}

function buildBuildings() {
  if (!scene) return
  const version = ++buildVersion
  modelErrors.value = {}
  if (buildingGroup) {
    scene.remove(buildingGroup)
    disposeObject(buildingGroup)
  }
  buildingGroup = new THREE.Group()
  scene.add(buildingGroup)
  pickableBuildings.length = 0
  labelPositions.clear()
  for (const element of hospitalBuildings.value) {
    const group = new THREE.Group()
    const { width, height, depth } = element.size
    const buildingWidth = Math.max(0.5, width)
    const buildingHeight = Math.max(0.5, height)
    const buildingDepth = Math.max(0.5, depth)
    group.position.set(
      element.position.x,
      element.position.y,
      element.position.z,
    )
    group.rotation.set(
      THREE.MathUtils.degToRad(element.rotation?.x || 0),
      THREE.MathUtils.degToRad(element.rotation?.y || 0),
      THREE.MathUtils.degToRad(element.rotation?.z || 0),
    )
    if (element.type !== 'cube') {
      buildingGroup.add(group)
      if (element.type === 'custom') {
        loadCustomModel(element, group, version)
      } else {
        const mesh = new THREE.Mesh(
          createBasicGeometry(element),
          material(element.color),
        )
        mesh.position.y =
          element.type === 'sphere'
            ? Math.max(0.1, element.size.radius)
            : buildingHeight / 2
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.userData.elementId = element.id
        group.add(mesh)
        pickableBuildings.push(mesh)
      }
      group.updateWorldMatrix(true, true)
      labelPositions.set(
        element.id,
        group.localToWorld(new THREE.Vector3(0, buildingHeight + 3.7, 0)),
      )
      continue
    }
    const facade = material(element.color || '#dce8ec')
    const glass = material(isNight.value ? '#ffd99c' : '#46849b', {
      metalness: 0.5,
      roughness: 0.25,
      emissive: isNight.value ? '#c28539' : '#152e39',
      emissiveIntensity: isNight.value ? 0.7 : 0.08,
    })
    const edge = material('#eaf1ef')
    const floors = Math.max(2, Math.round(buildingHeight / 2.4))
    const floorHeight = buildingHeight / floors
    const expansion =
      showFloors.value && selectedId.value === element.id ? 1.5 : 0
    for (let floor = 0; floor < floors; floor++) {
      const y = (floor + 0.5) * floorHeight + floor * expansion
      const body = box(
        group,
        buildingWidth,
        floorHeight * 0.95,
        buildingDepth,
        0,
        y,
        0,
        facade,
      )
      body.userData.elementId = element.id
      box(
        group,
        buildingWidth - 0.25,
        floorHeight * 0.58,
        0.08,
        0,
        y,
        buildingDepth / 2 + 0.05,
        glass,
      )
      box(
        group,
        buildingWidth - 0.25,
        floorHeight * 0.58,
        0.08,
        0,
        y,
        -buildingDepth / 2 - 0.05,
        glass,
      )
      box(
        group,
        0.08,
        floorHeight * 0.58,
        buildingDepth - 0.25,
        buildingWidth / 2 + 0.05,
        y,
        0,
        glass,
      )
      box(
        group,
        0.08,
        floorHeight * 0.58,
        buildingDepth - 0.25,
        -buildingWidth / 2 - 0.05,
        y,
        0,
        glass,
      )
      box(
        group,
        buildingWidth + 0.4,
        0.14,
        buildingDepth + 0.4,
        0,
        y + floorHeight / 2,
        0,
        edge,
      )
    }
    const totalHeight = buildingHeight + (floors - 1) * expansion
    for (let x = -buildingWidth / 2 + 1.3; x < buildingWidth / 2; x += 2) {
      box(
        group,
        0.16,
        totalHeight,
        0.16,
        x,
        totalHeight / 2,
        buildingDepth / 2 + 0.12,
        edge,
      )
      box(
        group,
        0.16,
        totalHeight,
        0.16,
        x,
        totalHeight / 2,
        -buildingDepth / 2 - 0.12,
        edge,
      )
    }
    for (let z = -buildingDepth / 2 + 1.3; z < buildingDepth / 2; z += 2) {
      box(
        group,
        0.16,
        totalHeight,
        0.16,
        buildingWidth / 2 + 0.12,
        totalHeight / 2,
        z,
        edge,
      )
      box(
        group,
        0.16,
        totalHeight,
        0.16,
        -buildingWidth / 2 - 0.12,
        totalHeight / 2,
        z,
        edge,
      )
    }
    box(
      group,
      buildingWidth + 1,
      0.5,
      buildingDepth + 1,
      0,
      totalHeight + 0.25,
      0,
      edge,
    )
    box(
      group,
      buildingWidth * 0.45,
      1.2,
      buildingDepth * 0.45,
      0,
      totalHeight + 1,
      0,
      facade,
    )
    box(
      group,
      buildingWidth * 0.45,
      0.3,
      3,
      0,
      2.7,
      buildingDepth / 2 + 1,
      edge,
    )
    if (element.number === '02' || element.number === '01') {
      const cross = material(element.number === '02' ? '#ee6c57' : '#1783db', {
        emissive: element.number === '02' ? '#682218' : '#083963',
        emissiveIntensity: 0.3,
      })
      box(
        group,
        1.5,
        0.45,
        0.18,
        0,
        totalHeight + 1.4,
        buildingDepth / 2 + 0.25,
        cross,
      )
      box(
        group,
        0.45,
        1.5,
        0.18,
        0,
        totalHeight + 1.4,
        buildingDepth / 2 + 0.25,
        cross,
      )
    }
    // 同材质楼体合并为单个网格，避免每层窗带和立柱分别提交绘制。
    const surfaces = new Map<THREE.Material, THREE.Mesh[]>()
    for (const child of group.children) {
      const mesh = child as THREE.Mesh<THREE.BufferGeometry, THREE.Material>
      const meshes = surfaces.get(mesh.material) || []
      meshes.push(mesh)
      surfaces.set(mesh.material, meshes)
    }
    for (const [surface, meshes] of surfaces) {
      const geometries = meshes.map((mesh) => {
        mesh.updateMatrix()
        return mesh.geometry.clone().applyMatrix4(mesh.matrix)
      })
      const merged = mergeGeometries(geometries, false)
      geometries.forEach((geometry) => geometry.dispose())
      if (merged) {
        meshes.forEach((mesh) => {
          group.remove(mesh)
          mesh.geometry.dispose()
        })
        const mesh = new THREE.Mesh(merged, surface)
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.userData.elementId = element.id
        group.add(mesh)
        pickableBuildings.push(mesh)
      }
    }
    buildingGroup.add(group)
    group.updateWorldMatrix(true, true)
    labelPositions.set(
      element.id,
      group.localToWorld(new THREE.Vector3(0, totalHeight + 3.7, 0)),
    )
  }
  updateSelectionRing()
  if (renderer) renderer.shadowMap.needsUpdate = true
  renderRequested = true
}

function updateSelectionRing() {
  if (!scene) return
  if (selectionRing) {
    scene.remove(selectionRing)
    disposeObject(selectionRing)
    selectionRing = undefined
  }
  if (!selectedBuilding.value) {
    renderRequested = true
    return
  }
  const building = selectedBuilding.value
  const ring = new THREE.RingGeometry(
    Math.max(building.size.width, building.size.depth) * 0.58,
    Math.max(building.size.width, building.size.depth) * 0.58 + 0.55,
    64,
  )
  selectionRing = new THREE.Mesh(
    ring,
    new THREE.MeshBasicMaterial({
      color: '#22b9ff',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }),
  )
  selectionRing.rotation.x = -Math.PI / 2
  selectionRing.position.set(
    building.position.x,
    building.position.y + 0.3,
    building.position.z,
  )
  scene.add(selectionRing)
  renderRequested = true
}

function selectBuilding(id: string, focus = false) {
  if (!hospitalBuildings.value.some((building) => building.id === id)) return
  selectedId.value = id
  selectedPanelId.value = ''
  emit('element-selected', id)
  const building = hospitalBuildings.value.find((item) => item.id === id)
  if (focus && building && camera && controls) {
    focusTarget.set(building.position.x * 0.2, 3, building.position.z * 0.2)
    focusCamera
      .copy(camera.position)
      .sub(controls.target)
      .normalize()
      .multiplyScalar(145)
      .add(focusTarget)
    focusing = true
  }
  if (showFloors.value) buildBuildings()
  else updateSelectionRing()
}

function setTab(tab: { id: string; elementId?: string }) {
  activeTab.value = tab.id
  if (tab.id === 'overview') resetCamera()
  if (tab.elementId) selectBuilding(tab.elementId, true)
}

function stopTour() {
  isTouring.value = false
  clearInterval(tourTimer)
}

function resetCamera() {
  stopTour()
  showFloors.value = false
  autoRotate.value = false
  if (controls) controls.autoRotate = false
  const target = props.scene?.target || { x: 0, y: 3, z: 0 }
  const position = props.scene?.cameraPosition || { x: 85, y: 78, z: 110 }
  focusTarget.set(target.x, target.y, target.z)
  focusCamera.set(position.x, position.y, position.z)
  focusing = true
}

/** 立即渲染并压缩当前三维画面，供案例列表保存缩略图。 */
function captureThumbnail(maxWidth = 480, quality = 0.72): string {
  if (!renderer || !scene || !camera) return ''
  try {
    renderer.render(scene, camera)
    const source = renderer.domElement
    const scale = Math.min(1, maxWidth / Math.max(1, source.width))
    const output = document.createElement('canvas')
    output.width = Math.max(1, Math.round(source.width * scale))
    output.height = Math.max(1, Math.round(source.height * scale))
    const context = output.getContext('2d')
    if (!context) return ''
    context.drawImage(source, 0, 0, output.width, output.height)
    return output.toDataURL('image/jpeg', quality)
  } catch {
    return ''
  }
}

defineExpose({ resetCamera, captureThumbnail })

function toggleTour() {
  if (isTouring.value) {
    stopTour()
    return
  }
  if (!hospitalBuildings.value.length) return
  isTouring.value = true
  autoRotate.value = false
  if (controls) controls.autoRotate = false
  let tourIndex = Math.max(0, selectedIndex.value)
  tourTimer = setInterval(() => {
    const building =
      hospitalBuildings.value[tourIndex % hospitalBuildings.value.length]
    if (building) selectBuilding(building.id, true)
    tourIndex++
  }, 3500)
  const building =
    hospitalBuildings.value[tourIndex % hospitalBuildings.value.length]
  if (building) selectBuilding(building.id, true)
}

function toggleRotate() {
  stopTour()
  autoRotate.value = !autoRotate.value
  if (controls) controls.autoRotate = autoRotate.value
}

function zoomCamera(factor: number) {
  if (!camera || !controls) return
  const offset = camera.position.clone().sub(controls.target)
  offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, 65, 250))
  camera.position.copy(controls.target).add(offset)
  focusing = false
}

function handlePointerDown(event: PointerEvent) {
  pointerStart.set(event.clientX, event.clientY)
  focusing = false
}

function handlePointerUp(event: PointerEvent) {
  if (
    !renderer ||
    !camera ||
    pointerStart.distanceTo(new THREE.Vector2(event.clientX, event.clientY)) > 5
  )
    return
  const bounds = renderer.domElement.getBoundingClientRect()
  const pointer = new THREE.Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    (-(event.clientY - bounds.top) / bounds.height) * 2 + 1,
  )
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(pointer, camera)
  const hit = raycaster.intersectObjects(pickableBuildings, false)[0]
  if (hit?.object.userData.elementId)
    selectBuilding(hit.object.userData.elementId)
}

function resizeScene() {
  if (!viewport.value || !renderer || !camera) return
  const width = viewport.value.clientWidth
  const height = viewport.value.clientHeight
  if (!width || !height) return
  renderer.setSize(width, height)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderRequested = true
}

function animate(timestamp: number) {
  animationFrame = requestAnimationFrame(animate)
  if (!renderer || !scene || !camera || !controls || timestamp - lastFrame < 25)
    return
  lastFrame = timestamp
  if (focusing) {
    camera.position.lerp(focusCamera, 0.075)
    controls.target.lerp(focusTarget, 0.075)
    if (camera.position.distanceTo(focusCamera) < 0.05) focusing = false
  }
  const viewChanged = controls.update()
  if (!renderRequested && !viewChanged && !focusing) return
  renderer.render(scene, camera)
  renderRequested = false
  const width = viewport.value?.clientWidth || 0
  const height = viewport.value?.clientHeight || 0
  for (const [id, position] of labelPositions) {
    const label = labelElements.get(id)
    if (!label) continue
    const projected = position.clone().project(camera)
    label.style.transform = `translate(${((projected.x + 1) / 2) * width}px, ${((1 - projected.y) / 2) * height}px) translate(-50%, -100%)`
    label.style.visibility =
      projected.z > -1 && projected.z < 1 ? 'visible' : 'hidden'
  }
}

watch(
  () => props.selectedElementId,
  (id) => {
    if (id === undefined) return
    selectedId.value = id
    if (showFloors.value) buildBuildings()
    else updateSelectionRing()
  },
  { immediate: true },
)
watch(
  () => props.selectedComponentId,
  (id) => {
    selectedPanelId.value = id || ''
  },
  { immediate: true },
)

watch(
  () =>
    JSON.stringify(
      sceneElements.value.map((element) => ({
        id: element.id,
        name: element.name,
        type: element.type,
        number: element.number,
        position: element.position,
        size: element.size,
        rotation: element.rotation,
        color: element.color,
        visible: element.visible,
        modelUrl: element.modelUrl,
      })),
    ),
  () => {
    if (!hospitalBuildings.value.some((item) => item.id === selectedId.value))
      selectedId.value = hospitalBuildings.value[0]?.id || ''
    buildBuildings()
  },
  { deep: true },
)
watch(showFloors, buildBuildings)
function applySceneConfig(updateCamera = false) {
  const background = isNight.value
    ? '#102b43'
    : props.scene?.backgroundColor || '#b8dbe3'
  if (scene) scene.background = new THREE.Color(background)
  if (scene?.fog instanceof THREE.Fog) scene.fog.color.set(background)
  if (ambient)
    ambient.intensity =
      (props.scene?.ambientIntensity ?? 2.4) * (isNight.value ? 0.3 : 1)
  if (sunlight)
    sunlight.intensity =
      (props.scene?.directionalIntensity ?? 3.2) * (isNight.value ? 0.15 : 1)
  if (scene && !grid) {
    grid = new THREE.GridHelper(160, 40, '#62a8d0', '#7b9b9e')
    grid.position.y = 0.22
    scene.add(grid)
  }
  if (grid) grid.visible = props.scene?.showGrid === true
  if (updateCamera) {
    resetCamera()
    autoRotate.value = props.scene?.autoRotate === true
    if (controls) controls.autoRotate = autoRotate.value
  }
  renderRequested = true
}

watch(isNight, () => {
  applySceneConfig()
  buildBuildings()
})
watch(
  () => props.scene,
  () => applySceneConfig(true),
  { deep: true },
)
watch(
  () => props.components,
  () => {
    timeValues.value = {}
    const timeline =
      activeTimeline.value ||
      visibleComponents.value.find((component) => component.type === 'timeline')
    if (!timeline) {
      playing.value = false
      clearInterval(playbackTimer)
    }
    timelineId.value = timeline?.id || ''
  },
  { deep: true, immediate: true },
)
watch(
  () =>
    activeTimeline.value ? componentItems(activeTimeline.value).length : 0,
  (length) => {
    timeIndex.value = Math.max(0, Math.min(timeIndex.value, length - 1))
    if (!length) {
      playing.value = false
      clearInterval(playbackTimer)
    }
  },
  { immediate: true },
)
watch(
  controlsComponent,
  (component) => {
    if (!component) stopTour()
  },
  { immediate: true },
)

onMounted(() => {
  try {
    if (!viewport.value) return
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    viewport.value.appendChild(renderer.domElement)
    scene = new THREE.Scene()
    scene.background = new THREE.Color('#b8dbe3')
    scene.fog = new THREE.Fog('#b8dbe3', 180, 390)
    camera = new THREE.PerspectiveCamera(37, 1, 0.5, 600)
    camera.position.copy(focusCamera)
    controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(focusTarget)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.minDistance = 65
    controls.maxDistance = 250
    controls.minPolarAngle = 0.25
    controls.maxPolarAngle = Math.PI / 2.25
    controls.autoRotateSpeed = 0.7
    ambient = new THREE.HemisphereLight('#e8f8ff', '#7c9577', 2.4)
    sunlight = new THREE.DirectionalLight('#fff4dc', 3.2)
    sunlight.position.set(-50, 95, 35)
    sunlight.castShadow = true
    sunlight.shadow.mapSize.set(1024, 1024)
    sunlight.shadow.camera.left = -90
    sunlight.shadow.camera.right = 90
    sunlight.shadow.camera.top = 90
    sunlight.shadow.camera.bottom = -90
    sunlight.shadow.normalBias = 0.06
    scene.add(ambient, sunlight)
    applySceneConfig(true)
    buildLandscape()
    buildBuildings()
    renderer.domElement.addEventListener('pointerdown', handlePointerDown)
    renderer.domElement.addEventListener('pointerup', handlePointerUp)
    resizeObserver = new ResizeObserver(resizeScene)
    resizeObserver.observe(viewport.value)
    resizeScene()
    animationFrame = requestAnimationFrame(animate)
  } catch {
    sceneError.value =
      '当前浏览器无法启动三维场景，请开启 WebGL 硬件加速后重试。'
  }
})

onBeforeUnmount(() => {
  buildVersion++
  const currentScene = scene
  scene = undefined
  cancelAnimationFrame(animationFrame)
  clearInterval(playbackTimer)
  clearInterval(tourTimer)
  resizeObserver?.disconnect()
  controls?.dispose()
  if (currentScene) disposeObject(currentScene)
  renderer?.domElement.removeEventListener('pointerdown', handlePointerDown)
  renderer?.domElement.removeEventListener('pointerup', handlePointerUp)
  renderer?.dispose()
  renderer?.domElement.remove()
  labelElements.clear()
})
</script>

<style scoped>
.hospital-campus {
  --ink: #102769;
  --blue: #0877f6;
  --muted: #58729a;
  position: relative;
  isolation: isolate;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  container-type: size;
  line-height: 1.25;
  color: var(--ink);
  background: #b8dbe3;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
}
.campus-viewport {
  position: absolute;
  inset: 0;
}
.campus-viewport :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}
.glass-panel {
  background: linear-gradient(
    135deg,
    rgba(244, 253, 255, 0.94),
    rgba(218, 242, 255, 0.86)
  );
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow:
    0 5px 25px #275f7821,
    inset 0 0 24px #fff6;
  backdrop-filter: blur(14px);
  border-radius: 17px;
}
.campus-header {
  position: absolute;
  z-index: 5;
  top: 12px;
  left: 12px;
  right: 12px;
  min-height: 88px;
  padding: 12px 22px;
  display: flex;
  align-items: center;
  gap: 20px;
}
.hospital-brand {
  flex: 1.6;
  display: flex;
  align-items: center;
  gap: 15px;
  min-width: 270px;
}
.brand-rule {
  height: 53px;
  width: 7px;
  border-radius: 4px;
  background: #1685ff;
  box-shadow: -3px 0 0 #84c5ff;
}
.hospital-brand h1 {
  margin: 0;
  font-size: clamp(21px, 2.2vw, 35px);
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: 0.02em;
  line-height: 1.3;
}
.hospital-brand p {
  margin: 3px 0 0;
  font-size: 19px;
  font-weight: 700;
}
.hospital-brand p span {
  display: block;
  font-size: 8px;
  letter-spacing: 0.23em;
  margin-top: 2px;
  color: #4180ab;
}
.header-metric {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  border-left: 1px solid #b6d5e84f;
  padding-left: 15px;
}
.metric-icon {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  border-radius: 15px;
  background: #bce5ff70;
  color: #0675ed;
  font-size: 31px;
  font-weight: bold;
}
.header-metric small {
  display: block;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
}
.header-metric strong {
  display: block;
  font-size: clamp(21px, 2vw, 31px);
  line-height: 1.4;
  white-space: nowrap;
}
.header-metric em {
  font-size: 12px;
  font-style: normal;
  font-weight: 500;
}
.hospital-clock {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-left: 10px;
}
.hospital-clock span {
  font-size: 23px;
  font-weight: 700;
  white-space: nowrap;
}
.hospital-clock small {
  font-size: 9px;
  color: #4283a4;
  white-space: nowrap;
}
h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.02em;
  line-height: 1.3;
}
h2 > span {
  display: inline-block;
  margin-right: 6px;
  color: #0877eb;
  font-size: 26px;
  vertical-align: -1px;
}
.directory-panel {
  padding: 16px 17px 13px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
}
.section-caption {
  font-size: 8px;
  color: #5f8cbb;
  letter-spacing: 0.2em;
  margin: 0 0 4px 36px;
  flex-shrink: 0;
}
.building-row {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 12px;
  margin: 0;
  padding: 5px 8px;
  flex: 1;
  min-height: 0;
  line-height: 1.2;
  border-radius: 8px;
  border: 1px solid #d6eff7;
  background: #f1fbffa8;
  text-align: left;
  font-size: 14px;
  font-weight: 600;
  transition: background 0.2s;
  color: var(--ink);
  cursor: pointer;
}
.building-row.selected {
  color: #fff;
  background: linear-gradient(110deg, #1686ff, #0871f6);
  box-shadow: 0 4px 10px #1784ee2b;
  border-color: #62b7ff;
}
.building-number {
  background: #acd8f552;
  color: #1375d4;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
}
.selected .building-number {
  color: #fff;
  background: #b7e2ff38;
}
.row-arrow {
  margin-left: auto;
  font-size: 23px;
  line-height: 15px;
  opacity: 0.5;
}
.arrivals-panel {
  padding: 13px 15px 10px;
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.chart-legend {
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 10px;
  margin-top: 8px;
  white-space: nowrap;
}
.chart-legend span {
  margin-right: auto;
}
.chart-legend i,
.resource-row i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #0b7afb;
}
.chart-legend i.orange {
  background: #e99731;
}
.arrivals-chart {
  width: 100%;
  height: 0;
  flex: 1;
  min-height: 0;
  margin-top: 8px;
  overflow: hidden;
}
.chart-grid {
  fill: #52759c;
  font-size: 10px;
}
.chart-grid path {
  stroke: #aacbd8;
  stroke-width: 0.6;
  fill: none;
}
.chart-ticks {
  fill: #334c7b;
  font-size: 9px;
}
.campus-tabs {
  display: flex;
  position: absolute;
  top: 132px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  overflow: hidden;
  border-radius: 24px;
}
.campus-tabs button {
  color: var(--ink);
  min-width: 90px;
  padding: 10px 22px;
  font-size: 13px;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.campus-tabs button.active {
  color: #fff;
  background: linear-gradient(90deg, #64b8ff, #0476ff);
  box-shadow: inset 0 0 8px #c2e6ff;
}
.service-panel {
  padding: 16px 18px 12px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.service-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid #aed6e960;
  gap: 5px;
}
.status-badge {
  background: #cbebff;
  color: #2375bd;
  padding: 3px 7px;
  font-size: 9px;
  white-space: nowrap;
  border-radius: 7px;
}
.service-metric {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0 7px;
}
.service-metric > span {
  font-size: 24px;
  color: #117bea;
}
.service-metric label {
  font-size: 12px;
  font-weight: 600;
}
.service-metric strong {
  margin-left: auto;
  font-size: 27px;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.service-metric small {
  font-size: 11px;
  font-weight: normal;
}
.service-note {
  text-align: right;
  font-size: 9px;
  margin: -3px 0 4px;
  color: #60789b;
}
.service-open {
  border-top: 1px solid #accde455;
  border-bottom: 1px solid #accde455;
  padding: 13px 0;
  margin-top: 8px;
}
.resource-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  margin: 14px 0 9px;
}
.resource-heading h3 {
  font-size: 12px;
  margin: 0;
}
.resource-heading span {
  font-size: 8px;
  color: #7890a9;
}
.resource-row {
  display: flex;
  gap: 7px;
  align-items: center;
  font-size: 11px;
  margin-top: 4px;
}
.resource-row b {
  margin-left: 4px;
  font-size: 16px;
}
.resource-row i.muted {
  background: #a2c4de;
}
.resource-progress {
  background: #b4cfe2;
  border-radius: 5px;
  height: 22px;
  margin: 9px 0 13px;
  overflow: hidden;
}
.resource-progress span {
  display: block;
  background: #087df8;
  border-radius: 5px;
  height: 100%;
  text-align: center;
  color: #fff;
  font-size: 11px;
  line-height: 22px;
  transition: width 0.35s;
}
.zone-buttons {
  display: flex;
  gap: 8px;
}
.zone-buttons button {
  flex: 1;
  padding: 8px 3px;
  border: 1px solid #b4d9f0;
  border-radius: 7px;
  background: #dff5ff66;
  color: var(--ink);
  font-size: 12px;
  cursor: pointer;
}
.zone-buttons button.active {
  background: #087cf7;
  color: #fff;
  box-shadow: 0 3px 8px #1684ed35;
}
.zone-note {
  text-align: center;
  color: #7190aa;
  font-size: 8px;
  margin: 7px 0 0;
}
.emergency-panel {
  padding: 12px 17px 17px;
}
.emergency-panel h2 > span {
  color: #f47740;
}
.emergency-stats {
  display: flex;
  margin-top: 10px;
  gap: 8px;
}
.emergency-stats > div {
  flex: 1;
  text-align: center;
  border-right: 1px solid #abd0e4;
}
.emergency-stats > div:last-child {
  border: 0;
}
.emergency-stats small {
  display: block;
  color: #486e98;
  font-size: 9px;
  margin-bottom: 5px;
}
.emergency-stats b {
  font-size: 22px;
}
.emergency-stats b.danger {
  color: #ed754e;
}
.emergency-stats em {
  font-size: 10px;
  font-style: normal;
  font-weight: 500;
}
.building-labels {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 3;
}
.world-label {
  position: absolute;
  top: 0;
  left: 0;
  padding: 4px 9px;
  background: linear-gradient(180deg, #174b77, #0b304c);
  border: 1px solid #9ce6ff;
  box-shadow: 0 0 8px #1285ae66;
  color: #eafaff;
  font-size: 11px;
  border-radius: 5px;
  white-space: nowrap;
  cursor: pointer;
  pointer-events: auto;
}
.world-label span {
  margin-right: 5px;
}
.world-label i {
  position: absolute;
  top: 100%;
  left: 50%;
  height: 20px;
  width: 1px;
  background: #8ae4ff;
}
.world-label i::after {
  content: '';
  position: absolute;
  bottom: -4px;
  left: -3px;
  height: 7px;
  width: 7px;
  border: 1px solid #e3faff;
  border-radius: 50%;
  background: #007df7;
  box-shadow: 0 0 5px #7edeff;
}
.world-label.chosen {
  background: linear-gradient(180deg, #20adf9, #087fca);
  border-color: #dbfaff;
  box-shadow: 0 0 15px #1bd6ff66;
}
.world-label.emergency {
  background: linear-gradient(180deg, #ff9e79, #e65d46);
}
.map-compass {
  position: absolute;
  top: 175px;
  right: calc(clamp(210px, 20.5%, 305px) + 29px);
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 4;
  gap: 6px;
}
.map-compass b {
  font-size: 10px;
}
.map-compass > span {
  width: 35px;
  height: 35px;
  display: grid;
  place-items: center;
  background: #edfbffe8;
  border-radius: 50%;
  color: #1b7ee5;
  text-shadow: 0 -5px #f17f66;
}
.map-zoom {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 18px;
  background: #eaf9fff0;
  margin-top: 2px;
  box-shadow: 0 2px 8px #234d6b33;
}
.map-zoom button {
  background: none;
  border: 0;
  height: 28px;
  width: 33px;
  color: #165c9f;
  font-size: 21px;
  cursor: pointer;
}
.campus-controls {
  position: absolute;
  bottom: 101px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  display: flex;
  padding: 5px;
  border-radius: 28px;
}
.campus-controls button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  width: 64px;
  padding: 5px;
  border: 0;
  border-radius: 20px;
  color: #0e63af;
  background: transparent;
  font-size: 10px;
  cursor: pointer;
}
.campus-controls button > span {
  font-size: 24px;
  line-height: 28px;
}
.campus-controls button.active {
  background: linear-gradient(135deg, #28a9fc, #0876f4);
  color: #fff;
  box-shadow: 0 3px 9px #087bf33d;
}
.scene-hint {
  position: absolute;
  bottom: 69px;
  left: 50%;
  transform: translateX(-50%);
  color: #214c6b;
  font-size: 9px;
  background: #e6f8ffba;
  padding: 3px 10px;
  border-radius: 10px;
  white-space: nowrap;
}
.campus-timeline {
  position: absolute;
  z-index: 5;
  left: 12px;
  right: 12px;
  bottom: 12px;
  min-height: 47px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 8px 20px;
}
.campus-timeline > strong {
  font-size: 12px;
  white-space: nowrap;
}
.play-button {
  height: 28px;
  width: 28px;
  border: 0;
  border-radius: 50%;
  background: #087cf7;
  color: white;
  box-shadow: 0 0 0 4px #68c4ff2e;
  font-size: 12px;
  cursor: pointer;
}
.time-stops {
  display: flex;
  align-items: center;
  flex: 1;
  gap: 0;
}
.time-stops button {
  position: relative;
  flex: 1;
  display: flex;
  gap: 8px;
  justify-content: center;
  align-items: center;
  border: 0;
  border-radius: 25px;
  padding: 6px 10px;
  background: transparent;
  color: var(--ink);
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;
}
.time-stops button::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: #a7c9e0;
  z-index: -1;
}
.time-stops button i {
  display: block;
  width: 11px;
  height: 11px;
  border: 2px solid #7aa8cc;
  background: #e3f8ff;
  border-radius: 50%;
}
.time-stops button.current {
  background: #addcff;
  color: #0663ce;
  box-shadow: 0 0 11px #6dbeff55;
}
.time-stops button.current i {
  background: #0879f1;
  border-color: #effbff;
}
.time-stops button b {
  font-size: 13px;
}
.demo-label {
  font-size: 8px;
  color: #698ba5;
  white-space: nowrap;
}
.scene-error {
  position: absolute;
  z-index: 6;
  top: 48%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 20px;
  max-width: 40%;
  background: #effbffed;
  border: 1px solid #93c1dc;
  border-radius: 12px;
  font-size: 14px;
}
.is-night {
  --ink: #d8efff;
  --muted: #98bbdb;
}
.is-night .glass-panel {
  background: linear-gradient(135deg, #153953ef, #174362e0);
  border-color: #8dd3ff47;
  box-shadow: 0 3px 22px #0003;
}
.is-night .building-row {
  background: #17405dba;
  color: #d6edff;
  border-color: #68b2db25;
}
.is-night .building-row.selected {
  background: #0876d3;
}
.is-night .service-note,
.is-night .zone-note,
.is-night .resource-heading span,
.is-night .emergency-stats small {
  color: #a1bfd7;
}
.is-night .campus-tabs button,
.is-night .zone-buttons button {
  color: #d5efff;
}
.is-night .campus-controls button {
  color: #b4e0ff;
}
.is-night .scene-hint {
  background: #183a54dd;
  color: #bbe5ff;
}
.is-night .chart-ticks,
.is-night .chart-grid {
  fill: #a3c3db;
}
@container (min-height: 900px) {
  .campus-header {
    min-height: 100px;
  }
  .campus-tabs {
    top: 132px;
  }
  .directory-panel {
    padding: 20px;
  }
  .building-row {
    padding: 9px 11px;
    margin: 0;
  }
  .service-panel {
    padding: 22px;
  }
  .service-metric {
    padding-top: 15px;
    padding-bottom: 10px;
  }
  .service-open {
    padding: 13px 0;
  }
  .zone-buttons button {
    padding: 9px 4px;
  }
  .resource-progress {
    margin: 10px 0 13px;
  }
}
@container (max-height: 760px) {
  .campus-header {
    min-height: 73px;
    padding-top: 8px;
    padding-bottom: 8px;
  }
  .campus-tabs {
    top: 100px;
  }
  .hospital-brand p {
    font-size: 15px;
  }
  .hospital-brand p span {
    display: none;
  }
  .brand-rule {
    height: 45px;
  }
  .directory-panel {
    padding: 11px 14px 8px;
  }
  .building-row {
    padding: 5px;
    font-size: 12px;
    margin: 0;
  }
  .section-caption {
    margin-bottom: 7px;
  }
  .service-panel {
    padding: 10px 14px 8px;
    min-height: 0;
  }
  .service-metric {
    padding: 9px 0 7px;
    gap: 7px;
  }
  .service-metric strong {
    font-size: 23px;
  }
  .resource-heading {
    margin: 9px 0 5px;
  }
  .resource-progress {
    margin: 6px 0 9px;
    height: 18px;
  }
  .resource-progress span {
    line-height: 18px;
  }
  .zone-buttons button {
    padding: 6px 3px;
  }
  .emergency-panel {
    padding: 8px 13px 10px;
  }
  .emergency-stats {
    margin-top: 5px;
  }
  .arrivals-panel {
    min-height: 0;
    padding: 8px 12px;
  }
  .chart-legend {
    font-size: 8px;
  }
  .arrivals-chart {
    min-height: 0;
    margin-top: 3px;
  }
  h2 {
    font-size: 17px;
  }
  h2 > span {
    font-size: 22px;
  }
  .campus-controls {
    bottom: 84px;
  }
  .scene-hint {
    bottom: 58px;
  }
  .campus-timeline {
    bottom: 8px;
    min-height: 42px;
  }
  .map-compass {
    top: 155px;
  }
}
@media (max-width: 1100px) {
  .campus-header {
    gap: 10px;
    padding-left: 15px;
    padding-right: 15px;
  }
  .hospital-brand {
    min-width: 245px;
  }
  .hospital-brand h1 {
    font-size: 23px;
  }
  .metric-icon {
    display: none;
  }
  .header-metric {
    padding-left: 10px;
  }
  .hospital-clock span {
    font-size: 18px;
  }
  .hospital-clock small {
    font-size: 7px;
  }
  .map-compass {
    right: 234px;
  }
  .campus-tabs button {
    min-width: 75px;
    padding-left: 12px;
    padding-right: 12px;
  }
  .demo-label {
    display: none;
  }
  .campus-controls button {
    width: 54px;
  }
  .service-heading {
    gap: 2px;
  }
  .service-heading h2 {
    font-size: 16px;
  }
  .service-metric label {
    font-size: 11px;
  }
  .service-metric strong {
    font-size: 22px;
  }
  .resource-heading span {
    font-size: 7px;
  }
}
@media (max-width: 760px) {
  .hospital-campus {
    min-height: 0;
  }
  .campus-header {
    top: 7px;
    left: 7px;
    right: 7px;
    min-height: 77px;
    gap: 5px;
    border-radius: 11px;
    padding: 10px;
  }
  .hospital-brand {
    min-width: 0;
    flex: 2;
    gap: 8px;
  }
  .hospital-brand h1 {
    font-size: 17px;
  }
  .hospital-brand p {
    font-size: 12px;
  }
  .brand-rule {
    height: 36px;
    width: 4px;
  }
  .header-metric {
    padding-left: 6px;
    flex: 0.7;
  }
  .header-metric small {
    font-size: 8px;
  }
  .header-metric strong {
    font-size: 17px;
  }
  .header-metric em {
    font-size: 8px;
  }
  .header-metric:nth-of-type(4),
  .hospital-clock {
    display: none;
  }
  .directory-panel {
    padding: 10px;
    border-radius: 11px;
  }
  .section-caption {
    display: none;
  }
  h2 {
    font-size: 14px;
  }
  h2 > span {
    font-size: 18px;
  }
  .building-row {
    padding: 4px;
    gap: 6px;
    font-size: 11px;
  }
  .building-number {
    font-size: 11px;
    padding: 2px 5px;
  }
  .arrivals-panel {
    display: none;
  }
  .service-panel {
    flex: none;
    padding: 10px;
    min-height: 0;
    border-radius: 11px;
  }
  .service-heading h2 {
    font-size: 14px;
  }
  .status-badge {
    font-size: 7px;
    padding: 2px 4px;
  }
  .service-metric {
    padding: 8px 0 4px;
    gap: 5px;
  }
  .service-metric > span {
    font-size: 17px;
  }
  .service-metric label {
    font-size: 9px;
  }
  .service-metric strong {
    font-size: 21px;
  }
  .service-metric small {
    font-size: 9px;
  }
  .service-note {
    display: none;
  }
  .resource-heading,
  .resource-row,
  .resource-progress,
  .zone-buttons,
  .zone-note,
  .emergency-panel {
    display: none;
  }
  .service-open {
    margin-top: 4px;
    border-bottom: 0;
    padding-top: 6px;
  }
  .campus-tabs {
    top: 98px;
    left: auto;
    right: 7px;
    transform: none;
  }
  .campus-tabs button {
    min-width: 53px;
    padding: 7px 8px;
    font-size: 10px;
  }
  .world-label {
    font-size: 9px;
    padding: 3px 5px;
  }
  .world-label span {
    margin-right: 2px;
  }
  .map-compass {
    top: 140px;
    right: 12px;
  }
  .campus-controls {
    bottom: 88px;
    left: 12px;
    transform: none;
    padding: 3px;
    border-radius: 18px;
  }
  .campus-controls button {
    width: 36px;
    font-size: 8px;
    padding: 4px 1px;
    border-radius: 14px;
  }
  .campus-controls button > span {
    font-size: 18px;
    line-height: 20px;
  }
  .scene-hint {
    display: none;
  }
  .campus-timeline {
    left: 7px;
    right: 7px;
    bottom: 9px;
    gap: 7px;
    padding: 8px;
    border-radius: 10px;
  }
  .campus-timeline > strong {
    font-size: 9px;
  }
  .play-button {
    flex-shrink: 0;
    width: 23px;
    height: 23px;
    font-size: 9px;
  }
  .time-stops button {
    gap: 4px;
    padding: 7px 5px;
    font-size: 8px;
  }
  .time-stops button i {
    width: 7px;
    height: 7px;
    border-width: 1px;
  }
  .time-stops button b {
    font-size: 10px;
  }
  .time-stops button > span {
    display: none;
  }
  .scene-error {
    max-width: 55%;
    font-size: 12px;
  }
}
/* 默认区域跟随容器适配，显式 position 通过行内样式覆盖这些布局。 */
.component-shell {
  position: absolute;
  z-index: 5;
  top: 30%;
  left: 30%;
  width: 40%;
  height: 25%;
  min-width: 0;
  min-height: 0;
  max-width: calc(100% - 24px);
  box-sizing: border-box;
  overflow: hidden;
  --panel-top: 132px;
  --panel-bottom: 78px;
  --panel-gap: 12px;
  --emergency-height: 118px;
  --side-width: clamp(210px, 20.5%, 305px);
}
.component-shell.is-editable {
  cursor: pointer;
}
.component-shell.is-editable:hover {
  outline: 2px dashed #0a8aff;
  outline-offset: 2px;
}
.component-shell.component-is-selected {
  outline: 3px solid #ffae32;
  outline-offset: 2px;
}
.component-edit-label {
  position: absolute;
  z-index: 8;
  top: 2px;
  right: 4px;
  max-width: 85%;
  border-radius: 4px;
  padding: 2px 5px;
  color: #fff;
  background: #164b7c;
  font-size: 9px;
  line-height: 1.3;
  opacity: 0;
  pointer-events: none;
}
.component-shell:hover > .component-edit-label,
.component-is-selected > .component-edit-label {
  opacity: 1;
}
.campus-header {
  height: 106px;
  min-height: 0;
  pointer-events: none;
}
.component-shell.slot-title {
  top: 24px;
  left: 32px;
  width: 29%;
  height: 82px;
}
.component-shell.slot-title .hospital-brand {
  min-width: 0;
  height: 100%;
}
.component-shell.slot-visits,
.component-shell.slot-waiting,
.component-shell.slot-services {
  top: 25px;
  width: 17%;
  height: 78px;
}
.component-shell.slot-visits {
  left: 32%;
}
.component-shell.slot-waiting {
  left: 51%;
}
.component-shell.slot-services {
  left: 70%;
}
.component-shell.slot-clock {
  top: 34px;
  left: 89%;
  width: 10%;
  height: 66px;
}
.component-shell.slot-clock .hospital-clock {
  padding-left: 0;
}
.component-shell.slot-navigation {
  top: var(--panel-top);
  left: 12px;
  width: var(--side-width);
  height: calc(
    (100% - var(--panel-top) - var(--panel-bottom) - var(--panel-gap)) * 0.62
  );
}
.component-shell.slot-arrivals {
  top: calc(
    var(--panel-top) +
      (100% - var(--panel-top) - var(--panel-bottom) - var(--panel-gap)) *
      0.62 + var(--panel-gap)
  );
  left: 12px;
  bottom: var(--panel-bottom);
  width: var(--side-width);
  height: auto;
}
.component-shell.slot-resource {
  top: var(--panel-top);
  left: auto;
  right: 12px;
  bottom: calc(
    var(--panel-bottom) + var(--emergency-height) + var(--panel-gap)
  );
  width: var(--side-width);
  height: auto;
}
.component-shell.slot-emergency {
  top: auto;
  left: auto;
  right: 12px;
  bottom: var(--panel-bottom);
  width: var(--side-width);
  height: var(--emergency-height);
}
.component-shell.slot-tabs {
  top: var(--panel-top);
  left: 50%;
  width: auto;
  height: auto;
  transform: translateX(-50%);
}
.component-shell.slot-controls {
  top: auto;
  left: 50%;
  bottom: 101px;
  width: auto;
  height: auto;
  transform: translateX(-50%);
}
.component-shell.slot-timeline {
  top: auto;
  left: 12px;
  right: 12px;
  bottom: 12px;
  width: auto;
  height: 47px;
  min-height: 0;
}
.component-shell.slot-text {
  padding: 15px;
}
.component-shell.header-metric:not(.slot-visits):not(.slot-waiting):not(
    .slot-services
  ) {
  padding: 15px;
}
.component-shell .brand-rule,
.component-shell .resource-progress > span,
.component-shell .zone-buttons > button.active,
.component-shell .play-button {
  background: var(--component-accent, #087cf7);
}
.component-shell .metric-icon,
.component-shell h2 > span,
.component-shell .service-metric > span,
.component-shell .campus-controls > button {
  color: var(--component-accent, #0877eb);
}
.component-shell .resource-row > i {
  background: var(--component-accent, #087cf7);
}
.component-shell .resource-row > i.muted {
  background: #a2c4de;
}
.component-shell .danger {
  color: var(--component-accent, #ed754e);
}
.component-shell.service-panel {
  overflow: auto;
}
.component-shell .chart-legend {
  flex-shrink: 0;
}
.component-shell .arrivals-chart {
  display: block;
}
.component-text {
  padding: 12px;
}
.component-text p {
  margin-top: 8px;
  white-space: pre-wrap;
}
.component-text small {
  display: block;
  margin-top: 5px;
}
.model-errors {
  position: absolute;
  z-index: 7;
  top: 165px;
  left: 50%;
  transform: translateX(-50%);
  max-width: 40%;
  padding: 8px 12px;
  border-radius: 8px;
  background: #fff7e9eb;
  color: #9c5120;
  font-size: 11px;
}
.model-errors p {
  margin: 3px 0;
}
@container (max-height: 760px) {
  .component-shell {
    --panel-top: 100px;
    --panel-bottom: 69px;
    --panel-gap: 8px;
    --emergency-height: 97px;
  }
  .campus-header {
    height: 73px;
  }
  .component-shell.slot-title {
    top: 21px;
    height: 56px;
  }
  .component-shell.slot-visits,
  .component-shell.slot-waiting,
  .component-shell.slot-services {
    top: 21px;
    height: 55px;
  }
  .component-shell.slot-clock {
    top: 27px;
    height: 48px;
  }
  .component-shell.slot-controls {
    bottom: 84px;
  }
  .component-shell.slot-timeline {
    bottom: 8px;
    height: 46px;
  }
}
@media (max-width: 1100px) {
  .component-shell {
    --side-width: 208px;
  }
  .component-shell.slot-title {
    left: 27px;
    width: 28%;
  }
}
@media (max-width: 760px) {
  .component-shell {
    --side-width: 150px;
    --panel-top: 150px;
    --panel-bottom: 72px;
  }
  .campus-header {
    height: 125px;
  }
  .component-shell.slot-title {
    top: 17px;
    left: 18px;
    width: 52%;
    height: 57px;
  }
  .component-shell.slot-visits {
    display: flex;
    top: 20px;
    left: 58%;
    width: 19%;
    height: 50px;
  }
  .component-shell.slot-waiting {
    display: flex;
    top: 20px;
    left: 78%;
    width: 20%;
    height: 50px;
  }
  .component-shell.slot-services {
    display: flex;
    top: 79px;
    left: 58%;
    width: 39%;
    height: 43px;
  }
  .component-shell.slot-clock {
    display: block;
    top: 86px;
    left: 22px;
    width: 47%;
    height: 38px;
  }
  .component-shell.slot-clock .hospital-clock {
    display: flex;
    flex-direction: row;
    align-items: center;
  }
  .component-shell.slot-clock .hospital-clock span {
    font-size: 14px;
  }
  .component-shell.slot-clock .hospital-clock small {
    font-size: 8px;
  }
  .component-shell.slot-navigation {
    height: 250px;
    left: 7px;
  }
  .component-shell.slot-arrivals {
    display: flex;
    top: 412px;
    bottom: 74px;
    left: 7px;
    height: auto;
  }
  .component-shell.slot-resource {
    right: 7px;
    width: 172px;
    top: 195px;
    bottom: 187px;
  }
  .component-shell.slot-emergency {
    display: block;
    right: 7px;
    width: 172px;
    height: 105px;
  }
  .component-shell.slot-tabs {
    top: 150px;
    right: 7px;
    left: auto;
    transform: none;
  }
  .component-shell.slot-controls {
    left: 12px;
    bottom: 86px;
    transform: none;
  }
  .component-shell.slot-timeline {
    left: 7px;
    right: 7px;
    bottom: 9px;
    height: 46px;
  }
  .component-shell .resource-heading,
  .component-shell .resource-row,
  .component-shell .resource-progress,
  .component-shell .zone-buttons,
  .component-shell .zone-note {
    display: flex;
  }
  .component-shell .resource-progress {
    display: block;
    flex-shrink: 0;
  }
  .component-shell .emergency-stats {
    gap: 3px;
  }
  .component-shell .emergency-stats small {
    font-size: 8px;
  }
  .component-shell .emergency-stats b {
    font-size: 18px;
  }
  .component-shell.service-panel {
    gap: 5px;
  }
  .component-shell .arrivals-chart {
    display: block;
  }
  .model-errors {
    top: 150px;
    max-width: 55%;
  }
}
.component-shell.has-font-size h1,
.component-shell.has-font-size h2,
.component-shell.has-font-size.header-metric strong,
.component-shell.has-font-size .service-metric strong,
.component-shell.has-font-size .emergency-stats b,
.component-shell.has-font-size .hospital-clock span,
.component-shell.has-font-size .component-text p {
  font-size: var(--component-font-size);
}
</style>
