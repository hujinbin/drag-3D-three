export interface ApiResponse<T = any> {
  code?: number
  data?: T
  msg?: string
}

async function parseJson(res: Response) {
  try {
    return await res.json()
  } catch {
    return null
  }
}

export async function apiRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const body = await apiRequestRaw<T>(path, options)

  // 某些接口以 { code, data, msg } 作为规范
  if (body && typeof body === 'object' && 'code' in body) {
    return (body as ApiResponse<T>).data as T
  }

  // 其他情况直接返回解析后的 body
  return body as T
}

/** 返回后端完整响应体，用于读取 data 之外的分页字段（total / page / pageSize） */
export async function apiRequestRaw<T = any>(path: string, options: RequestInit = {}): Promise<any> {
  const token = localStorage.getItem('auth_token')
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
    ...(token ? { token } : {})
  }
  const res = await fetch(`/api${path}`, { ...options, headers })
  const body = await parseJson(res)

  if (!res.ok) {
    const message = (body && (body.msg || body.message)) || `请求失败（${res.status}）`
    throw new Error(message)
  }

  if (body && typeof body === 'object' && 'code' in body) {
    const api = body as ApiResponse<T>
    if (api.code !== 200) {
      throw new Error(api.msg || '请求失败')
    }
  }

  return body
}

export function apiGet<T = any>(path: string) {
  return apiRequest<T>(path, { method: 'GET' })
}

export function apiPost<T = any>(path: string, data: any) {
  return apiRequest<T>(path, { method: 'POST', body: JSON.stringify(data) })
}

/** 上传文件（multipart），返回后端 data 字段 */
export async function apiUpload<T = any>(path: string, formData: FormData): Promise<T> {
  const token = localStorage.getItem('auth_token')
  const headers: HeadersInit = {
    ...(token ? { token } : {})
  }
  const res = await fetch(`/api${path}`, { method: 'POST', headers, body: formData })
  const body = await parseJson(res)

  if (!res.ok) {
    throw new Error((body && (body.msg || body.message)) || `上传失败（${res.status}）`)
  }
  if (body && typeof body === 'object' && 'code' in body && body.code !== 200) {
    throw new Error(body.msg || '上传失败')
  }
  return (body && body.data) as T
}