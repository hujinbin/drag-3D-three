<template>
  <div class="w-full h-full relative" ref="workspaceContainer">
    <canvas ref="canvas" class="w-full h-full"></canvas>
    <div v-if="sceneError || Object.keys(modelErrors).length" class="absolute bottom-4 left-4 right-4 rounded-lg bg-red-950/90 px-4 py-3 text-sm text-white" role="status">
      <p v-if="sceneError">{{ sceneError }}</p>
      <p v-for="(message, id) in modelErrors" :key="id">{{ message }}</p>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import type { SceneConfig, ScreenElement } from '../stores/cases'

// 定义元素类型
type ElementType = ScreenElement['type']

// 定义元素接口
type Element = ScreenElement

const props = defineProps<{
  elements: Element[]
  readonly?: boolean
  /** 场景背景色，支持 #hex 或 CSS 颜色 */
  backgroundColor?: string
  scene?: SceneConfig
}>()

const emits = defineEmits<{
  (event: 'element-selected', elementId: string): void
  (event: 'element-created', element: Element): void
  (event: 'update-element', element: Element): void
}>()

const workspaceContainer = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const sceneError = ref('')
const modelErrors = ref<Record<string, string>>({})

// Three.js 相关对象
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let renderer: THREE.WebGLRenderer | null = null
let controls: OrbitControls | null = null
let raycaster: THREE.Raycaster | null = null
let mouse: THREE.Vector2 | null = null
let font: any = null
let animationFrame = 0
let disposed = false
const elementMeshes = new Map<string, THREE.Object3D>()
const numberMeshes = new Map<string, THREE.Mesh>()
const modelRequests = new Map<string, symbol>()
let ambientLight: THREE.AmbientLight | null = null
let directionalLight: THREE.DirectionalLight | null = null
let gridHelper: THREE.GridHelper | null = null
let resizeObserver: ResizeObserver | null = null
let eventCanvas: HTMLCanvasElement | null = null

// 根据画布配置生成场景背景
const createSceneBackground = () => {
  const color = props.scene?.backgroundColor || props.backgroundColor || '#f0f0f0'
  try {
    return new THREE.Color(color)
  } catch {
    return new THREE.Color('#f0f0f0')
  }
}

/** 导出当前场景缩略图（base64 JPEG），用于案例列表展示 */
const captureThumbnail = (maxWidth = 480, quality = 0.72): string => {
  if (!renderer || !scene || !camera) return ''
  // 立即渲染一帧，确保导出的就是当前画面
  renderer.render(scene, camera)
  const source = renderer.domElement
  const width = source.width || 1
  const height = source.height || 1
  const scale = Math.min(1, maxWidth / width)
  if (scale >= 1) {
    return source.toDataURL('image/jpeg', quality)
  }
  const output = document.createElement('canvas')
  output.width = Math.round(width * scale)
  output.height = Math.round(height * scale)
  const ctx = output.getContext('2d')
  if (!ctx) return source.toDataURL('image/jpeg', quality)
  ctx.drawImage(source, 0, 0, output.width, output.height)
  return output.toDataURL('image/jpeg', quality)
}

/** 重置相机视角（替代整页刷新） */
const resetView = () => {
  if (!camera || !controls) return
  const position = props.scene?.cameraPosition || { x: 0, y: 0, z: 50 }
  const target = props.scene?.target || { x: 0, y: 0, z: 0 }
  camera.position.set(position.x, position.y, position.z)
  controls.target.set(target.x, target.y, target.z)
  controls.update()
  controls.saveState()
}

const resetCamera = resetView
defineExpose({ captureThumbnail, resetView, resetCamera })

// 监听基础场景配置变化，调整光照时保留用户当前的观察视角。
const applySceneSettings = () => {
  if (scene) scene.background = createSceneBackground()
  if (ambientLight) ambientLight.intensity = props.scene?.ambientIntensity ?? 0.5
  if (directionalLight) directionalLight.intensity = props.scene?.directionalIntensity ?? 0.8
  if (gridHelper) gridHelper.visible = props.scene?.showGrid ?? true
  if (controls) controls.autoRotate = props.scene?.autoRotate ?? false
}

watch(() => [props.backgroundColor, props.scene?.backgroundColor, props.scene?.ambientIntensity, props.scene?.directionalIntensity, props.scene?.autoRotate, props.scene?.showGrid], applySceneSettings)
watch(() => [props.scene?.cameraPosition, props.scene?.target], resetView, { deep: true })

