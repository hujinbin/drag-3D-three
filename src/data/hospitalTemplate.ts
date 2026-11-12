import type { ScreenElement } from '../stores/cases'
import { createHospitalComponents } from './hospitalComponents'

const buildingMetrics = [
  { waiting: 148, waitMinutes: 26, open: 42, total: 56 },
  { waiting: 24, waitMinutes: 8, open: 6, total: 8 },
  { waiting: 55, waitMinutes: 12, open: 28, total: 40 },
  { waiting: 34, waitMinutes: 6, open: 34, total: 48 },
  { waiting: 83, waitMinutes: 18, open: 30, total: 40 },
  { waiting: 10, waitMinutes: 3, open: 12, total: 16 },
]

const buildings: ScreenElement[] = [
  {
    id: 'hospital-building-outpatient',
    name: '综合门诊',
    type: 'cube',
    position: { x: 0, y: 0, z: 21 },
    size: { width: 30, height: 8, depth: 10, radius: 0 },
    color: '#d7edf2',
    number: '01',
  },
  {
    id: 'hospital-building-emergency',
    name: '急诊',
    type: 'cube',
    position: { x: 28, y: 0, z: 17 },
    size: { width: 13, height: 10, depth: 12, radius: 0 },
    color: '#c9e2eb',
    number: '02',
  },
  {
    id: 'hospital-building-medical',
    name: '医技',
    type: 'cube',
    position: { x: -1, y: 0, z: -4 },
    size: { width: 17, height: 15, depth: 13, radius: 0 },
    color: '#dce9ec',
    number: '03',
  },
  {
    id: 'hospital-building-inpatient',
    name: '住院区',
    type: 'cube',
    position: { x: 27, y: 0, z: -13 },
    size: { width: 14, height: 25, depth: 14, radius: 0 },
    color: '#d7e7ec',
    number: '04',
  },
  {
    id: 'hospital-building-children',
    name: '儿童医院',
    type: 'cube',
    position: { x: -26, y: 0, z: 4 },
    size: { width: 17, height: 20, depth: 12, radius: 0 },
    color: '#d5e8ef',
    number: '05',
  },
  {
    id: 'hospital-building-parking',
    name: '停车楼',
    type: 'cube',
    position: { x: -29, y: 0, z: -23 },
    size: { width: 18, height: 12, depth: 12, radius: 0 },
    color: '#dce4e8',
    number: '06',
  },
].map((building, index) => {
  const data = {
    ...buildingMetrics[index],
    waitingUnit: '人',
    timeUnit: '分钟',
    resourceUnit: '个',
  }
  return {
    ...building,
    type: 'cube' as const,
    visible: true,
    rotation: { x: 0, y: 0, z: 0 },
    data,
    dataSource: { type: 'static' as const, staticData: { ...data } },
    refreshInterval: 0,
  }
})

export const hospitalTemplate = {
  id: 'hospital-campus-3d',
  name: '智慧医院 · 院区运行中心',
  description:
    '蓝白智慧院区，包含六栋可编辑建筑、院区导览、就诊看板、巡游与日夜切换。',
  icon: '🏥',
  type: '3d' as const,
  thumbnail: '/templates/hospital-campus.svg',
  data: {
    elements: buildings,
    components: createHospitalComponents(buildings),
    canvas: {
      templateId: 'hospital-campus-3d',
      title: '同济医院光谷院区',
      subtitle: '智慧运行中心',
      theme: 'hospital',
      backgroundColor: '#b8dbe3',
      scene: {
        backgroundColor: '#b8dbe3',
        ambientIntensity: 2.4,
        directionalIntensity: 3.2,
        cameraPosition: { x: 85, y: 78, z: 110 },
        target: { x: 0, y: 3, z: 0 },
        autoRotate: false,
        showGrid: false,
      },
    },
  },
}
