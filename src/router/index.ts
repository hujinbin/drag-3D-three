import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import CasesView from '../views/CasesView.vue'
import CaseDetailView from '../views/CaseDetailView.vue'
import LoginView from '../views/LoginView.vue'
import SettingsView from '../views/SettingsView.vue'
import SelectScreenType from '../views/SelectScreenType.vue'
import ThreeDScreen from '../views/ThreeDScreen.vue'
import EChartsScreen from '../views/EChartsScreen.vue'
import TemplatePreviewView from '../views/TemplatePreviewView.vue'
import { useAuthStore } from '../stores/auth'
import { useTemplatesStore } from '../stores/templates'
import { HOME_SEO, applySeo, getPrivateSeo, getTemplateSeo } from '../utils/seo'

const routes = [
  {
    path: '/template/:templateId/view',
    name: 'template-preview',
    component: TemplatePreviewView,
    meta: { title: '模板预览' },
  },
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: HOME_SEO.title },
  },
  {
    path: '/editor',
    name: 'editor',
    component: ThreeDScreen,
    meta: { requiresAuth: true, title: '编辑器' },
  },
  {
    path: '/select-screen',
    name: 'select-screen',
    component: SelectScreenType,
    meta: { requiresAuth: true, title: '选择大屏类型' },
  },
  {
    path: '/3d-screen/:templateId?',
    name: '3d-screen',
    component: ThreeDScreen,
    meta: { requiresAuth: true, title: '3D大屏' },
  },
  {
    path: '/2d-screen/:templateId?',
    name: '2d-screen',
    component: EChartsScreen,
    meta: { requiresAuth: true, title: '2D大屏' },
  },
  {
    path: '/cases',
    name: 'cases',
    component: CasesView,
    meta: { requiresAuth: true, title: '案例库' },
  },
  {
    path: '/case/:id/:mode',
    name: 'case-detail',
    component: CaseDetailView,
    props: true,
    meta: { requiresAuth: true, title: '案例详情' },
  },
  {
    path: '/settings',
    name: 'settings',
    component: SettingsView,
    meta: { requiresAuth: true, title: '设置' },
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: { title: '登录' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const pagePath = to.path.replace(/\/index\.html$/, '') || '/'
  if (pagePath !== to.path && router.resolve(pagePath).matched.length) {
    next({ path: pagePath, query: to.query, hash: to.hash, replace: true })
    return
  }
  const auth = useAuthStore()
  auth.initialize()
  const isAuthed = auth.isAuthenticated
  const isShareView = to.name === 'case-detail' && to.params.mode === 'view'
  if (to.name === 'login' && isAuthed) {
    next({ name: 'editor' })
    return
  }
  if (
    !isShareView &&
    to.matched.some((r) => (r.meta as any)?.requiresAuth) &&
    !isAuthed
  ) {
    next({ name: 'login', query: { redirect: to.fullPath } })
    return
  }
  next()
})

// 公开模板使用真实模板元信息，编辑器和个人作品默认不收录。
router.afterEach((to, _from, failure) => {
  if (failure) return
  if (to.name === 'home') {
    applySeo(HOME_SEO)
    return
  }
  if (to.name === 'template-preview') {
    const store = useTemplatesStore()
    const template = [...store.threeDTemplates, ...store.echartsTemplates].find(
      (item) => item.id === to.params.templateId,
    )
    applySeo(
      template
        ? getTemplateSeo(template)
        : getPrivateSeo(to.path, '模板不存在'),
    )
    return
  }
  const title =
    to.name === 'case-detail'
      ? to.params.mode === 'view'
        ? '案例预览'
        : '案例编辑'
      : typeof to.meta.title === 'string'
        ? to.meta.title
        : '页面不存在'
  applySeo(getPrivateSeo(to.path, title))
})

export default router