// 初始化 Three.js
const initThreeJS = async () => {
  if (disposed || !workspaceContainer.value || !canvas.value) return
  
  // 创建场景
  scene = new THREE.Scene()
  scene.background = createSceneBackground()
  
  // 创建相机
  camera = new THREE.PerspectiveCamera(
    75, 
    Math.max(1, workspaceContainer.value.clientWidth) / Math.max(1, workspaceContainer.value.clientHeight),
    0.1, 
    1000
  )
  camera.position.z = 50
  
  // 创建渲染器（preserveDrawingBuffer 用于导出缩略图）
  renderer = new THREE.WebGLRenderer({
    canvas: canvas.value,
    antialias: true,
    preserveDrawingBuffer: true
  })
  renderer.setSize(
    Math.max(1, workspaceContainer.value.clientWidth),
    Math.max(1, workspaceContainer.value.clientHeight),
    false
  )
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  
  // 添加轨道控制器
  if (camera && renderer.domElement) {
    controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
  }
  
  // 添加光源
  ambientLight = new THREE.AmbientLight(0xffffff, 0.5)
  scene.add(ambientLight)
  
  directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(1, 1, 1)
  scene.add(directionalLight)
  
  // 添加网格辅助线
  gridHelper = new THREE.GridHelper(100, 20, 0xcccccc, 0xcccccc)
  scene.add(gridHelper)
  applySceneSettings()
  resetView()
  
  // 初始化射线检测
  raycaster = new THREE.Raycaster()
  mouse = new THREE.Vector2()
  
  // 添加事件监听
  window.addEventListener('resize', handleWindowResize)
  window.addEventListener('mouseup', handleMouseUp)
  resizeObserver = new ResizeObserver(handleWindowResize)
  resizeObserver.observe(workspaceContainer.value)
  if (canvas.value) {
    eventCanvas = canvas.value
    canvas.value.addEventListener('click', handleCanvasClick)
    canvas.value.addEventListener('mousemove', handleMouseMove)
    canvas.value.addEventListener('mousedown', handleMouseDown)
    canvas.value.addEventListener('dragover', handleDragOver)
    canvas.value.addEventListener('drop', handleDrop)
  }
  
  // 初始渲染
  renderElements(props.elements)
  animate()

  // 编号字体异步补载，基础模型先显示，离开页面后停止更新场景。
  await loadFont()
  if (!disposed) {
    props.elements.forEach(element => {
      if (!numberMeshes.has(element.id)) createNumberLabel(element)
    })
  }
}

// 加载字体
const loadFont = () => {
  return new Promise<void>((resolve) => {
    if (!font) {
      const fontLoader = new FontLoader()
      fontLoader.load(
        'https://threejs.org/examples/fonts/helvetiker_regular.typeface.json',
        (loadedFont: any) => {
          font = loadedFont
          resolve()
        },
        undefined,
        (error: any) => {
          console.error('Error loading font:', error)
          resolve()
        }
      )
    } else {
      resolve()
    }
  })
}

// 释放已移除对象的几何体和材质，避免切换模板后继续占用图形资源。
const disposeObject = (object: THREE.Object3D) => {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  const textures = new Set<THREE.Texture>()
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.Points)) return
    geometries.add(child.geometry)
    const childMaterials = Array.isArray(child.material) ? child.material : [child.material]
    childMaterials.forEach(material => {
      materials.add(material)
      Object.values(material).forEach(value => {
        if (value instanceof THREE.Texture) textures.add(value)
      })
    })
    if (child instanceof THREE.SkinnedMesh) child.skeleton.dispose()
  })
  geometries.forEach(geometry => geometry.dispose())
  textures.forEach(texture => texture.dispose())
  materials.forEach(material => material.dispose())
}

// 渲染场景中的元素
const renderElements = (elements: Element[]) => {
  if (!scene) return
  // 每次重建时作废在途模型，旧地址的回调只能释放资源。
  modelRequests.clear()
  modelErrors.value = {}
  
  // 清除现有的元素
  elementMeshes.forEach((mesh) => {
    if (scene) {
      scene.remove(mesh)
    }
    disposeObject(mesh)
  })
  elementMeshes.clear()
  
  numberMeshes.forEach((mesh) => {
    if (scene) {
      scene.remove(mesh)
    }
    disposeObject(mesh)
  })
  numberMeshes.clear()
  
  // 渲染新元素
  elements.forEach((element) => {
    createElement(element)
  })
}

