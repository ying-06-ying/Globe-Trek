# 目录结构与文件组织

> 适用范围：全仓库。本项目是单前端工程（uni-app + Vue3），不拆 monorepo，`frontend/` 即整个应用。

## 顶层布局

```
├── App.vue                  # 应用根组件：onLaunch/onShow/onHide + 全局样式
├── main.js                  # createSSRApp 入口（uni-app 标准）
├── pages.json               # 路由 / 窗口 / tabBar（唯一路由登记处）
├── manifest.json            # 各端应用配置（名称、版本、图标、权限、vueVersion: 3）
├── vite.config.js           # CLI/HBuilderX vite 模式构建配置（H5 代理在此）
├── config/env.js            # 运行时后端地址唯一数据源
├── api/                     # 接口层，按业务域一文件一域，出口 index.js
├── utils/                   # 与业务无关的工具层
├── components/              # easycom 自定义组件（一目录一组件）
├── pages/                   # 页面（一目录一页面，目录名与文件名同）
└── static/                  # 静态资源（唯一会被编译进包的资源目录）
```

## 页面：`pages/<name>/<name>.vue`

- 目录名 = 文件名：`pages/cart/cart.vue`、`pages/order-detail/order-detail.vue`。
- 新页面必须登记进 `pages.json` 的 `pages` 数组，否则无法路由（原小程序的 `pages/register` 曾是孤儿页，本项目已登记）。
- 页面级窗口配置（`enablePullDownRefresh`、`navigationStyle: custom`、`app-plus.titleNView` 等）写在 `pages.json` 对应页的 `style` 里，不在页面内配。
- `tabBar` 三个页：`pages/index/index`、`pages/order-list/order-list`、`pages/user/user`；图标放 `static/images/tabbar/`。

## 接口层：`api/`

- 一业务域一文件：`auth.js`、`home.js`、`product.js`、`cart.js`、`order.js`、`pay.js`、`user.js`、`settings.js`、`address.js`、`schools.js`。
- 全部在 `api/index.js` 聚合导出；**页面只从 `../../api/index.js` 具名导入**，不深入域文件：

```js
import { homeApi, productApi, cartApi } from '../../api/index.js'
```

- 域文件默认导出对象 + 具名导出函数两种形式并存（见 `api/cart.js`），保持同域一致即可。

## 工具层：`utils/`

| 文件 | 职责 | 典型导入 |
|------|------|---------|
| `request.js` | 唯一请求出口：拼 URL、注入身份头、解信封、401 跳登录 | `import { request } from '../../utils/request.js'`（仅 api/ 使用） |
| `storage.js` | 会话存取（token / user）+ 跨页回传（结算选中地址） | `import storage from '../../utils/storage.js'` |
| `assets.js` | 相对资源路径补全、`normalizeProduct` | api/ 内部使用 |
| `event.js` | 组件 emit 载荷跨端解包、常用跳转（`unwrapEmitPayload` / `openProductDetail`） | 页面按名导入 |
| `format.js` | `money` / `maskPhone` / `toQuery` | 页面按名导入 |
| `labels.js` | 订单状态 / 支付方式中文映射 | 页面按名导入 |
| `security.js` | 动态密钥/签名/加解密**占位骨架** | 仅 `request.js` 使用 |

**工具层不 import 页面或 api；api 不被页面以外的层直接 request。** 依赖方向：`pages/components → api → utils → config`。

## 组件：`components/<name>/<name>.vue`

easycom `autoscan: true`（`pages.json`），页面模板里直接写标签、免注册。现有两个：`product-card`（横向列表卡）、`product-grid-card`（宫格卡）。

## 配置：`config/env.js`

后端地址 / 路由前缀 / 身份头 / 资源源站**只**在 `config/env.js` 配置。`pages/`、`api/`、`utils/` 中禁止内联服务器地址（见 `config/env.js` 头注释）。

## 静态资源：`static/`

只有 `static/` 会编译进包。模板引用统一 `/static/...` 前缀（`static/images/icons|tabbar|tx|wxzf/`、`static/logo.png`）。

## 反模式

- ❌ 页面直接 `uni.request` 或深路径 `import { fetchCart } from '../../api/cart.js'`
- ❌ 在页面 / api 里写死 `https://www.ppokdss.top`
- ❌ 新建 `wx.*` 调用或 `.wxs` 文件（跨端不支持，见 `utils/labels.js` 的由来）
- ❌ 绕开 `utils/format.js` 重新实现金额/脱敏逻辑
