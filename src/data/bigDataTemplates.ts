import type { Template } from '../stores/templates'
import type { ScreenChart } from '../stores/cases'

const sourceRoot = 'https://github.com/iGaoWei/BigDataView/tree/master/web/'

const governmentCharts: ScreenChart[] = [
  {
    id: 'gov-public',
    type: 'bar',
    title: '公开数据分类',
    position: { x: 0, y: 0, width: 25, height: 48 },
    data: {
      xAxis: ['党务', '政务', '财务', '村务', '居务'],
      series: [2860, 4320, 1680, 2350, 1920],
    },
  },
  {
    id: 'gov-people',
    type: 'line',
    title: '信息员数据上报',
    position: { x: 0, y: 50, width: 25, height: 49 },
    data: {
      xAxis: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      series: [120, 185, 163, 226, 294, 256, 318],
    },
  },
  {
    id: 'gov-overview',
    type: 'pie',
    title: '案件公开数量占比',
    position: { x: 26.5, y: 0, width: 47, height: 61 },
    data: [
      { name: '政务服务', value: 4320 },
      { name: '公共资源', value: 2860 },
      { name: '民生保障', value: 2350 },
      { name: '基层治理', value: 1920 },
    ],
    option: {
      series: [
        {
          radius: ['48%', '73%'],
          center: ['50%', '44%'],
          label: { show: true, color: '#a6bfd7', formatter: '{b}\n{d}%' },
        },
      ],
    },
  },
  {
    id: 'gov-monthly',
    type: 'line',
    title: '公开数量月度趋势',
    position: { x: 26.5, y: 63, width: 47, height: 36 },
    data: {
      xAxis: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月'],
      series: [1280, 1460, 1620, 1580, 2150, 2460, 2780, 3020],
    },
  },
  {
    id: 'gov-progress',
    type: 'gauge',
    title: '事项按期办结率',
    position: { x: 75, y: 0, width: 25, height: 48 },
    data: { value: 96.8, max: 100 },
  },
  {
    id: 'gov-regions',
    type: 'bar',
    title: '各区域公开数量',
    position: { x: 75, y: 50, width: 25, height: 49 },
    data: {
      yAxis: ['东部街道', '西部街道', '南部街道', '北部街道', '中心街道'],
      series: [1680, 2150, 2430, 2890, 3240],
    },
  },
]

// 保留原项目医院采集量的示例分布，并将图表转换为现有编辑器支持的数据结构。
const hospitalCharts: ScreenChart[] = [
  {
    id: 'health-collection',
    type: 'pie',
    title: '各医院采集数据量',
    position: { x: 0, y: 0, width: 27, height: 48 },
    data: [
      { name: '第一医院', value: 335 },
      { name: '中山医院', value: 310 },
      { name: '中医院', value: 234 },
      { name: '第五医院', value: 135 },
    ],
  },
  {
    id: 'health-cost',
    type: 'bar',
    title: '各医院门诊住院费用',
    position: { x: 0, y: 50, width: 27, height: 49 },
    data: {
      xAxis: ['第一医院', '中山医院', '中医院', '第五医院'],
      series: [456, 382, 315, 268],
    },
  },
  {
    id: 'health-visits',
    type: 'bar',
    title: '各院区门诊接诊总览',
    position: { x: 28.5, y: 0, width: 43, height: 61 },
    data: {
      xAxis: [
        '第一医院',
        '中山医院',
        '中医院',
        '第五医院',
        '妇幼医院',
        '康复医院',
      ],
      series: [2560, 2180, 1860, 1650, 1480, 1120],
    },
    option: {
      series: [{ label: { show: true, position: 'top', color: '#b7efea' } }],
    },
  },
  {
    id: 'health-inpatients',
    type: 'line',
    title: '住院人数月度趋势',
    position: { x: 28.5, y: 63, width: 43, height: 36 },
    data: {
      xAxis: ['1月', '2月', '3月', '4月', '5月', '6月'],
      series: [1180, 1320, 1280, 1460, 1620, 1750],
    },
  },
  {
    id: 'health-data',
    type: 'line',
    title: '数据采集条数（当日）',
    position: { x: 73, y: 0, width: 27, height: 48 },
    data: {
      xAxis: ['08时', '10时', '12时', '14时', '16时', '18时'],
      series: [1200, 2850, 3200, 4680, 5820, 6240],
    },
  },
  {
    id: 'health-today',
    type: 'line',
    title: '就诊人数（当日）',
    position: { x: 73, y: 50, width: 27, height: 49 },
    data: {
      xAxis: ['08时', '10时', '12时', '14时', '16时', '18时'],
      series: [186, 428, 356, 512, 468, 295],
    },
    option: {
      series: [
        {
          lineStyle: { color: '#ffc768', width: 2.5 },
          itemStyle: { color: '#ffc768' },
        },
      ],
    },
  },
]