// 加载自定义3D模型
const loadCustomModel = (element: Element) => {
  if (!scene || !element.modelUrl) return
  const request = Symbol(element.id)
  modelRequests.set(element.id, request)
  const isCurrent = () => !disposed && !!scene && modelRequests.get(element.id) === request
  const receiveModel = (model: THREE.Object3D) => {
    if (!isCurrent()) {
      disposeObject(model)
      return
    }
    const currentElement = props.elements.find(item => item.id === element.id)
    if (currentElement) setupModel(model, currentElement)
    else disposeObject(model)
  }
  const fail = (error: unknown) => {
    if (!isCurrent()) return
    console.error('自定义模型加载失败', element.id, error)
    modelErrors.value[element.id] = `${element.name || '模型'}加载失败，请检查素材地址`
  }
  const fileExtension = element.modelUrl.split(/[?#]/)[0]?.split('.').pop()?.toLowerCase()
  let loader: any
  try {
    // 根据文件扩展名选择合适的加载器
    switch (fileExtension) {
      case 'glb':
      case 'gltf':
        loader = new GLTFLoader()
        loader.load(
          element.modelUrl,
          (gltf: any) => {
            const model = gltf.scene
            receiveModel(model)
          },
          undefined,
          fail
        )
        break
      case 'obj':
        loader = new OBJLoader()
        loader.load(
          element.modelUrl,
          (obj: any) => {
            receiveModel(obj)
          },
          undefined,
          fail
        )
        break
      case 'fbx':
        loader = new FBXLoader()
        loader.load(
          element.modelUrl,
          (fbx: any) => {
            receiveModel(fbx)
          },
          undefined,
          fail
        )
        break
      case 'stl':
        loader = new STLLoader()
        loader.load(
          element.modelUrl,
          (geometry: any) => {
            const material = new THREE.MeshStandardMaterial({
              color: element.color || '#ffffff',
              roughness: 0.7,
              metalness: 0.2
            })
            const mesh = new THREE.Mesh(geometry, material)
            receiveModel(mesh)
          },
          undefined,
          fail
        )
        break
      default:
        fail(new Error(`不支持的模型格式 ${fileExtension || ''}`))
        return
    }
  } catch (error) {
    fail(error)
  }
}

// 设置模型的通用属性
const setupModel = (model: THREE.Object3D, element: Element) => {
  if (!scene || disposed) {
    disposeObject(model)
    return
  }
  
  // 调整模型大小 - 使用包围盒计算合适的缩放比例
  const box = new THREE.Box3().setFromObject(model)
  const size = box.getSize(new THREE.Vector3())
  
  // 计算缩放比例，使模型适应指定的尺寸
  const targetSize = Math.max(element.size.width, element.size.height, element.size.depth)
  const maxDimension = Math.max(size.x, size.y, size.z)
  const scale = maxDimension > 0 ? targetSize / maxDimension : 1
  // 外层统一承载编辑变换，保留素材内部节点的原始变换。
  const root = new THREE.Group()
  root.add(model)
  root.scale.setScalar(scale)
  applyElementTransform(root, element)
  
  // 为模型添加唯一标识
  root.userData.elementId = element.id
  
  // 添加到场景
  scene.add(root)
  elementMeshes.set(element.id, root)
  
  // 添加编号标签
  createNumberLabel(element)
}

// 创建编号标签
const createNumberLabel = (element: Element) => {
  if (!scene || !font || !element.number || !elementMeshes.has(element.id) || numberMeshes.has(element.id)) return
  
  const textGeometry = new TextGeometry(element.number, {
    font,
    size: 2,
    depth: 0.2
  })
  
  const textMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 })
  const textMesh = new THREE.Mesh(textGeometry, textMaterial)
  
  textMesh.position.set(
    element.position.x,
    element.position.y + element.size.height / 2 + 2,
    element.position.z
  )
  textMesh.visible = element.visible !== false
  
  scene.add(textMesh)
  numberMeshes.set(element.id, textMesh)
}

const applyElementTransform = (object: THREE.Object3D, element: Element) => {
  object.position.set(element.position.x, element.position.y, element.position.z)
  object.rotation.set(
    THREE.MathUtils.degToRad(element.rotation?.x ?? 0),
    THREE.MathUtils.degToRad(element.rotation?.y ?? 0),
    THREE.MathUtils.degToRad(element.rotation?.z ?? 0)
  )
  object.visible = element.visible !== false
  object.userData.data = element.data
  object.userData.dataSource = element.dataSource
}

