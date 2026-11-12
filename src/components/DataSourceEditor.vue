<template>
  <section class="data-source-editor">
    <h3>组件数据</h3>
    <label
      >数据来源
      <select v-model="sourceType" aria-label="数据来源">
        <option value="static">静态数据</option>
        <option value="api">API 动态数据</option>
      </select>
    </label>
    <template v-if="sourceType === 'static'">
      <label
        >静态 JSON 数据
        <textarea
          v-model="staticText"
          aria-label="静态 JSON 数据"
          rows="10"
          spellcheck="false"
        ></textarea>
      </label>
      <button type="button" class="primary" @click="applySource">
        应用静态数据
      </button>
    </template>
    <template v-else>
      <label
        >接口地址<input
          v-model="api.url"
          aria-label="接口地址"
          placeholder="/api/your-data"
      /></label>
      <div class="field-pair">
        <label
          >请求方法<select v-model="api.method" aria-label="请求方法">
            <option>GET</option>
            <option>POST</option>
          </select></label
        >
        <label
          >刷新间隔（秒）<input
            v-model.number="interval"
            aria-label="刷新间隔（秒）"
            type="number"
            min="0"
            max="86400"
        /></label>
      </div>
      <label
        >响应路径<input
          v-model="api.dataPath"
          aria-label="响应路径"
          placeholder="data.items 或 data.items[0]"
      /></label>
      <label
        >Query 参数 JSON<textarea
          v-model="paramsText"
          aria-label="Query 参数 JSON"
          rows="3"
          spellcheck="false"
        ></textarea>
      </label>
      <label
        >请求头 JSON<textarea
          v-model="headersText"
          aria-label="请求头 JSON"
          rows="3"
          spellcheck="false"
        ></textarea>
      </label>
      <label v-if="api.method === 'POST'"
        >请求体 JSON<textarea
          v-model="bodyText"
          aria-label="请求体 JSON"
          rows="4"
          spellcheck="false"
        ></textarea>
      </label>
      <p class="help">刷新间隔为 0 时，打开页面加载一次，可手动刷新。</p>
      <div class="actions">
        <button type="button" :disabled="testing" @click="testApi">
          {{ testing ? '测试中…' : '测试接口' }}
        </button>
        <button type="button" class="primary" @click="applySource">
          应用接口配置
        </button>
      </div>
    </template>
    <p v-if="message" role="status" :class="{ error: failed }">{{ message }}</p>
    <details v-if="preview">
      <summary>接口响应预览</summary>
      <pre>{{ preview }}</pre>
    </details>
    <details>
      <summary>当前组件数据</summary>
      <pre>{{ JSON.stringify(modelValue.data ?? null, null, 2) }}</pre>
    </details>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import type { ChartApiConfig, ScreenDataBinding } from '../stores/cases'
import {
  cloneData,
  normalizeScreenData,
  requestScreenApi
} from '../utils/screenDataSource'

const props = defineProps<{
  modelValue: ScreenDataBinding
  validate?: (data: any) => void
}>()
const emit = defineEmits<{
  'update:modelValue': [value: ScreenDataBinding]
  refreshed: [data: any]
}>()
const sourceType = ref<'static' | 'api'>('static')
const staticText = ref('')
const api = ref<ChartApiConfig>({ url: '', method: 'GET', dataPath: '' })
const paramsText = ref('{}')
const headersText = ref('{}')
const bodyText = ref('{}')
const interval = ref(0)
const message = ref('')
const preview = ref('')
const failed = ref(false)
const testing = ref(false)
let controller: AbortController | undefined
let generation = 0

watch(
  () => [
    props.modelValue.id,
    JSON.stringify(props.modelValue.dataSource),
    props.modelValue.refreshInterval
  ],
  () => {
    generation++
    controller?.abort()
    testing.value = false
    const binding = props.modelValue
    sourceType.value = binding.dataSource?.type || 'static'
    staticText.value = JSON.stringify(
      binding.dataSource?.staticData ?? binding.data ?? {},
      null,
      2
    )
    api.value = {
      url: '',
      method: 'GET',
      dataPath: '',
      ...cloneData(binding.dataSource?.api || {})
    }
    paramsText.value = JSON.stringify(api.value.params || {}, null, 2)
    headersText.value = JSON.stringify(api.value.headers || {}, null, 2)
    bodyText.value = JSON.stringify(api.value.body ?? {}, null, 2)
    interval.value = binding.refreshInterval || 0
    message.value = ''
    preview.value = ''
  },
  { immediate: true }
)

