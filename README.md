# 点餐 App（uni-app + Vue3 组合式 API）

由原生微信小程序 `mini-program/` 完整改造而来。**原小程序目录保持原样，未做任何修改**，新旧项目互不影响。

- 技术栈：Vue 3（`<script setup>` 组合式 API）+ uni-app（vueVersion: 3）
- 可编译目标：App（Android / iOS，HBuilderX 云打包或本地打包）、H5、微信小程序
- 交付目标：用 HBuilder X 直接「导入项目」即可运行与打包

---

## 一、目录结构及各部分作用

```
uniapp-ordering-app/
├── App.vue                  # 应用根组件：原 app.js 的 onLaunch/onShow/onHide + 原 app.wxss 全局样式
├── main.js                  # 应用入口，createSSRApp 挂载（uni-app 标准）
├── pages.json               # 路由与窗口配置：原 app.json 的 pages / window / tabBar
├── manifest.json            # 应用配置：名称、版本、图标、AppID、模块权限、各端参数（vueVersion: 3）
├── index.html               # H5 端模板（App 打包不使用）
├── vite.config.js           # CLI 构建配置（HBuilder X 导入时可忽略）
├── package.json             # 依赖与脚本（CLI 开发用，HBuilder X 运行可不装依赖）
├── uni.scss                 # 全局样式变量（主题色 / 圆角等，页面可选引用）
├── .env.development         # 开发环境变量（VITE_ 前缀，CLI 构建生效）
├── .env.production          # 生产环境变量
│
├── config/
│   └── env.js               # 后端地址 / 路由前缀 / 身份头配置（HBuilder X 运行时的唯一数据源）
│
├── utils/                   # 与业务无关的工具层
│   ├── request.js           # 统一请求：拼 base+前缀、注入身份头、解信封、401 跳登录
│   ├── assets.js            # 后端相对资源路径 -> 绝对地址；商品数据标准化
│   ├── storage.js           # 会话存储（token / user），wx.* -> uni.*
│   ├── security.js          # 动态密钥 / 签名 / 加解密占位（与后端 security.py 对应）
│   ├── labels.js            # 订单状态 / 支付方式中文映射（原 labels.wxs，wxs 跨端不可用故改写）
│   └── format.js            # 金额、手机号脱敏、query string（从各页面抽出的重复逻辑）
│
├── api/                     # 接口层，按业务域拆分，聚合出口 index.js
│   ├── index.js             # 统一导出：authApi / homeApi / productApi / cartApi / orderApi ...
│   ├── auth.js              # /auth/send-sms、/auth/login、/auth/logout
│   ├── home.js              # /home（轮播 + 推荐 + 公告）
│   ├── product.js           # /products、/products/:id、/categories
│   ├── cart.js              # /cart、/cart/summary、/cart/items、/cart/remove
│   ├── order.js             # /orders、/orders/:id、/orders/by-no/:no、取消
│   ├── pay.js               # /pay/create、/pay/result
│   ├── user.js              # /user/profile、/user/bind-phone
│   ├── settings.js          # /settings/contact、/settings/about
│   ├── address.js           # /addresses 增删改查与设默认
│   └── schools.js           # /schools（地址选择器所在学校）
│
├── components/              # 自定义组件（符合 easycom 规范，页面免注册）
│   ├── product-card/product-card.vue          # 横向商品卡片
│   └── product-grid-card/product-grid-card.vue # 纵向宫格商品卡片
│
├── static/                  # 静态资源（uni-app 约定，只有此目录会被编译进包）
│   ├── logo.png             # 应用图标占位（品牌橙底「点餐」字样，替换即可）
│   └── images/
│       ├── icons/           # 搜索 / 手机 / 短信 / 菜品占位 / 支付成功失败 / 位置 / 客服 / 关于
│       ├── tabbar/          # 首页 / 订单 / 我的（默认态 + 选中态）
│       ├── tx/              # 默认头像
│       └── wxzf/            # 支付渠道图标
│
└── pages/                   # 页面（每个页面一个目录 + 同名 .vue）
    ├── index/index.vue                 # 首页：搜索入口 / 公告 / 轮播 / 今日推荐 / 分类 / 全部商品分页
    ├── login/login.vue                 # 登录：手机号 + 短信验证码（未注册自动开户），自定义导航栏
    ├── register/register.vue           # 注册（原小程序为未登记孤儿页，此处保留并登记）
    ├── product-list/product-list.vue   # 商品列表：搜索 + 分类筛选 + 分页
    ├── product-detail/product-detail.vue # 商品详情：数量步进 / 加购 / 立即下单
    ├── cart/cart.vue                   # 购物车：勾选 / 全选 / 步进 / 删除 / 结算
    ├── checkout/checkout.vue           # 确认订单：地址 / 商品清单 / 备注 / 提交
    ├── address-list/address-list.vue   # 收货地址：manage 管理与 select 选择两种模式
    ├── address-edit/address-edit.vue   # 收货地址新增 / 编辑（学校区域）
    ├── pay/pay.vue                     # 收银台：发起第三方网关支付 + 结果轮询
    ├── pay-success/pay-success.vue     # 支付成功
    ├── pay-fail/pay-fail.vue           # 支付失败（含重试）
    ├── webview/webview.vue             # web-view 容器：打开第三方支付网关
    ├── order-list/order-list.vue       # 我的订单（tabBar）：状态标签 + 分页
    ├── order-detail/order-detail.vue   # 订单详情 + 取消 / 去支付
    ├── profile-edit/profile-edit.vue   # 资料编辑：用户名 / 地址入口 / 换绑手机号 / 退出
    ├── user/user.vue                   # 个人中心（tabBar）：资料头 / 订单计数 / 菜单
    ├── service/service.vue             # 联系客服（后台配置电话与工作时间）
    └── about/about.vue                 # 关于我们（后台配置店铺介绍）
```