// 创建元素
const createElement = (element: Element) => {
  if (!scene) return
  
  if (element.type === 'custom' && element.modelUrl) {
    loadCustomModel(element)
    return
  }
  
  let geometry: THREE.BufferGeometry
  
  switch (element.type) {
    case 'cube':
      geometry = new THREE.BoxGeometry(
        element.size.width,
        element.size.height,
        element.size.depth
      )
      break
    case 'sphere':
      geometry = new THREE.SphereGeometry(element.size.radius, 32, 32)
      break
    case 'cylinder':
      geometry = new THREE.CylinderGeometry(
        element.size.radius,
        element.size.radius,
        element.size.height,
        32
      )
      break
    case 'pyramid':
      geometry = new THREE.ConeGeometry(
        element.size.radius,
        element.size.height,
        4
      )
      break
    default:
      return
  }
  
  // 材质创建
  
  const material = new THREE.MeshStandardMaterial({
    color: element.color,
    metalness: 0.1,
    roughness: 0.8
  })
  
  const mesh = new THREE.Mesh(geometry, material)
  applyElementTransform(mesh, element)
  mesh.userData.elementId = element.id
  
  scene.add(mesh)
  elementMeshes.set(element.id, mesh)
  
  // 添加编号
  createNumberLabel(element)
}

// 窗口大小调整处理
const handleWindowResize = () => {
  if (!camera || !renderer || !workspaceContainer.value) return

  const width = Math.max(1, workspaceContainer.value.clientWidth)
  const height = Math.max(1, workspaceContainer.value.clientHeight)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  
  renderer.setSize(
    width,
    height,
    false
  )
}

// 递归命中素材子节点，再向上查找对应的可编辑元素。
const getElementHit = (event: MouseEvent) => {
  if (!raycaster || !camera || !mouse || !eventCanvas) return null
  const rect = eventCanvas.getBoundingClientRect()
  if (!rect.width || !rect.height) return null
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(mouse, camera)
  const targets = [...elementMeshes.values()].filter(object => object.visible)
  const intersects = raycaster.intersectObjects(targets, true)
  for (const hit of intersects) {
    let object: THREE.Object3D | null = hit.object
    while (object) {
      if (!object.visible) break
      const id = object.userData.elementId as string | undefined
      if (id && elementMeshes.get(id) === object) return { id, object }
      object = object.parent
    }
  }
  return null
}

// 画布点击处理
const handleCanvasClick = (event: MouseEvent) => {
  if (props.readonly) return
  const hit = getElementHit(event)
  if (hit) emits('element-selected', hit.id)
}

// 鼠标移动处理
const handleMouseMove = (event: MouseEvent) => {
  if (!mouse || !camera || !raycaster) return

  const rect = eventCanvas?.getBoundingClientRect()
  if (!rect?.width || !rect.height) return
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  // 拖拽移动选中元素
  if (isDragging && dragPlane && draggedElementId) {
    raycaster.setFromCamera(mouse, camera)
    const intersectPoint = new THREE.Vector3()
    if (raycaster.ray.intersectPlane(dragPlane, intersectPoint)) {
      const mesh = elementMeshes.get(draggedElementId)
      if (mesh) {
        mesh.position.x = intersectPoint.x + dragOffset.x
        mesh.position.y = intersectPoint.y + dragOffset.y
        // 同步编号标签位置
        const label = numberMeshes.get(draggedElementId)
        if (label) {
          const element = props.elements.find(item => item.id === draggedElementId)
          label.position.set(
            mesh.position.x,
            mesh.position.y + (element?.size.height ?? 0) / 2 + 2,
            mesh.position.z
          )
        }
      }
    }
  }
}

// 拖拽相关变量
let isDragging = false
let draggedElementId: string | null = null
let dragPlane: THREE.Plane | null = null
let dragOffset = new THREE.Vector3()

const handleMouseDown = (event: MouseEvent) => {
  if (props.readonly || event.button !== 0 || !raycaster) return
  const hit = getElementHit(event)
  if (hit) {
    draggedElementId = hit.id
    isDragging = true
    if (controls) controls.enabled = false
    // 在 XY 平面拖拽，保持模型原有的深度。
    dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -hit.object.position.z)
    const intersectPoint = new THREE.Vector3()
    if (raycaster.ray.intersectPlane(dragPlane, intersectPoint)) {
      dragOffset.set(
        hit.object.position.x - intersectPoint.x,
        hit.object.position.y - intersectPoint.y,
        0
      )
    }
  }
}

