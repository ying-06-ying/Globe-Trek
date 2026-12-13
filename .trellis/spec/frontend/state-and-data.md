# 状态与数据流

> 适用范围：全应用。本项目**没有** Pinia / Vuex / 全局 store——状态分三层：页面本地状态、会话存储、服务端状态。

## 三层状态

| 层 | 载体 | 例子 |
|----|------|------|
| 页面本地 | `<script setup>` 里 `ref` / `reactive` / `computed` | 列表数据、分页 page、loading、表单字段 |
| 会话存储 | `utils/storage.js`（`mini_token` / `mini_user`） | 登录态、用户资料快照 |
| 服务端状态 | 各 `api/*` 域接口 | **购物车、订单、地址、购物车汇总** |

## 服务端状态的现实

- **购物车在服务端**（按登录用户隔离）：`api/cart.js` 的 `fetchCart` / `fetchSummary` / `addItem` / `updateItem` / `removeItem` / `removeByProducts`。页面不缓存购物车全量，需要时拉取；首页角标用轻量 `fetchSummary`。
- **下单成功后按商品 id 清理**：`removeByProducts(productIds)`（`api/cart.js`），不在前端"假装"清空。
- **订单 / 地址同理**：写操作后重新拉取或用接口返回值替换本地对应项，不维护第二份真相。
- 生命周期刷新约定：`onShow` 里重拉需要保持新鲜的数据（如返回购物车页刷新勾选状态），`onLoad` 只做首载与解析入参。

## 页面本地状态写法

- `ref` 为主（约 15 个页面的现状）；仅复杂表单对象才用 `reactive`（如地址编辑）；派生值用 `computed`。
- 列表 + 分页是重复出现的形态：`list`、`page`、`hasMore` / `loading` / `loadError` 一组变量 + 模块级 `PAGE_SIZE` 常量 + `loadXxx()` 函数（reset 守卫与错误态写法见 `page-guidelines.md`），见 `pages/index/index.vue`、`pages/order-list/order-list.vue`。
- 不引入新的状态管理库。跨页面共享需求优先下沉到服务端或 `utils/storage.js`（仅会话类），而不是新建全局 store。

## 会话数据

- 读：`storage.getToken()` / `storage.getUser()`（默认导出对象或具名均可，现有页面用默认导入 `import storage from '../../utils/storage.js'`）。
- 写：登录成功 `setToken` + `setUser`；退出登录 `clearSession()`（`utils/request.js` 的 401 流程也调它）。
- token 过期**不需要页面处理**：`request.js` 统一跳登录（见 `api-layer.md`）。

## 数据标准化时机

原始响应 → **api 域内 normalize**（补图片绝对地址）→ 页面直接渲染。页面不做 `assetUrl` 修补；normalize 模式见 `api/cart.js` 的 `normalizeCart` 与 `utils/assets.js` 的 `normalizeProduct`。

## 反模式

- ❌ 新建 Pinia/Vuex/全局 event bus
- ❌ 在页面里缓存一份购物车并长期不同步服务端
- ❌ 本地 mock 订单状态流转（状态由后端推进，展示走 `utils/labels.js` 的 `orderStatus()`）
- ❌ 绕开 `storage.js` 直接 `uni.setStorageSync('mini_token', ...)`
