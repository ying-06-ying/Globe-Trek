# UI 冒烟自动化（回归用）

Playwright 驱动系统 Edge + API mock，验证前端行为契约（登录/验证码接口 mock，其余 UI 行为真跑）。2026-12-13 首跑 14/14 全绿。

## 用法

```bash
# 1. 先起 dev server
UNI_INPUT_DIR=<项目根> npm run dev:h5        # localhost:8080

# 2. 再跑冒烟（需 playwright：npm i --no-save playwright）
node .smoke/smoke.mjs
```

## 文件

| 文件 | 用途 |
|---|---|
| `smoke.mjs` | 正式冒烟套件（14 断言：401 回跳双路径 / 防开放跳转 / loadSeq 竞态 / 错误态重试 / 加购 modal / 结算防连点等） |
| `debug.mjs` / `debug2.mjs` / `debug3.mjs` / `debug4.mjs` | 排障脚本（DOM/请求/存储桩诊断，出问题时先跑这些） |

## 踩过的桩坑（改脚本前先读）

1. **uni-app 的 placeholder 是独立 div**，不在 input 属性上——`getByPlaceholder` 匹不上，用 `uni-input input` 顺序定位。
2. **API 路径是 `/__api__/mini/v1/...`**（vite 代理 rewrite 才加 `/api`）——mock 按此前缀剥离。
3. **uni-h5 会把 reLaunch url 的 query 再编码一次**（`%252F`）——断言要双解码。
4. **switchTab 首页的 URL 是 `#/`**，不是 `#/pages/index/index`。
5. `--no-save` 装的 playwright 会被下一次 `npm install` 清掉——要重装。
