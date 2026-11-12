import { defineStore } from 'pinia'
import { apiGet, apiPost, apiRequestRaw, apiUpload } from '../utils/request'
import { dataUrlToFile, estimateBase64Bytes, MAX_INLINE_THUMBNAIL_SIZE } from '../utils/thumbnail'

/** 画布配置：大屏尺寸、背景与适配模式 */
export interface CanvasConfig {
  width: number
  height: number
  backgroundColor: string
  backgroundImage: string
  fitMode: 'contain' | 'fill' | 'none'
  gridSize: number
  templateId?: string
  title?: string
  subtitle?: string
  theme?: string
  metrics?: { label: string; value: string; unit?: string }[]
  metricsDataSource?: ScreenDataSource
  metricsRefreshInterval?: number
  scene?: SceneConfig
}

/** 默认画布配置（1920×1080 大屏） */
export function createDefaultCanvas(): CanvasConfig {
  return {
    width: 1920,
    height: 1080,
    backgroundColor: '#0f172a',
    backgroundImage: '',
    fitMode: 'contain',
    gridSize: 20
  }
}

export interface SceneConfig {
  backgroundColor?: string
  ambientIntensity?: number
  directionalIntensity?: number
  cameraPosition?: Position3D
  target?: Position3D
  autoRotate?: boolean
  showGrid?: boolean
}

// ===== 接口类型定义（与 screenCase-api.md 文档一致） =====

interface Position3D { x: number; y: number; z: number }
interface Size3D { width: number; height: number; depth: number; radius: number }
interface Position2D { x: number; y: number; width: number; height: number }

export interface ChartApiConfig {
  url: string
  method: 'GET' | 'POST'
  params?: Record<string, any>
  headers?: Record<string, any>
  body?: any
  dataPath?: string
}

export interface ScreenDataSource {
  type: 'static' | 'api'
  staticData?: any
  api?: ChartApiConfig
}

export type ChartDataSource = ScreenDataSource

export interface ScreenDataBinding {
  id?: string
  data?: any
  dataSource?: ScreenDataSource
  refreshInterval?: number
}

export interface ScreenComponent extends ScreenDataBinding {
  id: string
  type: 'metric' | 'line' | 'resource' | 'navigation' | 'timeline' | 'emergency' | 'tabs' | 'controls' | 'text'
  name: string
  title: string
  visible?: boolean
  position?: Position2D
  config?: Record<string, any>
}

export interface ScreenElement extends ScreenDataBinding {
  id: string
  name: string
  type: 'cube' | 'sphere' | 'cylinder' | 'pyramid' | 'custom'
  position: Position3D
  size: Size3D
  color: string
  number: string
  modelUrl?: string
  rotation?: Position3D
  visible?: boolean
}

export interface ScreenChart {
  id: string
  type: 'bar' | 'line' | 'pie' | 'gauge' | 'map'
  title: string
  position: Position2D
  data: any
  option?: Record<string, any>
  dataSource?: ChartDataSource
  /** 自动刷新间隔（秒），0 表示不自动刷新 */
  refreshInterval?: number
}

export interface CaseMeta {
  createdAt: number
  updatedAt: number
}

/** 大屏案例（与后端 Schema 对齐） */
export interface ScreenCase {
  _id: string
  name: string
  description?: string
  type: '3d' | '2d'
  elements?: ScreenElement[]
  charts?: ScreenChart[]
  components?: ScreenComponent[]
  canvas?: CanvasConfig
  thumbnail?: string
  ownerId?: string
  ownerName?: string
  state?: number       // 1=正常, 0=已删除
  sort?: number
  meta?: CaseMeta
}

/** 创建案例请求参数 */
export interface CreateCaseParams {
  name?: string
  description?: string
  type: '3d' | '2d'
  elements?: ScreenElement[]
  charts?: ScreenChart[]
  components?: ScreenComponent[]
  canvas?: CanvasConfig
  thumbnail?: string
}

/** 更新案例请求参数 */
export interface UpdateCaseParams {
  id: string
  name?: string
  description?: string
  elements?: ScreenElement[]
  charts?: ScreenChart[]
  components?: ScreenComponent[]
  canvas?: CanvasConfig
  thumbnail?: string
}

/** 资产上传类型 */
export type CaseAssetType = 'thumbnail' | 'model' | 'background'

export interface CaseAsset {
  url: string
  key: string
  type: CaseAssetType
  size: number
  name: string
}

// ===== Store =====

