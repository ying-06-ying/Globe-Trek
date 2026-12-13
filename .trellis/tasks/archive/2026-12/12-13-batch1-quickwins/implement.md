# 批次1 执行清单

## 顺序步骤

1. [ ] R3：`utils/storage.js` 增 `ADDRESS_SELECTED_KEY` + `get/setSelectedAddressId`；checkout / address-list / address-edit 三页切换调用并删本地常量
2. [ ] R3 验证：`grep -rn "co_addr_id" pages utils api` 仅命中 storage.js；H5 走「地址选择 → 结算页记住地址」流程
3. [ ] R4：新建 `utils/event.js`（`unwrapEmitPayload` + `openProductDetail`）；index / product-list 删 `onProductTap` 改绑
4. [ ] R4：order-list / order-detail 删 `orderStatusLabel` 包装，模板直用 `orderStatus`
5. [ ] R4 验证：首页/列表点商品进商详（H5 + 小程序各一遍）；订单列表/详情状态文案不变
6. [ ] R1：product-detail 删 toast 保留 modal
7. [ ] R1 验证：加购 → modal 可见；去购物车/继续逛逛行为不变
8. [ ] R2：cart `goCheckout` 接 `submitting` 生命周期（navigateTo 前置 true，complete 复位）
9. [ ] R2 验证：结算按钮快速双击只进一次结算页
10. [ ] spec 销账：`quality-guidelines.md` 删除 #6 #8 #9 #12 四条并整理编号
11. [ ] 全量验证（见下表）+ 交付前自查清单过一遍

## 验证命令

| 检查 | 命令 |
|------|------|
| H5 构建 | `npm run build:h5` |
| 小程序构建 | `npm run build:mp-weixin` |
| 键值唯一 | `grep -rn "co_addr_id" pages utils api` 仅 utils/storage.js |
| 无内联域名 | `grep -rn "https://" pages api utils` 只命中注释 |

冒烟（H5 + 小程序至少一端）：首页/列表 → 商详 → 加购反馈 → 购物车 → 结算（选地址记住）→ 订单列表 → 订单详情。

## 评审门

- 步骤 1-2 后自查：存储键值未变、三页调用点全改、无残留 `SELECTED_KEY` 本地声明。
- 步骤 10 前自查：4 项销账与代码一一对应，无顺手超范围改动。
- 最后一轮按 `quality-guidelines.md` 交付前自查清单全查。

## 回滚点

- 按 R 分步实现；出问题按步骤 revert 对应改动。
- 最终单 commit 交付；整体回滚 = `git revert <commit>`。
