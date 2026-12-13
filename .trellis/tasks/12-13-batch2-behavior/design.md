# 批次2 技术设计

## 边界

改动面：`pages/{index,product-list,order-list,cart,login,profile-edit}`、`utils/request.js`。不动 `api/`、`config/`、storage 键值。register 页的错误文案随批次 3（#11）处置，不在此改。

## 契约

### 1. 分页约定统一（R2 · #5）——定案

**写法**：`const PAGE_SIZE = 10` 模块级常量（index 现状）。`order-list` / `product-list` 的 `pageSize` ref 从未被改写，删除改为常量。请求参数统一 `page_size: PAGE_SIZE`。

**reset 守卫——统一为「挡追加 + 作废过期响应」**（两派现状各取所长，理由如下）：

- 现状 index：`if (!reset && loading.value) return`——reset 放行，但双请求竞态：筛选连点时晚到的旧响应会覆盖新列表。
- 现状 product-list / order-list：`if (loading.value) return`——reset 也被挡，加载中点分类/状态 tab **静默丢失**该次筛选。
- 定案：分页追加（`reset=false`）仍被 `loading` 挡；reset 放行，但用递增请求序号作废过期响应：

```js
let loadSeq = 0
function loadProducts(reset) {
  if (!reset && loading.value) return Promise.resolve()
  const seq = ++loadSeq
  // ...请求...
  .then((data) => {
    if (seq !== loadSeq) return // 过期响应丢弃（筛选连点竞态）
    // ...正常写列表...
  })
}
```

order-list 保留 `!loggedIn.value` 早退（未登录不请求），与守卫并列不冲突。

### 2. 列表错误处理统一（R1 · #4）——以 index 为参照实现

**标准模式**（index.vue 现状，含模板）：列表加载状态 `loadError` + `loadErrorDetail` + 错误区块（文案 + 重试按钮 `onRetry`）+ `describeError(err)` 压行。

应用范围：

| 页面 | 现状 | 改为 |
|------|------|------|
| product-list `loadProducts(reset)` | `.catch(() => {})` 静默 | reset 失败 → 错误态；append 失败 → 保留列表静默（与 index 同） |
| order-list `loadOrders(reset)` | `.catch(() => {})` 静默 | 同上 |
| cart `loadCart` | 失败 toast | 失败 → 错误态 + 重试（`onRetry` → `loadCart`） |

**边界（有意保留，不算三套并存）**：

- 次要数据（`loadCategories` / `loadHome` 辅助块 / about / service 等）保留静默 `.catch(() => {})`——非主列表，失败不打断页面。
- cart `onSyncError`（勾选/改数量等**写操作**失败）保留 toast + 重载——写操作用 toast 反馈合理，与列表加载错误态是两类场景。
- 分页追加失败保留列表静默（index 现行为）。

### 3. 错误文案口径统一（R3 · #10）

**标准**：`(err && err.message) || '兜底文案'`。request.js 已把 `uni` 的 `errMsg` 归一进 `message`（`fail` 回调），页面层再兜 `err.errMsg` 是死代码。

| 位置 | 现状 | 改为 |
|------|------|------|
| login.vue:128,161 | `err.message \|\| err.errMsg` | `err.message` 口径 |
| profile-edit.vue:323,346 | `err.message \|\| err.errMsg` | 同上 |
| index.vue `describeError` | `err.message \|\| err.errMsg` | 去掉 `errMsg`（保留 `msg · url` 拼接，诊断用途） |

**有意例外（销账时注明）**：`pay.vue:167` 的 `err.message \|\| err.data?.message` 深回退保留——支付发起失败必须透出后端真实原因（现有注释已说明动机），且仍是 message 优先，非口径分叉。

### 4. 登录回跳（R4 · #7）——打通 401 → 登录 → 回原页

**生产方**（唯一缺口）：`utils/request.js` 的 `redirectToLogin()`——它已有 `currentRoute()` 兼容层：

```js
function redirectToLogin() {
  storage.clearSession()
  if (reLaunching) return
  const route = currentRoute()
  if (route === 'pages/login/login') return
  reLaunching = true
  let url = LOGIN_PAGE
  if (route && route.indexOf('pages/') === 0) {
    // 只带站内路径；strip 掉 query（currentRoute 如含查询串）
    const path = '/' + route.split('?')[0]
    url += '?redirect=' + encodeURIComponent(path)
  }
  uni.reLaunch({ url, complete: () => { reLaunching = false } })
}
```

**消费方**（login.vue，需补校验防开放跳转）：

```js
/** 仅接受站内 pages 路径，其余一律忽略（防开放跳转）。 */
function safeRedirect(value) {
  const url = decodeURIComponent(value || '')
  return /^\/pages\/[A-Za-z0-9_\-/]+$/.test(url) ? url : ''
}
```

- `backAfterLogin` 里 `redirect.value` 先过 `safeRedirect`：通过 → `uni.redirectTo({ url, fail: () => uni.switchTab(index) })`（现有结构不变）；未通过/为空 → `uni.switchTab({ url: '/pages/index/index' })`（现状默认）。
- 拒绝形态：`//evil.com`、`https://...`、`/pages/../../x`、空、非 `/pages/` 前缀、含 `?` `#` 的拼接串（当前需求用不到查询回跳，宁严勿松）。
- `reLaunch` 而非 `navigateTo` 保持现状（清栈防回退到过期页）；登录成功用 `redirectTo` 替换登录页，与现状一致。

## 兼容 / 回滚

- `request.js` 只在 401 跳转串上多一个 query，请求信封/鉴权头不动 → 按规范三端过「登录 → 请求」主链（重点 H5 + 小程序）。
- 分页/错误态为页面内部行为，无接口与存储变化。
- 批次单 commit；回滚 `git revert`。
