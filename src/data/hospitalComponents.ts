import type { ScreenComponent, ScreenElement } from '../stores/cases'

/** 每次创建独立配置，避免编辑模板时影响其他案例。 */
export function createHospitalComponents(
  elements: ScreenElement[] = [],
): ScreenComponent[] {
  return [
    {
      id: 'hospital-title',
      type: 'text',
      name: '院区标题',
      title: '同济医院光谷院区',
      config: { slot: 'title', color: '#102769', accentColor: '#1685ff' },
      data: { subtitle: '智慧运行中心', caption: 'HOSPITAL DIGITAL TWIN' },
    },
    {
      id: 'hospital-visits',
      type: 'metric',
      name: '累计接诊指标',
      title: '累计接诊',
      config: {
        slot: 'visits',
        icon: '♧',
        color: '#102769',
        accentColor: '#0877f6',
      },
      data: { value: 1286, unit: '人次' },
    },
    {
      id: 'hospital-waiting',
      type: 'metric',
      name: '当前候诊指标',
      title: '当前候诊',
      config: {
        slot: 'waiting',
        icon: '♧',
        color: '#102769',
        accentColor: '#0877f6',
      },
      data: { value: 172, unit: '人' },
    },
    {
      id: 'hospital-service-count',
      type: 'metric',
      name: '开放服务点指标',
      title: '开放服务点',
      config: {
        slot: 'services',
        icon: '▦',
        color: '#102769',
        accentColor: '#0877f6',
      },
      data: { value: 48, unit: '个' },
    },
    {
      id: 'hospital-clock',
      type: 'text',
      name: '当前时段',
      title: '当前时段',
      config: { slot: 'clock', binding: 'timeline' },
      data: { text: '10:00', caption: '运行平稳' },
    },
    {
      id: 'hospital-navigation',
      type: 'navigation',
      name: '院区导览',
      title: '院区导览',
      config: {
        slot: 'navigation',
        caption: 'CAMPUS NAVIGATION',
        binding: 'elements',
      },
      data: {
        items: elements
          .filter((element) => element.type === 'cube')
          .map((element) => ({ elementId: element.id })),
      },
    },
    {
      id: 'hospital-arrivals',
      type: 'line',
      name: '分时到诊折线图',
      title: '分时到诊',
      config: {
        slot: 'arrivals',
        subtitle: '前 1 小时到诊人次',
        colors: ['#0877e8', '#e6932d'],
        unit: '人次',
      },
      data: {
        xAxis: ['08:00', '09:00', '10:00'],
        series: [
          { name: '门诊', data: [85, 120, 160] },
          { name: '急诊', data: [18, 22, 28] },
        ],
      },
    },
    {
      id: 'hospital-resource',
      type: 'resource',
      name: '楼栋诊疗资源',
      title: '诊疗资源',
      config: {
        slot: 'resource',
        binding: 'selected-element',
        color: '#102769',
        accentColor: '#0877f6',
        labels: {
          waiting: '候诊人数',
          waitMinutes: '等候中位数',
          open: '开放服务点',
          distribution: '资源分布示意',
          closed: '未开放',
          waitingZone: '候诊区',
          treatmentZone: '接诊区',
        },
      },
      data: {
        waiting: 148,
        waitMinutes: 26,
        open: 42,
        total: 56,
        waitingUnit: '人',
        timeUnit: '分钟',
        resourceUnit: '个',
        note: '近 30 分钟已开始接诊者',
        distributionNote: '内部空间为示意设计',
        waitingNote: '候诊区人流分布与等候状态',
        treatmentNote: '接诊区诊室开放与服务状态',
      },
    },
    {
      id: 'hospital-emergency',
      type: 'emergency',
      name: '急诊运行指标',
      title: '急诊',
      config: {
        slot: 'emergency',
        labels: { waiting: '待接诊', occupied: '留观占用', open: '开放服务点' },
        accentColor: '#ed754e',
      },
      data: {
        waiting: 24,
        waitingUnit: '人',
        occupied: 18,
        beds: 24,
        open: 6,
        total: 8,
      },
    },
    {
      id: 'hospital-tabs',
      type: 'tabs',
      name: '院区视图切换',
      title: '院区视图',
      config: { slot: 'tabs' },
      data: {
        items: [
          { id: 'overview', label: '院区总览' },
          {
            id: 'outpatient',
            label: '门诊',
            elementId: 'hospital-building-outpatient',
          },
          {
            id: 'emergency',
            label: '急诊',
            elementId: 'hospital-building-emergency',
          },
        ],
      },
    },
    {
      id: 'hospital-controls',
      type: 'controls',
      name: '三维场景操作',
      title: '场景操作',
      config: {
        slot: 'controls',
        showZoom: true,
        compassLabel: 'N',
        hint: '拖动旋转 · 滚轮缩放 · 点击建筑查看详情',
      },
      data: {
        items: [
          { action: 'overview', label: '总览', icon: '◉' },
          { action: 'tour', label: '巡游', activeLabel: '停止巡游', icon: '♧' },
          { action: 'floors', label: '楼层', icon: '▱' },
          { action: 'rotate', label: '旋转', icon: '◌' },
          { action: 'night', label: '夜间', icon: '☾' },
        ],
      },
    },
    {
      id: 'hospital-timeline',
      type: 'timeline',
      name: '时段回放',
      title: '时段回放',
      config: { slot: 'timeline', interval: 3500 },
      data: {
        items: [
          {
            time: '08:00',
            label: '开诊',
            values: {
              'hospital-visits': 682,
              'hospital-waiting': 86,
              'hospital-emergency': { waiting: 18 },
            },
          },
          {
            time: '10:00',
            label: '门诊集中',
            values: {
              'hospital-visits': 1286,
              'hospital-waiting': 172,
              'hospital-emergency': { waiting: 24 },
            },
          },
          {
            time: '15:00',
            label: '午后回落',
            values: {
              'hospital-visits': 2064,
              'hospital-waiting': 124,
              'hospital-emergency': { waiting: 21 },
            },
          },
          {
            time: '18:00',
            label: '晚间服务',
            values: {
              'hospital-visits': 2510,
              'hospital-waiting': 63,
              'hospital-emergency': { waiting: 16 },
            },
          },
        ],
      },
    },
  ].map((component) => ({
    ...component,
    visible: true,
    dataSource: {
      type: 'static' as const,
      staticData: JSON.parse(JSON.stringify(component.data)),
    },
    refreshInterval: 0,
  })) as ScreenComponent[]
}
