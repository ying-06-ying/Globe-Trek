# 质量与验证

> 适用范围：全仓库。**现实**：项目无 ESLint / Prettier / 单元测试 / TypeScript（仓库根无 `.eslintrc`、`tsconfig` 等），验证靠构建 + 真机/H5 冒烟。不要在任务里假装有 lint/test 流水线。

## 验证命令

**两条前置事实**（2026-12 批次1 任务实测踩坑，细节见「高发坑」8）：

- 依赖安装：`package.json` 已把 `@dcloudio` 全家钉到可解析精确版本（`3.0.0-5030920261208003`），直接 `npm install` 即可。**不要再改回 `^3.0.0` 之类语义化范围**——registry 只发 prerelease，semver 范围永远匹配不到。
- 命令行脚本：本项目是 HBuilderX 根目录布局（无 `src/`），uni CLI 默认输入目录 `src/`——**一律加 `UNI_INPUT_DIR=<项目根>` 前缀**（值 = 项目根绝对路径，Windows 下如 `d:/dianxianda`）。

| 检查 | 命令 | 说明 |
|------|------|------|
| 装依赖（首次 / node_modules 缺失） | `npm install` | 版本已钉在 `package.json`，勿改回语义化范围 |
| H5 开发自测 | `UNI_INPUT_DIR=<项目根> npm run dev:h5`（或 HBuilderX「运行到浏览器」，HBuilderX 内不需要前缀） | 浏览器走 `/__api__` 同源代理 |
| H5 构建 | `UNI_INPUT_DIR=<项目根> npm run build:h5` | 产物 `dist/build/h5` |
| 微信小程序构建 | `UNI_INPUT_DIR=<项目根> npm run build:mp-weixin` | 产物 `dist/build/mp-weixin`（HBuilderX 构建才是 `unpackage/dist/build/mp-weixin`） |
| App 构建 | HBuilderX「发行 → 原生 App-云打包」 | `npm run build:app` 仅出 App 资源（命令行跑同样要 `UNI_INPUT_DIR`） |
| 改 `vite.config.js` / 代理后 | **重启 dev 服务** | 代理不热更新，`request.js` 对 HTML 兜底有专门报错提示 |

改动后的最低验收：目标页面在 **App 或小程序 + H5** 至少一端跑通主流程；动到 `utils/request.js` / `config/env.js` / `api/` 时三端都要过一遍登录 → 请求。

## 代码规范（无 lint 时的硬约定）

- 命名：文件/目录 kebab-case（`product-detail/`）；组件名 kebab-case 标签；JS 函数/变量 camelCase；常量 UPPER_SNAKE（`LOGIN_PAGE`、`TOKEN_KEY`）。
- 每个 `utils/`、`api/` 文件顶部保留职责注释块（现有文件全部如此，改造自原小程序时还标注了来源）。
- 跨端 API 一律 `uni.*`，禁 `wx.*` / `browser` 专有 API 直调（需要平台分支时见 `cross-platform.md`）。
- 尺寸一律 `rpx`；主题色 `#ff6b35`（`pages.json` 全局导航色 + 下拉刷新色，与 `uni.scss` 保持一致）。

## 高发坑（改动前必读，每条都真实踩过或有注释佐证）

1. **H5 代理前缀不能用 `/api`**：项目根有 `api/` 源码目录，Vite 会把 `/api/index.js` 的模块请求也代理走 → `Failed to fetch dynamically imported module`（见 `vite.config.js` 头注释）。
2. **H5 代理前缀也不要退回 `/devapi`**：浏览器会把 SPA 兜底的 `index.html` 缓存在该 URL 上，之后一直吃缓存看不到真实后端错误；现用 `/__api__` 就是为了绕开（见 `vite.config.js` 注释）。
3. **`pathRewrite` 对象在 HBuilderX 内置 http-proxy 里不生效**，必须用 `rewrite: (p) => p.replace(...)` 函数形式（见 `vite.config.js`）。
4. **代理配置在 `vite.config.js`，不在 `manifest.json → h5.devServer.proxy`**：HBuilderX 5.26（vue3 vite 模式）不合并 manifest 的 proxy。
5. **App 端 WebView 会被误判成本地 dev 服务器**（iOS `http://localhost:port/__uniappview.html`）：判 dev 代理必须用 `config/env.js` 的 `isDevServerOrigin()`（排除 `file:`、`__uniappview.html`、`window.plus`），不要只看 hostname。
6. **图片地址与 API 地址分流**：图片走 `ASSET_ORIGIN`，H5 开发态拼 `API_BASE_URL` 会得到 `/__api__/uploads/...` 废地址。
7. **README 与代码漂移时以代码为准**：例如 README「跨端适配」一节写的 `/devapi` 前缀已被 `vite.config.js` 的 `/__api__` 方案取代；提交时顺手修 README，不要反向改代码迁就 README。
8. **命令行跑 npm 脚本必须带 `UNI_INPUT_DIR`**：本项目是 HBuilderX 根目录布局（`manifest.json` 在根、无 `src/`），uni CLI 默认输入目录 `src/` → 不带前缀构建/启动找不到输入。
   - **Wrong**：`npm run build:h5` → 输入目录解析成 `src/`，失败或空跑。
   - **Correct**：`UNI_INPUT_DIR=<项目根> npm run build:h5`（值 = 项目根绝对路径，如 `d:/dianxianda`；HBuilderX 内运行不需要）。

## 已知不一致（如实记录，改进时逐项清账）

以下是现状与规范的偏差。**新代码不要模仿这些偏差**；顺手清理某一项时删掉对应条目：

> **编号说明**：2026-12-13 清账批次 1/2 销掉 8 条后重排为连续编号。历史编号（#1–#13 源清单）↔ 现编号的完整映射见任务 `.trellis/tasks/12-13-clear-known-inconsistencies/prd.md`——跨文档引用旧编号时以该映射表为准。

1. `uni.scss` 变量表齐全但 0 引用，主题色 `#ff6b35` hex 硬编码在各页与 `pages.json`（想主题化时先全量替换）。
2. `.status-bar-placeholder` 全局（`App.vue`）与 `pages/login/login.vue` scoped 重复声明。
3. 安全区写法两派：login/register 用 `constant()+env()`，其余用 `env()`——新代码用 `env()`。
4. `pages/register/register.vue` 结构偏离规范（无生命周期 import），系原小程序孤儿页保留；后端 `/auth/register` 也可能缺失（其错误文案吞 err 的问题随该页处置一并解决）。
5. `pages/profile-edit/profile-edit.vue` 618 行混三块业务（用户名保存 / 手机换绑 / 退出登录），与「一职责一页面」粒度不符。

## 交付前自查清单

- [ ] 新页面已登记 `pages.json`（含需要的 `style` 配置）
- [ ] 请求全走 `api/` + `request.js`，无内联域名（`grep -rn "https://" pages api utils` 应只命中注释）
- [ ] 底部 fixed 栏有 `env(safe-area-inset-bottom)` 兜底（见 `cross-platform.md`）
- [ ] 错误提示走 `err.message`，401 不在页面重复处理
- [ ] 图片经 `assetUrl` / `normalizeProduct` 补全
- [ ] `npm run build:h5` 或 `build:mp-weixin` 构建通过
