# 质量与验证

> 适用范围：全仓库（本前端工程 + 对应后端服务的测试/发布门禁）。**现实**（2026-12-13 修订）：项目仍无 ESLint / Prettier / TypeScript（无 `.eslintrc`、`tsconfig` 等），验证 = **自动化测试（功能更新必配，见「测试规范」）** + 构建 + 真机/H5 冒烟。测试运行器基建现状见「测试规范 · 基建现状」；任何「测试通过」的结论必须附真实命令与输出，禁止假装有 test 流水线。

## 验证命令

**两条前置事实**（2026-12 批次1 任务实测踩坑，细节见「高发坑」8）：

- 依赖安装：`package.json` 已把 `@dcloudio` 全家钉到可解析精确版本（`3.0.0-5030920261208003`），直接 `npm install` 即可。**不要再改回 `^3.0.0` 之类语义化范围**——registry 只发 prerelease，semver 范围永远匹配不到。
- 命令行脚本：本项目是 HBuilderX 根目录布局（无 `src/`），uni CLI 默认输入目录 `src/`——**一律加 `UNI_INPUT_DIR=<项目根>` 前缀**（值 = 项目根绝对路径，Windows 下如 `d:/dianxianda`）。

| 检查 | 命令 | 说明 |
|------|------|------|
| 装依赖（首次 / node_modules 缺失） | `npm install` | 版本已钉在 `package.json`，勿改回语义化范围 |
| **测试用例（提交前/部署前）** | `npm test`（= `vitest run`） | **功能更新部署前必须全绿**（见「测试规范」）；基建落地前此命令尚不存在 |
| 测试（watch） | `npm run test:watch` | 本地开发；vitest 不走 uni CLI，无需 `UNI_INPUT_DIR` |
| H5 开发自测 | `UNI_INPUT_DIR=<项目根> npm run dev:h5`（或 HBuilderX「运行到浏览器」，HBuilderX 内不需要前缀） | 浏览器走 `/__api__` 同源代理 |
| H5 构建 | `UNI_INPUT_DIR=<项目根> npm run build:h5` | 产物 `dist/build/h5` |
| 微信小程序构建 | `UNI_INPUT_DIR=<项目根> npm run build:mp-weixin` | 产物 `dist/build/mp-weixin`（HBuilderX 构建才是 `unpackage/dist/build/mp-weixin`） |
| App 构建 | HBuilderX「发行 → 原生 App-云打包」 | `npm run build:app` 仅出 App 资源（命令行跑同样要 `UNI_INPUT_DIR`） |
| 改 `vite.config.js` / 代理后 | **重启 dev 服务** | 代理不热更新，`request.js` 对 HTML 兜底有专门报错提示 |

改动后的最低验收：**功能更新先过「测试规范」门禁（用例沉淀 + 全绿）**，再验证目标页面在 **App 或小程序 + H5** 至少一端跑通主流程；动到 `utils/request.js` / `config/env.js` / `api/` 时三端都要过一遍登录 → 请求。

## 测试规范：功能更新必配用例（2026-12-13 生效）

> 这是门禁规范，不是愿景。三条铁律：
> 1. **用例随功能沉淀入库**——每次功能更新必须新增/更新对应测试用例（测试文件跟代码同提交）；一次性手测记录不算沉淀。
> 2. **前端后端都要**——改哪端就在哪端仓库沉淀用例；跨端契约变更两侧都要。
> 3. **测试跑通才可部署**——相关测试命令全绿之前，禁止云打包 / 小程序上传 / H5 发布 / 后端上线。

### 适用判定

| 更新类型 | 强制用例 | 说明 |
|---|---|---|
| 新功能、行为变更（交互、错误态、分页、状态流转、校验…） | ✅ | 只改一个页面分支也算 |
| 接口/契约变更（信封、header、路由、字段） | ✅ 两端 | 见 [api-layer.md](./api-layer.md) |
| 缺陷修复 | ✅ 强烈建议 | 修复点的最小回归用例 |
| 纯重构 / 清理 / 文档 / 纯样式（不改行为） | ❌ 不强制新增 | 但既有用例必须保持全绿 |

> 与 2026-12-13 清账任务「不引入测试设施」的范围条款不冲突：那是任务级约束（清理任务不建流水线）。本规范管**功能更新**；清理任务一旦引入行为变更，按功能更新对待。

### 前端用例约定（本仓库）

- **目录**：顶层 `tests/` 镜像源码——`tests/utils/*.test.js`、`tests/api/*.test.js`、`tests/config/*.test.js`、`tests/pages/*.test.js`（组件/页面）。`tests/` 不进 uni-app 编译产物。
- **框架与命令**（基建落地后）：
  - `npm test` = `vitest run`——**提交前 / 质量检查 / 部署前跑的就是它**
  - `npm run test:watch` = `vitest`——本地开发
  - vitest 不经 uni CLI，不需要 `UNI_INPUT_DIR` 前缀
- **可测性**：新逻辑优先落 `utils/` 纯函数（`money` / `maskPhone` / `toQuery` / `assetUrl` / `normalizeProduct` / `orderStatus` … 同风格），页面保持薄；页面行为难测就先抽纯逻辑再测。
- **uni.* 用桩**：测试 setup 统一 stub `uni.request` / `uni.showToast` / `uni.*StorageSync` 等，断言调用参数，不打真实网络。
- **覆盖矩阵**：

