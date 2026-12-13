# 不一致清账 · 批次1 快赢

父任务：`12-13-clear-known-inconsistencies`（源清单 #8 #9 #6 #12）

## Goal

修复 2 个确定性缺陷（商详加购提示被覆盖、cart 死标志），下沉 2 处重复代码（`SELECTED_KEY`、`onProductTap`/`orderStatusLabel`）。改动小、可独立验证，为后续批次开路。

## Requirements

### R1 · #8 加购反馈被覆盖（`pages/product-detail/product-detail.vue`）

- 现状：`uni.showToast({ title: '已加入购物车' })` 后立即 `uni.showModal(...)`，toast 被模态覆盖不可见（约 92-104 行）。
- 目标：用户能看到明确的加购反馈与「去购物车吗」询问，二者不互相覆盖。
- 约束：modal 的文案、按钮、跳转行为不变。

### R2 · #9 cart `submitting` 死标志（`pages/cart/cart.vue`）

- 现状：`submitting` ref（93 行）在 `goCheckout` 开头有守卫但从不置 true，防连点无效。
- 目标：接上真实生命周期（防快速连点 push 两份结算页），或删除死标志并确认无连点问题。

### R3 · #6 `SELECTED_KEY` 下沉（checkout / address-list / address-edit → `utils/storage.js`）

- 现状：`const SELECTED_KEY = 'co_addr_id'` 在三页各声明一份（checkout.vue:94、address-list.vue:64、address-edit.vue:86）。
- 目标：key 与读写收进 `utils/storage.js`（对齐现有 getToken/setToken 风格），三页改用公共入口。
- 约束：存储键值 `'co_addr_id'` 不变（兼容已存数据）。

### R4 · #12 重复代码提公共（index / product-list / order-list / order-detail）

- 现状：`onProductTap`（跨端解包 + 跳商详）函数体逐字重复 2 处（index.vue:285、product-list.vue:141）；`orderStatusLabel` 薄包装重复 2 处（order-list.vue:112、order-detail.vue:84）。
- 目标：解包/跳转提公共工具；`orderStatusLabel` 包装删除，模板直用 labels 的 `orderStatus`。
- 约束：跨端解包行为不变（H5 直传对象 / 小程序包一层 detail）。

## Acceptance Criteria

- [ ] 商详加购反馈可见，modal 文案/按钮/跳转不变
- [ ] 购物车结算防连点生效（或死标志删除且确认无连点问题）
- [ ] `grep -rn "co_addr_id" pages utils api` 仅命中 `utils/storage.js` 一处
- [ ] `onProductTap` 解包逻辑仅存一份；`orderStatusLabel` 包装消失
- [ ] `npm run build:h5` 与 `npm run build:mp-weixin` 通过
- [ ] quality-guidelines.md 清单销掉 #6 #8 #9 #12 四条
- [ ] 冒烟通过：商详加购反馈、购物车→结算页（记住地址）、首页/列表→商详、订单列表/详情状态文案

## Notes

- 全部改动为重构 + 缺陷修复，无接口/存储格式/路由变化。
