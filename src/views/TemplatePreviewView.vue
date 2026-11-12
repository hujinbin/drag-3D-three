<template>
  <div class="h-screen flex flex-col overflow-hidden bg-slate-950">
    <header
      class="flex shrink-0 items-center justify-between gap-3 bg-slate-900 text-white px-5 py-3"
    >
      <div class="flex items-center gap-4 min-w-0">
        <router-link
          :to="{ name: 'select-screen', query: { type } }"
          class="text-sm text-slate-300"
          >← 模板库</router-link
        >
        <h1 class="font-semibold truncate">
          {{ template?.name || '模板不存在' }}
        </h1>
        <span class="text-xs text-slate-400 hidden sm:inline"
          >模板预览 · 演示数据</span
        >
      </div>
      <router-link
        v-if="template"
        :to="{
          name: type === '3d' ? '3d-screen' : '2d-screen',
          params: { templateId: template.id }
        }"
        class="shrink-0 bg-blue-600 hover:bg-blue-500 text-sm px-4 py-2 rounded-lg"
        >使用此模板</router-link
      >
    </header>
    <HospitalCampus
      v-if="template?.id === 'hospital-campus-3d'"
      class="flex-1 min-h-0"
      :elements="template.data?.elements || []"
      :components="template.data?.components"
      :scene="template.data?.canvas?.scene"
      :title="template.data?.canvas?.title"
      :subtitle="template.data?.canvas?.subtitle"
    />
    <DashboardPreview
      v-else-if="template && type === '2d'"
      class="flex-1 min-h-0"
      :charts="template.data?.charts || []"
      :canvas="canvas"
    />
    <ThreeDWorkspace
      v-else-if="template"
      class="flex-1 min-h-0"
      :elements="template.data?.elements || []"
      readonly
    />
    <div v-else class="flex-1 grid place-items-center text-slate-400">
      未找到模板，请返回模板库重新选择。
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useTemplatesStore } from '../stores/templates'
import { createDefaultCanvas } from '../stores/cases'
import HospitalCampus from '../components/HospitalCampus.vue'
import DashboardPreview from '../components/DashboardPreview.vue'
import ThreeDWorkspace from '../components/ThreeDWorkspace.vue'

const route = useRoute()
const store = useTemplatesStore()
const template = computed(() =>
  [...store.threeDTemplates, ...store.echartsTemplates].find(
    (item) => item.id === route.params.templateId
  )
)
const type = computed(() =>
  store.threeDTemplates.some((item) => item.id === template.value?.id)
    ? '3d'
    : '2d'
)
const canvas = computed(() => ({
  ...createDefaultCanvas(),
  ...template.value?.data?.canvas
}))
</script>
