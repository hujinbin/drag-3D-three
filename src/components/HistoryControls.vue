<template>
  <div class="flex items-center gap-1">
    <button
      @click="emits('undo')"
      :disabled="!canUndo"
      title="撤销 (Ctrl+Z)"
      class="px-3 py-2 rounded-lg border border-gray-600 text-gray-200 hover:text-white hover:border-gray-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm"
    >
      撤销
    </button>
    <button
      @click="emits('redo')"
      :disabled="!canRedo"
      title="重做 (Ctrl+Shift+Z)"
      class="px-3 py-2 rounded-lg border border-gray-600 text-gray-200 hover:text-white hover:border-gray-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm"
    >
      重做
    </button>
  </div>
</template>

<script lang="ts" setup>
defineProps<{
  canUndo: boolean
  canRedo: boolean
}>()

const emits = defineEmits<{
  (event: 'undo'): void
  (event: 'redo'): void
}>()
</script>
