# 不一致清账 · 批次2 行为统一

父任务：`12-13-clear-known-inconsistencies`（源清单 #4 #5 #10 #7）

## Goal

统一列表错误处理、分页约定、错误文案口径；打通 401 → 登录 → redirect 回跳链路。

## Requirements

### R1 · #4 列表错误处理统一

- 现状三套并存：index 有 `loadError` + 重试按钮；product-list / order-list 静默 `.catch(() => {})`；cart 用 toast。
- 目标：统一为 index 的重试模式（错误态 + 重试按钮）；cart 的 toast 场景按此对齐或保留并注明理由。
- 范围：pages/{index, product-list, order-list, cart}（新列表页随之遵循）。

### R2 · #5 分页约定统一

- 现状：`PAGE_SIZE` 常量 vs `pageSize` ref 两种写法；`loadProducts` reset 守卫 index 不挡、另两页挡。
- 目标：统一分页参数写法与 reset 守卫行为（具体定死一种，实现前在 design.md 定案）。

### R3 · #10 错误文案口径统一

- 现状：主流 `(err && err.message) || 兜底`；login 掺 `err.errMsg`；register 吞 err 只报「注册失败」。
- 目标：全仓统一 `err.message` 口径（信息缺失时给兜底文案）。
- 注：register 页归属 batch3 处置（#11），其文案问题随该页处置一并解决，不在此单修。

### R4 · #7 登录回原页

- 现状：login.vue 消费 `?redirect=`，但 `request.js` 401 `reLaunch` 不带 redirect，链路无生产方，回原页从未生效。
- 目标：401 跳登录时携带当前页 redirect；登录成功后回跳；无 redirect 时落默认首页。
- 约束：redirect 仅接受站内路径（防开放跳转）；401 不在页面层重复处理（现行规范）。

## Acceptance Criteria

- [ ] 列表加载失败统一出错误态 + 重试，重试可恢复
- [ ] 分页写法与 reset 守卫全仓一致（无两套写法并存）
- [ ] 错误提示均走 `err.message` 口径
- [ ] 登录过期 → 登录成功 → 回到原页；直接开登录页 → 默认落首页；恶意 redirect 参数被忽略
- [ ] `npm run build:h5` 与 `npm run build:mp-weixin` 通过
- [ ] 动了 `request.js`，按规范过三端（App / 小程序 / H5）登录 → 请求主链路
- [ ] quality-guidelines.md 清单销掉 #4 #5 #10 #7

## Notes

- 动 `utils/request.js` / `config/env.js` / `api/` 时按 quality-guidelines 要求三端验证。
- `design.md` / `implement.md` 在本批次开工前补齐（含分页约定定案、redirect 校验方案）。
