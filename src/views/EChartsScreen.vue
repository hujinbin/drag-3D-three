<template>
  <div class="h-screen w-screen bg-gray-900 flex flex-col">
    <!-- 顶部工具栏 -->
    <div class="bg-gray-800 border-b border-gray-700 px-6 py-3 flex items-center justify-between z-50">
      <div class="flex items-center space-x-4">
        <button
          @click="goBack"
          class="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors flex items-center gap-1"
        >&larr; 返回</button>
        <h1 class="text-xl font-bold text-white">{{ templateName }}</h1>
        <span class="text-xs px-2 py-0.5 rounded-full"
          :class="isEditMode ? 'bg-emerald-900/50 text-emerald-400' : 'bg-slate-700 text-slate-400'"
        >{{ isEditMode ? '编辑模式' : '预览模式' }}</span>
      </div>

      <div class="flex items-center space-x-2">
        <button
          @click="isEditMode = !isEditMode"
          :class="[
            'px-4 py-2 text-white rounded-lg transition-colors flex items-center gap-2',
            isEditMode ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-gray-700 hover:bg-gray-600'
          ]"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
          </svg>
          {{ isEditMode ? '完成编辑' : '编辑布局' }}
        </button>

        <!-- 添加图表（带类型选择下拉） -->
        <div v-if="isEditMode" class="relative group">
          <button
            @click="showChartTypeMenu = !showChartTypeMenu"
            class="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            添加图表
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3 transition-transform" :class="{ 'rotate-180': showChartTypeMenu }" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
          </button>

          <!-- 图表类型选择菜单 -->
          <Transition name="fade">
            <div v-if="showChartTypeMenu"
              class="absolute right-0 top-full mt-2 w-56 bg-gray-800 rounded-lg shadow-2xl border border-gray-700 overflow-hidden z-50"
            >
              <div class="px-3 py-2 text-xs font-medium text-gray-400 border-b border-gray-700">选择图表类型</div>
              <button
                v-for="ct in chartTypes" :key="ct.type"
                @click="addChartWithType(ct.type)"
                class="w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-700 transition-colors text-left"
              >
                <span class="text-xl">{{ ct.icon }}</span>
                <div>
                  <div class="text-sm font-medium text-white">{{ ct.label }}</div>
                  <div class="text-[11px] text-gray-400">{{ ct.desc }}</div>
                </div>
              </button>
            </div>
          </Transition>
        </div>

        <button
          @click="openSaveDialog"
          class="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors flex items-center gap-1"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"/></svg>
          保存
        </button>
        <button
          @click="refreshData"
          :disabled="refreshing"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center gap-1"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
          {{ refreshing ? '刷新中...' : '刷新数据' }}
        </button>
        <!-- 撤销 / 重做 -->
        <HistoryControls
          v-if="isEditMode"
          :can-undo="canUndo"
          :can-redo="canRedo"
          @undo="undo"
          @redo="redo"
        />

        <button
          v-if="isEditMode"
          @click="showCanvasSettings = true"
          class="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
        >画布设置</button>
        <button
          @click="toggleFullscreen"
          class="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors"
        >全屏</button>
      </div>
    </div>

    <!-- 图表容器 -->
    <div class="flex-1 min-h-0 relative bg-gray-900 flex" :class="canvas.fitMode === 'none' ? 'overflow-auto items-start justify-start' : 'overflow-hidden items-center justify-center'" ref="viewportRef">
      <!-- 大屏画布舞台：按画布配置渲染尺寸、背景与适配方式 -->
      <div ref="stageRef" class="relative shrink-0" :style="canvasStageStyle">
        <DashboardPreview :charts="[]" :canvas="canvas" :run-data-sources="false">
          <div class="absolute inset-0 overflow-hidden" ref="containerRef">
      <!-- 网格背景 (仅编辑模式) -->
      <div v-if="isEditMode && canvas.gridSize > 0" class="absolute inset-0 pointer-events-none z-0"
        :style="{ backgroundImage: 'radial-gradient(#374151 1px, transparent 1px)', backgroundSize: `${canvas.gridSize}px ${canvas.gridSize}px` }">
      </div>

      <div
        v-for="chart in charts"
        :key="chart.id"
        :data-chart-id="chart.id"
        class="dashboard-panel transition-shadow duration-200"
        :class="{
          'ring-2 ring-indigo-500 z-10': isEditMode && selectedChartId === chart.id,
          'hover:ring-1 hover:ring-indigo-400 cursor-move': isEditMode
        }"
        :style="getChartStyle(chart)"
        @mousedown="handleMouseDown($event, chart)"
        @click.stop="selectChart(chart)"
      >
        <div class="h-full flex flex-col pointer-events-none">
          <!-- 图表头部 -->
          <div class="dashboard-panel-heading pointer-events-auto">
            <h3 class="text-white font-semibold select-none text-sm truncate">{{ chart.title }}</h3>
            <div v-if="isEditMode && selectedChartId === chart.id" class="flex items-center gap-1">
              <button @mousedown.stop @click.stop="duplicateChart(chart)" class="text-indigo-300 hover:text-white px-1 text-xs">复制</button>
              <button @mousedown.stop @click.stop="deleteChart(chart.id)" aria-label="删除图表" class="text-red-400 hover:text-red-300 p-1 rounded hover:bg-red-900/20">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/></svg>
              </button>
            </div>
          </div>
          <!-- 图表内容 -->
          <div class="dashboard-chart relative">
            <div v-if="isEditMode" class="absolute inset-0 z-10 bg-transparent pointer-events-auto"></div>
            <v-chart
              v-if="chart.type !== 'map' || mapLoaded"
              :ref="(el) => setChartRef(el, chart.id)"
              :option="getChartOption(chart, canvas.theme)"
              :autoresize="true"
              class="w-full h-full pointer-events-auto"
            />
            <div v-else-if="chart.type === 'map'" class="h-full grid place-items-center text-sm text-slate-400">
              <button v-if="mapError" @click.stop="loadMap">地图加载失败，点击重试</button>
              <span v-else>地图加载中...</span>
            </div>
          </div>
        </div>

        <!-- 调整大小手柄 -->
        <div
          v-if="isEditMode && selectedChartId === chart.id"
          class="absolute bottom-0 right-0 w-6 h-6 cursor-se-resize z-20 flex items-end justify-end p-1"
          @mousedown.stop="handleResizeStart($event, chart)"
        >
          <div class="w-2.5 h-2.5 bg-indigo-400 rounded-sm"></div>
        </div>
      </div>
      </div>
        </DashboardPreview>
      </div>
    </div>
    <div v-if="dataSourceMessage" class="absolute bottom-4 left-4 px-3 py-2 bg-slate-900 rounded text-xs z-30" :class="dataSourceError ? 'text-red-300' : 'text-emerald-300'">{{ dataSourceMessage }}</div>
    <button v-if="sourceErrors['canvas-metrics']" class="absolute top-20 left-4 px-3 py-2 bg-slate-900 rounded text-xs text-red-300 z-30" @click="refreshBinding(metricsBinding)">指标加载失败，点击重试</button>

    <!-- 属性编辑面板 -->
    <Transition name="slide-up">
      <div v-if="isEditMode && selectedChart" class="absolute right-0 top-[57px] bottom-0 w-80 bg-gray-800 border-l border-gray-700 p-5 flex flex-col z-40 shadow-2xl overflow-y-auto custom-scroll">
        <div class="flex items-center justify-between mb-5">
          <h3 class="text-lg font-bold text-white flex items-center gap-2">
            <span>{{ getChartIcon(selectedChart.type) }}</span>
            图表属性
          </h3>
          <button @click="selectedChartId = null" class="text-gray-400 hover:text-white p-1">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="space-y-4">
          <!-- 标题 -->
          <div>
            <label class="block text-sm font-medium text-gray-400 mb-1">标题</label>
            <input v-model="selectedChart.title" type="text"
              class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
          </div>

          <!-- 位置 -->
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-400 mb-1">X (%)</label>
              <input v-model.number="selectedChart.position.x" type="number" min="0" max="100" step="1" @change="normalizePosition(selectedChart)"
                class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-400 mb-1">Y (%)</label>
              <input v-model.number="selectedChart.position.y" type="number" min="0" max="100" step="1" @change="normalizePosition(selectedChart)"
                class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          </div>

          <!-- 尺寸 -->
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-400 mb-1">宽度 (%)</label>
              <input v-model.number="selectedChart.position.width" type="number" min="5" max="100" step="1" @change="normalizePosition(selectedChart)"
                class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-400 mb-1">高度 (%)</label>
              <input v-model.number="selectedChart.position.height" type="number" min="5" max="100" step="1" @change="normalizePosition(selectedChart)"
                class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          </div>

          <!-- 图表类型提示 -->
          <div class="bg-gray-700/50 rounded-lg p-3">
            <div class="flex items-center gap-2 text-xs text-gray-400">
              <span class="text-base">{{ getChartIcon(selectedChart.type) }}</span>
              类型：<span class="text-indigo-400 font-medium">{{ getChartLabel(selectedChart.type) }}</span>
            </div>
          </div>

          <!-- 图表数据编辑 -->
          <div class="border-t border-gray-700 pt-4">
            <h4 class="text-sm font-medium text-gray-300 mb-3">图表数据</h4>

            <DataSourceEditor v-model="selectedChartBinding" :validate="validateSelectedChartData" @refreshed="onSelectedChartData" />
            <p v-if="selectedChart && sourceErrors[selectedChart.id]" class="text-xs text-red-400 mt-2">{{ sourceErrors[selectedChart.id] }}</p>

            <!-- bar / line 数据编辑 -->
            <template v-if="selectedChartDataSourceType === 'static' && simpleSeriesEditor">
              <div class="space-y-3">
                <div>
                <label class="block text-xs text-gray-500 mb-1">分类标签（每行一个）</label>
                  <textarea :value="barLineXAxisText" @change="barLineXAxisText = ($event.target as HTMLTextAreaElement).value" rows="3"
                    class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none" />
                </div>
                <div>
                  <label class="block text-xs text-gray-500 mb-1">数值（每行一个，与标签对应）</label>
                  <textarea :value="barLineSeriesText" @change="barLineSeriesText = ($event.target as HTMLTextAreaElement).value" rows="3"
                    class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none" />
                </div>
              </div>
            </template>

            <!-- pie / map 数据编辑 -->
            <template v-else-if="selectedChartDataSourceType === 'static' && (selectedChart.type === 'pie' || selectedChart.type === 'map')">
              <div class="space-y-2">
                <div v-for="(item, index) in selectedChart.data" :key="index" class="flex items-center gap-2">
                  <input v-model="item.name" type="text" placeholder="名称"
                    @change="syncStaticDataSource(selectedChart)"
                    class="flex-1 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-indigo-500" />
                  <input v-model.number="item.value" type="number" placeholder="数值"
                    @change="syncStaticDataSource(selectedChart)"
                    class="w-20 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-indigo-500" />
                  <button @click="removePieMapItem(index)" class="text-red-400 hover:text-red-300 p-1">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/></svg>
                  </button>
                </div>
                <button @click="addPieMapItem"
                  class="w-full py-1.5 border border-dashed border-gray-600 rounded text-gray-400 hover:text-white hover:border-gray-500 text-sm transition-colors">
                  + 添加数据项
                </button>
              </div>
            </template>

            <!-- gauge 数据编辑 -->
            <template v-else-if="selectedChartDataSourceType === 'static' && selectedChart.type === 'gauge'">
              <div>
                <label class="block text-xs text-gray-500 mb-1">当前数值</label>
                <input v-model.number="selectedChart.data.value" type="number" min="0" :max="selectedChart.data.max || 100"
                  @change="syncStaticDataSource(selectedChart)"
                  class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="block text-xs text-gray-500 mb-1">最大数值</label>
                <input v-model.number="selectedChart.data.max" type="number" min="1" @change="syncStaticDataSource(selectedChart)"
                  class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
              </div>
            </template>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 保存对话框 -->
    <Transition name="fade">
      <div v-if="saveDialogVisible" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50" @click.self="saveDialogVisible = false">
        <div class="bg-gray-800 rounded-xl shadow-2xl border border-gray-700 w-96 p-6 max-h-[90vh] overflow-y-auto">
          <h3 class="text-lg font-bold text-white mb-4">保存大屏案例</h3>
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-400 mb-1">案例名称 <span class="text-red-400">*</span></label>
              <input v-model="caseName" type="text" placeholder="请输入案例名称"
                class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-400 mb-1">描述</label>
              <textarea v-model="caseDescription" rows="2" placeholder="可选描述"
                class="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none" />
            </div>
            <div class="flex items-center gap-2 text-xs text-gray-500">
              <span>共 {{ charts.length }} 个图表</span>
              <span v-if="caseId" class="text-indigo-400">· 更新已有案例</span>
              <span v-else class="text-green-400">· 创建新案例</span>
            </div>
          </div>
          <div class="mt-5 space-y-2">
            <p v-if="saveError" class="text-sm text-red-400">{{ saveError }}</p>
            <p v-if="saveSuccess" class="text-sm text-green-400">{{ saveSuccess }}</p>
            <div class="flex gap-3">
              <button @click="onSaveCase" :disabled="saving"
                class="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2 rounded-lg transition-colors">
                {{ saving ? '保存中...' : '确认保存' }}
              </button>
              <button @click="saveDialogVisible = false"
                class="px-4 py-2 border border-gray-600 rounded-lg text-gray-300 hover:text-white hover:border-gray-500 transition-colors">
                取消
              </button>
            </div>
            <button v-if="caseId" @click="goToCases"
              class="w-full text-center text-sm text-gray-500 hover:text-gray-300 py-1 transition-colors">
              前往案例库
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 画布设置 -->
    <CanvasSettings
      v-if="showCanvasSettings"
      :config="canvas"
      default-background-color="#0f172a"
      @close="showCanvasSettings = false"
      @save="onCanvasSaved"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import { useRoute, useRouter } from 'vue-router'