const logisticsCharts: ScreenChart[] = [
  {
    id: 'logistics-warehouse',
    type: 'pie',
    title: '派件入库量占比',
    position: { x: 0, y: 0, width: 26, height: 48 },
    data: [
      { name: '顺丰', value: 192581 },
      { name: '京东', value: 215635 },
      { name: 'EMS', value: 224585 },
    ],
  },
  {
    id: 'logistics-cities',
    type: 'bar',
    title: '广东省寄派件数据',
    position: { x: 0, y: 50, width: 26, height: 49 },
    data: {
      yAxis: ['佛山', '珠海', '东莞', '广州', '深圳'],
      series: [15680, 21560, 32680, 46350, 58200],
    },
  },
  {
    id: 'logistics-regions',
    type: 'bar',
    title: '全国区域运力分布',
    position: { x: 27.5, y: 0, width: 45, height: 61 },
    data: {
      xAxis: ['华北', '东北', '华东', '华中', '华南', '西南', '西北'],
      series: [8560, 4320, 12860, 6980, 15680, 5680, 3240],
    },
    option: {
      series: [{ label: { show: true, position: 'top', color: '#f8d6a6' } }],
    },
  },
  {
    id: 'logistics-trend',
    type: 'line',
    title: '24小时快件吞吐趋势',
    position: { x: 27.5, y: 63, width: 45, height: 36 },
    data: {
      xAxis: ['00时', '03时', '06时', '09时', '12时', '15时', '18时', '21时'],
      series: [2180, 1680, 3280, 6850, 8520, 7680, 9650, 5680],
    },
  },
  {
    id: 'logistics-delivery',
    type: 'gauge',
    title: '当日准时送达率',
    position: { x: 74, y: 0, width: 26, height: 48 },
    data: { value: 98.6, max: 100 },
  },
  {
    id: 'logistics-types',
    type: 'pie',
    title: '快件类型分布',
    position: { x: 74, y: 50, width: 26, height: 49 },
    data: [
      { name: '电商物品', value: 68420 },
      { name: '商务文件', value: 23560 },
      { name: '生鲜冷链', value: 18320 },
      { name: '其他', value: 8760 },
    ],
  },
]

export const bigDataTemplates: Template[] = [
  {
    id: 'government-bigdata-2d',
    type: '2d',
    name: '政务服务监管平台',
    icon: '🏛️',
    description: '公开数据、案件占比、办结效率与区域监管，六图联动大屏。',
    thumbnail: '/templates/government-bigdata.svg',
    source: {
      name: 'BigDataView · 001 政务服务大数据可视化监管平台',
      url: sourceRoot + encodeURIComponent('001 政务服务大数据可视化监管平台'),
    },
    data: {
      charts: governmentCharts,
      canvas: {
        width: 1920,
        height: 1080,
        backgroundColor: '#071724',
        templateId: 'government-bigdata-2d',
        theme: 'government',
        title: '政务服务大数据可视化监管平台',
        subtitle: 'GOVERNMENT SERVICES · 数据监管中心',
        metrics: [
          { label: '累计公开案件', value: '13,130', unit: '件' },
          { label: '今日新增公开', value: '318', unit: '件' },
          { label: '服务覆盖区域', value: '24', unit: '个' },
          { label: '事项按期办结', value: '96.8', unit: '%' },
        ],
      },
    },
  },
  {
    id: 'hospital-bigdata-2d',
    type: '2d',
    name: '医院大数据运行中心',
    icon: '🏥',
    description: '医疗采集、院区门诊、费用与住院趋势，青绿医疗运营大屏。',
    thumbnail: '/templates/hospital-bigdata.svg',
    source: {
      name: 'BigDataView · 023 医院大数据展示',
      url: sourceRoot + encodeURIComponent('023 医院大数据展示'),
    },
    data: {
      charts: hospitalCharts,
      canvas: {
        width: 1920,
        height: 1080,
        backgroundColor: '#071e29',
        templateId: 'hospital-bigdata-2d',
        theme: 'hospital',
        title: '医院大数据运行中心',
        subtitle: 'HEALTHCARE INTELLIGENCE · 医疗数据总览',
        metrics: [
          { label: '累计采集数据量', value: '1,235', unit: 'GB' },
          { label: '当月采集数据量', value: '235', unit: 'GB' },
          { label: '累计门诊人次', value: '12,356', unit: '人次' },
          { label: '当月住院人数', value: '1,750', unit: '人' },
        ],
      },
    },
  },
  {
    id: 'logistics-bigdata-2d',
    type: '2d',
    name: '智慧物流服务中心',
    icon: '🚚',
    description: '寄派件、快递企业、区域运力与准时率，琥珀色物流指挥大屏。',
    thumbnail: '/templates/logistics-bigdata.svg',
    source: {
      name: 'BigDataView · 041 智慧物流服务中心',
      url: sourceRoot + encodeURIComponent('041 智慧物流服务中心'),
    },
    data: {
      charts: logisticsCharts,
      canvas: {
        width: 1920,
        height: 1080,
        backgroundColor: '#101c2b',
        templateId: 'logistics-bigdata-2d',
        theme: 'logistics',
        title: '智慧物流服务中心',
        subtitle: 'SMART LOGISTICS · 全域运营指挥中心',
        metrics: [
          { label: '当前到件量', value: '632,801', unit: '件' },
          { label: '今日派件总量', value: '123,456', unit: '件' },
          { label: '在途运输车辆', value: '1,286', unit: '辆' },
          { label: '当日准时送达率', value: '98.6', unit: '%' },
        ],
      },
    },
  },
]
