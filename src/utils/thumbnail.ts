/**
 * 缩略图相关工具
 * 大屏保存时自动生成缩略图，优先上传到服务端，失败时回退为 base64 存入案例。
 */

/** base64 dataURL 转 File，用于 multipart 上传 */
export function dataUrlToFile(dataUrl: string, fileName: string): File | null {
  const matched = /^data:(.+?);base64,(.*)$/s.exec(dataUrl)
  if (!matched) return null
  const mimeType = matched[1]
  const binary = atob(matched[2])
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new File([bytes], fileName, { type: mimeType })
}

/** base64 体积上限（约 200KB），超过则不再回退为 dataURL 存储 */
export const MAX_INLINE_THUMBNAIL_SIZE = 200 * 1024

/** 估算 base64 字符串对应的字节数 */
export function estimateBase64Bytes(dataUrl: string): number {
  const matched = /^data:.+?;base64,(.*)$/s.exec(dataUrl)
  if (!matched) return 0
  return Math.floor(matched[1].length * 0.75)
}

/** 加载图片，用于合成缩略图 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = src
  })
}

/** 创建按画布比例初始化的缩略图画布 */
export function createThumbnailCanvas(
  canvasWidth: number,
  canvasHeight: number,
  maxWidth = 480
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  const width = maxWidth
  const height = Math.max(1, Math.round((maxWidth * (canvasHeight || 1080)) / (canvasWidth || 1920)))
  const target = document.createElement('canvas')
  target.width = width
  target.height = height
  const ctx = target.getContext('2d')
  if (!ctx) return null
  return { canvas: target, ctx }
}

/** 画布内容导出为缩略图 dataURL */
export function canvasToThumbnail(
  source: HTMLCanvasElement,
  maxWidth = 480,
  quality = 0.72
): string {
  const width = source.width || 1
  const height = source.height || 1
  const scale = Math.min(1, maxWidth / width)
  if (scale >= 1) return source.toDataURL('image/jpeg', quality)

  const output = document.createElement('canvas')
  output.width = Math.round(width * scale)
  output.height = Math.round(height * scale)
  const ctx = output.getContext('2d')
  if (!ctx) return source.toDataURL('image/jpeg', quality)
  ctx.drawImage(source, 0, 0, output.width, output.height)
  return output.toDataURL('image/jpeg', quality)
}