import { useTemplatesStore } from '../stores/templates'
import { useCasesStore, createDefaultCanvas, type CanvasConfig, type ScreenChart, type ScreenDataBinding } from '../stores/cases'
import CanvasSettings from '../components/CanvasSettings.vue'
import DataSourceEditor from '../components/DataSourceEditor.vue'
import { useScreenDataSources } from '../composables/useScreenDataSources'
import { cloneData } from '../utils/screenDataSource'
import HistoryControls from '../components/HistoryControls.vue'
import { createThumbnailCanvas, loadImage } from '../utils/thumbnail'
import { useHistory, useHistoryShortcuts } from '../composables/useHistory'
import DashboardPreview from '../components/DashboardPreview.vue'
import { getChartOption, validateChartData } from '../utils/chartOptions'
import { use } from 'echarts/core'
import { getMap, registerMap } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart, PieChart, GaugeChart, MapChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent, GridComponent, GeoComponent, VisualMapComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, BarChart, LineChart, PieChart, GaugeChart, MapChart,
    TitleComponent, TooltipComponent, LegendComponent, GridComponent, GeoComponent, VisualMapComponent])

type Chart = ScreenChart
type ChartType = ScreenChart['type']

/** 可选的图表类型列表 */
const chartTypes: { type: ChartType; icon: string; label: string; desc: string }[] = [
  { type: 'bar', icon: '📊', label: '柱状图', desc: '对比分析，渐变色填充' },
  { type: 'line', icon: '📈', label: '折线图', desc: '趋势变化，平滑曲线' },
  { type: 'pie', icon: '🥧', label: '饼图', desc: '占比分布，环形设计' },
  { type: 'gauge', icon: '⚡', label: '仪表盘', desc: 'KPI 指标监控' },
  { type: 'map', icon: '🗺️', label: '地图', desc: '地理分布可视化' },
]

