# 清账已知不一致（13 项）

## Goal

把 `.trellis/spec/frontend/quality-guidelines.md`「已知不一致」清单 13 项全部清账：能修的修掉并从清单销账，明确暂缓的标注原因保留。3 个批次子任务分批交付，父任务统管需求全集、跨子任务验收与最终集成复审。

## Requirements

### 源需求集（13 项，出处 quality-guidelines.md「已知不一致」）

| # | 不一致 | 处置 | 承载子任务 |
|---|--------|------|-----------|
| 1 | `uni.scss` 变量 0 引用，主题色 `#ff6b35` 硬编码全仓 | **暂缓**——主题化需全量替换，单独议题，本次不做 | （不建任务） |
| 2 | `.status-bar-placeholder` 全局（App.vue）与 login scoped 重复声明 | 去重，统一全局 | batch3 |
| 3 | 安全区两派写法（login/register 用 `constant()+env()`，其余 `env()`） | 统一为 `env()` | batch3 |
| 4 | 列表错误处理三套并存（index 重试 / 两页静默 / cart toast） | 统一对齐 index 重试模式 | batch2 |
| 5 | 分页细节不一（`PAGE_SIZE` vs `pageSize` ref；reset 守卫行为不同） | 统一分页约定 | batch2 |
| 6 | `SELECTED_KEY = 'co_addr_id'` 在 3 页复制 | 下沉 `utils/storage.js` | batch1 |
| 7 | 登录回原页失效（login 消费 `?redirect=` 但 401 `reLaunch` 不带 redirect，无生产方） | 打通 401 → 登录 → 回跳 | batch2 |
| 8 | product-detail 加购 toast 紧接 showModal，提示被覆盖 | 显示时序修正 | batch1 |
| 9 | cart `submitting` 死标志（声明/守卫但从不置 true） | 接真实生命周期或删除 | batch1 |
| 10 | 错误文案口径不一（`err.message` / `err.errMsg` / 吞错误） | 统一 `(err && err.message) || 兜底` | batch2 |
| 11 | register.vue 孤儿页（无生命周期 import），后端 `/auth/register` 可能缺失 | 确认后删页或补接口 | batch3 |
| 12 | `onProductTap` 解包在 index/product-list 重复；`orderStatusLabel` 在 order-list/order-detail 重复 | 提公共工具 / 删包装 | batch1 |
| 13 | profile-edit 618 行混三块业务 | 拆分 | batch3 |

### 约束

- 不改对外行为（第 8 项缺陷修复除外）；不引入 TypeScript / lint / 测试设施（项目无此流水线，验证以构建 + 冒烟为准）。
- 修掉一项即从 quality-guidelines.md 清单销账；新代码不得模仿旧偏差。
- 批次间无硬依赖，按 batch1 → batch2 → batch3 顺序推进（改动面与重构风险递增）。
- 动 `utils/request.js` / `config/env.js` / `api/` 的批次需三端验证（batch2 涉及）。

### 任务地图

| 子任务 | 范围 | 交付 |
|--------|------|------|
| `12-13-batch1-quickwins` | #8 #9 #6 #12 | 2 个缺陷修复 + 2 处重复下沉 |
| `12-13-batch2-behavior` | #4 #5 #10 #7 | 错误处理/分页/文案统一 + 登录回跳 |
| `12-13-batch3-structure` | #2 #3 #11 #13 | 样式去重 + register 处置 + profile-edit 拆分 |

## Acceptance Criteria

- [ ] 3 个子任务全部实现、检查通过并归档
- [ ] quality-guidelines.md「已知不一致」清单：已修条目销账；仅留 #1 并注明「主题化单独议题」；无残留
- [ ] 全部批次完成后 `npm run build:h5` 与 `npm run build:mp-weixin` 均通过
- [ ] 集成冒烟：登录 → 首页/列表 → 商详加购 → 购物车 → 结算（选地址）→ 订单列表/详情，主链路在 H5 + 小程序至少一端过一遍
- [ ] 集成复审完成：清单与代码一致、spec 无过时描述，然后归档父任务

## Notes

- 父任务不做直接实现；各子任务自带 `design.md` / `implement.md`。
- 全部子任务归档后父任务执行集成复审（全范围检查），通过后 `task.py finish` + `archive`。
