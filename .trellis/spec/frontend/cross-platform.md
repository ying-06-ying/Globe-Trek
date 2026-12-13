# 跨端适配

> 适用范围：全仓库。目标端：App（Android/iOS）、H5、微信小程序。**现实**：项目 0 处 `#ifdef` 条件编译——跨端差异用运行时判断和兼容写法，新增代码沿用此风格。

## 尺寸

- 布局尺寸一律 `rpx`，无 px 布局。`pages.json` 全局：`rpxCalcBaseDeviceWidth: 375`、`rpxCalcMaxDeviceWidth: 960`、`maxWidth: 960`。
- 字号（tabBar 等原生配置）例外用 px（`pages.json` tabBar 的 `fontSize: "10px"`）。

## 状态栏

- 全局类 `.status-bar-placeholder { height: var(--status-bar-height, 0px) }`（`App.vue`），自定义导航页用它把内容顶下去。
- 唯一 `navigationStyle: custom` 页是 `pages/login/login.vue`（`pages.json` 同时关 `app-plus`/`h5` 的 `titleNView`）。新自定义导航页照抄它的状态栏处理。

## 底部安全区（刘海屏 / 手势条）

fixed 底栏标准写法（`pages/cart/cart.vue` `.checkout-bar`、`pages/product-detail/product-detail.vue` `.bottom-bar`）：

```css
position: fixed; left: 0; right: 0; bottom: 0;
padding: 16rpx 24rpx calc(16rpx + env(safe-area-inset-bottom));
box-shadow: 0 -2rpx 12rpx rgba(0,0,0,0.06);
```

页面内容区再留 `padding-bottom: 140~200rpx` 防遮挡。浮动按钮用 `bottom: calc(24rpx + env(safe-area-inset-bottom))`（`pages/address-list/address-list.vue`）。

已知不一致：`pages/login/login.vue`、`pages/register/register.vue` 用 `constant(safe-area-inset-bottom)` + `env()` 双声明兼容旧 iOS，其余只用 `env()`。**新代码用 `env()` 单声明即可**（uni-app 三端均支持）；统一旧写法属清理项。

## 平台差异：运行时判断，不编译期分支

参考 `config/env.js` 的成熟模式：

- 平台标识：`uni.getSystemInfoSync().uniPlatform`（`'h5'` / `'app'` / `'mp-weixin'`...）。
- H5 开发服务器判定要排除 App WebView：iOS 的 `http://localhost:端口/__uniappview.html` 主机名也是 localhost，只看 hostname 会把 App 误判进 dev 代理（`isDevServerOrigin()` 对 `file:`、`__uniappview.html`、`window.plus` 的排除逻辑是踩坑后的成品，别简化）。

## web-view 支付网关

`pages/webview/webview.vue`：App/小程序编译为 `<web-view>`，H5 自动降级 `iframe`（uni-app 行为，无需分支代码）。无 `hosted_url` 时拼 `submit_url` 查询串的兜底逻辑保留自原小程序。

## H5 跨域与代理

见 `quality-guidelines.md`「高发坑」1–4 条：代理必须在 `vite.config.js`、前缀 `/__api__`、`rewrite` 函数形式、改后重启。App/小程序无跨域限制直连正式域名；H5 生产包同理（`config/env.js` 的 `detectDevProxy()` 只在「H5 平台 + 开发服务器」时启用代理）。

> H5 端自定义头（`X-Identity` / `X-Access-Key` / `Authorization`）触发 CORS 预检，需后端放行——联调 H5 报跨域时先查这里。

## 资源与 API 差异

- 只有 `static/` 编译进包，模板路径用 `/static/...` 绝对前缀。
- `<image>` 三端都要绝对地址：相对路径经 `utils/assets.js` 的 `assetUrl()` 补 `ASSET_ORIGIN`（H5 开发态 `API_BASE_URL` 是代理前缀，不能用来拼图）。
- 存储用 `uni.*StorageSync`（与 `wx.*` 同名同签名）；拨号、Toast、Modal 全部 `uni.*`，禁 `wx.*` 直调。

## 反模式

- ❌ 引入 `#ifdef H5` / `#ifdef MP-WEIXIN` 条件编译（与项目现状不符，运行时判断已有成熟模式）
- ❌ 只按 hostname/UA 判端（会踩 iOS WebView 误判）
- ❌ 为 H5 单独写一套组件/样式——现有代码三端同源