function parseObject(text: string, name: string) {
  const value = JSON.parse(text || '{}')
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error(`${name}需要填写 JSON 对象`)
  return value
}

function readApi(): ChartApiConfig {
  if (!api.value.url.trim()) throw new Error('请填写接口地址')
  if (
    !Number.isFinite(interval.value) ||
    interval.value < 0 ||
    interval.value > 86400
  )
    throw new Error('刷新间隔需为 0 到 86400 秒')
  return {
    ...api.value,
    params: parseObject(paramsText.value, 'Query 参数'),
    headers: parseObject(headersText.value, '请求头'),
    body: JSON.parse(bodyText.value || '{}')
  }
}

function applySource() {
  failed.value = false
  try {
    const binding = cloneData(props.modelValue)
    if (sourceType.value === 'static') {
      const data = normalizeScreenData(binding, JSON.parse(staticText.value))
      props.validate?.(data)
      emit('update:modelValue', {
        ...binding,
        data,
        dataSource: { type: 'static', staticData: cloneData(data) },
        refreshInterval: 0
      })
    } else {
      emit('update:modelValue', {
        ...binding,
        dataSource: {
          type: 'api',
          staticData: binding.dataSource?.staticData ?? cloneData(binding.data),
          api: readApi()
        },
        refreshInterval: interval.value
      })
    }
    message.value = '数据源配置已应用，保存案例后生效于分享页面'
  } catch (error: any) {
    failed.value = true
    message.value =
      error instanceof SyntaxError
        ? 'JSON 格式错误，请检查后重试'
        : error.message
  }
}

async function testApi() {
  controller?.abort()
  const ownGeneration = ++generation
  const currentController = new AbortController()
  controller = currentController
  testing.value = true
  failed.value = false
  try {
    const result = await requestScreenApi(readApi(), {
      signal: currentController.signal
    })
    if (generation !== ownGeneration) return
    const data = normalizeScreenData(props.modelValue, result.data)
    props.validate?.(data)
    preview.value = JSON.stringify({ ...result, data }, null, 2)
    message.value = '接口测试成功'
  } catch (error: any) {
    if (currentController.signal.aborted || generation !== ownGeneration) return
    failed.value = true
    message.value =
      error instanceof SyntaxError
        ? 'JSON 格式错误，请检查后重试'
        : error.message || '接口测试失败，请重试'
  } finally {
    if (generation === ownGeneration) testing.value = false
  }
}

onBeforeUnmount(() => {
  generation++
  controller?.abort()
})
</script>

<style scoped>
.data-source-editor {
  display: grid;
  gap: 12px;
  font-size: 12px;
  color: #42576d;
}
h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
}
label {
  display: grid;
  gap: 6px;
}
input,
select,
textarea {
  width: 100%;
  min-width: 0;
  border: 1px solid #c8d5e2;
  background: #fff;
  color: #203950;
  border-radius: 6px;
  padding: 8px 10px;
}
textarea,
pre {
  font-family: Consolas, monospace;
  font-size: 11px;
}
textarea {
  resize: vertical;
}
.field-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.help {
  font-size: 11px;
  color: #6c8296;
  line-height: 1.7;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
button {
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #bcd0e1;
  color: #315470;
}
button.primary {
  background: #0869ed;
  color: #fff;
  border-color: #0869ed;
}
button:disabled {
  opacity: 0.55;
}
p[role='status'] {
  color: #17845f;
  line-height: 1.6;
}
p.error {
  color: #c33a3a;
}
summary {
  cursor: pointer;
}
pre {
  padding: 10px;
  background: #eaf0f6;
  color: #28465f;
  border-radius: 6px;
  max-height: 240px;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