export const useCasesStore = defineStore('cases', {
  state: () => ({
    /** 当前页的案例列表（来自服务端） */
    cases: [] as ScreenCase[],
    /** 加载状态 */
    loading: false,
    /** 总数（用于分页） */
    total: 0,
    /** 当前页码 */
    currentPage: 1,
    /** 每页条数 */
    pageSize: 20,
    /** 当前筛选类型 */
    currentType: undefined as '3d' | '2d' | undefined,
  }),

  actions: {
    // ========== 1. 获取案例列表 ==========
    async fetchCases(page = 1, type?: '3d' | '2d') {
      this.loading = true
      this.currentPage = page
      this.currentType = type

      try {
        const params = new URLSearchParams()
        params.set('page', String(page))
        if (type) params.set('type', type)

        // 后端返回 { data: [...], total, page, pageSize }，兼容旧的纯数组格式
        const res = await apiRequestRaw<any>(`/screenCase/list?${params.toString()}`)
        const list = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : [])
        this.cases = list
        this.total = Number(res?.total ?? list.length) || list.length
        this.pageSize = Number(res?.pageSize ?? this.pageSize) || this.pageSize
      } catch (err: any) {
        console.error('[cases] 获取列表失败:', err.message)
        this.cases = []
      } finally {
        this.loading = false
      }
    },

    // ========== 2. 获取案例详情（返回完整数据） ==========
    async fetchCaseDetail(id: string): Promise<ScreenCase | null> {
      try {
        return await apiGet<ScreenCase>(`/screenCase/detail?id=${id}`)
      } catch (err: any) {
        console.error('[cases] 获取详情失败:', err.message)
        return null
      }
    },

    async fetchShareCaseDetail(id: string): Promise<ScreenCase | null> {
      try {
        return await apiGet<ScreenCase>(`/screenCase/shareDetail?id=${id}`)
      } catch (err: any) {
        console.error('[cases] 获取分享详情失败:', err.message)
        return null
      }
    },

    // ========== 3. 创建大屏案例 ==========
    async createCase(params: CreateCaseParams): Promise<ScreenCase | null> {
      try {
        const res = await apiPost<{ id: string; name: string }>('/screenCase/create', params)
        // 创建成功后将新案例插入本地列表头部，避免重新拉取
        const newItem: ScreenCase = {
          _id: res.id || '',
          name: params.name || '未命名大屏',
          description: params.description,
          type: params.type,
          elements: params.elements || [],
          charts: params.charts || [],
          components: params.components ? JSON.parse(JSON.stringify(params.components)) : undefined,
          canvas: params.canvas ? JSON.parse(JSON.stringify(params.canvas)) : undefined,
          thumbnail: params.thumbnail,
          meta: {
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
          state: 1,
        }
        this.cases.unshift(newItem)
        return newItem
      } catch (err: any) {
        console.error('[cases] 创建失败:', err.message)
        throw err
      }
    },

    // ========== 4. 更新大屏案例 ==========
    async updateCase(params: UpdateCaseParams): Promise<boolean> {
      try {
        await apiPost('/screenCase/update', params)
        // 本地同步更新
        const idx = this.cases.findIndex(c => c._id === params.id)
        if (idx !== -1) {
          Object.assign(this.cases[idx], params, {
            meta: {
              ...this.cases[idx].meta,
              updatedAt: Date.now(),
            }
          })
        }
        return true
      } catch (err: any) {
        console.error('[cases] 更新失败:', err.message)
        throw err
      }
    },

    // ========== 5. 删除大屏案例（软删除） ==========
    async deleteCase(id: string): Promise<boolean> {
      try {
        await apiPost('/screenCase/delete', { id })
        // 从本地列表移除
        this.cases = this.cases.filter(c => c._id !== id)
        return true
      } catch (err: any) {
        console.error('[cases] 删除失败:', err.message)
        throw err
      }
    },

    // ===== 兼容旧代码的 getter 方法 =====
    getAllCases(): ScreenCase[] {
      return this.cases
    },

    getCaseById(id: string): ScreenCase | null {
      return this.cases.find(c => c._id === id) || null
    },

    getCasesByOwner(_ownerName?: string, _ownerId?: string): ScreenCase[] {
      // 服务端已按登录用户过滤，直接返回当前列表即可
      return this.cases
    },

    /** 刷新当前列表 */
    async refresh() {
      await this.fetchCases(this.currentPage, this.currentType)
    },

    // ========== 6. 上传大屏资产（缩略图 / 3D 模型 / 背景图） ==========
    async uploadAsset(file: File | Blob, type: CaseAssetType = 'thumbnail', fileName?: string): Promise<CaseAsset> {
      const formData = new FormData()
      formData.append('file', file, fileName || (file as File).name || `asset-${Date.now()}`)
      formData.append('type', type)
      return await apiUpload<CaseAsset>('/screenCase/uploadAsset', formData)
    },

    /**
     * 上传案例缩略图：成功返回图片 URL；
     * 上传失败且 base64 体积可控时回退为 dataURL，避免缩略图整体丢失。
     */
    async uploadThumbnail(dataUrl: string, fileName = `thumbnail-${Date.now()}.jpg`): Promise<string> {
      if (!dataUrl) return ''
      const file = dataUrlToFile(dataUrl, fileName)
      if (!file) return ''
      try {
        const asset = await this.uploadAsset(file, 'thumbnail', fileName)
        return asset?.url || ''
      } catch (err: any) {
        console.warn('[cases] 缩略图上传失败，回退为本地数据:', err?.message)
        return estimateBase64Bytes(dataUrl) <= MAX_INLINE_THUMBNAIL_SIZE ? dataUrl : ''
      }
    }
  }
})