const route = useRoute()
const router = useRouter()
const templatesStore = useTemplatesStore()
const casesStore = useCasesStore()

// 画布配置
const canvas = ref<CanvasConfig>(createDefaultCanvas())
const showCanvasSettings = ref(false)
const viewportRef = ref<HTMLElement | null>(null)
const stageRef = ref<HTMLElement | null>(null)
const viewportSize = ref({ width: 0, height: 0 })
let viewportObserver: ResizeObserver | undefined

function onCanvasSaved(config: CanvasConfig) {
  canvas.value = { ...config }
}

// 画布舞台样式：按适配模式渲染大屏尺寸
const canvasStageStyle = computed(() => {
  const { width, height, fitMode, backgroundColor } = canvas.value
  const base: Record<string, string> = {
    backgroundColor,
    overflow: 'hidden',
  }
  if (fitMode === 'none') {
    return { ...base, width: `${width}px`, height: `${height}px`, flex: 'none' }
  }
  if (fitMode === 'fill') {
    return { ...base, width: '100%', height: '100%' }
  }
  // 根据可用宽高计算舞台尺寸，横屏与竖屏都保持配置比例。
  const scale = Math.min(
    viewportSize.value.width / width,
    viewportSize.value.height / height,
  )
  return {
    ...base,
    width: `${Math.max(1, width * scale)}px`,
    height: `${Math.max(1, height * scale)}px`,
  }
})

