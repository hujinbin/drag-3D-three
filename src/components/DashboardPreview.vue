<template>
  <section
    class="dashboard"
    :class="[
      `theme-${canvas?.theme || 'default'}`,
      { 'has-heading': !!canvas?.title },
    ]"
    :style="dashboardStyle"
  >
    <header v-if="canvas?.title" class="dashboard-heading">
      <div class="heading-title">
        <h1>{{ canvas.title }}</h1>
        <p v-if="canvas.subtitle">{{ canvas.subtitle }}</p>
      </div>
    </header>
    <div v-if="displayMetrics.length" class="dashboard-metrics">
      <div
        v-for="(metric, index) in displayMetrics"
        :key="index"
        class="dashboard-metric"
      >
        <div>
          <span class="metric-label">{{ metric.label }}</span>
          <div class="metric-reading">
            <strong>{{ metric.value }}</strong
            ><small>{{ metric.unit }}</small>
          </div>
        </div>
      </div>
    </div>
    <div class="dashboard-content">
      <slot>
        <div v-if="displayCharts.length === 0" class="dashboard-empty">
          暂无图表数据
        </div>
        <article
          v-for="chart in displayCharts"
          :key="chart.id"
          class="dashboard-panel"
          :style="chartStyle(chart)"
        >
          <div class="dashboard-panel-heading">
            <h2>{{ chart.title }}</h2>
            <button
              v-if="sourceErrors[chart.id]"
              class="source-error"
              @click="refreshBinding(chart)"
            >
              数据加载失败，重试
            </button>
          </div>
          <div class="dashboard-chart">
            <VChart
              v-if="chart.type !== 'map' || mapReady"
              :option="getChartOption(chart, canvas?.theme)"
              autoresize
            />
            <div v-else class="map-status">
              <button v-if="mapError" @click="loadMap">
                地图加载失败，点击重试
              </button>
              <span v-else>地图加载中...</span>
            </div>
          </div>
        </article>
      </slot>
    </div>
    <div v-if="sourceErrors['canvas-metrics']" class="metrics-error">
      <button @click="refreshBinding(metricsBinding)">
        指标加载失败，点击重试
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { getMap, use, registerMap } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import {
  BarChart,
  LineChart,
  PieChart,
  GaugeChart,
  MapChart,
} from 'echarts/charts'
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  GeoComponent,
  VisualMapComponent,
} from 'echarts/components'
import VChart from 'vue-echarts'
import type {
  CanvasConfig,
  ScreenChart,
  ScreenDataBinding,
} from '../stores/cases'
import { getChartOption, validateChartData } from '../utils/chartOptions'
import { useScreenDataSources } from '../composables/useScreenDataSources'
import { cloneData } from '../utils/screenDataSource'

use([
  CanvasRenderer,
  BarChart,
  LineChart,
  PieChart,
  GaugeChart,
  MapChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  GeoComponent,
  VisualMapComponent,
])
const props = withDefaults(
  defineProps<{
    charts: ScreenChart[]
    canvas?: Partial<CanvasConfig>
    runDataSources?: boolean
  }>(),
  { runDataSources: true },
)
const displayCharts = ref<ScreenChart[]>([])
const displayMetrics = ref<NonNullable<CanvasConfig['metrics']>>([])
watch(
  () => props.charts,
  (charts) => {
    displayCharts.value = cloneData(charts)
  },
  { deep: true, immediate: true },
)
watch(
  () => props.canvas?.metrics,
  (metrics) => {
    displayMetrics.value = cloneData(metrics || [])
  },
  { deep: true, immediate: true },
)
const metricsBinding = computed<ScreenDataBinding>(() => ({
  id: 'canvas-metrics',
  data: displayMetrics.value,
  dataSource: props.canvas?.metricsDataSource,
  refreshInterval: props.canvas?.metricsRefreshInterval,
}))
const { errors: sourceErrors, refreshBinding } = useScreenDataSources(
  () => [...displayCharts.value, metricsBinding.value],
  {
    enabled: () => props.runDataSources,
    validate(binding, data) {
      if (binding.id === 'canvas-metrics') {
        if (
          !Array.isArray(data) ||
          data.some(
            (metric) =>
              !metric ||
              typeof metric.label !== 'string' ||
              !['string', 'number'].includes(typeof metric.value),
          )
        ) {
          throw new Error('指标数据格式有误')
        }
        return
      }
      const chart = displayCharts.value.find((item) => item.id === binding.id)
      if (chart) validateChartData(chart.type, data)
    },
    onData(binding, data) {
      if (binding.id === 'canvas-metrics') displayMetrics.value = data
    },
  },
)
const mapReady = ref(false)
const mapError = ref(false)
let mapRequest: AbortController | undefined
const dashboardStyle = computed(() => ({
  backgroundColor: props.canvas?.backgroundColor || '#071724',
  ...(props.canvas?.backgroundImage
    ? {
        backgroundImage: `url(${JSON.stringify(props.canvas.backgroundImage)})`,
        backgroundSize: 'cover',
      }
    : {}),
}))
const chartStyle = (chart: ScreenChart) => ({
  left: `${chart.position.x}%`,
  top: `${chart.position.y}%`,
  width: `${chart.position.width}%`,
  height: `${chart.position.height}%`,
})
async function loadMap() {
  if (getMap('china')) {
    mapReady.value = true
    return
  }
  mapRequest?.abort()
  const controller = new AbortController()
  mapRequest = controller
  mapError.value = false
  try {
    const response = await fetch(
      'https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json',
      { signal: controller.signal },
    )
    if (!response.ok) throw new Error('地图加载失败')
    registerMap('china', await response.json())
    mapReady.value = true
  } catch (error) {
    if (controller.signal.aborted) return
    console.error('地图加载失败', error)
    mapError.value = true
  }
}
watch(
  () => displayCharts.value.some((chart) => chart.type === 'map'),
  (hasMap) => {
    if (hasMap && !mapReady.value) void loadMap()
  },
  { immediate: true },
)
onBeforeUnmount(() => mapRequest?.abort())
</script>

