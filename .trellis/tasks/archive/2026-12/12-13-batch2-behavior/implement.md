# 批次2 执行清单

## 顺序步骤

1. [ ] R2 分页：order-list / product-list 的 `pageSize` ref → `const PAGE_SIZE = 10`；三页（index/order-list/product-list）按 design 定案统一 reset 守卫（`loadSeq` 作废过期响应，追加仍被 loading 挡；order-list 保留 `!loggedIn` 早退）
2. [ ] R2 验证：筛选/状态 tab 加载中连点，列表最终态与最后选择一致；滚动加载不再双发
3. [ ] R1 错误态：product-list / order-list / cart 主列表加载失败 → 错误态 + 重试（参照 index 模板区块与 `describeError` / `onRetry`）；cart 写操作 `onSyncError` 不动
4. [ ] R1 验证：断网/接口失败时三页出可重试错误态，重试成功后恢复列表
5. [ ] R3 文案：login.vue:128,161 与 profile-edit.vue:323,346 去 `err.errMsg` 回退；index `describeError` 去 `errMsg`；pay.vue 深回退保留（有意例外，见 design）
6. [ ] R3 验证：`grep -rn "errMsg" pages` 仅剩 request.js 归一处（和 pay 例外如有）
7. [ ] R4 回跳：request.js `redirectToLogin` 带 `?redirect=`（站内路径、strip query）；login.vue 加 `safeRedirect` 校验并在 `backAfterLogin` 消费
8. [ ] R4 验证：清 token 后进需登录页 → 登录成功回原页；直接开登录页 → 回首页；`?redirect=https://evil.com` 被忽略落首页
9. [ ] spec 销账：quality-guidelines.md 清单删 #4 #5 #10 #7 四条并重排；state-and-data.md / page-guidelines.md 如引用了旧错误态/分页写法则同步（错误态标准、PAGE_SIZE、redirect 校验约定）
10. [ ] 全量验证（见下）+ 交付前自查清单

## 验证命令

| 检查 | 命令 |
|------|------|
| H5 构建 | `UNI_INPUT_DIR=d:/dianxianda npm run build:h5` |
| 小程序构建 | `UNI_INPUT_DIR=d:/dianxianda npm run build:mp-weixin` |
| 口径一致 | `grep -rn "errMsg" pages` 仅 request.js 归一化处 |
| 分页写法 | `grep -rn "pageSize" pages` 无命中（统一 PAGE_SIZE） |
| 无内联域名 | `grep -rn "https://" pages api utils` 只命中注释 |

冒烟（H5 + 小程序至少一端；**动了 request.js，按规范需三端登录→请求都过**）：
列表加载失败重试、筛选连点、购物车加载失败重试、清登录态 → 401 → 登录 → 回原页、非法 redirect 落首页。

## 评审门

- 步骤 1-2 后自查：三页守卫语义一致、无 `pageSize` ref 残留。
- 步骤 7-8 后自查：redirect 只出站内 `/pages/` 路径；恶意参数用例实测过。
- 步骤 9 前自查：销账 4 项与代码一一对应，pay.vue 例外已注明；无顺手超范围改动（次要静默 catch、写操作 toast 保持不动）。
- 最后一轮按 quality-guidelines 交付前自查清单全查。

## 回滚点

- 按 R 分步实现（R2 → R1 → R3 → R4），出问题按步骤 revert 对应改动。
- `request.js` 是共享出口——若三端登录→请求任一端异常，优先单独 revert R4 再查。
- 批次单 commit 交付；整体回滚 `git revert <commit>`。