const charts = ref<Chart[]>([])
const savedThumbnail = ref('')
const templateName = ref('2D 大屏')

// 图表与画布使用同一编辑历史，撤销设置时一并恢复标题、指标和布局。
const editorState = computed({
  get: () => ({ charts: charts.value, canvas: canvas.value }),
  set: (value) => {
    charts.value = value.charts
    canvas.value = value.canvas
  },
})
const {
  undo,
  redo,
  reset: resetHistory,
  withoutRecording,
  canUndo,
  canRedo,
  track,
} = useHistory(editorState)
track()
useHistoryShortcuts(undo, redo)
const mapLoaded = ref(false)
const mapError = ref(false)
let mapRequest: AbortController | undefined
const isEditMode = ref(false)
const selectedChartId = ref<string | null>(null)
const containerRef = ref<HTMLElement | null>(null)
const showChartTypeMenu = ref(false)

async function loadMap() {
  if (getMap('china')) {
    mapLoaded.value = true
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
    mapLoaded.value = true
  } catch (error) {
    if (controller.signal.aborted) return
    console.error('地图加载失败', error)
    mapError.value = true
  }
}

watch(() => charts.value.some(chart => chart.type === 'map'), hasMap => {
  if (hasMap && !mapLoaded.value) void loadMap()
})

