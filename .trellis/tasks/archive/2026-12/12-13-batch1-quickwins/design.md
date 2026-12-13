# 批次1 技术设计

## 边界

改动面：`pages/{product-detail,cart,checkout,address-list,address-edit,index,product-list,order-list,order-detail}`、`utils/storage.js`、新建 `utils/event.js`、spec 销账。不动 `api/`、`request.js`、`config/`。

## 契约

### 1. `utils/storage.js` 扩展（R3）

沿用现有风格（key 私有 + get/set 函数 + default 导出聚合）：

- 新增私有常量 `ADDRESS_SELECTED_KEY = 'co_addr_id'`（键值不变）
- `getSelectedAddressId()` → `uni.getStorageSync(ADDRESS_SELECTED_KEY) || ''`
- `setSelectedAddressId(id)` → `uni.setStorageSync(ADDRESS_SELECTED_KEY, id)`
- 一并加入 default 导出

调用方改写（删本地 `SELECTED_KEY` 常量）：

| 文件 | 现状 | 改为 |
|------|------|------|
| checkout.vue:137 | `uni.getStorageSync(SELECTED_KEY)` | `getSelectedAddressId()` |
| checkout.vue:143 | `uni.setStorageSync(SELECTED_KEY, target.id)` | `setSelectedAddressId(target.id)` |
| address-list.vue:102 | `uni.setStorageSync(SELECTED_KEY, item.id)` | `setSelectedAddressId(item.id)` |
| address-edit.vue:207 | `uni.setStorageSync(SELECTED_KEY, savedId)` | `setSelectedAddressId(savedId)` |

### 2. 新建 `utils/event.js`（R4）

职责注释块（对齐 utils/ 现有文件风格）：组件 emit 载荷跨端解包与常用跳转（从 index / product-list 提取）。

- `unwrapEmitPayload(e)` → `e && e.product ? e : (e && e.detail) || {}`
  （component-guidelines.md:38、page-guidelines.md:73 引用的跨端解包契约，实现收拢到此）
- `openProductDetail(e)` → 解包后取 `payload.product`，有 `product.id` 时 `uni.navigateTo` 商详

index.vue / product-list.vue 删除 `onProductTap`，模板改绑 `@click="openProductDetail"`。

### 3. `orderStatusLabel` 包装删除（R4）

order-list / order-detail 删除本地包装函数，模板直调已 import 的 `orderStatus`（utils/labels.js）。等价改名，无行为差异。

### 4. 商详反馈时序（R1）

删除 modal 之前的 `uni.showToast({ title: '已加入购物车' })`，保留 modal（标题「加入成功」+ 件数内容 + 去购物车/继续逛逛）。

- 备选（否决）：`setTimeout` 延迟 modal 等 toast——多等约 2 秒且信息重复，得不偿失。
- 备选（否决）：删 modal 只留 toast——丢失「去结算吗」的分流交互。

### 5. cart `submitting` 接真实生命周期（R2）

保留 flag（防连点 push 两份结算页是真实场景）：

- `goCheckout` 通过校验、`uni.navigateTo` 之前 `submitting.value = true`
- `navigateTo` 的 `complete` 回调里 `submitting.value = false`（失败留在本页可继续点）

备选（否决）：直接删 flag——连点会双开结算页。

## 兼容 / 回滚

- 无接口、存储格式、路由变化；`co_addr_id` 键值保持。
- 批次单 commit 交付；整体回滚 = `git revert`。