<style scoped>
.source-error {
  color: #fda4af;
  font-size: 10px;
}
.metrics-error {
  position: absolute;
  right: 12px;
  top: 12px;
  color: #fda4af;
  font-size: 11px;
  z-index: 10;
}
.map-status {
  height: 100%;
  display: grid;
  place-items: center;
  color: #94a3b8;
  font-size: 12px;
}

.dashboard-empty {
  height: 100%;
  display: grid;
  place-items: center;
  color: #94a3b8;
}
.dashboard {
  --accent: #29d9f5;
  --accent-rgb: 41, 217, 245;
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  color: #d7eafa;
  padding: 0;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  position: relative;
  background-image:
    linear-gradient(rgba(44, 100, 138, 0.065) 1px, transparent 1px),
    linear-gradient(90deg, rgba(44, 100, 138, 0.065) 1px, transparent 1px);
  background-size: 36px 36px;
}
.theme-hospital {
  --accent: #30d9c4;
  --accent-rgb: 48, 217, 196;
}
.theme-logistics {
  --accent: #ffbf63;
  --accent-rgb: 255, 191, 99;
}
.has-heading {
  padding: 0 1.2%;
}
.dashboard-heading {
  flex: 0 0 11%;
  min-height: 65px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid rgba(var(--accent-rgb), 0.35);
  position: relative;
  margin-bottom: 1.2%;
}
.dashboard-heading:after {
  content: '';
  position: absolute;
  width: 27%;
  height: 3px;
  left: 36.5%;
  bottom: -2px;
  background: var(--accent);
  box-shadow: 0 0 24px rgba(var(--accent-rgb), 0.45);
  clip-path: polygon(0 0, 100% 0, 97% 100%, 3% 100%);
}
.heading-title {
  text-align: center;
}
.heading-title h1 {
  font-size: clamp(18px, 2.1vw, 36px);
  font-weight: 700;
  letter-spacing: 0.13em;
  color: #e4f6ff;
  margin: 0;
}
.heading-title p {
  margin: 5px 0 0;
  color: var(--accent);
  font-size: 10px;
  letter-spacing: 0.26em;
}
.dashboard-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 1.1%;
  flex: 0 0 auto;
  grid-auto-rows: minmax(72px, auto);
  max-height: 35%;
  overflow: auto;
  min-height: 65px;
  margin-bottom: 1.2%;
}
.dashboard-metric {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 14px;
  border: 1px solid rgba(var(--accent-rgb), 0.18);
  background: linear-gradient(
    105deg,
    rgba(var(--accent-rgb), 0.085),
    rgba(10, 35, 55, 0.6)
  );
  position: relative;
  overflow: hidden;
  min-width: 0;
}
.metric-label {
  font-size: clamp(10px, 0.8vw, 14px);
  color: #95b3c9;
  white-space: nowrap;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dashboard-metric > div {
  min-width: 0;
  width: 100%;
}
.metric-reading {
  display: flex;
  align-items: baseline;
  gap: 7px;
}
.metric-reading strong {
  font-size: clamp(22px, 2.25vw, 39px);
  font-family: Consolas, monospace;
  font-weight: 600;
  letter-spacing: 0.025em;
  color: #ecf8ff;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.metric-reading small {
  font-size: 10px;
  color: var(--accent);
}
.dashboard-content {
  flex: 1;
  min-height: 0;
  position: relative;
}
.dashboard :deep(.dashboard-panel) {
  position: absolute;
  display: flex;
  flex-direction: column;
  background: linear-gradient(
    135deg,
    rgba(13, 43, 65, 0.92),
    rgba(7, 25, 43, 0.86)
  );
  border: 1px solid rgba(var(--accent-rgb), 0.23);
  border-radius: 2px;
  overflow: hidden;
  box-shadow: inset 0 0 24px rgba(var(--accent-rgb), 0.025);
}
.dashboard :deep(.dashboard-panel):before {
  position: absolute;
  content: '';
  left: 0;
  top: 0;
  width: 23px;
  height: 2px;
  background: var(--accent);
  z-index: 1;
}
.dashboard :deep(.dashboard-panel-heading) {
  min-height: 30px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px;
  border-bottom: 1px solid rgba(var(--accent-rgb), 0.13);
  background: linear-gradient(
    90deg,
    rgba(var(--accent-rgb), 0.065),
    transparent
  );
}
.dashboard :deep(.dashboard-panel-heading h2),
.dashboard :deep(.dashboard-panel-heading h3) {
  font-size: clamp(10px, 0.95vw, 15px);
  letter-spacing: 0.04em;
  font-weight: 500;
  color: #d2e7f6;
  margin: 0;
}
.dashboard :deep(.dashboard-panel-heading > span) {
  font-size: 8px;
  color: #52778f;
  letter-spacing: 0.1em;
}
.dashboard :deep(.dashboard-chart) {
  flex: 1;
  min-height: 0;
}
.theme-default :deep(.dashboard-panel) {
  background: #1f2937;
  border-color: #374151;
}
.theme-default :deep(.dashboard-panel-heading) {
  background: #374151;
}
.dashboard-chart > div {
  height: 100%;
  width: 100%;
}
@media (max-width: 900px) {
  .dashboard-metric {
    padding: 6px 8px;
  }
  .dashboard :deep(.dashboard-panel-heading) {
    padding: 6px 8px;
  }
}
</style>
