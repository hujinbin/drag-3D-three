import { defineStore } from 'pinia'
import { apiGet, apiPost, apiUpload } from '../utils/request'

export type ImageTo3dStatus = 'queued' | 'processing' | 'succeeded' | 'failed'
export type ImageTo3dFormat = 'glb' | 'obj' | 'stl'

export interface ImageTo3dTask {
  id: string
  name: string
  provider: 'tripo' | 'meshy'
  status: ImageTo3dStatus
  progress: number
  previewUrl: string
  sourceImage: string
  /** GLB 镜像完成后的公网地址，可直接加载到 Three.js 场景 */
  modelUrl: string
  files: Record<ImageTo3dFormat, string>
  downloadUrls: Record<ImageTo3dFormat, string>
  formats: ImageTo3dFormat[]
  error: string
  createdAt: number
  updatedAt: number
}

export interface ImageTo3dFileStatus {
  status: 'ready' | 'preparing' | 'pending' | 'processing' | 'failed' | 'unsupported'
  url?: string
  downloadUrl?: string
}

/** 图片转 3D：复用文章站图片上传，再创建生成任务并轮询进度。 */
export const useImageTo3dStore = defineStore('imageTo3d', {
  state: () => ({
    creating: false
  }),

  actions: {
    async uploadImage(file: File): Promise<string> {
      const formData = new FormData()
      formData.append('file', file, file.name || `image-${Date.now()}.png`)
      return await apiUpload<string>('/common/uploadFile', formData)
    },

    async createTask(file: File, name?: string): Promise<ImageTo3dTask> {
      this.creating = true
      try {
        const imageUrl = await this.uploadImage(file)
        const title = name || file.name.replace(/\.[^.]+$/, '') || '图片转3D模型'
        return await apiPost<ImageTo3dTask>('/image-to-3d/tasks', {
          imageUrl,
          name: title
        })
      } finally {
        this.creating = false
      }
    },

    async fetchTask(id: string): Promise<ImageTo3dTask> {
      return await apiGet<ImageTo3dTask>(`/image-to-3d/tasks/${id}`)
    },

    /** 触发并查询某个格式的下载文件（STL 可能需要转换，未就绪时返回 preparing）。 */
    async prepareFile(id: string, format: ImageTo3dFormat): Promise<ImageTo3dFileStatus> {
      return await apiGet<ImageTo3dFileStatus>(
        `/image-to-3d/tasks/${id}/file?format=${format}`
      )
    },

    /** 浏览器下载：优先使用已镜像的公网地址，否则等待准备完成后打开。 */
    async download(id: string, format: ImageTo3dFormat, task?: ImageTo3dTask) {
      let url = task?.files?.[format] || ''
      if (!url) {
        for (let index = 0; index < 40; index += 1) {
          const file = await this.prepareFile(id, format)
          if (file.status === 'ready' && file.url) {
            url = file.url
            break
          }
          if (file.status === 'failed') throw new Error('模型生成失败，无法下载')
          if (file.status === 'unsupported') throw new Error('该模型暂不支持此格式')
          await new Promise(resolve => setTimeout(resolve, 4000))
        }
      }
      if (!url) throw new Error('文件准备超时，请稍后重试')
      const link = document.createElement('a')
      link.href = url
      link.download = `model-${id}.${format}`
      link.target = '_blank'
      link.rel = 'noopener'
      document.body.appendChild(link)
      link.click()
      link.remove()
      return url
    }
  }
})
