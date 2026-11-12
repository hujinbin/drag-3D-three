export const SITE_NAME = '拖屏工坊'
export const SITE_URL = 'https://three.leheavengame.com'
export const SOCIAL_IMAGE = `${SITE_URL}/brand/social-card.png`

export interface SeoPage {
  title: string
  description: string
  path: string
  noindex?: boolean
  structuredData?: Record<string, unknown>
}

export interface SeoTemplate {
  id: string
  name: string
  description: string
  type?: '3d' | '2d'
  data?: {
    elements?: { name: string }[]
    charts?: { title: string }[]
  }
}

export const HOME_SEO: SeoPage = {
  title: '拖屏工坊 - 3D/2D 大屏可视化拖拽编辑器',
  description:
    '拖屏工坊是一款基于 Three.js 和 ECharts 的在线大屏可视化拖拽编辑器。提供医院智慧院区、建筑、数据中心、政务、医疗和物流等 3D/2D 模板，支持组件编辑、静态与 API 动态数据、案例保存和分享预览。',
  path: '/',
  noindex: false,
  structuredData: {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/brand/icon-512.png`,
          width: 512,
          height: 512,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: 'zh-CN',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'SoftwareApplication',
        name: SITE_NAME,
        url: SITE_URL,
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Web',
        inLanguage: 'zh-CN',
        description:
          '支持 Three.js 3D 场景与 ECharts 2D 图表的在线大屏可视化拖拽编辑器。',
        image: SOCIAL_IMAGE,
      },
    ],
  },
}

/** 规范链接固定使用线上域名和路径，过滤登录跳转参数、接口参数与哈希。 */
export function getCanonicalUrl(path: string): string {
  const pathname = new URL(path, SITE_URL).pathname
  return `${SITE_URL}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`
}

export function getTemplateSeo(template: SeoTemplate): SeoPage {
  const dimension =
    template.type === '3d' || template.id.endsWith('-3d') ? '3D' : '2D'
  const path = `/template/${encodeURIComponent(template.id)}/view`
  const url = getCanonicalUrl(path)
  const description = `${template.description} 在拖屏工坊预览此 ${dimension} 大屏模板，使用模板新建作品后可调整布局、组件属性和静态或 API 数据源。`
  return {
    title: `${template.name} - ${dimension} 大屏模板 - ${SITE_NAME}`,
    description,
    path,
    noindex: false,
    structuredData: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          '@id': `${url}#webpage`,
          name: template.name,
          description,
          url,
          inLanguage: 'zh-CN',
          isPartOf: {
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            name: SITE_NAME,
            url: SITE_URL,
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: SITE_NAME,
              item: `${SITE_URL}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: template.name,
              item: url,
            },
          ],
        },
      ],
    },
  }
}

export function getPrivateSeo(path: string, title = '大屏编辑器'): SeoPage {
  return {
    title: `${title} - ${SITE_NAME}`,
    description:
      '登录拖屏工坊，创建和管理 3D 场景与 2D 图表大屏，配置组件、画布和业务数据。',
    path,
    noindex: true,
  }
}

export function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] || character,
  )
}

/** 构建产物与客户端导航共用一份元信息，避免标题、描述和规范链接不一致。 */
export function renderSeoHead(page: SeoPage): string {
  const title = escapeHtml(page.title)
  const description = escapeHtml(page.description)
  const url = escapeHtml(getCanonicalUrl(page.path))
  const robots =
    page.noindex === false
      ? 'index, follow, max-image-preview:large'
      : 'noindex, follow'
  const tags = [
    `<title data-seo>${title}</title>`,
    `<meta data-seo name="description" content="${description}" />`,
    `<meta data-seo name="robots" content="${robots}" />`,
    `<link data-seo rel="canonical" href="${url}" />`,
    `<meta data-seo property="og:type" content="website" />`,
    `<meta data-seo property="og:site_name" content="${SITE_NAME}" />`,
    `<meta data-seo property="og:locale" content="zh_CN" />`,
    `<meta data-seo property="og:title" content="${title}" />`,
    `<meta data-seo property="og:description" content="${description}" />`,
    `<meta data-seo property="og:url" content="${url}" />`,
    `<meta data-seo property="og:image" content="${SOCIAL_IMAGE}" />`,
    `<meta data-seo property="og:image:type" content="image/png" />`,
    `<meta data-seo property="og:image:width" content="1200" />`,
    `<meta data-seo property="og:image:height" content="630" />`,
    `<meta data-seo property="og:image:alt" content="拖屏工坊 3D/2D 大屏可视化编辑器" />`,
    `<meta data-seo name="twitter:card" content="summary_large_image" />`,
    `<meta data-seo name="twitter:title" content="${title}" />`,
    `<meta data-seo name="twitter:description" content="${description}" />`,
    `<meta data-seo name="twitter:image" content="${SOCIAL_IMAGE}" />`,
    `<meta data-seo name="twitter:image:alt" content="拖屏工坊 3D/2D 大屏可视化编辑器" />`,
  ]
  if (page.structuredData && page.noindex === false) {
    const json = JSON.stringify(page.structuredData).replace(/</g, '\\u003c')
    tags.push(`<script data-seo type="application/ld+json">${json}</script>`)
  }
  return tags.join('\n    ')
}

export function applySeo(page: SeoPage): void {
  document.documentElement.lang = 'zh-CN'
  document.head
    .querySelectorAll('[data-seo]')
    .forEach((element) => element.remove())
  document.head.insertAdjacentHTML('beforeend', renderSeoHead(page))
}

/** 首屏摘要置于挂载容器内，JavaScript 不可用时仍能阅读与访问公开模板。 */
export function renderSeoContent(
  page: SeoPage,
  templates: SeoTemplate[],
  template?: SeoTemplate,
): string {
  const links = templates
    .map(
      (item) =>
        `<li><a href="${getTemplateSeo(item).path}">${escapeHtml(item.name)}</a> · ${escapeHtml(item.description)}</li>`,
    )
    .join('\n          ')
  let content: string
  if (template) {
    const names =
      template.data?.charts?.map((chart) => chart.title) ||
      template.data?.elements?.map((element) => element.name) ||
      []
    const items = names.map((name) => `<li>${escapeHtml(name)}</li>`).join('')
    content = `<h1>${escapeHtml(template.name)}</h1>
        <p>${escapeHtml(page.description)}</p>
        ${items ? `<h2>模板内容</h2><ul>${items}</ul>` : ''}
        <p><a href="/${template.type === '3d' || template.id.endsWith('-3d') ? '3d' : '2d'}-screen/${encodeURIComponent(template.id)}">使用此模板新建大屏</a></p>`
  } else if (page.noindex === false) {
    content = `<h1>拖屏工坊 · 3D/2D 大屏可视化拖拽编辑器</h1>
        <p>${escapeHtml(page.description)}</p>
        <h2>从模板创建可视化大屏</h2>
        <ul>${links}</ul>
        <h2>组件编辑与业务数据</h2>
        <p>通过拖拽调整模型和图表的位置与尺寸，配置标题、画布背景、静态数据或 API 动态数据，保存案例并分享预览链接。</p>
        <p><a href="/select-screen">选择模板并新建大屏</a></p>`
  } else {
    content = `<h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.description)}</p><p><a href="/login">登录并继续</a></p>`
  }
  return `<main aria-label="拖屏工坊页面介绍" style="max-width:1100px;margin:48px auto;padding:0 24px;font-family:system-ui,sans-serif;line-height:1.8">
        <nav aria-label="主导航"><a href="/">${SITE_NAME}</a></nav>
        ${content}
      </main>`
}

export function renderSeoHtml(
  html: string,
  page: SeoPage,
  templates: SeoTemplate[],
  template?: SeoTemplate,
): string {
  return html
    .replace(
      /<!-- app-seo:start -->[\s\S]*?<!-- app-seo:end -->/,
      () =>
        `<!-- app-seo:start -->\n    ${renderSeoHead(page)}\n    <!-- app-seo:end -->`,
    )
    .replace(
      /<!-- app-seo-content:start -->[\s\S]*?<!-- app-seo-content:end -->/,
      () =>
        `<!-- app-seo-content:start -->\n      ${renderSeoContent(page, templates, template)}\n      <!-- app-seo-content:end -->`,
    )
}