// 保存相关状态
const caseId = ref<string | null>(null)
const caseName = ref('')
const caseDescription = ref('')
const saveDialogVisible = ref(false)
const saving = ref(false)
const saveError = ref('')
const saveSuccess = ref('')
const dataSourceMessage = ref('')
const dataSourceError = ref(false)
const selectedChart = computed(() => charts.value.find(chart => chart.id === selectedChartId.value))
const selectedChartDataSourceType = computed(() => selectedChart.value?.dataSource?.type || 'static')
const simpleSeriesEditor = computed(() => {
  const chart = selectedChart.value
  return (
    chart &&
    (chart.type === 'bar' || chart.type === 'line') &&
    Array.isArray(chart.data?.series) &&
    chart.data.series.every((value: unknown) => typeof value !== 'object')
  )
})
const selectedChartBinding = computed<ScreenDataBinding>({
  get: () => selectedChart.value || {},
  set: (binding) => {
    const chart = selectedChart.value
    if (!chart) return
    chart.data = cloneData(binding.data)
    chart.dataSource = cloneData(binding.dataSource)
    chart.refreshInterval = binding.refreshInterval || 0
  },
})
const metricsBinding = computed<ScreenDataBinding>(() => ({
  id: 'canvas-metrics',
  data: canvas.value.metrics || [],
  dataSource: canvas.value.metricsDataSource,
  refreshInterval: canvas.value.metricsRefreshInterval || 0,
}))
const {
  refreshAll,
  refreshBinding,
  errors: sourceErrors,
  loading: sourceLoading,
} = useScreenDataSources(() => [...charts.value, metricsBinding.value], {
  mutate: withoutRecording,
  validate(binding, data) {
    if (
      binding.id === 'canvas-metrics' &&
      (!Array.isArray(data) ||
        data.some(
          (metric) =>
            !metric ||
            typeof metric.label !== 'string' ||
            !['string', 'number'].includes(typeof metric.value),
        ))
    ) {
      throw new Error('指标数据需要是包含 label 和 value 的数组')
    }
    const chart = charts.value.find((item) => item.id === binding.id)
    if (chart) validateChartData(chart.type, data)
  },
  onData(binding, data) {
    if (binding.id === 'canvas-metrics') canvas.value.metrics = data
  },
})
const refreshing = computed(() => Object.values(sourceLoading.value).some(Boolean))

function onSelectedChartData(data: unknown) {
  if (selectedChart.value) selectedChart.value.data = cloneData(data)
}

function validateSelectedChartData(data: unknown) {
  if (selectedChart.value) validateChartData(selectedChart.value.type, data)
}

function duplicateChart(chart: Chart) {
  const copy = cloneData(chart)
  copy.id = uuidv4()
  copy.title = `${chart.title} 副本`
  copy.position.x = Math.min(100 - copy.position.width, copy.position.x + 3)
  copy.position.y = Math.min(100 - copy.position.height, copy.position.y + 3)
  charts.value.push(copy)
  selectedChartId.value = copy.id
}

// ===== 图表实例引用（用于导出缩略图） =====
const chartRefs = new Map<string, any>()

function setChartRef(el: any, chartId: string) {
  if (el) chartRefs.set(chartId, el)
  else chartRefs.delete(chartId)
}

function getChartInstance(chartId: string): any | null {
  const el = chartRefs.get(chartId)
  if (!el) return null
  // vue-echarts 暴露 chart 实例，兼容不同版本
  return el.chart || el
}

/** 缩略图按实际舞台布局合成标题、指标和图表，避免画布适配后位置错位。 */
async function captureCanvasThumbnail(): Promise<string> {
  const stage = stageRef.value
  const bounds = stage?.getBoundingClientRect()
  if (!stage || !bounds?.width || !bounds.height) return ''
  const target = createThumbnailCanvas(
    canvas.value.width,
    canvas.value.height,
    480,
  )
  if (!target) return ''
  const { canvas: output, ctx } = target
  const scaleX = output.width / bounds.width
  const scaleY = output.height / bounds.height
  ctx.fillStyle = canvas.value.backgroundColor || '#0f172a'
  ctx.fillRect(0, 0, output.width, output.height)

  if (canvas.value.backgroundImage) {
    try {
      const background = new Image()
      background.crossOrigin = 'anonymous'
      background.src = canvas.value.backgroundImage
      await background.decode()
      ctx.drawImage(background, 0, 0, output.width, output.height)
    } catch (error) {
      console.error('缩略图背景加载失败', error)
    }
  }

  for (const panel of stage.querySelectorAll<HTMLElement>(
    '.dashboard-panel, .dashboard-metric',
  )) {
    const rect = panel.getBoundingClientRect()
    ctx.fillStyle = '#10263b'
    ctx.fillRect(
      (rect.left - bounds.left) * scaleX,
      (rect.top - bounds.top) * scaleY,
      rect.width * scaleX,
      rect.height * scaleY,
    )
  }
  for (const chart of charts.value) {
    const instance = getChartInstance(chart.id)
    if (!instance || typeof instance.getDataURL !== 'function') continue
    try {
      const image = await loadImage(
        instance.getDataURL({ pixelRatio: 1, backgroundColor: 'transparent' }),
      )
      const element = instance.getDom?.() || chartRefs.get(chart.id)?.$el
      const rect = element?.getBoundingClientRect()
      if (!rect) continue
      ctx.drawImage(
        image,
        (rect.left - bounds.left) * scaleX,
        (rect.top - bounds.top) * scaleY,
        rect.width * scaleX,
        rect.height * scaleY,
      )
    } catch (error) {
      console.error('图表缩略图生成失败', error)
    }
  }
  for (const element of stage.querySelectorAll<HTMLElement>(
    '.heading-title h1, .heading-title p, .metric-label, .metric-reading strong, .metric-reading small, .dashboard-panel-heading h3',
  )) {
    const rect = element.getBoundingClientRect()
    const style = window.getComputedStyle(element)
    const fontSize = parseFloat(style.fontSize) * scaleY
    ctx.font = `${style.fontWeight} ${fontSize}px ${style.fontFamily}`
    ctx.fillStyle = style.color
    ctx.textBaseline = 'top'
    ctx.fillText(
      element.innerText,
      (rect.left - bounds.left) * scaleX,
      (rect.top - bounds.top) * scaleY,
      rect.width * scaleX,
    )
  }
  try {
    return output.toDataURL('image/jpeg', 0.72)
  } catch (error) {
    console.error('缩略图导出失败', error)
    return ''
  }
}

