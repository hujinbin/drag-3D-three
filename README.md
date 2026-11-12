# 拖屏工坊

基于 Vue 3、Three.js 和 ECharts 的 3D/2D 大屏可视化拖拽编辑器，支持从模板创建、编辑组件、接入业务数据、保存作品和公开分享。

线上入口为 [three.leheavengame.com](https://three.leheavengame.com/)。网站首页标题为「拖屏工坊 - 3D/2D 大屏可视化拖拽编辑器」。

## 主要能力

### 3D 场景与页面组件

- 添加立方体、球体、圆柱体、金字塔和自定义模型，编辑名称、编号、位置、旋转角度、尺寸、颜色和显示状态。
- 支持模型素材地址，上传入口支持 GLB、GLTF。通用工作区可加载 GLB、GLTF、OBJ、FBX、STL 地址。
- 支持轨道旋转、缩放、模型选择和视角重置。
- 页面组件包含指标、折线图、资源卡、导览、时间轴、急诊指标、视图切换、操作按钮和文本。可调整标题、样式、位置、尺寸和可见性，并复制或删除组件。
- 智慧医院模板提供六栋建筑、楼栋联动资源卡、院区导览、分时到诊、时间回放、巡游、楼层展示和日夜切换。
- 每个模型和页面组件均支持独立的静态 JSON 或 API 数据源。模型业务数据可用于资源联动，并可更新名称、素材地址、位置、旋转、尺寸、颜色、编号和可见性。

### 2D 数据大屏

- 支持柱状图、折线图、饼图、仪表盘和地图。
- 支持拖动图表、缩放组件、编辑标题、静态数据和图表展示配置。
- 每个图表可配置静态 JSON 或 API 数据源，顶部指标组也支持单独配置数据源。
- 编辑器与分享页复用图表配置和数据源运行逻辑。

### 画布、数据与作品管理

- 画布可配置尺寸、背景色、背景图、网格和 `contain`、`fill`、`none` 适配模式。
- 3D 基础场景可配置背景、环境光、方向光、相机位置、观察目标、自动旋转和网格。
- API 数据源支持 `GET`、`POST`、查询参数、自定义请求头、JSON 请求体和响应路径提取，提供调试预览、手动刷新与按秒自动刷新。
- 支持保存、继续编辑、案例列表、删除、缩略图生成和资产上传。
- 支持撤销、重做及快捷键。`Ctrl/Cmd + Z` 撤销，`Ctrl/Cmd + Shift + Z` 或 `Ctrl/Cmd + Y` 重做。
- 分享链接 `/case/:id/view` 可公开查看完整画布。作品编辑和管理需要登录。

## 内置模板

共 10 套模板，包含 4 套 3D 场景和 6 套 2D 数据大屏。模板支持公开预览，点击「使用模板」后会创建独立的编辑副本。

| 类型 | 模板 | 模板 ID |
| --- | --- | --- |
| 3D | 智慧医院 · 院区运行中心 | `hospital-campus-3d` |
| 3D | 基础 3D 场景 | `basic-3d` |
| 3D | 建筑展示 | `building-3d` |
| 3D | 数据中心 | `data-center-3d` |
| 2D | 政务服务监管平台 | `government-bigdata-2d` |
| 2D | 医院大数据运行中心 | `hospital-bigdata-2d` |
| 2D | 智慧物流服务中心 | `logistics-bigdata-2d` |
| 2D | 基础图表 | `basic-2d` |
| 2D | 数据仪表板 | `dashboard-2d` |
| 2D | 地图可视化 | `map-2d` |

模板数据保存在 `src/stores/templates.ts` 和 `src/data/`。三套行业大屏根据 BigDataView 对应布局、图表和示例数据适配到本项目的可编辑组件结构，来源链接保留在模板卡片中。

- 政务模板参考 [001 政务服务大数据可视化监管平台](https://github.com/iGaoWei/BigDataView/tree/master/web/001%20政务服务大数据可视化监管平台)。
- 医院模板参考 [023 医院大数据展示](https://github.com/iGaoWei/BigDataView/tree/master/web/023%20医院大数据展示)。
- 物流模板参考 [041 智慧物流服务中心](https://github.com/iGaoWei/BigDataView/tree/master/web/041%20智慧物流服务中心)。

## 快速开始

### 环境要求

使用 npm 和符合当前 Vite `engines.node` 条件的 Node.js。已安装的 Vite 7.0.5 要求 `^20.19.0 || >=22.12.0`，即 Node.js 20.19 及以上的 20.x，或 Node.js 22.12 及以上版本。

### 安装与开发

在项目根目录执行以下命令。

```bash
npm ci
npm run dev
```

浏览器地址以 Vite 启动日志为准。开发环境的 `/api` 请求由 `vite.config.ts` 代理到既有后端，目标为 `https://www.leheavengame.com`，请求路径保留 `/api` 前缀。

### 构建与本地预览

```bash
npm run build
npm run preview
```

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 根据 `package-lock.json` 安装依赖 |
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run build` | 执行 TypeScript 检查，生成应用、公共页面 SEO HTML 和站点地图 |
| `npm run preview` | 本地预览 `dist/` 构建结果 |

## 使用流程

1. 打开模板库，选择 3D 或 2D 模板，也可从空白画布新建。
2. 预览模板，点击「使用模板」进入编辑器。
3. 在左侧选择模型或组件，通过右侧面板调整属性、展示配置和数据源。
4. 在「基础配置」或「画布设置」中调整画布、标题、背景及场景参数。
5. 保存作品后，可从案例库继续编辑，或复制公开分享链接。

### 配置静态与 API 数据

静态模式可编辑 JSON 数据，并使用组件提供的字段面板调整常见数值。API 模式填写接口地址、请求方式、参数和响应路径后，可调试响应并刷新组件。

响应路径支持 `data.items.0` 和 `data.items[0]`。路径为空时使用完整 JSON 响应。数据结构应与当前组件匹配，例如折线图使用分类和系列数组，指标可使用包含 `value` 的对象。

自动刷新间隔以秒为单位，`0` 表示手动刷新。数据源配置会随作品保存。切换配置、移除组件和离开页面时会取消对应的在途请求与刷新计时器。

同源 `/api/` 数据源请求会在缺少自定义 `token` 请求头时使用当前登录凭证。跨域接口需要由目标服务允许浏览器跨域访问。

## 后端接入

本项目的配套后端位于 `E:\gitee\jue`。大屏接口由 `server/controllers/screenCase.js`、`server/mongodb/schema/screenCase.js` 和 `server/routes/index.js` 实现，接口文档位于该仓库的 `docs/drag-3D-three/screen-case-api.md`。

| 方法 | 接口 | 用途 |
| --- | --- | --- |
| GET | `/api/screenCase/list` | 当前用户的作品列表及分页信息 |
| GET | `/api/screenCase/detail?id=...` | 当前用户的作品完整配置 |
| GET | `/api/screenCase/shareDetail?id=...` | 公开分享作品配置 |
| POST | `/api/screenCase/create` | 创建作品 |
| POST | `/api/screenCase/update` | 更新作品 |
| POST | `/api/screenCase/delete` | 删除作品 |
| POST | `/api/screenCase/uploadAsset` | 上传模型、背景图和缩略图 |

登录、注册与账户资料使用 `/api/user/` 下的既有接口。联调本地后端时，将 `vite.config.ts` 的代理目标改为后端实际监听地址。

作品配置包含 `elements`、`components`、`charts` 和 `canvas`。模型、页面组件和图表共用静态/API 数据源结构，画布还保存顶部指标组的数据源及 3D 场景参数。

## 部署

生产站点发布 `dist/` 的完整内容，并为 `/api/` 配置同域反向代理。Vite 的开发代理只在开发服务器生效，生产环境需在站点服务中配置后端转发。

以下 Nginx 片段可合并到现有站点配置中，`root` 应指向实际构建目录。

```nginx
root /path/to/drag-3D-three/dist;
index index.html;

location ^~ /api/ {
    proxy_pass https://www.leheavengame.com;
    proxy_set_header Host www.leheavengame.com;
    proxy_ssl_server_name on;
}

location ~* \.(?:html|js|mjs|css|map|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|json|webmanifest|xml|txt|glb|gltf|bin|obj|fbx|stl)$ {
    try_files $uri =404;
}

location / {
    try_files $uri/index.html $uri $uri/ /app.html;
}
```

`/api/` 转发覆盖作品、账户及数据源使用的同域接口，并保留原有请求路径。Vue Router 使用 History 模式，公共页面优先返回对应的预渲染 HTML，编辑器、分享链接和其他动态路径回退到 `app.html`。静态资源按真实文件返回，缺失时返回 `404`。

### SEO 与品牌资源

首页统一使用「拖屏工坊 - 3D/2D 大屏可视化拖拽编辑器」作为 SEO 标题。`src/utils/seo.ts` 统一构建页面元信息，运行时通过 `applySeo({ title, description, path, noindex })` 更新标题、描述、规范链接与索引设置。公共页面还提供社交分享信息和结构化数据。

`npm run build` 通过 Vite 插件生成以下 SEO 文件。

- `dist/index.html` 包含首页语义正文与首页元信息。
- `dist/template/<模板 ID>/view/index.html` 对应 10 套公开模板，每页包含独立正文和元信息。
- `dist/app.html` 作为动态路径的默认 `noindex` 入口。
- 固定的登录、编辑器和管理入口生成对应的 `noindex` HTML。
- `dist/sitemap.xml` 列出首页与公开模板页面。

品牌图标采用「可拖拽屏幕与 3D 方块」的视觉语义，对应拖屏工坊的画布编辑与三维场景能力。品牌资源由 `public/` 提供，构建时复制到站点根目录。

| 资源 | 用途 |
| --- | --- |
| `public/brand/icon-512.png` | 大尺寸品牌图标 |
| `public/brand/icon-192.png` | 站点应用图标 |
| `public/brand/social-card.png` | 社交分享预览图 |
| `public/favicon.ico` | 浏览器标签页图标 |
| `public/favicon-32.png` | PNG 标签页图标 |
| `public/apple-touch-icon.png` | Apple 设备主屏幕图标 |

`public/` 中的搜索引擎访问规则、站点清单和品牌资源与构建生成的 HTML、`sitemap.xml` 一起发布。上线时完整同步 `dist/`，使直接访问公开路径时即可读取对应正文和元信息。

## 技术栈与项目结构

前端使用 Vue 3、TypeScript、Vue Router、Pinia 和 Tailwind CSS，三维渲染使用 Three.js，图表使用 ECharts 与 vue-echarts，构建工具为 Vite。

```text
public/                 模板封面、品牌图标及搜索引擎访问资源
src/
├── components/         工作区、医院场景、组件属性、数据源与画布设置
├── composables/        数据源生命周期、编辑历史及快捷键
├── data/               行业模板、医院楼栋和页面组件默认数据
├── router/             页面路由与访问控制
├── stores/             作品、模板和登录状态
├── utils/              请求、数据提取、图表配置、缩略图与 SEO 工具
└── views/              首页、模板预览、编辑器、案例及账户页面
vite.config.ts          构建配置与开发 API 代理
```