---

## 二、改造要点（原小程序 -> uni-app）

| 原小程序 | uni-app | 说明 |
| --- | --- | --- |
| `app.js` | `App.vue` + `main.js` | 生命周期改为组合式 `onLaunch/onShow/onHide` |
| `app.json` | `pages.json` | `pages` / `window` / `tabBar` 一一对应；页面级 `enablePullDownRefresh` 等写入各页 `style` |
| `app.wxss` | `App.vue` 全局 `<style>` | 另提供 `uni.scss` 沉淀主题变量 |
| `project.config.json` | `manifest.json` | 名称 / 版本 / 图标 / AppID / 权限；`mp-weixin.appid` 沿用 `wx47cb98a38145d015` |
| `pages/xx/xx.{js,wxml,wxss}` | `pages/xx/xx.vue` | `<script setup>` + `<template>` + `<style scoped>` |
| `Component({properties})` | `defineProps` | `triggerEvent('tap')` -> `emit('tap', { product })` |
| `utils/labels.wxs` | `utils/labels.js` | wxs 是小程序专有，跨端不可用，改为普通 JS 模块在模板中调用 |
| `wx.*` | `uni.*` | 请求、跳转、Toast、Modal、存储、拨号等统一替换 |
| `getCurrentPages()[n].route` | 兼容 `route` / `$page.path` | 401 跳登录时避免重复 `reLaunch` |
| `images/**` | `static/images/**` | uni-app 只编译 `static` 目录，模板路径前缀改为 `/static/` |

业务与交互保持原样：手机号短信登录、服务端购物车、地址簿（学校区域）、确认订单、第三方网关支付（桥接页 + 轮询结果）、订单状态流转、客服与关于我们文案均照原逻辑迁移。

---

## 三、跨端适配说明

