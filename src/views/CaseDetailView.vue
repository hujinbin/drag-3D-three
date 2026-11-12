<template>
  <div ref="hostRef" class="case-view">
    <div v-if="loading" class="case-message">正在加载案例…</div>
    <div v-else-if="error" class="case-message">
      <p>{{ error }}</p>
      <button @click="loadCase">重试</button
      ><router-link to="/cases">返回案例库</router-link>
    </div>
    <div v-else-if="caseData" class="case-stage" :style="stageStyle">
      <div class="case-frame" :style="frameStyle">
        <HospitalCampus
          v-if="
            caseData.type === '3d' && canvas.templateId === 'hospital-campus-3d'
          "
          :elements="displayElements"
          :components="components"
          :title="canvas.title"
          :subtitle="canvas.subtitle"
          :scene="displayScene"
        />
        <template v-else-if="caseData.type === '3d'">
          <ThreeDWorkspace
            :elements="displayElements"
            readonly
            :background-color="
              canvas.scene?.backgroundColor || canvas.backgroundColor
            "
            :scene="displayScene"
          />
          <ScreenComponentOverlay :components="components" />
        </template>
        <DashboardPreview v-else :charts="charts" :canvas="canvas" />
      </div>
    </div>
    <button
      v-if="Object.keys(sourceErrors).length"
      class="data-retry"
      @click="refreshAll"
    >
      部分组件数据加载失败，点击重试
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { createDefaultCanvas, useCasesStore } from '../stores/cases'
import type {
  ScreenCase,
  ScreenChart,
  ScreenComponent,
  ScreenElement
} from '../stores/cases'
import HospitalCampus from '../components/HospitalCampus.vue'
import DashboardPreview from '../components/DashboardPreview.vue'
import ThreeDWorkspace from '../components/ThreeDWorkspace.vue'
import ScreenComponentOverlay from '../components/ScreenComponentOverlay.vue'
import { createHospitalComponents } from '../data/hospitalComponents'
import {
  normalizeScreenElement,
  resolveScreenElement,
  validateScreenBinding
} from '../data/screenComponents'
import { cloneData } from '../utils/screenDataSource'
import { useScreenDataSources } from '../composables/useScreenDataSources'
import { applySeo } from '../utils/seo'

const props = defineProps<{ id: string; mode: 'edit' | 'view' }>()
const router = useRouter()
const store = useCasesStore()
const hostRef = ref<HTMLElement | null>(null)
const hostSize = ref({ width: 1, height: 1 })
const loading = ref(true)
const error = ref('')
const caseData = ref<ScreenCase | null>(null)
const elements = ref<ScreenElement[]>([])
const displayElements = computed(() => elements.value.map(resolveScreenElement))
const components = ref<ScreenComponent[]>([])
const charts = ref<ScreenChart[]>([])
const canvas = computed(() => ({
  ...createDefaultCanvas(),
  ...caseData.value?.canvas
}))
const displayScene = computed(() => ({
  ...canvas.value.scene,
  backgroundColor:
    canvas.value.scene?.backgroundColor || canvas.value.backgroundColor
}))
const stageScale = computed(() =>
  canvas.value.fitMode === 'contain'
    ? Math.min(
        hostSize.value.width / canvas.value.width,
        hostSize.value.height / canvas.value.height
      )
    : 1
)
const stageStyle = computed(() => ({
  width:
    canvas.value.fitMode === 'fill'
      ? '100%'
      : `${canvas.value.width * stageScale.value}px`,
  height:
    canvas.value.fitMode === 'fill'
      ? '100%'
      : `${canvas.value.height * stageScale.value}px`,
  flexShrink: 0
}))
const frameStyle = computed(() => ({
  width: canvas.value.fitMode === 'fill' ? '100%' : `${canvas.value.width}px`,
  height: canvas.value.fitMode === 'fill' ? '100%' : `${canvas.value.height}px`,
  transform: `scale(${stageScale.value})`,
  transformOrigin: 'top left'
}))
const { refreshAll, errors: sourceErrors } = useScreenDataSources(
  () => [...elements.value, ...components.value],
  {
    enabled: () =>
      !loading.value && props.mode === 'view' && caseData.value?.type === '3d',
    validate: validateScreenBinding
  }
)
let generation = 0
async function loadCase() {
  const current = ++generation
  loading.value = true
  error.value = ''
  try {
    const detail =
      props.mode === 'view'
        ? await store.fetchShareCaseDetail(props.id)
        : await store.fetchCaseDetail(props.id)
    if (current !== generation) return
    if (!detail) throw new Error('案例加载失败，请重试')
    if (props.mode === 'edit') {
      await router.replace({
        name: detail.type === '2d' ? '2d-screen' : '3d-screen',
        query: { caseId: detail._id }
      })
      return
    }
    caseData.value = detail
    elements.value = (detail.elements || []).map(normalizeScreenElement)
    components.value =
      detail.components === undefined &&
      detail.canvas?.templateId === 'hospital-campus-3d'
        ? createHospitalComponents(elements.value)
        : cloneData(detail.components || [])
    charts.value = cloneData(detail.charts || [])
    applySeo({
      title: `${detail.name} - 拖屏工坊`,
      description: detail.description?.trim() || `${detail.name}，使用拖屏工坊创建的${detail.type === '3d' ? '3D 场景' : '2D 数据'}可视化大屏。`,
      path: `/case/${encodeURIComponent(detail._id)}/view`,
      noindex: true
    })
  } catch {
    if (current === generation) error.value = '案例加载失败，请检查连接后重试'
  } finally {
    if (current === generation) loading.value = false
  }
}
watch(() => [props.id, props.mode], loadCase, { immediate: true })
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
  generation++
  observer?.disconnect()
})
</script>

<style scoped>
.case-view {
  height: 100vh;
  width: 100%;
  overflow: auto;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  background: #0c1d2b;
}
.case-frame {
  position: relative;
  overflow: hidden;
}
.case-stage {
  position: relative;
  overflow: hidden;
}
.case-message {
  color: #b5cbdc;
  display: grid;
  gap: 18px;
  text-align: center;
}
.case-message button,
.data-retry {
  border: 1px solid #376182;
  color: #d4e7f5;
  border-radius: 6px;
  padding: 8px 14px;
}
.data-retry {
  position: absolute;
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  background: #6c2a2a;
  font-size: 12px;
  z-index: 100;
}
</style>
