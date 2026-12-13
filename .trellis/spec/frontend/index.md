# 点餐 App 开发规范（uni-app + Vue3）

> 单前端工程（App / H5 / 微信小程序三端），由原生微信小程序改造而来。本目录的规范**全部来自当前代码的真实约定**（含已知债），AI 实现与评审按此执行。文档语言跟随项目（中文）。

## 规范文档

| 文档 | 内容 | 何时读 |
|------|------|--------|
| [directory-structure.md](./directory-structure.md) | 目录职责、依赖方向、页面/api/utils 归属 | 加文件、定归属 |
| [page-guidelines.md](./page-guidelines.md) | 页面骨架、生命周期、分页、反馈、传参、防重 | **写任何页面** |
| [component-guidelines.md](./component-guidelines.md) | easycom、props/emit（`click` ≠ `tap`）、职责边界 | 写/改组件 |
| [api-layer.md](./api-layer.md) | request 信封、api 域模块、资源地址、会话、安全骨架 | **写任何接口** |
| [state-and-data.md](./state-and-data.md) | 三层状态、服务端购物车/订单、数据标准化时机 | 定数据放哪 |
| [cross-platform.md](./cross-platform.md) | rpx、状态栏、安全区、运行时判端、web-view、H5 代理 | **动样式/平台差异** |
| [quality-guidelines.md](./quality-guidelines.md) | 验证命令、**测试规范与部署门禁**、硬约定、高发坑、已知不一致 | 提交前自查；**功能更新 / 部署前必读** |

思考指南（跨包通用）：[../guides/](../guides/)。

## Pre-Development Checklist

- [ ] 需求落点清楚：改页面还是 api/utils？遵守依赖方向 `pages/components → api → utils → config`（directory-structure.md）
- [ ] **功能更新**：配套测试用例有落点（`tests/` 目录与断言点，见 quality-guidelines.md「测试规范」）
- [ ] 读过目标层规范（写页面 → page-guidelines；动请求 → api-layer）
- [ ] 新页面登记 `pages.json`；新接口走 `request.js` + `api/index.js` 出口
- [ ] 涉及样式/端差异 → cross-platform.md（禁 `#ifdef`、禁 `wx.*`）
- [ ] 清楚「不做什么」：不引全局 store、不引新依赖（测试基建 devDependencies 除外）、不在页面处理 401

## Quality Check

- [ ] **功能更新**：`tests/` 有对应用例且 `npm test` 全绿（结论附命令输出）；部署按「测试全绿 → 构建 → 目标端冒烟」顺序（quality-guidelines.md「测试规范」）
- [ ] 三端冒烟：至少目标端跑通主流程；动 `request.js`/`env.js`/`api/` 时登录→请求三端过一遍
- [ ] 无内联服务器地址（`grep -rn "https://" pages api utils` 仅命中注释）
- [ ] 底部 fixed 栏有 `env(safe-area-inset-bottom)`；尺寸全 rpx
- [ ] 错误提示 `(err && err.message) || 兜底`；破坏性操作 showModal；支付级错误 showModal
- [ ] 提交类操作有布尔锁 + finally 复位
- [ ] 图片经 `assetUrl` / `normalizeProduct`；组件事件 `emit('click')`
- [ ] 构建通过（`npm run build:h5` 或 `build:mp-weixin`）
- [ ] 发现新约定/踩新坑 → 写回规范或记入 quality-guidelines「已知不一致」