function getChartIcon(type: string): string {
  return chartTypes.find(ct => ct.type === type)?.icon || '?'
}
function getChartLabel(type: string): string {
  return chartTypes.find(ct => ct.type === type)?.label || type
}

const getChartStyle = (chart: Chart) => ({
  left: `${chart.position.x}%`, top: `${chart.position.y}%`,
  width: `${chart.position.width}%`, height: `${chart.position.height}%`
})

function normalizePosition(chart: Chart) {
  const position = chart.position
  position.width = Math.max(5, Math.min(100, Number(position.width) || 30))
  position.height = Math.max(5, Math.min(100, Number(position.height) || 25))
  position.x = Math.max(
    0,
    Math.min(100 - position.width, Number(position.x) || 0),
  )
  position.y = Math.max(
    0,
    Math.min(100 - position.height, Number(position.y) || 0),
  )
}

function normalizeChart(chart: Chart): Chart {
  const normalized = cloneData(chart)
  normalized.dataSource ||= {
    type: 'static',
    staticData: cloneData(chart.data),
  }
  normalized.refreshInterval = Number(chart.refreshInterval) || 0
  return normalized
}

// ===== 拖拽和调整大小 =====
let isDragging = false; let isResizing = false
let startX = 0; let startY = 0; let startLeft = 0; let startTop = 0; let startWidth = 0; let startHeight = 0
let activeChart: Chart | null = null

const selectChart = (chart: Chart) => { if (!isEditMode.value) return; selectedChartId.value = chart.id }

/** 按指定类型添加图表 */
function addChartWithType(type: ChartType) {
  showChartTypeMenu.value = false

  const defaultData = getDefaultChartData(type)
  const newChart: Chart = {
    id: uuidv4(),
    type,
    title: defaultData.title,
    position: { x: Math.random() * 40 + 5, y: Math.random() * 30 + 5, width: 30, height: 25 },
    data: defaultData.data,
    dataSource: { type: 'static', staticData: cloneData(defaultData.data) },
    refreshInterval: 0
  }
  charts.value.push(newChart)
  selectedChartId.value = newChart.id
}

function getDefaultChartData(type: ChartType) {
  switch (type) {
    case 'bar':
      return { title: '柱状图', data: { xAxis: ['A','B','C','D','E'], series: [12,34,56,28,41] } }
    case 'line':
      return { title: '折线图', data: { xAxis: ['1月','2月','3月','4月','5月','6月'], series: [82,93,91,104,129,133] } }
    case 'pie':
      return { title: '饼图', data: [{name:'A',value:335},{name:'B',value:310},{name:'C',value:234},{name:'D',value:135}] }
    case 'gauge':
      return { title: '仪表盘', data: { value: 72 } }
    case 'map':
      return { title: '地图', data: [{name:'北京',value:1200},{name:'上海',value:1500},{name:'广东',value:2000},{name:'浙江',value:1800},{name:'江苏',value:1600}] }
    default:
      return { title: '新图表', data: { series: [] } }
  }
}

const deleteChart = (id: string) => {
  charts.value = charts.value.filter(c => c.id !== id)
  if (selectedChartId.value === id) selectedChartId.value = null
}

