# 不一致清账 · 批次3 结构清理

父任务：`12-13-clear-known-inconsistencies`（源清单 #2 #3 #11 #13）

## Goal

样式声明去重、安全区写法统一；处置 register 孤儿页；拆分 profile-edit 混杂业务。完成后源清单应清空（仅留 #1 主题化暂缓说明）。

## Requirements

### R1 · #2 `.status-bar-placeholder` 去重

- 现状：App.vue 全局声明与 `pages/login/login.vue` scoped 重复声明。
- 目标：删除重复侧，统一保留全局一份。

### R2 · #3 安全区写法统一

- 现状：login / register 用 `constant()+env()`，其余页面用 `env()`。
- 目标：统一为 `env()`（与新代码约定一致）。

### R3 · #11 register 孤儿页处置

- 现状：`pages/register/register.vue` 无生命周期 import，结构偏离规范，系原小程序孤儿页保留；后端 `/auth/register` 也可能缺失。
- 目标：二选一——后端有注册接口则修复页面至规范结构；无则删页（连带 pages.json 登记、login 等入口检查无死链）。
- **开放问题：需与开发者确认后端是否有注册接口 / 产品上是否需要注册入口。**

### R4 · #13 profile-edit 拆分

- 现状：`pages/profile-edit/profile-edit.vue` 618 行混三块业务（用户名保存 / 手机换绑 / 退出登录），与「一职责一页面」粒度不符。
- 目标：拆成职责单一的单元（拆页 or 抽组件——design.md 定方案，含入口与路由调整）。

## Acceptance Criteria

- [ ] `.status-bar-placeholder` 声明全仓仅一处
- [ ] 安全区写法统一为 `env()`（`grep -n "constant(" pages` 无命中或仅注释）
- [ ] register 处置完成：修复至规范或删除且无死链（pages.json、login 入口一致）
- [ ] profile-edit 不再混三块业务，拆分后各入口可达、行为不变
- [ ] `npm run build:h5` 与 `npm run build:mp-weixin` 通过；个人中心相关流程冒烟
- [ ] quality-guidelines.md 清单销掉 #2 #3 #11 #13，全清单清空（仅留 #1 主题化暂缓说明）

## Notes

- R3 需要开发者拍板（删页 vs 补接口）后再实现。
- R4 拆分方案（拆页 vs 抽组件）在 design.md 讨论定案。
- `design.md` / `implement.md` 在本批次开工前补齐。
