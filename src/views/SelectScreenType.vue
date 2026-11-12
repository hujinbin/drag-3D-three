<template>
  <div class="template-library">
    <div class="library-inner">
      <header class="library-heading">
        <div>
          <span class="eyebrow">SCREEN TEMPLATE LIBRARY</span>
          <h1>从一个好模板开始</h1>
          <p>选择场景，直接进入编辑。每份模板的数据、布局和组件均可继续调整。</p>
        </div>
        <router-link to="/cases" class="my-cases">我的大屏 ↗</router-link>
      </header>
      <div class="type-tabs" aria-label="大屏模板类型">
        <button :class="{ active: selectedType === '3d' }" @click="selectType('3d')">立体场景 <span>3D · {{ templatesStore.threeDTemplates.length }}</span></button>
        <button :class="{ active: selectedType === '2d' }" @click="selectType('2d')">数据大屏 <span>2D · {{ templatesStore.echartsTemplates.length }}</span></button>
        <router-link :to="selectedType === '3d' ? '/editor' : '/2d-screen'" class="blank-link">＋ 从空白新建</router-link>
      </div>
      <div class="section-heading">
        <h2>{{ selectedType === '3d' ? '3D 场景模板' : '2D 数据可视化模板' }}</h2>
        <span>{{ selectedType === '3d' ? '新增 · 智慧医院运行中心' : '新增 · BigDataView 三个行业模板' }}</span>
      </div>
      <div class="template-grid">
        <TemplateCard v-for="template in currentTemplates" :key="template.id" :template="template" :type="selectedType" />
      </div>
      <p class="library-note">模板内展示的数据为演示数据。2D 图表可在编辑器中替换静态数据或配置 API 数据源。</p>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTemplatesStore } from '../stores/templates'
import TemplateCard from '../components/TemplateCard.vue'

const route = useRoute()
const router = useRouter()
const templatesStore = useTemplatesStore()
const selectedType = computed(() => route.query.type === '2d' ? '2d' : '3d')
const currentTemplates = computed(() => selectedType.value === '3d' ? templatesStore.threeDTemplates : templatesStore.echartsTemplates)
const selectType = (type: '3d' | '2d') => router.replace({ query: { ...route.query, type } })
</script>

<style scoped>
.template-library { min-height: calc(100vh - 72px); background: #f2f6fb; color: #142b42; padding: 52px 32px; }
.library-inner { max-width: 1240px; margin: auto; }
.library-heading { display: flex; align-items: center; justify-content: space-between; gap: 20px; }
.eyebrow { color: #0879c9; font-size: 10px; font-weight: 700; letter-spacing: 2.5px; }
h1 { margin: 12px 0; font-size: 36px; font-weight: 750; letter-spacing: -1px; }
.library-heading p { color: #6a7e92; font-size: 14px; line-height: 1.8; }
.my-cases { border: 1px solid #c8d8e8; padding: 12px 18px; border-radius: 8px; font-size: 13px; white-space: nowrap; }
.type-tabs { display: flex; align-items: center; gap: 10px; margin: 34px 0 32px; border-bottom: 1px solid #d6e1ed; padding-bottom: 18px; }
.type-tabs button { display: flex; align-items: center; gap: 16px; padding: 12px 20px; border: 1px solid #d6e2ee; border-radius: 9px; background: #fff; font-size: 14px; font-weight: 600; }
.type-tabs button span { color: #72879c; font-size: 11px; }
.type-tabs button.active { color: #fff; border-color: #0869ed; background: #0869ed; box-shadow: 0 4px 10px #0869ed25; }
.type-tabs button.active span { color: #d7eaff; }
.blank-link { margin-left: auto; color: #2e647f; font-size: 13px; }
.section-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; }
h2 { font-size: 18px; font-weight: 700; }
.section-heading span { color: #678298; font-size: 12px; }
.template-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
.library-note { margin-top: 26px; font-size: 12px; color: #7c8fa1; line-height: 1.7; }
@media (max-width: 1000px) { .template-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 640px) { .template-library { padding: 28px 18px; } h1 { font-size: 27px; } .library-heading { align-items: flex-start; } .my-cases { padding: 8px; } .template-grid { grid-template-columns: 1fr; } .type-tabs { flex-wrap: wrap; } .type-tabs button { padding: 10px; gap: 8px; } .blank-link { width: 100%; margin-top: 10px; } .section-heading { align-items: flex-start; flex-direction: column; } }
</style>