const handleMouseUp = () => {
  if (!isDragging) return
  isDragging = false
  if (controls) controls.enabled = true
  if (draggedElementId) {
    const mesh = elementMeshes.get(draggedElementId)
    if (mesh) {
      // 发出更新事件，将位置写回到元素集合
      const el = props.elements.find(e => e.id === draggedElementId)
      if (el) {
        const updated = {
          ...el,
          position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z }
        }
        emits('update-element', updated)
      }
    }
  }
  draggedElementId = null
}

// 拖拽悬停处理
const handleDragOver = (event: DragEvent) => {
  if (props.readonly) return
  
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'copy'
  }
}

// 拖拽放置处理
const handleDrop = (event: DragEvent) => {
  if (props.readonly) return
  
  event.preventDefault()
  
  if (!event.dataTransfer) return
  
  // 优先解析完整的元素数据
  let droppedElement: Partial<Element> | null = null
  const jsonStr = event.dataTransfer.getData('application/json')
  if (jsonStr) {
    try {
      droppedElement = JSON.parse(jsonStr)
    } catch (_) {
      droppedElement = null
    }
  }
  
  // 兼容旧逻辑：仅携带元素类型
  const elementType = (event.dataTransfer.getData('elementType') as ElementType) || (droppedElement?.type as ElementType)
  if (!elementType) return

  const rect = (event.target as HTMLElement).getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  const y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  // 创建新元素
  const newElement: Element = {
    ...(droppedElement || {}),
    id: (droppedElement?.id as string) || `element-${Date.now()}`,
    name: (droppedElement?.name as string) || `New ${elementType}`,
    type: elementType,
    position: { x: x * 25, y: y * 25, z: 0 },
    size: droppedElement?.size as any || { width: 5, height: 5, depth: 5, radius: 2.5 },
    color: (droppedElement?.color as string) || '#' + Math.floor(Math.random() * 16777215).toString(16),
    number: (droppedElement?.number as string) || '',
    modelUrl: (droppedElement?.modelUrl as string) || undefined
  }

  emits('element-created', newElement)
}

// 动画循环
const animate = () => {
  if (disposed || !scene || !camera || !renderer || !controls) return

  animationFrame = requestAnimationFrame(animate)
  controls.update()
  renderer.render(scene, camera)
}

// 生命周期钩子
onMounted(async () => {
  await nextTick()
  try {
    await initThreeJS()
  } catch (error) {
    console.error('三维场景初始化失败', error)
    sceneError.value = '三维场景加载失败，请检查浏览器图形设置后重试'
  }
})

onUnmounted(() => {
  // 清理Three.js资源
  disposed = true
  modelRequests.clear()
  resizeObserver?.disconnect()
  cancelAnimationFrame(animationFrame)
  controls?.dispose()
  if (scene) disposeObject(scene)
  if (renderer) {
    renderer.dispose()
  }
  scene = null
  renderer = null
  controls = null
  camera = null
  ambientLight = null
  directionalLight = null
  gridHelper = null
  elementMeshes.clear()
  numberMeshes.clear()
  
  // 移除事件监听
  window.removeEventListener('resize', handleWindowResize)
  window.removeEventListener('mouseup', handleMouseUp)
  if (eventCanvas) {
    eventCanvas.removeEventListener('click', handleCanvasClick)
    eventCanvas.removeEventListener('mousemove', handleMouseMove)
    eventCanvas.removeEventListener('mousedown', handleMouseDown)
    eventCanvas.removeEventListener('dragover', handleDragOver)
    eventCanvas.removeEventListener('drop', handleDrop)
  }
  eventCanvas = null
})

// 仅场景展示字段变化时重建几何体，业务数据刷新不会触发素材重新加载。
watch(() => JSON.stringify(props.elements.map(element => ({
  id: element.id, name: element.name, type: element.type,
  position: element.position, size: element.size, color: element.color,
  number: element.number, modelUrl: element.modelUrl,
  rotation: element.rotation, visible: element.visible
}))), () => renderElements(props.elements))

// 接口响应由外部运行时更新，只同步模型关联数据。
watch(() => props.elements.map(element => [element.id, element.data, element.dataSource]), () => {
  props.elements.forEach(element => {
    const object = elementMeshes.get(element.id)
    if (!object) return
    object.userData.data = element.data
    object.userData.dataSource = element.dataSource
  })
})

watch(() => props.readonly, readonly => {
  if (readonly) handleMouseUp()
})
</script>
