import type {
  ScreenComponent,
  ScreenDataBinding,
  ScreenElement
} from '../stores/cases'
import { cloneData } from '../utils/screenDataSource'
import { validateChartData } from '../utils/chartOptions'

export function validateScreenBinding(
  binding: ScreenDataBinding,
  data: any
): void {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('组件数据需要填写 JSON 对象')
  const type = (binding as ScreenDataBinding & { type?: string }).type
  if (type === 'metric' && (data.value === null || data.value === undefined))
    throw new Error('指标卡数据需要包含 value 字段')
  if (type === 'line') validateChartData('line', data)
}

export const componentTypes: {
  type: ScreenComponent['type']
  label: string
}[] = [
  { type: 'metric', label: '指标卡' },
  { type: 'line', label: '趋势图' },
  { type: 'resource', label: '资源卡' },
  { type: 'navigation', label: '模型导览' },
  { type: 'timeline', label: '时间轴' },
  { type: 'emergency', label: '业务统计卡' },
  { type: 'tabs', label: '分类标签' },
  { type: 'controls', label: '操作栏' },
  { type: 'text', label: '文本' }
]

export function createScreenComponent(
  type: ScreenComponent['type'],
  index = 0
): ScreenComponent {
  const label =
    componentTypes.find((item) => item.type === type)?.label || '组件'
  const samples: Record<ScreenComponent['type'], any> = {
    metric: { value: 1286 },
    text: { text: '业务运行中心' },
    line: {
      xAxis: ['08:00', '09:00', '10:00'],
      series: [{ name: '业务量', data: [85, 120, 160] }]
    },
    resource: { waiting: 148, waitMinutes: 26, open: 42, total: 56 },
    emergency: { waiting: 24, occupied: 18, beds: 24, open: 6, total: 8 },
    navigation: { items: [] },
    timeline: {
      items: [
        { time: '08:00', label: '开始' },
        { time: '18:00', label: '结束' }
      ]
    },
    tabs: { items: [{ id: 'overview', label: '总览' }] },
    controls: {
      items: [
        { id: 'overview', label: '总览' },
        { id: 'rotate', label: '旋转' }
      ]
    }
  }
  const data = cloneData(samples[type])
  return {
    id: `component-${crypto.randomUUID()}`,
    type,
    name: label,
    title: label,
    visible: true,
    position: {
      x: 3 + (index % 3) * 28,
      y: 5 + Math.floor(index / 3) * 24,
      width: type === 'line' ? 40 : 24,
      height: type === 'line' ? 30 : 19
    },
    config: {
      color: '#1679ed',
      fontSize: 18,
      unit: type === 'metric' ? '个' : ''
    },
    data,
    dataSource: { type: 'static', staticData: cloneData(data) },
    refreshInterval: 0
  }
}

export function normalizeScreenElement(element: ScreenElement): ScreenElement {
  return {
    ...cloneData(element),
    position: Object.assign({ x: 0, y: 0, z: 0 }, element.position),
    size: Object.assign(
      { width: 5, height: 5, depth: 5, radius: 2.5 },
      element.size
    ),
    rotation: { x: 0, y: 0, z: 0, ...element.rotation },
    visible: element.visible !== false,
    data: cloneData(element.data ?? element.dataSource?.staticData ?? {}),
    dataSource: element.dataSource
      ? cloneData(element.dataSource)
      : { type: 'static', staticData: cloneData(element.data ?? {}) }
  }
}

/** 数据中的显示字段可驱动模型，保留原始属性供配置面板继续编辑。 */
export function resolveScreenElement(element: ScreenElement): ScreenElement {
  const data =
    element.data && typeof element.data === 'object' ? element.data : {}
  const position = { ...element.position }
  const rotation = { x: 0, y: 0, z: 0, ...element.rotation }
  const size = { ...element.size }
  for (const axis of ['x', 'y', 'z'] as const) {
    if (
      typeof data.position?.[axis] === 'number' &&
      Number.isFinite(data.position[axis])
    )
      position[axis] = data.position[axis]
    if (
      typeof data.rotation?.[axis] === 'number' &&
      Number.isFinite(data.rotation[axis])
    )
      rotation[axis] = data.rotation[axis]
  }
  for (const dimension of ['width', 'height', 'depth', 'radius'] as const) {
    if (
      typeof data.size?.[dimension] === 'number' &&
      Number.isFinite(data.size[dimension]) &&
      data.size[dimension] > 0
    )
      size[dimension] = data.size[dimension]
  }
  return {
    ...element,
    name: typeof data.name === 'string' ? data.name : element.name,
    modelUrl:
      typeof data.modelUrl === 'string' ? data.modelUrl : element.modelUrl,
    position,
    rotation,
    size,
    color: typeof data.color === 'string' ? data.color : element.color,
    number:
      typeof data.number === 'string' || typeof data.number === 'number'
        ? String(data.number)
        : element.number,
    visible: element.visible !== false && data.visible !== false
  }
}
