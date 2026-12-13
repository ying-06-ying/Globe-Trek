# 页面编写规范

> 适用范围：`pages/**/*.vue`。19 个页面高度同构，新页面照抄现有页面骨架即可，本文档记录项目实际约定。

## `<script setup>` 固定组织顺序

文件头 JSDoc（页面职责）→ import → 常量 → 响应式变量 → 生命周期钩子 → `function` 方法。全项目无一例外。

**import 顺序**：`vue` → `@dcloudio/uni-app` 生命周期 → `../../api/index.js` → `utils/*`。参考 `pages/index/index.vue`、`pages/order-list/order-list.vue`。

```js
/** 首页（pages/index）：搜索入口 / 公告 / 轮播 / 今日推荐 / 分类 / 全部商品分页。 */
import { ref } from 'vue'
import { onLoad, onShow, onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { homeApi, productApi, cartApi } from '../../api/index.js'
import storage from '../../utils/storage.js'
```

- 常量 `UPPER_SNAKE`（`PAGE_SIZE`、`CODE_INTERVAL_SECONDS`、`STATUS_TABS`）置于响应式变量之前。
- 响应式以 `ref` 为主；表单/计数对象用 `reactive`（`pages/address-edit/address-edit.vue` 的 `form`、`pages/user/user.vue` 的 `counters`）。
- 方法一律 `function` 声明；命名分三类：`loadXxx`（取数）/ `onXxx`（事件）/ `goXxx`（跳转），按「加载 → 交互 → 跳转」排布。

## 生命周期分工

| 钩子 | 职责 | 证据 |
|------|------|------|
| `onLoad` | 参数解析 + 首载（防御式：`const opts = options \|\| {}`、`Number(opts.id \|\| 0)`） | `pages/pay/pay.vue`、`pages/checkout/checkout.vue` |
| `onShow` | 每次进入刷新需同步的数据（购物车、订单计数） | `pages/cart/cart.vue`（`onShow(() => bootstrap())`）、`pages/user/user.vue` |
| `onPullDownRefresh` / `onReachBottom` | 仅列表页，见下 | index / product-list / order-list |
| `onUnload` | 清定时器 | `pages/login/login.vue`（`clearTimer()`） |

## 列表分页统一写法

只有 3 个列表页开 `enablePullDownRefresh`（index / product-list / order-list，`pages.json`），app 端配 `app-plus.pullToRefresh` 主题橙。

- 分页常量一律模块级 `const PAGE_SIZE = 10`（不用 `pageSize` ref）；请求 `{ page, page_size: PAGE_SIZE }`，`hasMore = list.length >= PAGE_SIZE`。
- `loadXxx(reset)`：`const currentPage = reset ? 1 : page.value`，追加 `products.value = reset ? list : products.value.concat(list)`。
- **reset 守卫（全仓统一）**：追加（`reset=false`）被 `loading` 挡；reset 放行，用递增请求序号 `loadSeq` 作废过期响应（筛选/状态 tab 连点竞态）——`then`/`catch`/`finally` 里都先判 `seq === loadSeq`（见 `pages/index/index.vue`）。
- `onReachBottom` 守卫：`if (hasMore.value && !loading.value)` 再翻页。
- `onPullDownRefresh` 一律 `.finally(() => uni.stopPullDownRefresh())`（`pages/product-list/product-list.vue`）。
- 列表加载态**不用** `showLoading` 弹层，用内联文案「加载中... / 空态 / 没有更多了」（`pages/index/index.vue` 模板）。

### 列表错误态（主列表加载失败）

统一用 `pages/index/index.vue` 的重试模式：`loadError` + `loadErrorDetail` + 错误区块（文案 + 重试按钮 `onRetry`）+ `describeError(err)` 压行。

- **reset 失败 → 错误态**；**分页追加失败 → 保留列表静默**（与 index 同）。
- 适用主列表：index / product-list / order-list `loadXxx`、cart `loadCart`（cart 失败出错误态替代 toast）。
- **有意例外**：cart 写操作（勾选/改数量等）`onSyncError` 保留 toast + 重载——写操作反馈与列表加载错误态是两类场景；次要数据（`loadCategories` / `loadHome` 辅助块等）保留静默 `.catch(() => {})`，失败不打断页面。