// ===== 图表数据编辑 =====
/** bar/line 的 xAxis 文本（逗号分隔） */
const barLineXAxisText = computed({
  get: () => {
    const c = selectedChart.value
    if (!c || (c.type !== 'bar' && c.type !== 'line')) return ''
    return (c.data?.xAxis || c.data?.yAxis || []).join('\n')
  },
  set: (val: string) => {
    const c = selectedChart.value
    if (!c || (c.type !== 'bar' && c.type !== 'line')) return
    const axis = Array.isArray(c.data.yAxis) ? 'yAxis' : 'xAxis'
    c.data[axis] = val.split(/\r?\n|\\n/).map(s => s.trim()).filter(Boolean)
    syncStaticDataSource(c)
  }
})
/** bar/line 的 series 数值文本（逗号分隔） */
const barLineSeriesText = computed({
  get: () => {
    const c = selectedChart.value
    if (!c || (c.type !== 'bar' && c.type !== 'line')) return ''
    return (c.data?.series || []).join('\n')
  },
  set: (val: string) => {
    const c = selectedChart.value
    if (!c || (c.type !== 'bar' && c.type !== 'line')) return
    c.data.series = val.split(/\r?\n|\\n/).map(s => Number(s.trim())).filter(n => !isNaN(n))
    syncStaticDataSource(c)
  }
})

function syncStaticDataSource(chart?: Chart) {
  if (!chart) return
  if (chart.dataSource?.type !== 'api') {
    chart.dataSource = { type: 'static', staticData: cloneData(chart.data) }
  }
}

/** 为 pie/map 添加数据项 */
function addPieMapItem() {
  const c = selectedChart.value
  if (!c || (c.type !== 'pie' && c.type !== 'map')) return
  if (!Array.isArray(c.data)) c.data = []
  c.data.push({ name: '新项', value: 0 })
  syncStaticDataSource(c)
}
/** 删除 pie/map 数据项 */
function removePieMapItem(index: number) {
  const c = selectedChart.value
  if (!c || (c.type !== 'pie' && c.type !== 'map')) return
  c.data.splice(index, 1)
  syncStaticDataSource(c)
}

const handleMouseDown = (e: MouseEvent, chart: Chart) => {
  if (!isEditMode.value) return
  selectChart(chart); isDragging = true; activeChart = chart
  startX = e.clientX; startY = e.clientY; startLeft = chart.position.x; startTop = chart.position.y
  window.addEventListener('mousemove', onMouseMove); window.addEventListener('mouseup', onMouseUp)
}
const handleResizeStart = (e: MouseEvent, chart: Chart) => {
  if (!isEditMode.value) return
  isResizing = true; activeChart = chart
  startX = e.clientX; startY = e.clientY; startWidth = chart.position.width; startHeight = chart.position.height
  window.addEventListener('mousemove', onMouseMove); window.addEventListener('mouseup', onMouseUp)
}

const onMouseMove = (e: MouseEvent) => {
  if (!activeChart || !containerRef.value) return
  const cr = containerRef.value.getBoundingClientRect()
  const dx = ((e.clientX - startX) / cr.width) * 100
  const dy = ((e.clientY - startY) / cr.height) * 100

  if (isDragging) {
    const snap = (v: number) => Math.abs(v - Math.round(v / 5) * 5) < 1 ? Math.round(v / 5) * 5 : v
    activeChart.position.x = Math.max(0, Math.min(100 - activeChart.position.width, snap(startLeft + dx)))
    activeChart.position.y = Math.max(0, Math.min(100 - activeChart.position.height, snap(startTop + dy)))
  } else if (isResizing) {
    activeChart.position.width = Math.max(8, Math.min(100 - activeChart.position.x, startWidth + dx))
    activeChart.position.height = Math.max(8, Math.min(100 - activeChart.position.y, startHeight + dy))
  }
}
onBeforeUnmount(() => {
  onMouseUp()
  viewportObserver?.disconnect()
  mapRequest?.abort()
})

const onMouseUp = () => {
  isDragging = false; isResizing = false; activeChart = null
  window.removeEventListener('mousemove', onMouseMove); window.removeEventListener('mouseup', onMouseUp)
}

onMounted(async () => {
  if (viewportRef.value) {
    viewportObserver = new ResizeObserver(([entry]) => {
      if (entry) viewportSize.value = { width: entry.contentRect.width, height: entry.contentRect.height }
    })
    viewportObserver.observe(viewportRef.value)
  }
  const tid = route.params.templateId as string
  const cid = route.query.caseId as string
  if (cid) {
    // 从已有案例加载
    await loadCaseData(cid)
  } else if (tid) {
    const tpl = templatesStore.getTemplateById('2d', tid)
    if (tpl) {
      templateName.value = tpl.name
      caseName.value = tpl.name
      caseDescription.value = tpl.description
      canvas.value = { ...createDefaultCanvas(), ...cloneData(tpl.data?.canvas || {}) }
      savedThumbnail.value = tpl.thumbnail || ''
      if (tpl.data?.charts) {
        charts.value = JSON.parse(JSON.stringify(tpl.data.charts)).map(normalizeChart)
      }
    }
  }
  // 模板加载完成后清空历史
  resetHistory()
})


const goBack = () => router.push({ name: 'select-screen' })

const refreshData = async () => {
  await refreshAll()
  dataSourceError.value = Object.keys(sourceErrors.value).length > 0
  dataSourceMessage.value = dataSourceError.value
    ? '部分数据加载失败，请检查对应数据源'
    : '数据已刷新'
}