1. **尺寸单位**：全部使用 `rpx`（uni-app 原生支持），`pages.json` 中配置了 `rpxCalcBaseDeviceWidth: 375`。
2. **状态栏**：登录页 `navigationStyle: custom` + `app-plus.titleNView: false`，页面内用 uni-app 内置 CSS 变量 `var(--status-bar-height)` 撑开状态栏，避免内容被遮挡。
3. **底部安全区**：所有 `position: fixed` 的底部栏（购物车结算栏、下单提交栏、商品详情操作栏、收银台按钮栏、新增地址按钮）均使用 `calc(16rpx + env(safe-area-inset-bottom))` 处理刘海屏 / 手势条。
4. **下拉刷新**：首页、商品列表、订单列表开启 `enablePullDownRefresh`，并为 App 端补充 `app-plus.pullToRefresh`（默认微信小程序风格 `circle`，颜色为主题橙）。
5. **支付网关**：App / 小程序使用原生 `<web-view>`，H5 端 uni-app 自动降级为 `iframe`，无需改动代码。
6. **web-view 域名**：去掉了原小程序里「devtools 平台判断 + 业务域名白名单」的提示分支（App 无此限制），其余兜底逻辑（无 `hosted_url` 时拼 `submit_url` 查询串）保留。

---

## 四、HBuilder X 导入与打包

### 运行

1. HBuilder X：文件 → 导入 → 导入本地目录，选择 `uniapp-ordering-app`。
2. 运行 → 运行到手机或模拟器 → 运行到 Android/iOS App 基座（首次需制作自定义基座）。
3. 也可「运行到浏览器」直接预览 H5。

### 打包 App（设计类 APP）

1. 发行 → 原生 App-云打包（或本地打包）。
2. 打包前请确认 / 修改 `manifest.json` 中的基础信息占位：
   - `name`：应用名称（当前「点餐」）
   - `appid`：DCloud appid，云打包可留空由 HBuilder X 自动申请，或填入自有 appid
   - `versionName` / `versionCode`：当前 `1.0.0` / `100`，升级时同步 `pages/about/about.vue` 里的 `APP_VERSION`
   - `app-plus.distribute.android.icons` / `ios.icons`：当前统一指向 `static/logo.png`（占位图），
     **正式上架请按尺寸替换为真实图标**
3. Android 端已声明打电话、网络、存储、相机等权限（客服拨号、后续头像上传需要）。

### 后端地址

- HBuilder X 直接运行：改 `config/env.js` 的 `API_BASE_URL`。
- CLI 构建：改 `.env.development` / `.env.production` 中的 `VITE_API_BASE_URL`（需同步 `config/env.js`，两者保持一致）。

> H5 端请求第三方域名会触发 CORS 预检（自定义头 `X-Identity` / `X-Access-Key` / `Authorization`），
> 需后端放行；App 端无此限制。
>
> ⚠️ **不要在 `manifest.json → h5.devServer` 里配置 `/api` 前缀的 proxy**：本项目根目录就有 `api/` 源码目录，
> 该前缀的代理规则会把 Vite 对 `/api/index.js` 的模块请求一起转发到后端，导致
> `Failed to fetch dynamically imported module`。
>
> ✅ H5 预览已改用 `/devapi` 前缀的同源代理，**代理规则放在 `vite.config.js` 的 `server.proxy` 中**——
> HBuilderX 5.26（vue3 vite 模式）只读取 `vite.config.js`，**不会合并** `manifest.json → h5.devServer.proxy`。
> `config/env.js` 中仅在 `UNI_PLATFORM === 'h5'` 且非生产时启用代理（base `/devapi`、前缀 `/mini/v1`），
> 代理把 `^/devapi` 重写回 `/api`。App / 小程序 / H5 生产包仍直连正式域名，不受影响。
> 图片地址不受代理影响，走独立的 `ASSET_ORIGIN`。

---

## 五、已知差异（与原小程序）

- `utils/labels.wxs` 改为 `utils/labels.js`，模板中通过方法调用（跨端必需）。
- `pages/register` 原未登记进 `app.json`，本改造中登记进 `pages.json`；后端若未提供 `/auth/register`，点击注册会提示「注册失败」，不影响主流程。
- 收银台去掉了小程序端「devtools 环境 + 业务域名白名单」的 HTTPS 校验提示分支。
- `utils/security.js` 的动态密钥 / 签名 / 加解密仍为占位实现（与原项目一致），后端正式校验时在此接入即可。
