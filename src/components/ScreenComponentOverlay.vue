<template>
  <div class="screen-components">
    <article
      v-for="(component, index) in visibleComponents"
      :key="component.id"
      :data-component-id="component.id"
      class="screen-component"
      :class="{ editable: editMode, selected: selectedId === component.id }"
      :style="componentStyle(component, index)"
      @click.stop="emit('component-selected', component.id)"
    >
      <h3 v-if="component.title">{{ component.title }}</h3>
      <div v-if="component.type === 'metric'" class="metric-value">
        {{ reading(component.data?.value)
        }}<small>{{ component.config?.unit }}</small>
      </div>
      <p v-else-if="component.type === 'text'" class="text-value">
        {{ reading(component.data?.text) }}
      </p>
      <VChart
        v-else-if="component.type === 'line'"
        :option="lineOption(component)"
        autoresize
        class="component-chart"
      />
      <div v-else-if="component.type === 'resource'" class="resource-values">
        <div v-for="field in resourceFields" :key="field.key">
          <span>{{ field.label }}</span
          ><b>{{ reading(resourceData(component)?.[field.key]) }}</b>
        </div>
      </div>
      <div v-else-if="component.type === 'emergency'" class="resource-values">
        <div v-for="field in emergencyFields" :key="field.key">
          <span>{{ field.label }}</span
          ><b>{{ reading(component.data?.[field.key]) }}</b>
        </div>
      </div>
      <div v-else class="component-items">
        <button
          v-for="(item, itemIndex) in items(component)"
          :key="item.id || itemIndex"
          type="button"
          @click.stop="activate(component, item)"
        >
          {{ item.label || item.name || item.time || item.id }}
        </button>
        <p v-if="items(component).length === 0" class="empty">暂无数据</p>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import {
  TooltipComponent,
  LegendComponent,
  GridComponent
} from 'echarts/components'
import VChart from 'vue-echarts'
import type { ScreenComponent, ScreenElement } from '../stores/cases'
import { getChartOption } from '../utils/chartOptions'

use([
  CanvasRenderer,
  LineChart,
  TooltipComponent,
  LegendComponent,
  GridComponent
])
const props = defineProps<{
  components: ScreenComponent[]
  elements?: ScreenElement[]
  activeElementId?: string
  editMode?: boolean
  selectedId?: string | null
}>()
const emit = defineEmits<{
  'component-selected': [id: string]
  'element-selected': [id: string]
  action: [id: string]
}>()
const visibleComponents = computed(() =>
  props.components.filter((component) => component.visible !== false)
)
const resourceFields = [
  { key: 'waiting', label: '候诊人数' },
  { key: 'waitMinutes', label: '等候分钟' },
  { key: 'open', label: '已开放' },
  { key: 'total', label: '服务点总数' }
]
const resourceData = (component: ScreenComponent) =>
  component.config?.binding === 'selected-element'
    ? props.elements?.find((element) => element.id === props.activeElementId)
        ?.data
    : component.data
const emergencyFields = [
  { key: 'waiting', label: '待接诊' },
  { key: 'occupied', label: '留观占用' },
  { key: 'beds', label: '床位总数' },
  { key: 'open', label: '开放服务点' }
]
const reading = (value: any) =>
  value === undefined || value === null ? '—' : String(value)
const items = (component: ScreenComponent): Record<string, any>[] =>
  Array.isArray(component.data?.items) ? component.data.items : []

function componentStyle(component: ScreenComponent, index: number) {
  const position = component.position || {
    x: 3,
    y: 5 + index * 22,
    width: 25,
    height: 19
  }
  return {
    left: `${position.x}%`,
    top: `${position.y}%`,
    width: `${position.width}%`,
    height: `${position.height}%`,
    '--accent': component.config?.color || '#1679ed',
    fontSize: `${component.config?.fontSize || 16}px`,
    background: component.config?.backgroundColor || 'rgba(255,255,255,.92)'
  }
}

function lineOption(component: ScreenComponent) {
  return getChartOption({
    id: component.id,
    type: 'line',
    title: component.title,
    position: component.position || { x: 0, y: 0, width: 100, height: 100 },
    data: component.data || {},
    option: component.config?.option
  })
}

function activate(component: ScreenComponent, item: Record<string, any>) {
  emit('component-selected', component.id)
  if (component.type === 'navigation' && (item.elementId || item.id))
    emit('element-selected', item.elementId || item.id)
  if (component.type === 'controls') emit('action', item.id)
}
</script>

<style scoped>
.screen-components {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.screen-component {
  position: absolute;
  display: flex;
  flex-direction: column;
  pointer-events: auto;
  overflow: hidden;
  padding: 14px;
  border: 1px solid #b9d4e7;
  border-radius: 9px;
  color: #173a5b;
  box-shadow: 0 5px 25px #17365515;
}
.screen-component.editable {
  cursor: pointer;
}
.screen-component.selected {
  outline: 3px solid #1684ff;
  outline-offset: 2px;
}
h3 {
  font-size: 0.85em;
  margin: 0 0 8px;
  color: var(--accent);
  font-weight: 700;
}
.metric-value {
  margin: auto 0;
  font-size: 2em;
  font-weight: 700;
  color: var(--accent);
}
small {
  margin-left: 7px;
  font-size: 0.35em;
}
.text-value {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.component-chart {
  flex: 1;
  min-height: 0;
  width: 100%;
}
.resource-values {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  flex: 1;
}
.resource-values div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}
.resource-values span {
  font-size: 0.65em;
}
.resource-values b {
  color: var(--accent);
}
.component-items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  overflow: auto;
}
.component-items button {
  padding: 6px 10px;
  background: #e9f3ff;
  color: var(--accent);
  border-radius: 5px;
  font-size: 0.75em;
}
.empty {
  color: #7d92a5;
  font-size: 0.8em;
}
</style>