## 交互反馈

- 错误 toast 标准式：`uni.showToast({ title: (err && err.message) || '兜底文案', icon: 'none' })`。reject 形状 `{ code, message, url?, data? }`，见 `api-layer.md`。**有意例外**：`pages/pay/pay.vue` 支付发起失败用 `err.message || err.data?.message` 深回退（透出后端真实原因，仍是 message 优先，非口径分叉）。
- 成功 toast `icon: 'success'`，跳页前 `setTimeout(..., 400~600)` 让用户看到反馈（`pages/login/login.vue` 600ms、`pages/address-edit/address-edit.vue` 400ms）。
- 破坏性操作先 `uni.showModal` 确认，常规确认 `confirmColor: '#ff6b35'`（删除地址/购物车行），退出登录红色 `'#f56c6c'`（`pages/profile-edit/profile-edit.vue`）。
- **重要错误用 showModal** 防 toast 一闪而过：`pages/pay/pay.vue` 支付发起失败（有专门注释说明理由）——支付/下单级错误照此办理。
- `uni.showLoading` 全项目仅 1 处（退出登录），列表加载不使用。

## 页面间传参

- **主通道是 url query**：`navigateTo({ url: '/pages/product-detail/product-detail?id=' + product.id })`。含 `order_no`、`url` 等易混字符必须 `encodeURIComponent`（`pages/checkout/checkout.vue`、`pages/pay/pay.vue`）。
- 页面行为分支用 `mode` 参数：`address-list?mode=manage|select`（生产方 `pages/user/user.vue`、`pages/checkout/checkout.vue`）。
- **storage 做跨页回传**：地址选择流 `address-list`（select 模式）`setSelectedAddressId(item.id)` → `navigateBack`，结算页 `getSelectedAddressId()` 读取（入口在 `utils/storage.js`，键 `co_addr_id`）。
- **登录回跳**：`request.js` 401 `reLaunch` 带 `?redirect=<站内路径>`（仅 `pages/` 开头、strip query）；`pages/login/login.vue` 用 `safeRedirect`（正则 `^\/pages\/[A-Za-z0-9_\-/]+$`）校验后 `redirectTo` 回跳（tabBar 目标 `redirectTo` 会失败，fail 链再 `switchTab` 回原页），非法/空 → `switchTab` 首页（防开放跳转）。
- `eventChannel` 项目内未使用；不要引入。
- tabBar 页跳转必须 `uni.switchTab`（`pages/user/user.vue` 有注释说明），其余 `navigateTo` / `navigateBack`。

## 防重复提交

统一布尔锁，无通用 throttle 工具（也不需要新造）：

```js
if (submitting.value) return
submitting.value = true
xxxApi.submit(...).finally(() => { submitting.value = false })
```

按钮态：文案切换 `{{ submitting ? '提交中...' : '提交订单' }}`（`pages/checkout/checkout.vue`）或 `:loading="submitting"`（`pages/pay/pay.vue`）。验证码发送用 `sending` + 倒计时 ref + `onUnload` 清定时器（`pages/login/login.vue`）。

## 模板与输入约定

- 元素事件用 `@tap`；**自定义组件对外事件用 `@click`**（`product-card` 等 emit('click')，原因见 `component-guidelines.md`）。
- input 取值统一 `(e.detail && e.detail.value) || ''`（`pages/address-edit/address-edit.vue`）。
- 组件 emit 载荷跨端解包：用 `utils/event.js` 的 `unwrapEmitPayload(e)`（`e && e.product ? e : (e && e.detail) || {}`），跳商详直接用 `openProductDetail(e)`。

## 反模式

- ❌ 页面直接 `uni.request` / 处理 401 / 拼服务器地址
- ❌ 新页面不登记 `pages.json`（原小程序孤儿页教训，见 `directory-structure.md`）
- ❌ 列表页自创另一套分页/刷新写法——照抄 index / order-list 骨架
- ❌ `uni.emit('tap')`（组件事件，静默失效，见 `component-guidelines.md`）
- ❌ 用 `err.errMsg` 作为主错误口径（统一 `err.message`）