| 改动落点 | 必配用例 | 断言点示例 |
|---|---|---|
| `utils/` 纯逻辑 | 单元用例 | 输入→输出 + 边界（空值/非法入参） |
| `api/*` 域函数 | 契约用例 | `url` / `method` / `data` 组装；normalize 结果（cover 补全等） |
| `utils/request.js` / `config/env.js` | 信封与会话用例 | `code===0` resolve `data`、其余 reject 整个 body；401 清会话且 `redirect` 仅收 `pages/` 路径；header 三件套 |
| 页面行为（分页 loadSeq、防重锁、错误态、表单） | 交互/逻辑用例 | 状态迁移；锁 `finally` 复位；错误文案 `(err && err.message) \|\| 兜底` |
| 纯样式 / 文案 / 展示 | ❌ 不强制自动化 | 构建 + 目标端冒烟 |

### 后端用例约定（对应后端服务）

- 后端是**独立 Python 服务**（布局 `backend/app/`，`backend/app/core/security.py` 与 `utils/security.js` 对称，见 api-layer.md），不在本工作区。其功能/接口变更必须在后端仓库沉淀用例（接口契约 + 服务逻辑），随代码入库。
- 测试命令以后端仓库自身规范为准（默认约定 pytest；已有既定框架则从其既定）。**上线前其测试命令必须全绿**，与前端门禁同等效力。
- **契约变更两端同改同测**：信封 `{ code, message, data }`、`X-Identity` / `X-Access-Key` / `Authorization`、前缀 `/api/mini/v1`、字段命名，任一变化 → 后端接口用例 + 前端 `request.js`/`api` 用例都必须覆盖新契约。
- 后端仓库若也接入 Trellis：把本节规范同文落一份到该仓库 spec，命令按其栈改写。

### 部署门禁（矩阵）

| 条件 | 结果 |
|---|---|
| 功能更新没有对应用例 | ❌ 不得部署（任务也不得标验收完成） |
| 用例存在但有失败 | ❌ 不得部署 |
| 只手测冒烟、无沉淀用例 | ❌ 不满足门禁 |
| 联动发布一端绿一端红 | ❌ 整体不得部署 |
| 相关测试命令全绿 + 构建通过 + 目标端冒烟 | ✅ 可部署 |

发布顺序（每端发布前）：**测试全绿 → 构建（`UNI_INPUT_DIR=<项目根> npm run build:h5` / `build:mp-weixin`）→ 目标端冒烟主流程** → 才允许云打包 / 上传 / 上线。日后接入 CI 时，同一组命令作流水线门禁。

### Wrong vs Correct

- **Wrong**：功能改完直接构建发布，用例「下次补」；或只说「测过了」。
  **Correct**：同一提交带 `tests/` 对应文件，贴出 `npm test` 全绿输出，再走构建与部署。
- **Wrong**：后端加字段 / 改信封，只改前端解析代码。
  **Correct**：后端接口用例 + 前端契约用例一起更新，两侧命令都贴输出。

### 与 Trellis 流程的挂接

- **PRD**：功能更新的验收标准必须含测试项（用例清单 + 通过命令），例：「`npm test` 覆盖 `format.money` 边界用例并全绿」。
- **执行清单**：实现步骤含「写用例 → 跑命令」。
- **质量检查**：必须真实执行测试命令，结论附命令与输出（延续「不要假装有流水线」禁令）。
- **提交**：测试文件随代码同提交，不拆「代码先行、用例后补」两个提交。

### 基建现状与落地（一次性说明）

- **现状（2026-12-13）**：仓库尚无测试运行器——`package.json` 无 `test` script。上面的目录/命令在基建落地后生效。
- **落地责任**：**首个适用本规范的功能更新必须一并（或之前）落地测试基建**；也可提前做独立小任务。
- 前端最小集：devDependencies `vitest`（组件/页面用例需要时再加 `@vue/test-utils` + `happy-dom`）；scripts `"test": "vitest run"`、`"test:watch": "vitest"`；`vitest.config.js`（或 `vite.config.js` 的 `test` 字段）+ `uni.*` stub 的 setup 文件；`tests/` 至少一个冒烟用例（如 `tests/utils/format.test.js` 断言 `money`）全绿。
- **授权例外**：测试基建 devDependencies 不计入「不引新依赖」（见 [index.md](./index.md)「不做什么」）；业务运行时依赖仍然禁止新增。
- 后端测试基建在后端仓库按其栈落地（默认 pytest）。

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

- [ ] **功能更新**：`tests/` 已沉淀对应用例，`npm test` 全绿（结论附命令输出）；部署按「测试全绿 → 构建 → 目标端冒烟」顺序
- [ ] 契约/接口变更：前端与后端两侧用例都已更新（见「测试规范」）
- [ ] 新页面已登记 `pages.json`（含需要的 `style` 配置）
- [ ] 请求全走 `api/` + `request.js`，无内联域名（`grep -rn "https://" pages api utils` 应只命中注释）
- [ ] 底部 fixed 栏有 `env(safe-area-inset-bottom)` 兜底（见 `cross-platform.md`）
- [ ] 错误提示走 `err.message`，401 不在页面重复处理
- [ ] 图片经 `assetUrl` / `normalizeProduct` 补全
- [ ] `npm run build:h5` 或 `build:mp-weixin` 构建通过
