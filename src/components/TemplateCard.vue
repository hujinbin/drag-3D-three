<template>
  <article class="template-card">
    <router-link :to="`/template/${template.id}/view`" class="template-cover" :aria-label="`预览${template.name}`">
      <img v-if="template.thumbnail" :src="template.thumbnail" :alt="template.name" loading="lazy" />
      <span v-else class="template-icon">{{ template.icon }}</span>
      <span class="template-type">{{ type.toUpperCase() }} 模板</span>
    </router-link>
    <div class="template-content">
      <h3>{{ template.name }}</h3>
      <p>{{ template.description }}</p>
      <a v-if="template.source" :href="template.source.url" target="_blank" rel="noopener noreferrer" class="template-source">参考 {{ template.source.name }} ↗</a>
      <div class="template-actions">
        <router-link :to="`/template/${template.id}/view`" class="preview-link">预览案例</router-link>
        <router-link :to="{ name: type === '3d' ? '3d-screen' : '2d-screen', params: { templateId: template.id } }" class="create-link">使用模板 <span aria-hidden="true">↗</span></router-link>
      </div>
    </div>
  </article>
</template>

<script lang="ts" setup>
import type { Template } from '../stores/templates'

defineProps<{ template: Template; type: '3d' | '2d' }>()
</script>

<style scoped>
.template-card { overflow: hidden; border: 1px solid #dbe5ef; border-radius: 16px; background: #fff; color: #12273e; box-shadow: 0 5px 20px #123c6510; }
.template-cover { display: flex; align-items: center; justify-content: center; position: relative; aspect-ratio: 16/9; overflow: hidden; background: #e8f1f8; }
.template-cover img { width: 100%; height: 100%; object-fit: cover; transition: transform .35s; }
.template-cover:hover img { transform: scale(1.035); }
.template-icon { font-size: 54px; }
.template-type { position: absolute; left: 14px; top: 12px; border-radius: 5px; padding: 4px 8px; font-size: 10px; letter-spacing: 1px; background: #102f4be8; color: #fff; }
.template-content { padding: 20px; }
h3 { font-size: 18px; font-weight: 700; }
p { margin: 8px 0; min-height: 44px; font-size: 13px; line-height: 1.7; color: #60768c; }
.template-source { font-size: 11px; color: #65829e; }
.template-actions { display: flex; gap: 12px; align-items: center; justify-content: space-between; margin-top: 18px; }
.preview-link { color: #31536e; font-size: 13px; }
.create-link { border-radius: 7px; padding: 9px 15px; background: #0869ed; color: #fff; font-size: 13px; font-weight: 600; }
.create-link:hover { background: #0754bd; }
a:focus-visible { outline: 3px solid #39b9e9; outline-offset: 3px; }
</style>
