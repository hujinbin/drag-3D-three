/// <reference lib="dom" />
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createPinia } from 'pinia'
import { useTemplatesStore } from './src/stores/templates'
import {
  HOME_SEO,
  SITE_URL,
  escapeHtml,
  getCanonicalUrl,
  getPrivateSeo,
  getTemplateSeo,
  renderSeoHtml,
} from './src/utils/seo'

function publicSeoPages(): Plugin {
  // 构建时直接读取模板定义，公开页面、客户端导航和站点地图共用名称与描述。
  const store = useTemplatesStore(createPinia())
  const templates = [...store.threeDTemplates, ...store.echartsTemplates]
  const pages = [HOME_SEO, ...templates.map(getTemplateSeo)]
  const privatePages = [
    getPrivateSeo('/login', '登录'),
    getPrivateSeo('/editor', '编辑器'),
    getPrivateSeo('/select-screen', '选择大屏类型'),
    getPrivateSeo('/3d-screen', '3D 大屏编辑器'),
    getPrivateSeo('/2d-screen', '2D 大屏编辑器'),
    getPrivateSeo('/cases', '我的大屏案例'),
    getPrivateSeo('/settings', '设置'),
    ...templates.map((template) =>
      getPrivateSeo(
        `/${template.type === '3d' || template.id.endsWith('-3d') ? '3d' : '2d'}-screen/${template.id}`,
        `${template.name}编辑器`,
      ),
    ),
  ]
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((page) => `  <url><loc>${escapeHtml(getCanonicalUrl(page.path))}</loc></url>`).join('\n')}\n</urlset>\n`

  return {
    name: 'drag-screen-public-seo',
    enforce: 'post',
    configureServer(server) {
      server.middlewares.use('/sitemap.xml', (_request, response) => {
        response.setHeader('Content-Type', 'application/xml; charset=utf-8')
        response.end(sitemap)
      })
    },
    configurePreviewServer(server) {
      const htmlPaths = new Map(
        [...pages, ...privatePages].map((page) => [
          page.path,
          page.path === '/' ? '/index.html' : `${page.path}/index.html`,
        ]),
      )
      server.middlewares.use((request, _response, next) => {
        if (!('url' in request) || typeof request.url !== 'string')
          return next()
        const path =
          new URL(request.url, SITE_URL).pathname.replace(/\/+$/, '') || '/'
        const file = htmlPaths.get(path)
        // 预览服务与部署规则一致，无尾斜杠 URL 也直接返回对应的静态页面。
        if (file) request.url = file
        else if (!/\.[a-z0-9]+$/i.test(path) && !path.startsWith('/api/'))
          request.url = '/app.html'
        next()
      })
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const path =
          new URL(context.originalUrl || context.path, SITE_URL).pathname
            .replace(/\/index\.html$/, '')
            .replace(/\/+$/, '') || '/'
        const publicPage = pages.find((page) => page.path === path)
        const page =
          publicPage ||
          privatePages.find((page) => page.path === path) ||
          getPrivateSeo(path)
        const template = templates.find(
          (item) => getTemplateSeo(item).path === page.path,
        )
        return renderSeoHtml(html, page, templates, template)
      },
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html']
        if (!index || index.type !== 'asset')
          throw new Error('缺少首页 HTML，无法生成公开模板页面')
        const html =
          typeof index.source === 'string'
            ? index.source
            : new TextDecoder().decode(index.source)
        index.source = renderSeoHtml(html, HOME_SEO, templates)
        for (const template of templates) {
          const page = getTemplateSeo(template)
          this.emitFile({
            type: 'asset',
            fileName: `${page.path.slice(1)}/index.html`,
            source: renderSeoHtml(html, page, templates, template),
          })
        }
        for (const page of privatePages) {
          this.emitFile({
            type: 'asset',
            fileName: `${page.path.slice(1)}/index.html`,
            source: renderSeoHtml(html, page, templates),
          })
        }
        // 动态案例与未知路径回退到此文件，以便首份 HTML 就带有 noindex。
        this.emitFile({
          type: 'asset',
          fileName: 'app.html',
          source: renderSeoHtml(html, getPrivateSeo('/'), templates),
        })
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: sitemap,
        })
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), publicSeoPages()],
  server: {
    proxy: {
      '/api': {
        target: 'https://www.leheavengame.com',
        changeOrigin: true,
        // 如果服务端需要移除前缀，可开启 rewrite：
        // rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