const toggleFullscreen = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()

// ===== 加载和保存案例 =====
/** 加载已有案例 */
async function loadCaseData(id: string) {
  try {
    const detail = await casesStore.fetchCaseDetail(id)
    if (detail && detail.charts) {
      caseId.value = detail._id
      caseName.value = detail.name || ''
      caseDescription.value = detail.description || ''
      templateName.value = detail.name || '2D 大屏'
      canvas.value = { ...createDefaultCanvas(), ...cloneData(detail.canvas || {}) }
      savedThumbnail.value = detail.thumbnail || ''
      charts.value = JSON.parse(JSON.stringify(detail.charts)).map(normalizeChart)
    }
    // 加载完成后清空历史，避免把初始化过程计入撤销栈
    resetHistory()
  } catch (err: any) {
    alert('加载案例失败：' + (err?.message || '未知错误'))
  }
}

/** 打开保存对话框 */
function openSaveDialog() {
  if (!caseName.value) caseName.value = templateName.value
  saveDialogVisible.value = true
  saveError.value = ''
  saveSuccess.value = ''
}

/** 保存案例 */
async function onSaveCase() {
  if (!caseName.value.trim()) { saveError.value = '请输入案例名称'; return }
  if (charts.value.length === 0) { saveError.value = '请至少添加一个图表'; return }

  saving.value = true
  saveError.value = ''
  saveSuccess.value = ''

  try {
    const payloadCharts = charts.value.map(c => ({
      id: c.id,
      type: c.type,
      title: c.title,
      position: { ...c.position },
      data: JSON.parse(JSON.stringify(c.data)),
      refreshInterval: Number(c.refreshInterval) || 0,
      ...(c.option ? { option: cloneData(c.option) } : {}),
      dataSource: JSON.parse(JSON.stringify({
        ...(c.dataSource || { type: 'static', staticData: c.data }),
        staticData: (c.dataSource?.type || 'static') === 'static' ? c.data : c.dataSource?.staticData
      }))
    }))

    // 保存前自动生成大屏缩略图，上传失败时自动降级
    const snapshot = await captureCanvasThumbnail()
    const nextThumbnail = snapshot ? await casesStore.uploadThumbnail(snapshot) : savedThumbnail.value

    if (caseId.value) {
      await casesStore.updateCase({
        id: caseId.value,
        name: caseName.value.trim(),
        description: caseDescription.value.trim(),
        charts: payloadCharts,
        canvas: cloneData(canvas.value),
        thumbnail: nextThumbnail || undefined
      })
      saveSuccess.value = '保存成功'
      templateName.value = caseName.value
      savedThumbnail.value = nextThumbnail
      setTimeout(() => { saveDialogVisible.value = false }, 1000)
    } else {
      const newCase = await casesStore.createCase({
        name: caseName.value.trim(),
        description: caseDescription.value.trim(),
        type: '2d',
        charts: payloadCharts,
        canvas: cloneData(canvas.value),
        thumbnail: nextThumbnail || undefined
      })
      if (newCase) {
        caseId.value = newCase._id
        await router.replace({ name: '2d-screen', query: { caseId: newCase._id } })
        saveSuccess.value = '保存成功'
        templateName.value = caseName.value
        savedThumbnail.value = nextThumbnail
        setTimeout(() => { saveDialogVisible.value = false }, 1000)
      }
    }
  } catch (err: any) {
    saveError.value = err?.message || '保存失败'
  } finally {
    saving.value = false
  }
}

/** 前往案例库 */
function goToCases() { router.push('/cases') }
</script>

<style scoped>
.fade-enter-active,.fade-leave-active{transition:all 0.15s ease}.fade-enter-from,.fade-leave-to{opacity:0;transform:translateY(-4px)}
.slide-up-enter-active,.slide-up-leave-active{transition:transform 0.25s ease}.slide-up-enter-from,.slide-up-leave-to{transform:translateX(100%)}

.custom-scroll::-webkit-scrollbar{width:6px}.custom-scroll::-webkit-scrollbar-track{background:transparent}.custom-scroll::-webkit-scrollbar-thumb{background:#4b5563;border-radius:3px}.custom-scroll::-webkit-scrollbar-thumb:hover{background:#6b7280}
.data-source-editor {
  color: #d1d5db;
  margin: 14px 0;
}
.data-source-editor :deep(.help) {
  color: #94a3b8;
}
.data-source-editor :deep(input),
.data-source-editor :deep(select),
.data-source-editor :deep(textarea) {
  background: #374151;
  color: #f9fafb;
  border-color: #4b5563;
}
.data-source-editor :deep(button:not(.primary)) {
  color: #dbeafe;
  border-color: #4b5563;
}
.data-source-editor :deep(pre) {
  color: #d1d5db;
  background: #111827;
}
</style>
